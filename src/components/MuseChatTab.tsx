import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Film,
  Image as ImageIcon,
  Key,
  Loader2,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MuseAccount } from '../types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imageDataUrl?: string;
  videoDataUrl?: string;
  timestamp: number;
}

type ChatQuickMode = 'chat' | 'image' | 'video' | 'story';

interface MuseChatTabProps {
  accounts: MuseAccount[];
  selectedMuseId: string;
  onSelectMuseId: (id: string) => void;
  chatsByAccount: Record<string, ChatMessage[]>;
  onAddMessage: (accountId: string, msg: ChatMessage) => void;
  onClearChat: (accountId: string) => void;
  onOpenApiKeys: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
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
  const [quickMode, setQuickMode] = useState<ChatQuickMode>('chat');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
  } | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeAccount =
    accounts.find((m) => m.id === selectedMuseId) || accounts[0];
  const messages = activeAccount ? chatsByAccount[activeAccount.id] || [] : [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (!voiceOutputEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const clean = text.replace(/[*_`#]/g, '').slice(0, 1200);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'id-ID';
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
    if (idVoice) utterance.voice = idVoice;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Browser ini belum mendukung input suara (SpeechRecognition). Gunakan Chrome di HP/PC.');
      return;
    }

    setError(null);
    const rec = new SpeechRec();
    rec.lang = 'id-ID';
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (ev) => {
      let transcript = '';
      for (let i = 0; i < ev.results.length; i++) {
        transcript += ev.results[i][0].transcript;
      }
      setInput(transcript);
    };
    rec.onerror = (ev) => {
      setError(`Mikrofon error: ${ev.error}`);
      setIsListening(false);
    };
    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      setAttachedImage({
        dataUrl,
        base64,
        mimeType: file.type || 'image/png',
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !attachedImage) || sending || !activeAccount) return;

    if (!activeAccount.apiKey.trim()) {
      setError(
        `Akun "${activeAccount.name}" belum punya Gemini API Key. Klik "Atur Key" untuk mengaktifkannya.`
      );
      return;
    }

    const userText = input.trim() || (attachedImage ? 'Analisis gambar ini' : '');
    const currentImage = attachedImage;
    const currentMode = quickMode;
    setInput('');
    setAttachedImage(null);
    setError(null);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      text: userText,
      imageDataUrl: currentImage?.dataUrl,
      timestamp: Date.now(),
    };
    onAddMessage(activeAccount.id, userMsg);

    const apiKey = activeAccount.apiKey.trim();
    setSending(true);

    try {
      if (currentMode === 'image') {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'gemini-nano-banana-2.1',
              input: userText,
              response_modalities: ['text', 'image'],
              response_format: { type: 'image', aspect_ratio: '16:9' },
            }),
          }
        );
        if (!res.ok) {
          throw new Error(`Image Error (${res.status}): ${(await res.text()).slice(0, 220)}`);
        }
        const data = (await res.json()) as {
          steps?: Array<{
            type?: string;
            content?: Array<{ type?: string; text?: string; data?: string; mime_type?: string }>;
          }>;
        };
        let imgUrl: string | undefined;
        let textOut = '';
        for (const step of data.steps ?? []) {
          if (step.type !== 'model_output') continue;
          for (const item of step.content ?? []) {
            if (item.type === 'text' && item.text) textOut += item.text;
            if (item.type === 'image' && item.data) {
              imgUrl = `data:${item.mime_type || 'image/png'};base64,${item.data}`;
            }
          }
        }
        const reply = textOut || 'Gambar berhasil dibuat.';
        onAddMessage(activeAccount.id, {
          id: `msg-${Date.now()}-m`,
          role: 'model',
          text: reply,
          imageDataUrl: imgUrl,
          timestamp: Date.now(),
        });
        speakText(reply);
      } else if (currentMode === 'video') {
        const startRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'gemini-omni-1.2-flash',
              input: userText,
              response_modalities: ['video'],
              background: true,
            }),
          }
        );
        if (!startRes.ok) {
          throw new Error(`Video Error (${startRes.status}): ${(await startRes.text()).slice(0, 220)}`);
        }
        let interaction = (await startRes.json()) as {
          id?: string;
          status?: string;
          error?: unknown;
          steps?: Array<{
            type?: string;
            content?: Array<{ type?: string; data?: string; mime_type?: string; uri?: string }>;
          }>;
        };
        for (let attempt = 0; attempt < 36; attempt++) {
          if (interaction.status === 'completed') break;
          if (interaction.status === 'failed' || interaction.status === 'cancelled') {
            throw new Error(`Video gagal: ${JSON.stringify(interaction.error || interaction.status)}`);
          }
          await new Promise((r) => setTimeout(r, 5000));
          const poll = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(
              interaction.id || ''
            )}?key=${encodeURIComponent(apiKey)}`
          );
          if (poll.ok) interaction = (await poll.json()) as typeof interaction;
        }
        let vidUrl: string | undefined;
        for (const step of interaction.steps ?? []) {
          if (step.type !== 'model_output') continue;
          for (const item of step.content ?? []) {
            if (item.type === 'video') {
              vidUrl = item.data
                ? `data:${item.mime_type || 'video/mp4'};base64,${item.data}`
                : item.uri;
            }
          }
        }
        const reply = vidUrl ? 'Video berhasil dibuat!' : 'Video gagal dibuat.';
        onAddMessage(activeAccount.id, {
          id: `msg-${Date.now()}-m`,
          role: 'model',
          text: reply,
          videoDataUrl: vidUrl,
          timestamp: Date.now(),
        });
        speakText(reply);
      } else {
        const historyContents = [...messages].slice(-14).map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        }));

        const currentParts: Array<Record<string, unknown>> = [{ text: userText }];
        if (currentImage) {
          currentParts.push({
            inlineData: {
              mimeType: currentImage.mimeType,
              data: currentImage.base64,
            },
          });
        }
        historyContents.push({ role: 'user', parts: currentParts as unknown as { text: string }[] });

        const systemPrompt =
          currentMode === 'story'
            ? `${activeAccount.systemPrompt}\nBuat cerita kreatif yang menarik dalam Bahasa Indonesia lengkap dengan pembagian adegan & prompt visual.`
            : activeAccount.systemPrompt;

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          activeAccount.model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`;

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: historyContents,
            generationConfig: { temperature: currentMode === 'story' ? 0.75 : 0.6 },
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
        speakText(replyText);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(false);
    }
  };

  if (!activeAccount) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-145px)] md:h-[calc(100vh-56px)] space-y-2.5">
      {/* Top Account Switcher + Voice Chat Toggle */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2">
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

        <div className="flex items-center gap-1 shrink-0">
          {isSpeaking ? (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300 animate-pulse cursor-pointer"
              title="Hentikan suara AI"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Stop Suara
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVoiceOutputEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium border transition cursor-pointer ${
                voiceOutputEnabled
                  ? 'border-purple-500/40 bg-purple-500/15 text-purple-200'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
              title="Aktifkan/Matikan balasan suara (Voice Chat)"
            >
              {voiceOutputEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Voice</span>
            </button>
          )}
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

      {/* Chat Messages */}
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
                {activeAccount.name} — Chat & Voice AI
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Bicara lewat mikrofon (🎙️), lampirkan gambar, atau pilih mode Gambar, Video, dan Cerita langsung di dalam chat akun ini.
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
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap space-y-2 ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white'
                    : 'border border-white/10 bg-slate-900/90 text-slate-100'
                }`}
              >
                {m.imageDataUrl && (
                  <img
                    src={m.imageDataUrl}
                    alt="Media"
                    className="rounded-xl max-h-60 border border-white/10"
                  />
                )}
                {m.videoDataUrl && (
                  <video
                    src={m.videoDataUrl}
                    controls
                    playsInline
                    className="rounded-xl max-h-60 border border-white/10"
                  />
                )}
                <div>{m.text}</div>
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/90 px-3.5 py-2 text-xs text-purple-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {activeAccount.name} sedang memproses...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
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

      {/* Mode Pills (Chat / Gambar / Video / Cerita) + Attached Image Preview */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'chat', label: 'Chat', icon: Sparkles },
              { id: 'image', label: 'Gambar', icon: ImageIcon },
              { id: 'video', label: 'Video', icon: Film },
              { id: 'story', label: 'Cerita', icon: BookOpen },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            const active = quickMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setQuickMode(m.id)}
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-medium transition cursor-pointer shrink-0 ${
                  active
                    ? 'bg-purple-500/25 border border-purple-400/50 text-purple-200'
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3" />
                {m.label}
              </button>
            );
          })}
        </div>

        {attachedImage && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900 p-1.5">
            <img
              src={attachedImage.dataUrl}
              alt="Preview"
              className="h-10 w-10 rounded-lg object-cover"
            />
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Input Bar with Attachment, Mic Voice Chat, and Send */}
      <form onSubmit={handleSend} className="flex items-center gap-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-2xl border border-white/15 bg-slate-900/90 p-2.5 text-slate-300 hover:text-white cursor-pointer"
          title="Lampirkan Gambar"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={toggleListening}
          className={`rounded-2xl border p-2.5 transition cursor-pointer ${
            isListening
              ? 'border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse'
              : 'border-white/15 bg-slate-900/90 text-slate-300 hover:text-white'
          }`}
          title={isListening ? 'Berhenti merekam' : 'Voice Chat (Bicara lewat Mic)'}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isListening
              ? 'Mendengarkan suara Anda...'
              : quickMode === 'image'
              ? 'Deskripsikan gambar...'
              : quickMode === 'video'
              ? 'Deskripsikan video...'
              : `Kirim pesan ke ${activeAccount.name}...`
          }
          className="flex-1 rounded-2xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none min-w-0"
        />

        <button
          type="submit"
          disabled={(!input.trim() && !attachedImage) || sending}
          className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-md hover:from-indigo-400 hover:to-purple-500 disabled:opacity-50 cursor-pointer"
        >
          {sending ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};
