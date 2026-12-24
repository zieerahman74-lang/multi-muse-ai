import {
  AgentLogEntry,
  AgentToolName,
  MuseAccount,
  PendingConfirmation,
  SkillDefinition,
} from '../types';
import {
  clickChromeElement,
  fillChromeInput,
  getActivePageContext,
  inspectInteractiveElements,
  listChromeTabs,
  navigateActiveTab,
  openChromeTab,
  pressChromeKey,
  scrapeChromeElements,
  scrollChromePage,
  selectChromeOption,
} from './chromeBridge';
import {
  calendarCreateEvent,
  calendarListEvents,
  docsCreateDocument,
  driveSearchFiles,
  gmailListMessages,
  gmailReadMessage,
  gmailSendEmail,
} from './googleWorkspace';

interface GeminiFunctionDeclaration {
  name: AgentToolName;
  description: string;
  parameters: {
    type: 'OBJECT';
    properties: Record<string, { type: string; description: string }>;
    required?: string[];
  };
}

const ALL_TOOL_DECLARATIONS: Record<AgentToolName, GeminiFunctionDeclaration> = {
  chrome_get_page_context: {
    name: 'chrome_get_page_context',
    description: 'Membaca judul, URL, teks terpilih, dan isi teks dari halaman web yang sedang aktif.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  chrome_inspect_interactive: {
    name: 'chrome_inspect_interactive',
    description:
      'Memetakan semua tombol, tautan, input, dan dropdown interaktif yang terlihat di halaman beserta selector [data-muse-id="..."] yang akurat.',
    parameters: {
      type: 'OBJECT',
      properties: {
        limit: { type: 'NUMBER', description: 'Maksimal elemen (default 60)' },
      },
    },
  },
  chrome_list_tabs: {
    name: 'chrome_list_tabs',
    description: 'Menampilkan daftar semua tab yang sedang terbuka di jendela browser saat ini.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  chrome_open_tab: {
    name: 'chrome_open_tab',
    description: 'Membuka tab baru dengan URL tertentu.',
    parameters: {
      type: 'OBJECT',
      properties: {
        url: { type: 'STRING', description: 'URL lengkap diawali https:// atau http://' },
      },
      required: ['url'],
    },
  },
  chrome_navigate: {
    name: 'chrome_navigate',
    description: 'Mengarahkan tab/browser aktif ke URL baru.',
    parameters: {
      type: 'OBJECT',
      properties: {
        url: { type: 'STRING', description: 'URL lengkap diawali https:// atau http://' },
      },
      required: ['url'],
    },
  },
  chrome_click_element: {
    name: 'chrome_click_element',
    description: 'Mengklik tombol atau tautan di halaman aktif berdasarkan CSS selector (termasuk [data-muse-id="..."]) atau teks tombol.',
    parameters: {
      type: 'OBJECT',
      properties: {
        selector: { type: 'STRING', description: 'CSS selector elemen (opsional jika textMatch diisi)' },
        textMatch: { type: 'STRING', description: 'Teks pada tombol/tautan (opsional)' },
      },
    },
  },
  chrome_fill_input: {
    name: 'chrome_fill_input',
    description: 'Mengisi kolom input atau textarea pada halaman web aktif.',
    parameters: {
      type: 'OBJECT',
      properties: {
        selector: { type: 'STRING', description: 'CSS selector elemen input/textarea' },
        value: { type: 'STRING', description: 'Teks yang akan diisikan' },
      },
      required: ['selector', 'value'],
    },
  },
  chrome_select_option: {
    name: 'chrome_select_option',
    description: 'Memilih nilai pada elemen dropdown <select>.',
    parameters: {
      type: 'OBJECT',
      properties: {
        selector: { type: 'STRING', description: 'CSS selector elemen <select>' },
        value: { type: 'STRING', description: 'Nilai option yang dipilih' },
      },
      required: ['selector', 'value'],
    },
  },
  chrome_scroll: {
    name: 'chrome_scroll',
    description: 'Menggulir (scroll) halaman web ke atas, bawah, paling atas, atau paling bawah.',
    parameters: {
      type: 'OBJECT',
      properties: {
        direction: { type: 'STRING', description: 'Arah scroll: "up", "down", "top", atau "bottom"' },
        amount: { type: 'NUMBER', description: 'Jarak pixel scroll (default 550)' },
      },
      required: ['direction'],
    },
  },
  chrome_press_key: {
    name: 'chrome_press_key',
    description: 'Menekan tombol keyboard (misal "Enter", "Escape", "Tab") pada elemen atau form aktif.',
    parameters: {
      type: 'OBJECT',
      properties: {
        key: { type: 'STRING', description: 'Nama tombol keyboard, misalnya "Enter"' },
        selector: { type: 'STRING', description: 'CSS selector target opsional' },
      },
      required: ['key'],
    },
  },
  chrome_scrape_elements: {
    name: 'chrome_scrape_elements',
    description: 'Mengekstrak daftar elemen dari DOM halaman aktif berdasarkan CSS selector.',
    parameters: {
      type: 'OBJECT',
      properties: {
        selector: { type: 'STRING', description: 'CSS selector, misalnya "h2, p, a" atau "table tr"' },
        limit: { type: 'NUMBER', description: 'Maksimal jumlah elemen (1-100)' },
      },
    },
  },
  gmail_list_messages: {
    name: 'gmail_list_messages',
    description: 'Mengambil daftar email terbaru dari inbox Gmail pengguna.',
    parameters: {
      type: 'OBJECT',
      properties: {
        maxResults: { type: 'NUMBER', description: 'Jumlah email maksimal (default 5)' },
        query: { type: 'STRING', description: 'Query pencarian Gmail opsional, misalnya "is:unread"' },
      },
    },
  },
  gmail_read_message: {
    name: 'gmail_read_message',
    description: 'Membaca detail email Gmail berdasarkan ID pesan.',
    parameters: {
      type: 'OBJECT',
      properties: {
        messageId: { type: 'STRING', description: 'ID pesan Gmail' },
      },
      required: ['messageId'],
    },
  },
  gmail_send_email: {
    name: 'gmail_send_email',
    description: 'Mengirim email melalui akun Gmail pengguna (memerlukan konfirmasi pengguna).',
    parameters: {
      type: 'OBJECT',
      properties: {
        to: { type: 'STRING', description: 'Alamat email penerima' },
        subject: { type: 'STRING', description: 'Subjek email' },
        bodyText: { type: 'STRING', description: 'Isi pesan email teks biasa' },
      },
      required: ['to', 'subject', 'bodyText'],
    },
  },
  calendar_list_events: {
    name: 'calendar_list_events',
    description: 'Melihat daftar agenda/acara mendatang di Google Calendar utama.',
    parameters: {
      type: 'OBJECT',
      properties: {
        maxResults: { type: 'NUMBER', description: 'Jumlah agenda maksimal' },
      },
    },
  },
  calendar_create_event: {
    name: 'calendar_create_event',
    description: 'Membuat acara baru di Google Calendar (memerlukan konfirmasi pengguna).',
    parameters: {
      type: 'OBJECT',
      properties: {
        summary: { type: 'STRING', description: 'Judul acara' },
        startIso: { type: 'STRING', description: 'Waktu mulai format ISO 8601' },
        endIso: { type: 'STRING', description: 'Waktu selesai format ISO 8601' },
        description: { type: 'STRING', description: 'Deskripsi acara opsional' },
      },
      required: ['summary', 'startIso', 'endIso'],
    },
  },
  drive_search_files: {
    name: 'drive_search_files',
    description: 'Mencari file di Google Drive berdasarkan kata kunci nama file.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: { type: 'STRING', description: 'Kata kunci nama file' },
      },
      required: ['query'],
    },
  },
  docs_create_document: {
    name: 'docs_create_document',
    description: 'Membuat dokumen Google Docs baru beserta isi teks awalnya.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Judul dokumen' },
        contentText: { type: 'STRING', description: 'Isi teks dokumen' },
      },
      required: ['title', 'contentText'],
    },
  },
};

