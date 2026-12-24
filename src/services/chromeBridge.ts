import { ChromePageContext, ChromeTabInfo } from '../types';

export interface ElectronWebviewElement extends HTMLElement {
  src: string;
  loadURL: (url: string) => Promise<void>;
  getURL: () => string;
  getTitle: () => string;
  canGoBack: () => boolean;
  canGoForward: () => boolean;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  executeJavaScript: <T = unknown>(code: string) => Promise<T>;
}

declare global {
  interface Window {
    museElectron?: {
      isElectron: boolean;
      platform: string;
      versions: { electron: string; chrome: string; node: string };
    };
  }
}

export function isExtensionContext(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);
}

export function isElectronContext(): boolean {
  return typeof window !== 'undefined' && Boolean(window.museElectron?.isElectron);
}

function getElectronWebview(): ElectronWebviewElement | null {
  if (!isElectronContext()) return null;
  return document.getElementById('muse-webview') as ElectronWebviewElement | null;
}

async function sendBgMessage<T>(type: string, payload?: Record<string, unknown>): Promise<T> {
  if (!isExtensionContext()) {
    throw new Error(
      'Mode preview web: jalankan sebagai Chrome Extension (dist/) atau Aplikasi Desktop Electron untuk kontrol web langsung.'
    );
  }
  const response = await chrome.runtime.sendMessage({ type, payload });
  if (!response?.ok) {
    throw new Error(response?.error || 'Gagal berkomunikasi dengan Chrome background worker');
  }
  return response.data as T;
}

export async function getActivePageContext(): Promise<ChromePageContext> {
  const wv = getElectronWebview();
  if (wv) {
    return wv.executeJavaScript<ChromePageContext>(`(() => ({
      title: document.title,
      url: window.location.href,
      selectedText: window.getSelection()?.toString().trim() || '',
      textContent: (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 14000),
      linksCount: document.querySelectorAll('a[href]').length,
      formsCount: document.querySelectorAll('form').length
    }))()`);
  }

  if (!isExtensionContext()) {
    return {
      title: document.title || 'Multi-Muse AI Preview',
      url: window.location.href,
      selectedText: window.getSelection()?.toString() || '',
      textContent:
        'Berjalan dalam mode preview web. Gunakan Chrome Extension (dist/) atau Aplikasi Electron untuk kontrol web penuh.',
      linksCount: 0,
      formsCount: 0,
    };
  }
  return sendBgMessage<ChromePageContext>('GET_ACTIVE_PAGE_CONTEXT');
}

export async function inspectInteractiveElements(limit = 60): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    return wv.executeJavaScript<Record<string, unknown>>(`(() => {
      const isVis = (el) => {
        const r = el.getBoundingClientRect();
        const s = window.getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
      };
      const els = Array.from(document.querySelectorAll('a[href], button, input:not([type="hidden"]), textarea, select, [role="button"], [role="link"], [contenteditable="true"]')).filter(isVis).slice(0, ${Math.min(limit, 100)});
      const elements = els.map((el, idx) => {
        const museId = 'muse-' + idx;
        el.setAttribute('data-muse-id', museId);
        const label = el.getAttribute('aria-label') || el.placeholder || (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
        return {
          museId,
          selector: '[data-muse-id="' + museId + '"]',
          tag: el.tagName.toLowerCase(),
          type: el.type || undefined,
          label: label.slice(0, 90),
          value: 'value' in el && el.value ? String(el.value).slice(0, 60) : undefined,
          href: el.href ? String(el.href).slice(0, 120) : undefined
        };
      });
      return { count: elements.length, url: window.location.href, elements };
    })()`);
  }
  return sendBgMessage('INSPECT_INTERACTIVE', { limit });
}

export async function listChromeTabs(): Promise<ChromeTabInfo[]> {
  const wv = getElectronWebview();
  if (wv) {
    return [
      {
        id: 1,
        title: wv.getTitle() || 'Electron Browser',
        url: wv.getURL() || '',
        active: true,
      },
    ];
  }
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
  const wv = getElectronWebview();
  if (wv) {
    await wv.loadURL(url);
    return { id: 1, title: wv.getTitle(), url };
  }
  return sendBgMessage('OPEN_TAB', { url });
}

export async function navigateActiveTab(url: string): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    await wv.loadURL(url);
    return { navigated: true, url };
  }
  return sendBgMessage('NAVIGATE_TAB', { url });
}

