import { ChromePageContext, ChromeTabInfo } from '../types';

export function isExtensionContext(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);
}

async function sendBgMessage<T>(type: string, payload?: Record<string, unknown>): Promise<T> {
  if (!isExtensionContext()) {
    throw new Error(
      'Mode preview web: jalankan sebagai Chrome Extension (Load Unpacked folder dist/) untuk kontrol tab Chrome langsung.'
    );
  }
  const response = await chrome.runtime.sendMessage({ type, payload });
  if (!response?.ok) {
    throw new Error(response?.error || 'Gagal berkomunikasi dengan Chrome background worker');
  }
  return response.data as T;
}

export async function getActivePageContext(): Promise<ChromePageContext> {
  if (!isExtensionContext()) {
    return {
      title: document.title || 'Multi-Muse AI Preview',
      url: window.location.href,
      selectedText: window.getSelection()?.toString() || '',
      textContent: 'Berjalan dalam mode preview web. Muat folder dist/ di chrome://extensions untuk membaca tab Chrome aktif lainnya.',
      linksCount: 0,
      formsCount: 0,
    };
  }
  return sendBgMessage<ChromePageContext>('GET_ACTIVE_PAGE_CONTEXT');
}

export async function listChromeTabs(): Promise<ChromeTabInfo[]> {
  if (!isExtensionContext()) {
    return [
      {
        id: 1,
        title: document.title || 'Multi-Muse AI Preview',
        url: window.location.href,
        active: true,
      },
    ];
  }
  return sendBgMessage<ChromeTabInfo[]>('LIST_TABS');
}

export async function openChromeTab(url: string): Promise<{ id?: number; title?: string; url?: string }> {
  return sendBgMessage('OPEN_TAB', { url });
}

export async function clickChromeElement(params: {
  selector?: string;
  textMatch?: string;
}): Promise<Record<string, unknown>> {
  return sendBgMessage('CLICK_ELEMENT', params);
}

export async function fillChromeInput(params: {
  selector: string;
  value: string;
}): Promise<Record<string, unknown>> {
  return sendBgMessage('FILL_INPUT', params);
}

export async function scrapeChromeElements(params: {
  selector?: string;
  limit?: number;
}): Promise<Record<string, unknown>> {
  return sendBgMessage('SCRAPE_ELEMENTS', params);
}
