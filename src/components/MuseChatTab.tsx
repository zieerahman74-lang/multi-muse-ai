import React, { useState } from 'react';
import {
  ExternalLink,
  Key,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { MuseAccount } from '../types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

interface MuseChatTabProps {
  accounts: MuseAccount[];
  selectedMuseId: string;
  onSelectMuseId: (id: string) => void;
  chatsByAccount: Record<string, ChatMessage[]>;
  onAddMessage: (accountId: string, msg: ChatMessage) => void;
  onClearChat: (accountId: string) => void;
  onOpenApiKeys: () => void;
}

export const MuseChatTab: React.FC<MuseChatTabProps> = ({
  accounts,
  selectedMuseId,
  onSelectMuseId,
  chatsByAccount,
  onAddMessage,
  onClearChat,
  onOpenApiKeys,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeAccount =
    accounts.find((m) => m.id === selectedMuseId) || accounts[0];
  const messages = activeAccount ? chatsByAccount[activeAccount.id] || [] : [];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending || !activeAccount) return;

    if (!activeAccount.apiKey.trim()) {
      setError(
        `Akun "${activeAccount.name}" belum punya Gemini API Key. Klik tombol "Isi API Key" di bawah untuk mengaktifkannya.`
      );
      return;
    }

    const userText = input.trim();
    setInput('');
    setError(null);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      text: userText,
      timestamp: Date.now(),
    };
    onAddMessage(activeAccount.id, userMsg);

    setSending(true);
    try {
      const historyContents = [...messages, userMsg].slice(-16).map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        activeAccount.model
      )}:generateContent?key=${encodeURIComponent(activeAccount.apiKey.trim())}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: activeAccount.systemPrompt }],
          },
          contents: historyContents,
          generationConfig: { temperature: 0.6 },
        }),
      });

      if (!res.ok) {
        throw new Error(`API Error (${res.status}): ${(await res.text()).slice(0, 220)}`);
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const replyText =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text)
          .filter(Boolean)
          .join('\n') || 'Tidak ada respons.';

      onAddMessage(activeAccount.id, {
        id: `msg-${Date.now()}-m`,
        role: 'model',
        text: replyText,
        timestamp: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(false);
    }
  };

  if (!activeAccount) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-64px)] space-y-3">
      {/* Top Account Switcher Bar */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {accounts.map((acc) => {
            const active = acc.id === activeAccount.id;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  setError(null);
                  onSelectMuseId(acc.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition cursor-pointer shrink-0 ${
                  active
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow'
                    : 'bg-slate-900/80 text-slate-300 border border-white/10 hover:text-white'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: acc.color }}
                />
                {acc.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href="https://muse.ai"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-purple-200 hover:bg-white/10"
            title="Buka situs muse.ai di tab baru"
          >
            <ExternalLink className="h-3 w-3" />
            muse.ai
          </a>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => onClearChat(activeAccount.id)}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-rose-400 cursor-pointer"
              title="Hapus riwayat chat akun ini"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/60 p-3.5 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-lg"
              style={{ backgroundColor: activeAccount.color }}
            >
              {activeAccount.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Chat Langsung dengan {activeAccount.name}
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Setiap akun Muse memiliki riwayat obrolan terpisah. Anda bisa berpindah antar akun di bar atas.
              </p>
            </div>
            {!activeAccount.apiKey.trim() && (
              <button
                type="button"
                onClick={onOpenApiKeys}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <Key className="h-3.5 w-3.5" />
                Isi API Key untuk {activeAccount.name}
              </button>
            )}
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white'
                    : 'border border-white/10 bg-slate-900/90 text-slate-100'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/90 px-3.5 py-2 text-xs text-purple-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {activeAccount.name} sedang mengetik...
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300"
        >
          <span className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={onOpenApiKeys}
            className="shrink-0 underline font-semibold cursor-pointer"
          >
            Atur Key
          </button>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSend} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Kirim pesan ke ${activeAccount.name}...`}
          className="flex-1 rounded-2xl border border-white/15 bg-slate-900/90 px-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:from-indigo-400 hover:to-purple-500 disabled:opacity-50 cursor-pointer"
        >
          {sending ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};