export async function clickChromeElement(params: {
  selector?: string;
  textMatch?: string;
}): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    const payload = JSON.stringify(params);
    return wv.executeJavaScript<Record<string, unknown>>(`(() => {
      const p = ${payload};
      let t = p.selector ? document.querySelector(p.selector) : null;
      if (!t && p.textMatch) {
        const needle = p.textMatch.toLowerCase();
        t = Array.from(document.querySelectorAll('button, a, [role="button"], input[type="submit"]')).find(el => (el.innerText || '').toLowerCase().includes(needle)) || null;
      }
      if (!t) return { clicked: false, error: 'Elemen tidak ditemukan' };
      t.scrollIntoView({ behavior: 'smooth', block: 'center' });
      t.style.outline = '2px solid #6366f1';
      t.click();
      return { clicked: true, tag: t.tagName.toLowerCase(), text: (t.innerText || '').slice(0, 100) };
    })()`);
  }
  return sendBgMessage('CLICK_ELEMENT', params);
}

export async function fillChromeInput(params: {
  selector: string;
  value: string;
}): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    const payload = JSON.stringify(params);
    return wv.executeJavaScript<Record<string, unknown>>(`(() => {
      const p = ${payload};
      const el = document.querySelector(p.selector);
      if (!el) return { filled: false, error: 'Input tidak ditemukan: ' + p.selector };
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.outline = '2px solid #6366f1';
      el.focus();
      if ('value' in el) {
        el.value = p.value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        el.textContent = p.value;
      }
      return { filled: true, selector: p.selector, length: p.value.length };
    })()`);
  }
  return sendBgMessage('FILL_INPUT', params);
}

export async function selectChromeOption(params: {
  selector: string;
  value: string;
}): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    const payload = JSON.stringify(params);
    return wv.executeJavaScript<Record<string, unknown>>(`(() => {
      const p = ${payload};
      const el = document.querySelector(p.selector);
      if (!el) return { selected: false, error: 'Dropdown tidak ditemukan' };
      el.value = p.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { selected: true, selector: p.selector, value: el.value };
    })()`);
  }
  return sendBgMessage('SELECT_OPTION', params);
}

export async function scrollChromePage(params: {
  direction: 'up' | 'down' | 'top' | 'bottom';
  amount?: number;
}): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    const payload = JSON.stringify(params);
    return wv.executeJavaScript<Record<string, unknown>>(`(() => {
      const p = ${payload};
      const amt = Number(p.amount) || 550;
      if (p.direction === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
      else if (p.direction === 'bottom') window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      else window.scrollBy({ top: p.direction === 'up' ? -amt : amt, behavior: 'smooth' });
      return { scrolled: p.direction, scrollY: Math.round(window.scrollY) };
    })()`);
  }
  return sendBgMessage('SCROLL_PAGE', params);
}

export async function pressChromeKey(params: {
  key: string;
  selector?: string;
}): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    const payload = JSON.stringify(params);
    return wv.executeJavaScript<Record<string, unknown>>(`(() => {
      const p = ${payload};
      const t = (p.selector ? document.querySelector(p.selector) : null) || document.activeElement || document.body;
      t.dispatchEvent(new KeyboardEvent('keydown', { key: p.key, bubbles: true }));
      t.dispatchEvent(new KeyboardEvent('keyup', { key: p.key, bubbles: true }));
      if (p.key === 'Enter' && t.form) t.form.requestSubmit();
      return { pressed: p.key };
    })()`);
  }
  return sendBgMessage('PRESS_KEY', params);
}

export async function scrapeChromeElements(params: {
  selector?: string;
  limit?: number;
}): Promise<Record<string, unknown>> {
  const wv = getElectronWebview();
  if (wv) {
    const payload = JSON.stringify({
      selector: params.selector || 'h1, h2, h3, p, a',
      limit: Math.min(Math.max(Number(params.limit) || 25, 1), 100),
    });
    return wv.executeJavaScript<Record<string, unknown>>(`(() => {
      const p = ${payload};
      const nodes = Array.from(document.querySelectorAll(p.selector)).slice(0, p.limit);
      const items = nodes.map((el, i) => ({
        index: i + 1,
        tag: el.tagName.toLowerCase(),
        text: (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 300),
        href: el.href || undefined
      }));
      return { count: items.length, items };
    })()`);
  }
  return sendBgMessage('SCRAPE_ELEMENTS', params);
}