function makeLog(
  type: AgentLogEntry['type'],
  title: string,
  detail?: string
): AgentLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    type,
    title,
    detail,
  };
}

export interface RunAgentCallbacks {
  onLog: (log: AgentLogEntry) => void;
  onStatusChange: (status: 'running' | 'waiting_confirm' | 'completed' | 'error') => void;
  onTokensUsed: (tokens: number) => void;
  onRequestConfirm: (
    req: Omit<PendingConfirmation, 'id' | 'resolve'>
  ) => Promise<boolean>;
}

async function executeAgentTool(
  name: AgentToolName,
  args: Record<string, unknown>,
  agentId: string,
  agentName: string,
  autoPilot: boolean,
  callbacks: RunAgentCallbacks
): Promise<unknown> {
  const alwaysConfirm: AgentToolName[] = ['gmail_send_email', 'calendar_create_event'];
  const browserConfirm: AgentToolName[] = ['chrome_click_element', 'chrome_fill_input'];
  const needsConfirmation =
    alwaysConfirm.includes(name) || (!autoPilot && browserConfirm.includes(name));

  if (needsConfirmation) {
    callbacks.onStatusChange('waiting_confirm');
    const summaryMap: Record<string, string> = {
      gmail_send_email: `Kirim email ke ${String(args.to || '')} dengan subjek "${String(args.subject || '')}"`,
      calendar_create_event: `Buat acara "${String(args.summary || '')}" pada ${String(args.startIso || '')}`,
      chrome_click_element: `Klik elemen (${String(args.selector || args.textMatch || '')}) di halaman aktif`,
      chrome_fill_input: `Isi input "${String(args.selector || '')}" dengan "${String(args.value || '').slice(0, 60)}"`,
    };
    const approved = await callbacks.onRequestConfirm({
      agentId,
      agentName,
      actionType: name as PendingConfirmation['actionType'],
      title: `Konfirmasi Aksi: ${name}`,
      target: String(args.to || args.summary || args.selector || args.textMatch || 'Halaman Web'),
      summary: summaryMap[name] || `Jalankan ${name}`,
      args,
    });
    callbacks.onStatusChange('running');
    if (!approved) {
      return { cancelled: true, message: 'Aksi dibatalkan oleh pengguna.' };
    }
  }

  switch (name) {
    case 'chrome_get_page_context':
      return getActivePageContext();
    case 'chrome_inspect_interactive':
      return inspectInteractiveElements(args.limit ? Number(args.limit) : 60);
    case 'chrome_list_tabs':
      return listChromeTabs();
    case 'chrome_open_tab':
      return openChromeTab(String(args.url || ''));
    case 'chrome_navigate':
      return navigateActiveTab(String(args.url || ''));
    case 'chrome_click_element':
      return clickChromeElement({
        selector: args.selector ? String(args.selector) : undefined,
        textMatch: args.textMatch ? String(args.textMatch) : undefined,
      });
    case 'chrome_fill_input':
      return fillChromeInput({
        selector: String(args.selector || ''),
        value: String(args.value || ''),
      });
    case 'chrome_select_option':
      return selectChromeOption({
        selector: String(args.selector || ''),
        value: String(args.value || ''),
      });
    case 'chrome_scroll':
      return scrollChromePage({
        direction: (args.direction as 'up' | 'down' | 'top' | 'bottom') || 'down',
        amount: args.amount ? Number(args.amount) : undefined,
      });
    case 'chrome_press_key':
      return pressChromeKey({
        key: String(args.key || 'Enter'),
        selector: args.selector ? String(args.selector) : undefined,
      });
    case 'chrome_scrape_elements':
      return scrapeChromeElements({
        selector: args.selector ? String(args.selector) : undefined,
        limit: args.limit ? Number(args.limit) : undefined,
      });
    case 'gmail_list_messages':
      return gmailListMessages(
        args.maxResults ? Number(args.maxResults) : 5,
        args.query ? String(args.query) : ''
      );
    case 'gmail_read_message':
      return gmailReadMessage(String(args.messageId || ''));
    case 'gmail_send_email':
      return gmailSendEmail(
        String(args.to || ''),
        String(args.subject || ''),
        String(args.bodyText || '')
      );
    case 'calendar_list_events':
      return calendarListEvents(args.maxResults ? Number(args.maxResults) : 10);
    case 'calendar_create_event':
      return calendarCreateEvent({
        summary: String(args.summary || ''),
        startIso: String(args.startIso || ''),
        endIso: String(args.endIso || ''),
        description: args.description ? String(args.description) : undefined,
      });
    case 'drive_search_files':
      return driveSearchFiles(String(args.query || ''));
    case 'docs_create_document':
      return docsCreateDocument(String(args.title || 'Dokumen Muse'), String(args.contentText || ''));
    default:
      throw new Error(`Tool tidak dikenal: ${name}`);
  }
}

