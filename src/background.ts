// Background Service Worker for Multi-Muse AI Chrome Extension (MV3)

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel
      .setPanelBehavior({ openPanelOnActionClick: true })
      .catch((err) => console.error('setPanelBehavior error:', err));
  }
});

interface ChromeBridgeRequest {
  type:
    | 'GET_ACTIVE_PAGE_CONTEXT'
    | 'LIST_TABS'
    | 'OPEN_TAB'
    | 'CLICK_ELEMENT'
    | 'FILL_INPUT'
    | 'SCRAPE_ELEMENTS';
  payload?: Record<string, unknown>;
}

async function getActiveTab(): Promise<chrome.tabs.Tab | null> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] ?? null;
}

async function sendToTabContent<T>(tabId: number, message: Record<string, unknown>): Promise<T> {
  try {
    return (await chrome.tabs.sendMessage(tabId, message)) as T;
  } catch {
    // Inject content.js dynamically if page was already open before extension load
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js'],
    });
    return (await chrome.tabs.sendMessage(tabId, message)) as T;
  }
}

chrome.runtime.onMessage.addListener(
  (request: ChromeBridgeRequest, _sender, sendResponse) => {
    (async () => {
      try {
        switch (request.type) {
          case 'LIST_TABS': {
            const tabs = await chrome.tabs.query({ currentWindow: true });
            sendResponse({
              ok: true,
              data: tabs.map((t) => ({
                id: t.id ?? -1,
                title: t.title ?? 'Tanpa Judul',
                url: t.url ?? '',
                active: Boolean(t.active),
              })),
            });
            break;
          }

          case 'OPEN_TAB': {
            const url = String(request.payload?.url ?? '');
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
              sendResponse({ ok: false, error: 'URL harus diawali http:// atau https://' });
              break;
            }
            const tab = await chrome.tabs.create({ url, active: true });
            sendResponse({
              ok: true,
              data: { id: tab.id, title: tab.title, url: tab.url },
            });
            break;
          }

          case 'GET_ACTIVE_PAGE_CONTEXT': {
            const tab = await getActiveTab();
            if (!tab?.id || !tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
              sendResponse({
                ok: true,
                data: {
                  title: tab?.title ?? 'Halaman Sistem Chrome',
                  url: tab?.url ?? '',
                  selectedText: '',
                  textContent: 'Halaman sistem Chrome tidak dapat dibaca oleh content script.',
                  linksCount: 0,
                  formsCount: 0,
                  tabId: tab?.id,
                },
              });
              break;
            }
            const ctx = await sendToTabContent<Record<string, unknown>>(tab.id, {
              type: 'EXTRACT_PAGE_CONTEXT',
            });
            sendResponse({ ok: true, data: { ...ctx, tabId: tab.id } });
            break;
          }

          case 'CLICK_ELEMENT': {
            const tab = await getActiveTab();
            if (!tab?.id) {
              sendResponse({ ok: false, error: 'Tidak ada tab aktif' });
              break;
            }
            const res = await sendToTabContent(tab.id, {
              type: 'CLICK_ELEMENT',
              selector: request.payload?.selector,
              textMatch: request.payload?.textMatch,
            });
            sendResponse({ ok: true, data: res });
            break;
          }

          case 'FILL_INPUT': {
            const tab = await getActiveTab();
            if (!tab?.id) {
              sendResponse({ ok: false, error: 'Tidak ada tab aktif' });
              break;
            }
            const res = await sendToTabContent(tab.id, {
              type: 'FILL_INPUT',
              selector: request.payload?.selector,
              value: request.payload?.value,
            });
            sendResponse({ ok: true, data: res });
            break;
          }

          case 'SCRAPE_ELEMENTS': {
            const tab = await getActiveTab();
            if (!tab?.id) {
              sendResponse({ ok: false, error: 'Tidak ada tab aktif' });
              break;
            }
            const res = await sendToTabContent(tab.id, {
              type: 'SCRAPE_ELEMENTS',
              selector: request.payload?.selector,
              limit: request.payload?.limit ?? 25,
            });
            sendResponse({ ok: true, data: res });
            break;
          }

          default:
            sendResponse({ ok: false, error: 'Perintah tidak dikenal' });
        }
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return true; // keep async message channel open
  }
);
