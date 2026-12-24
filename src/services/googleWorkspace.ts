// Google Workspace OAuth 2.0 (In-Memory Token Cache Only) & REST API Helpers

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/documents',
];

// Strictly in-memory token cache (never persisted to localStorage/chrome.storage)
let cachedAccessToken: string | null = null;
let tokenExpiryTime = 0;

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string }) => void;
          };
          revoke: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export function getCachedWorkspaceToken(): string | null {
  if (!cachedAccessToken) return null;
  if (Date.now() >= tokenExpiryTime) {
    cachedAccessToken = null;
    tokenExpiryTime = 0;
    return null;
  }
  return cachedAccessToken;
}

export function clearWorkspaceToken(): void {
  if (cachedAccessToken && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(cachedAccessToken);
    } catch {
      // ignore revoke error
    }
  }
  cachedAccessToken = null;
  tokenExpiryTime = 0;
}

export async function authorizeGoogleWorkspace(clientId: string): Promise<{
  accessToken: string;
  expiresAt: number;
  email?: string;
}> {
  const existing = getCachedWorkspaceToken();
  if (existing) {
    return { accessToken: existing, expiresAt: tokenExpiryTime };
  }

  // Try chrome.identity.launchWebAuthFlow in Chrome Extension context if GSI script isn't available
  if (typeof chrome !== 'undefined' && chrome.identity?.launchWebAuthFlow && clientId) {
    const redirectUri = chrome.identity.getRedirectURL();
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('response_type', 'token');
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('scope', WORKSPACE_SCOPES.join(' '));
    authUrl.searchParams.set('prompt', 'consent');

    const responseUrl = await chrome.identity.launchWebAuthFlow({
      url: authUrl.toString(),
      interactive: true,
    });

    if (!responseUrl) {
      throw new Error('Autentikasi Google dibatalkan.');
    }
    const hash = new URL(responseUrl).hash.substring(1);
    const params = new URLSearchParams(hash);
    const token = params.get('access_token');
    const expiresIn = Number(params.get('expires_in') || 3600);
    if (!token) {
      throw new Error(params.get('error_description') || 'Token OAuth tidak ditemukan.');
    }
    cachedAccessToken = token;
    tokenExpiryTime = Date.now() + Math.max(expiresIn - 300, 60) * 1000;
    const email = await fetchUserEmail(token).catch(() => undefined);
    return { accessToken: token, expiresAt: tokenExpiryTime, email };
  }

  // Fallback to Google Identity Services (GSI) in web preview
  if (!window.google?.accounts?.oauth2) {
    throw new Error(
      'Google Identity Services belum termuat. Pastikan koneksi internet aktif dan Client ID valid.'
    );
  }
  if (!clientId) {
    throw new Error('Masukkan Google OAuth Client ID terlebih dahulu di tab Koneksi.');
  }

  return new Promise((resolve, reject) => {
    const client = window.google!.accounts!.oauth2!.initTokenClient({
      client_id: clientId,
      scope: WORKSPACE_SCOPES.join(' '),
      callback: async (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Gagal otorisasi Google'));
          return;
        }
        const expiresIn = resp.expires_in ?? 3600;
        cachedAccessToken = resp.access_token;
        tokenExpiryTime = Date.now() + Math.max(expiresIn - 300, 60) * 1000;
        const email = await fetchUserEmail(resp.access_token).catch(() => undefined);
        resolve({
          accessToken: resp.access_token,
          expiresAt: tokenExpiryTime,
          email,
        });
      },
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

async function fetchWorkspaceApi<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getCachedWorkspaceToken();
  if (!token) {
    throw new Error('Google Workspace belum terhubung. Klik "Hubungkan Google Workspace" di tab Koneksi.');
  }
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    clearWorkspaceToken();
    throw new Error('Sesi Google Workspace berakhir (401). Silakan hubungkan ulang.');
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google API error (${res.status}): ${text.slice(0, 250)}`);
  }
  return res.json() as Promise<T>;
}

async function fetchUserEmail(token: string): Promise<string | undefined> {
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return undefined;
  const data = (await res.json()) as { emailAddress?: string };
  return data.emailAddress;
}

export async function gmailListMessages(maxResults = 5, query = ''): Promise<unknown> {
  const params = new URLSearchParams({ maxResults: String(Math.min(maxResults, 15)) });
  if (query) params.set('q', query);
  const list = await fetchWorkspaceApi<{ messages?: Array<{ id: string; threadId: string }> }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`
  );
  const items = list.messages ?? [];
  const details = await Promise.all(
    items.slice(0, 8).map(async (m) => {
      const msg = await fetchWorkspaceApi<{
        id: string;
        snippet: string;
        payload?: { headers?: Array<{ name: string; value: string }> };
      }>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
          m.id
        )}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`
      );
      const headers = msg.payload?.headers ?? [];
      const getH = (n: string) => headers.find((h) => h.name.toLowerCase() === n.toLowerCase())?.value || '';
      return {
        id: msg.id,
        from: getH('From'),
        subject: getH('Subject'),
        date: getH('Date'),
        snippet: msg.snippet,
      };
    })
  );
  return { count: details.length, messages: details };
}

export async function gmailReadMessage(messageId: string): Promise<unknown> {
  const msg = await fetchWorkspaceApi<{
    id: string;
    snippet: string;
    payload?: { headers?: Array<{ name: string; value: string }> };
  }>(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}?format=full`);
  const headers = msg.payload?.headers ?? [];
  const getH = (n: string) => headers.find((h) => h.name.toLowerCase() === n.toLowerCase())?.value || '';
  return {
    id: msg.id,
    from: getH('From'),
    to: getH('To'),
    subject: getH('Subject'),
    date: getH('Date'),
    snippet: msg.snippet,
  };
}

function encodeRfc2822ToBase64Url(p: { to: string; subject: string; bodyText: string }): string {
  const mime = [
    `To: ${p.to}`,
    `Subject: ${p.subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    p.bodyText,
  ].join('\r\n');
  let bin = '';
  for (const b of new TextEncoder().encode(mime)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function gmailSendEmail(to: string, subject: string, bodyText: string): Promise<unknown> {
  const raw = encodeRfc2822ToBase64Url({ to, subject, bodyText });
  return fetchWorkspaceApi('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    body: JSON.stringify({ raw }),
  });
}

export async function calendarListEvents(maxResults = 10): Promise<unknown> {
  const timeMin = new Date().toISOString();
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin,
    maxResults: String(Math.min(maxResults, 20)),
  });
  return fetchWorkspaceApi(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`
  );
}

export async function calendarCreateEvent(params: {
  summary: string;
  startIso: string;
  endIso: string;
  description?: string;
}): Promise<unknown> {
  return fetchWorkspaceApi('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    body: JSON.stringify({
      summary: params.summary,
      description: params.description || '',
      start: { dateTime: params.startIso },
      end: { dateTime: params.endIso },
    }),
  });
}

export async function driveSearchFiles(query: string): Promise<unknown> {
  const q = query ? `name contains '${query.replace(/'/g, "\\'")}' and trashed = false` : 'trashed = false';
  const params = new URLSearchParams({
    q,
    pageSize: '10',
    fields: 'files(id,name,mimeType,webViewLink,modifiedTime)',
  });
  return fetchWorkspaceApi(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
}

export async function docsCreateDocument(title: string, contentText: string): Promise<unknown> {
  const created = await fetchWorkspaceApi<{ documentId: string; title: string }>(
    'https://docs.googleapis.com/v1/documents',
    {
      method: 'POST',
      body: JSON.stringify({ title }),
    }
  );
  if (contentText) {
    await fetchWorkspaceApi(
      `https://docs.googleapis.com/v1/documents/${encodeURIComponent(created.documentId)}:batchUpdate`,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: contentText,
              },
            },
          ],
        }),
      }
    );
  }
  return {
    documentId: created.documentId,
    title: created.title,
    url: `https://docs.google.com/document/d/${created.documentId}/edit`,
  };
}
