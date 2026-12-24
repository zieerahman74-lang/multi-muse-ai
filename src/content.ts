// Content Script for Multi-Muse AI — DOM Context Extraction & Safe Browser Automation

interface ContentMessage {
  type: 'EXTRACT_PAGE_CONTEXT' | 'CLICK_ELEMENT' | 'FILL_INPUT' | 'SCRAPE_ELEMENTS';
  selector?: string;
  textMatch?: string;
  value?: string;
  limit?: number;
}

function extractCleanText(): string {
  const raw = document.body?.innerText ?? '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 12000);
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

      case 'CLICK_ELEMENT': {
        let target: HTMLElement | null = null;
        if (msg.selector) {
          target = document.querySelector<HTMLElement>(msg.selector);
        } else if (msg.textMatch) {
          const needle = msg.textMatch.toLowerCase();
          const candidates = Array.from(
            document.querySelectorAll<HTMLElement>('button, a, [role="button"], input[type="submit"]')
          );
          target =
            candidates.find((el) => el.innerText.toLowerCase().includes(needle)) ?? null;
        }
        if (!target) {
          sendResponse({
            clicked: false,
            error: `Elemen tidak ditemukan (${msg.selector || msg.textMatch})`,
          });
          break;
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.click();
        sendResponse({
          clicked: true,
          tag: target.tagName.toLowerCase(),
          text: target.innerText?.slice(0, 100) || '',
        });
        break;
      }

      case 'FILL_INPUT': {
        const selector = msg.selector ?? '';
        const value = msg.value ?? '';
        const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
        if (!input) {
          sendResponse({ filled: false, error: `Input tidak ditemukan: ${selector}` });
          break;
        }
        input.focus();
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        sendResponse({ filled: true, selector, length: value.length });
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
