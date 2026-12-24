// Content Script for Multi-Muse AI — Antigravity-Style DOM Inspection & Web Control

interface ContentMessage {
  type:
    | 'EXTRACT_PAGE_CONTEXT'
    | 'INSPECT_INTERACTIVE'
    | 'CLICK_ELEMENT'
    | 'FILL_INPUT'
    | 'SELECT_OPTION'
    | 'SCROLL_PAGE'
    | 'PRESS_KEY'
    | 'SCRAPE_ELEMENTS';
  selector?: string;
  textMatch?: string;
  value?: string;
  direction?: 'up' | 'down' | 'top' | 'bottom';
  amount?: number;
  key?: string;
  limit?: number;
}

function showAgentBadge(text: string): void {
  let badge = document.getElementById('multi-muse-agent-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'multi-muse-agent-badge';
    Object.assign(badge.style, {
      position: 'fixed',
      bottom: '16px',
      right: '16px',
      zIndex: '2147483647',
      background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
      color: '#ffffff',
      padding: '8px 14px',
      borderRadius: '9999px',
      fontSize: '12px',
      fontWeight: '600',
      fontFamily: 'system-ui, sans-serif',
      boxShadow: '0 8px 24px rgba(79,70,229,0.45)',
      pointerEvents: 'none',
      transition: 'opacity 0.25s ease',
    });
    document.body.appendChild(badge);
  }
  badge.textContent = `⚡ Multi-Muse: ${text}`;
  badge.style.opacity = '1';
  window.clearTimeout((badge as unknown as { _t?: number })._t);
  (badge as unknown as { _t?: number })._t = window.setTimeout(() => {
    if (badge) badge.style.opacity = '0';
  }, 2400);
}

function highlightElement(el: HTMLElement): void {
  const prevOutline = el.style.outline;
  const prevShadow = el.style.boxShadow;
  el.style.outline = '2px solid #6366f1';
  el.style.boxShadow = '0 0 0 4px rgba(99, 102, 241, 0.28)';
  window.setTimeout(() => {
    el.style.outline = prevOutline;
    el.style.boxShadow = prevShadow;
  }, 1500);
}

function extractCleanText(): string {
  const raw = document.body?.innerText ?? '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 14000);
}

function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.visibility !== 'hidden' &&
    style.display !== 'none'
  );
}

