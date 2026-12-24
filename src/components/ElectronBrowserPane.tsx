import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Globe, RotateCw } from 'lucide-react';
import { ElectronWebviewElement } from '../services/chromeBridge';

interface ElectronBrowserPaneProps {
  onPageNavigated?: () => void;
}

const QUICK_BOOKMARKS = [
  { label: 'Google', url: 'https://www.google.com' },
  { label: 'Gmail', url: 'https://mail.google.com' },
  { label: 'Calendar', url: 'https://calendar.google.com' },
  { label: 'Drive', url: 'https://drive.google.com' },
  { label: 'GitHub', url: 'https://github.com' },
];

export const ElectronBrowserPane: React.FC<ElectronBrowserPaneProps> = ({
  onPageNavigated,
}) => {
  const webviewRef = useRef<ElectronWebviewElement | null>(null);
  const [urlInput, setUrlInput] = useState('https://www.google.com');

  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv) return;
    const handleNav = () => {
      try {
        const current = wv.getURL();
        if (current) setUrlInput(current);
        onPageNavigated?.();
      } catch {
        // ignore
      }
    };
    wv.addEventListener('did-navigate', handleNav);
    wv.addEventListener('did-navigate-in-page', handleNav);
    wv.addEventListener('did-finish-load', handleNav);
    return () => {
      wv.removeEventListener('did-navigate', handleNav);
      wv.removeEventListener('did-navigate-in-page', handleNav);
      wv.removeEventListener('did-finish-load', handleNav);
    };
  }, [onPageNavigated]);

  const navigateTo = (target: string) => {
    let url = target.trim();
    if (!url) return;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = url.includes('.') ? `https://${url}` : `https://www.google.com/search?q=${encodeURIComponent(url)}`;
    }
    setUrlInput(url);
    webviewRef.current?.loadURL(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo(urlInput);
  };

  return (
    <div className="flex flex-col flex-1 h-screen border-r border-slate-800 bg-slate-950 min-w-0">
      {/* Browser Toolbar */}
      <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900/95 px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => webviewRef.current?.goBack()}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
            title="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => webviewRef.current?.goForward()}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
            title="Maju"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => webviewRef.current?.reload()}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
            title="Muat Ulang"
          >
            <RotateCw className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex items-center">
          <div className="relative w-full">
            <Globe className="absolute left-3 top-2 h-3.5 w-3.5 text-emerald-400" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Ketik URL atau kata kunci pencarian..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </form>

        <div className="hidden xl:flex items-center gap-1">
          {QUICK_BOOKMARKS.map((bm) => (
            <button
              key={bm.label}
              type="button"
              onClick={() => navigateTo(bm.url)}
              className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 hover:border-indigo-500/50 hover:text-indigo-200 cursor-pointer"
            >
              {bm.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Electron Webview */}
      <div className="flex-1 relative bg-white">
        {React.createElement('webview', {
          id: 'muse-webview',
          ref: webviewRef,
          src: 'https://www.google.com',
          style: { width: '100%', height: '100%', display: 'flex' },
          allowpopups: 'true',
        })}
      </div>
    </div>
  );
};
