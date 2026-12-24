import React, { useState } from 'react';
import {
  BookOpen,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { MuseAccount } from '../types';

interface CreativeStudioTabProps {
  museAccounts: MuseAccount[];
  selectedMuseId: string;
  onSelectMuseId: (id: string) => void;
}

type StudioMode = 'image' | 'video' | 'story';

interface GeneratedItem {
  id: string;
  mode: StudioMode;
  prompt: string;
  text?: string;
  mediaDataUrl?: string;
  mimeType?: string;
  createdAt: number;
}

export const CreativeStudioTab: React.FC<CreativeStudioTabProps> = ({
  museAccounts,
  selectedMuseId,
  onSelectMuseId,
}) => {
  const [mode, setMode] = useState<StudioMode>('image');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16'>('16:9');
  const [imageModel, setImageModel] = useState<
    'gemini-nano-banana-2.1' | 'gemini-3.1-flash-lite-image' | 'gemini-nano-banana-3'
  >('gemini-nano-banana-2.1');
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<GeneratedItem[]>([]);

  const selectedMuse =
    museAccounts.find((m) => m.id === selectedMuseId) || museAccounts[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    if (!selectedMuse?.apiKey?.trim()) {
      setError(
        `API Key Gemini belum diisi untuk akun "${selectedMuse?.name || 'Muse'}". Isi dulu di tab Muse Akun.`
      );
      return;
    }

    const apiKey = selectedMuse.apiKey.trim();
    setLoading(true);
    setError(null);
    setStatusText(
      mode === 'image'
        ? 'Sedang membuat gambar...'
        : mode === 'video'
        ? 'Sedang merender video (bisa 20-60 detik)...'
        : 'Sedang menulis cerita & skenario...'
    );

    try {
      if (mode === 'story') {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          selectedMuse.model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`;

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: 'Kamu adalah Penulis Cerita & Sutradara Kreatif. Tulis cerita yang memikat dalam Bahasa Indonesia, lengkap dengan pembagian adegan (Scene 1, 2, 3...) dan prompt visual singkat di tiap adegan agar bisa langsung dibuatkan gambar/videonya.',
                },
              ],
            },
            contents: [{ role: 'user', parts: [{ text: prompt.trim() }] }],
            generationConfig: { temperature: 0.7 },
          }),
        });

        if (!res.ok) {
          throw new Error(`Gemini Error (${res.status}): ${(await res.text()).slice(0, 250)}`);
        }
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text =
          data.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n') ||
          'Cerita berhasil dibuat.';
        setResults((prev) => [
          {
            id: `res-${Date.now()}`,
            mode: 'story',
            prompt: prompt.trim(),
            text,
            createdAt: Date.now(),
          },
          ...prev,
        ]);
      } else if (mode === 'image') {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: imageModel,
              input: prompt.trim(),
              response_modalities: ['text', 'image'],
              response_format: {
                type: 'image',
                aspect_ratio: aspectRatio,
              },
            }),
          }
        );

        if (!res.ok) {
          throw new Error(`Image API Error (${res.status}): ${(await res.text()).slice(0, 250)}`);
        }

        const data = (await res.json()) as {
          steps?: Array<{
            type?: string;
            content?: Array<{ type?: string; text?: string; data?: string; mime_type?: string }>;
          }>;
        };

        let imgDataUrl: string | undefined;
        let mimeType = 'image/png';
        let textOut = '';

        for (const step of data.steps ?? []) {
          if (step.type !== 'model_output') continue;
          for (const item of step.content ?? []) {
            if (item.type === 'text' && item.text) textOut += item.text;
            if (item.type === 'image' && item.data) {
              mimeType = item.mime_type || 'image/png';
              imgDataUrl = `data:${mimeType};base64,${item.data}`;
            }
          }
        }

        if (!imgDataUrl) {
          throw new Error('Model tidak mengembalikan data gambar. Coba model atau prompt lain.');
        }

        setResults((prev) => [
          {
            id: `res-${Date.now()}`,
            mode: 'image',
            prompt: prompt.trim(),
            text: textOut || undefined,
            mediaDataUrl: imgDataUrl,
            mimeType,
            createdAt: Date.now(),
          },
          ...prev,
        ]);
      } else {
        // Video generation via gemini-omni-1.2-flash (background + polling)
        const startRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'gemini-omni-1.2-flash',
              input: prompt.trim(),
              response_modalities: ['video'],
              background: true,
            }),
          }
        );

        if (!startRes.ok) {
          throw new Error(`Video API Error (${startRes.status}): ${(await startRes.text()).slice(0, 250)}`);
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

        const interactionId = interaction.id;
        if (!interactionId) {
          throw new Error('ID proses video tidak diterima dari server.');
        }

        for (let attempt = 0; attempt < 36; attempt++) {
          if (interaction.status === 'completed') break;
          if (interaction.status === 'failed' || interaction.status === 'cancelled') {
            throw new Error(`Pembuatan video gagal: ${JSON.stringify(interaction.error || interaction.status)}`);
          }
          setStatusText(`Merender video... (${(attempt + 1) * 5} detik)`);
          await new Promise((r) => setTimeout(r, 5000));
          const pollRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(
              interactionId
            )}?key=${encodeURIComponent(apiKey)}`
          );
          if (!pollRes.ok) {
            throw new Error(`Gagal mengecek status video (${pollRes.status})`);
          }
          interaction = (await pollRes.json()) as typeof interaction;
        }

        let videoDataUrl: string | undefined;
        let mimeType = 'video/mp4';

        for (const step of interaction.steps ?? []) {
          if (step.type !== 'model_output') continue;
          for (const item of step.content ?? []) {
            if (item.type === 'video') {
              mimeType = item.mime_type || 'video/mp4';
              if (item.data) {
                videoDataUrl = `data:${mimeType};base64,${item.data}`;
              } else if (item.uri) {
                videoDataUrl = item.uri;
              }
            }
          }
        }

        if (!videoDataUrl) {
          throw new Error('Video belum selesai atau data video tidak tersedia.');
        }

        setResults((prev) => [
          {
            id: `res-${Date.now()}`,
            mode: 'video',
            prompt: prompt.trim(),
            mediaDataUrl: videoDataUrl,
            mimeType,
            createdAt: Date.now(),
          },
          ...prev,
        ]);
      }

      setPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  return (
    <div className="space-y-3.5">
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-3.5 space-y-3 shadow-lg"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-purple-400" />
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-200">
              Studio Kreatif AI
            </span>
          </div>
          <select
            value={selectedMuseId}
            onChange={(e) => onSelectMuseId(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
          >
            {museAccounts.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'image', label: 'Gambar', icon: ImageIcon },
              { id: 'video', label: 'Video', icon: Film },
              { id: 'story', label: 'Cerita', icon: BookOpen },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'border-purple-500/70 bg-purple-500/20 text-purple-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {mode === 'image' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Model Gambar</label>
              <select
                value={imageModel}
                onChange={(e) => setImageModel(e.target.value as typeof imageModel)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-200 focus:outline-none"
              >
                <option value="gemini-nano-banana-2.1">Nano Banana 2.1</option>
                <option value="gemini-3.1-flash-lite-image">Nano Banana 2 Lite</option>
                <option value="gemini-nano-banana-3">Nano Banana 3 (Paid)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Rasio Layar</label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as typeof aspectRatio)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-200 focus:outline-none"
              >
                <option value="16:9">16:9 (Landscape)</option>
                <option value="9:16">9:16 (TikTok/Reels)</option>
                <option value="1:1">1:1 (Square)</option>
              </select>
            </div>
          </div>
        )}

        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            mode === 'image'
              ? 'Deskripsikan gambar yang ingin dibuat (misal: Kucing astronot di kota Jakarta futuristik, sinematik)...'
              : mode === 'video'
              ? 'Deskripsikan video yang ingin dibuat (misal: Drone terbang di atas sawah terasering Bali saat matahari terbit)...'
              : 'Tulis ide cerita atau dongeng (misal: Cerita pendek petualangan anak Nusantara di dunia AI beserta 5 adegan visual)...'
          }
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-purple-500 focus:outline-none resize-none"
        />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-[11px] text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!prompt.trim() || loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-500/20 hover:from-purple-400 hover:to-pink-500 disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {statusText}
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Buat {mode === 'image' ? 'Gambar' : mode === 'video' ? 'Video' : 'Cerita'} Sekarang
            </>
          )}
        </button>
      </form>

      {/* Results */}
      <div className="space-y-2.5">
        {results.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-purple-500/15 px-2 py-0.5 text-[10px] font-medium text-purple-300 uppercase">
                {item.mode === 'image' ? 'Gambar' : item.mode === 'video' ? 'Video' : 'Cerita'}
              </span>
              {item.mediaDataUrl && (
                <a
                  href={item.mediaDataUrl}
                  download={`multi-muse-${item.mode}-${item.createdAt}.${
                    item.mode === 'video' ? 'mp4' : 'png'
                  }`}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh
                </a>
              )}
            </div>
            <p className="text-[11px] text-slate-400">{item.prompt}</p>
            {item.mode === 'image' && item.mediaDataUrl && (
              <img
                src={item.mediaDataUrl}
                alt={item.prompt}
                className="w-full rounded-xl border border-slate-800"
              />
            )}
            {item.mode === 'video' && item.mediaDataUrl && (
              <video
                src={item.mediaDataUrl}
                controls
                playsInline
                className="w-full rounded-xl border border-slate-800"
              />
            )}
            {item.text && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                {item.text}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