chrome.runtime.onMessage.addListener((msg: ContentMessage, _sender, sendResponse) => {
  try {
    switch (msg.type) {
      case 'EXTRACT_PAGE_CONTEXT': {
        const selectedText = window.getSelection()?.toString().trim() ?? '';
        sendResponse({
          title: document.title,
          url: window.location.href,
          selectedText,
          textContent: extractCleanText(),
          linksCount: document.querySelectorAll('a[href]').length,
          formsCount: document.querySelectorAll('form').length,
        });
        break;
      }

      case 'INSPECT_INTERACTIVE': {
        const candidates = Array.from(
          document.querySelectorAll<HTMLElement>(
            'a[href], button, input:not([type="hidden"]), textarea, select, [role="button"], [role="link"], [contenteditable="true"]'
          )
        ).filter(isVisible);

        const limit = Math.min(Number(msg.limit) || 60, 100);
        const elements = candidates.slice(0, limit).map((el, idx) => {
          const museId = `muse-${idx}`;
          el.setAttribute('data-muse-id', museId);
          const inputEl = el as HTMLInputElement;
          const labelText =
            el.getAttribute('aria-label') ||
            inputEl.placeholder ||
            (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
          return {
            museId,
            selector: `[data-muse-id="${museId}"]`,
            tag: el.tagName.toLowerCase(),
            type: inputEl.type || undefined,
            label: labelText.slice(0, 90),
            value: 'value' in inputEl && inputEl.value ? String(inputEl.value).slice(0, 60) : undefined,
            href: el instanceof HTMLAnchorElement ? el.href.slice(0, 120) : undefined,
          };
        });
        showAgentBadge(`Memetakan ${elements.length} elemen interaktif`);
        sendResponse({ count: elements.length, url: window.location.href, elements });
        break;
      }

      case 'CLICK_ELEMENT': {
        let target: HTMLElement | null = null;
        if (msg.selector) {
          target = document.querySelector<HTMLElement>(msg.selector);
        }
        if (!target && msg.textMatch) {
          const needle = msg.textMatch.toLowerCase();
          const candidates = Array.from(
            document.querySelectorAll<HTMLElement>('button, a, [role="button"], input[type="submit"]')
          ).filter(isVisible);
          target =
            candidates.find((el) => (el.innerText || '').toLowerCase().includes(needle)) ?? null;
        }
        if (!target) {
          sendResponse({
            clicked: false,
            error: `Elemen tidak ditemukan (${msg.selector || msg.textMatch})`,
          });
          break;
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        highlightElement(target);
        showAgentBadge(`Klik: ${(target.innerText || msg.selector || 'elemen').slice(0, 30)}`);
        target.click();
        sendResponse({
          clicked: true,
          tag: target.tagName.toLowerCase(),
          text: (target.innerText || '').slice(0, 100),
        });
        break;
      }

      case 'FILL_INPUT': {
        const selector = msg.selector ?? '';
        const value = msg.value ?? '';
        const input = document.querySelector<HTMLElement>(selector);
        if (!input) {
          sendResponse({ filled: false, error: `Input tidak ditemukan: ${selector}` });
          break;
        }
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        highlightElement(input);
        showAgentBadge(`Mengisi input ${selector}`);
        input.focus();
        if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
          const proto =
            input instanceof HTMLTextAreaElement
              ? HTMLTextAreaElement.prototype
              : HTMLInputElement.prototype;
          const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
          if (nativeSetter) {
            nativeSetter.call(input, value);
          } else {
            input.value = value;
          }
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (input.isContentEditable) {
          input.textContent = value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        sendResponse({ filled: true, selector, length: value.length });
        break;
      }

      case 'SELECT_OPTION': {
        const selector = msg.selector ?? '';
        const value = msg.value ?? '';
        const select = document.querySelector<HTMLSelectElement>(selector);
        if (!select) {
          sendResponse({ selected: false, error: `Dropdown tidak ditemukan: ${selector}` });
          break;
        }
        highlightElement(select);
        showAgentBadge(`Memilih opsi: ${value}`);
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        sendResponse({ selected: true, selector, value: select.value });
        break;
      }

      case 'SCROLL_PAGE': {
        const dir = msg.direction || 'down';
        const amount = Number(msg.amount) || 550;
        if (dir === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (dir === 'bottom') {
          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        } else {
          window.scrollBy({ top: dir === 'up' ? -amount : amount, behavior: 'smooth' });
        }
        showAgentBadge(`Scroll ${dir}`);
        sendResponse({
          scrolled: dir,
          scrollY: Math.round(window.scrollY),
          scrollHeight: document.body.scrollHeight,
        });
        break;
      }

      case 'PRESS_KEY': {
        const key = msg.key || 'Enter';
        const target =
          (msg.selector ? document.querySelector<HTMLElement>(msg.selector) : null) ||
          (document.activeElement as HTMLElement) ||
          document.body;
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
        if (key === 'Enter' && target instanceof HTMLInputElement && target.form) {
          target.form.requestSubmit();
        }
        showAgentBadge(`Tekan tombol ${key}`);
        sendResponse({ pressed: key });
        break;
      }

      case 'SCRAPE_ELEMENTS': {
        const selector = msg.selector || 'h1, h2, h3, p, a';
        const limit = Math.min(Math.max(Number(msg.limit) || 25, 1), 100);
        const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector)).slice(0, limit);
        const items = nodes.map((el, idx) => ({
          index: idx + 1,
          tag: el.tagName.toLowerCase(),
          text: (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300),
          href: el instanceof HTMLAnchorElement ? el.href : undefined,
        }));
        sendResponse({ count: items.length, items });
        break;
      }

      default:
        sendResponse({ error: 'Unknown content script message' });
    }
  } catch (err) {
    sendResponse({ error: err instanceof Error ? err.message : String(err) });
  }
  return true;
});