interface GeminiPart {
  text?: string;
  functionCall?: { name: AgentToolName; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: { result: unknown } };
}

interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export async function runMuseAgent(params: {
  agentId: string;
  agentName: string;
  muse: MuseAccount;
  skill: SkillDefinition;
  task: string;
  attachedContext?: string;
  autoPilot?: boolean;
  callbacks: RunAgentCallbacks;
}): Promise<string> {
  const {
    agentId,
    agentName,
    muse,
    skill,
    task,
    attachedContext,
    autoPilot = false,
    callbacks,
  } = params;

  if (!muse.apiKey.trim()) {
    throw new Error(
      `API Key Gemini belum diisi untuk akun "${muse.name}". Buka tab Muse Akun untuk mengisi API Key.`
    );
  }

  callbacks.onStatusChange('running');
  callbacks.onLog(
    makeLog('info', `Memulai ${agentName}`, `Akun: ${muse.name} (${muse.model}) • Skill: ${skill.name}`)
  );

  const systemInstruction = [
    muse.systemPrompt,
    skill.promptTemplate,
    `Nama Agent saat ini: ${agentName}. Selalu jawab dengan Bahasa Indonesia yang jelas, rapi, dan langsung ke inti.`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const toolDeclarations = skill.tools
    .map((t) => ALL_TOOL_DECLARATIONS[t])
    .filter(Boolean);

  const initialPrompt = attachedContext
    ? `${task}\n\n--- KONTEKS HALAMAN WEB AKTIF ---\n${attachedContext}`
    : task;

  const contents: GeminiContent[] = [{ role: 'user', parts: [{ text: initialPrompt }] }];
  let finalOutput = '';

  const maxTurns = 10;
  for (let turn = 0; turn < maxTurns; turn++) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      muse.model
    )}:generateContent?key=${encodeURIComponent(muse.apiKey.trim())}`;

    const body: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: {
        temperature: 0.4,
      },
    };
    if (toolDeclarations.length > 0) {
      body.tools = [{ functionDeclarations: toolDeclarations }];
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API Error (${res.status}): ${errText.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
      usageMetadata?: { totalTokenCount?: number };
    };

    if (data.usageMetadata?.totalTokenCount) {
      callbacks.onTokensUsed(data.usageMetadata.totalTokenCount);
    }

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    if (parts.length === 0) {
      break;
    }

    contents.push({ role: 'model', parts });

    const functionCalls = parts.filter((p) => p.functionCall);
    const textParts = parts.map((p) => p.text).filter(Boolean).join('\n');
    if (textParts) {
      finalOutput = textParts;
    }

    if (functionCalls.length === 0) {
      break;
    }

    const responseParts: GeminiPart[] = [];
    for (const fcPart of functionCalls) {
      const fc = fcPart.functionCall!;
      const fcArgs = fc.args ?? {};
      callbacks.onLog(
        makeLog('tool_call', `Menjalankan tool: ${fc.name}`, JSON.stringify(fcArgs))
      );

      let toolResult: unknown;
      try {
        toolResult = await executeAgentTool(
          fc.name,
          fcArgs,
          agentId,
          agentName,
          autoPilot,
          callbacks
        );
        callbacks.onLog(
          makeLog(
            'tool_result',
            `Hasil ${fc.name}`,
            JSON.stringify(toolResult).slice(0, 220)
          )
        );
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        toolResult = { error: errMsg };
        callbacks.onLog(makeLog('error', `Tool ${fc.name} gagal`, errMsg));
      }

      responseParts.push({
        functionResponse: {
          name: fc.name,
          response: { result: toolResult },
        },
      });
    }

    contents.push({ role: 'user', parts: responseParts });
  }

  callbacks.onStatusChange('completed');
  callbacks.onLog(makeLog('output', 'Tugas selesai'));
  return finalOutput || 'Tugas selesai dijalankan.';
}

export interface PlannedSubtask {
  agentRole: string;
  skillId: string;
  task: string;
}

export async function planSubtasksWithOrchestrator(params: {
  muse: MuseAccount;
  goal: string;
  agentCount: number;
  availableSkills: SkillDefinition[];
}): Promise<PlannedSubtask[]> {
  const { muse, goal, agentCount, availableSkills } = params;
  if (!muse.apiKey.trim()) {
    // Fallback local split if no API key yet
    return Array.from({ length: agentCount }, (_, idx) => ({
      agentRole: `Muse Agent #${idx + 1}`,
      skillId: availableSkills[idx % availableSkills.length]?.id || 'skill-web-research',
      task: `${goal} (Fokus bagian ${idx + 1} dari ${agentCount})`,
    }));
  }

  const skillListText = availableSkills
    .filter((s) => s.enabled)
    .map((s) => `- ${s.id}: ${s.name} (${s.description})`)
    .join('\n');

  const prompt = `Kamu adalah Multi-Muse AI Orchestrator. Pecah tujuan pengguna berikut menjadi tepat ${agentCount} sub-tugas paralel untuk ${agentCount} agent.
Tujuan Pengguna: "${goal}"

Daftar Skill Tersedia:
${skillListText}

Kembalikan HANYA JSON array valid tanpa markdown code fence, format:
[{"agentRole":"Nama Role Singkat","skillId":"id-skill-dari-daftar","task":"Instruksi spesifik untuk agent ini"}]`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    muse.model
  )}:generateContent?key=${encodeURIComponent(muse.apiKey.trim())}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gagal merencanakan multi-agent (${res.status})`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
  const parsed = JSON.parse(rawText) as PlannedSubtask[];
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Format rencana orchestrator tidak valid');
  }
  return parsed.slice(0, agentCount);
}

export async function synthesizeCommanderResults(params: {
  muse: MuseAccount;
  goal: string;
  agentResults: Array<{ agentName: string; task: string; output: string }>;
}): Promise<string> {
  const { muse, goal, agentResults } = params;
  if (!muse.apiKey.trim() || agentResults.length === 0) {
    return agentResults.map((r) => `### ${r.agentName}\n${r.output}`).join('\n\n');
  }

  const combinedInput = agentResults
    .map(
      (r, idx) =>
        `--- AGENT ${idx + 1}: ${r.agentName} ---\nTugas: ${r.task}\nHasil:\n${r.output}`
    )
    .join('\n\n');

  const prompt = `Kamu adalah Commander Multi-Muse AI. Gabungkan hasil kerja paralel dari ${agentResults.length} agent berikut menjadi SATU jawaban akhir yang utuh, terstruktur rapi, tidak berulang, dan langsung bisa dipakai pengguna dalam Bahasa Indonesia.

Tujuan Utama Pengguna: "${goal}"

${combinedInput}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    muse.model
  )}:generateContent?key=${encodeURIComponent(muse.apiKey.trim())}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.35 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gagal menyintesis hasil Commander (${res.status})`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return (
    data.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n') ||
    'Sintesis selesai.'
  );
}

