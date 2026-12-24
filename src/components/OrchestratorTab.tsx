import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  Layers,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  ChromePageContext,
  MuseAccount,
  MuseAgentInstance,
  SkillDefinition,
} from '../types';

interface OrchestratorTabProps {
  museAccounts: MuseAccount[];
  selectedMuseId: string;
  onSelectMuseId: (id: string) => void;
  skills: SkillDefinition[];
  agents: MuseAgentInstance[];
  activePage: ChromePageContext | null;
  onRefreshPageContext: () => Promise<void>;
  onLaunchSwarm: (params: {
    goal: string;
    mode: 'single_muse' | 'multi_muse';
    agentCount: number;
    skillId: string | 'auto';
    includePageContext: boolean;
    autoPilot: boolean;
  }) => Promise<void>;
  onClearCompleted: () => void;
  commanderSynthesis: string | null;
  isSynthesizing: boolean;
}

export const OrchestratorTab: React.FC<OrchestratorTabProps> = ({
  museAccounts,
  selectedMuseId,
  onSelectMuseId,
  skills,
  agents,
  activePage,
  onRefreshPageContext,
  onLaunchSwarm,
  onClearCompleted,
  commanderSynthesis,
  isSynthesizing,
}) => {
  const [goal, setGoal] = useState('');
  const [mode, setMode] = useState<'single_muse' | 'multi_muse'>('single_muse');
  const [agentCount, setAgentCount] = useState<number>(2);
  const [skillId, setSkillId] = useState<string>('auto');
  const [includePageContext, setIncludePageContext] = useState<boolean>(true);
  const [autoPilot, setAutoPilot] = useState<boolean>(true);
  const [isLaunching, setIsLaunching] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeMuses = museAccounts.filter((m) => m.isActive);
  const enabledSkills = skills.filter((s) => s.enabled);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || isLaunching) return;
    setIsLaunching(true);
    try {
      await onLaunchSwarm({
        goal: goal.trim(),
        mode,
        agentCount,
        skillId,
        includePageContext,
        autoPilot,
      });
      setGoal('');
    } finally {
      setIsLaunching(false);
    }
  };

  const toggleLog = (id: string) => {
    setExpandedLogs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-3.5">
      {/* Command Center Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-3.5 shadow-lg space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
              Agen Inti — Bagi Tugas ke Semua Muse
            </span>
          </div>
          <span className="text-[11px] text-emerald-300 font-medium">
            {activeMuses.length} Muse Siap
          </span>
        </div>

        {/* Mode & Muse Selection */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setMode('single_muse')}
            className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition cursor-pointer ${
              mode === 'single_muse'
                ? 'border-indigo-500/70 bg-indigo-500/15 text-indigo-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">1 Muse</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('multi_muse')}
            className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition cursor-pointer ${
              mode === 'multi_muse'
                ? 'border-purple-500/70 bg-purple-500/15 text-purple-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Multi-Muse</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('multi_muse');
              setAgentCount(Math.max(activeMuses.length, 2));
              setSkillId('auto');
            }}
            className="flex items-center justify-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2 py-2 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
          >
            <span className="truncate">⚡ Semua ({activeMuses.length})</span>
          </button>
        </div>

        {/* Controls row */}
        <div className="grid grid-cols-2 gap-2">
          {mode === 'single_muse' ? (
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Akun Muse</label>
              <select
                value={selectedMuseId}
                onChange={(e) => onSelectMuseId(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                {museAccounts.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.model})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Distribusi Akun</label>
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-purple-300 truncate">
                {activeMuses.length > 0
                  ? `${activeMuses.length} Muse (${activeMuses.map((m) => m.name).join(', ')})`
                  : 'Belum ada Muse aktif'}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Jumlah Agent: <span className="text-indigo-300 font-semibold">{agentCount}</span>
            </label>
            <input
              type="range"
              min={1}
              max={Math.max(20, activeMuses.length)}
              value={agentCount}
              onChange={(e) => setAgentCount(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer mt-1"
            />
          </div>
        </div>

        {/* Skill Selector */}
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Skill Agent</label>
          <select
            value={skillId}
            onChange={(e) => setSkillId(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="auto">✨ Otomatis (Orchestrator pilihkan skill terbaik)</option>
            {enabledSkills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Active Chrome Tab Context & Auto-Pilot Toggles */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-2.5 py-2">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer min-w-0">
              <input
                type="checkbox"
                checked={includePageContext}
                onChange={(e) => setIncludePageContext(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0"
              />
              <Globe className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                {activePage ? activePage.title || 'Tab Web Aktif' : 'Sertakan Konteks Halaman Web'}
              </span>
            </label>
            <button
              type="button"
              onClick={onRefreshPageContext}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 shrink-0 ml-2 cursor-pointer"
            >
              Segarkan
            </button>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5 text-[11px] text-slate-300 cursor-pointer">
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={autoPilot}
                onChange={(e) => setAutoPilot(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0"
              />
              <span>⚡ Auto-Pilot Kontrol Web (klik & isi form otomatis tanpa jeda)</span>
            </span>
          </label>
        </div>

        {/* Prompt Input */}
        <textarea
          rows={3}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Ketik tugas untuk dijalankan oleh Muse Agent... (misal: Riset halaman ini, cek email masuk, atau buat draf penawaran)"
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none resize-none"
        />

        {/* 4 Commander Scenario Templates (ala Muse Switcher) */}
        <div className="grid grid-cols-2 gap-1.5">
          {[
            {
              label: '🎬 Cerita & Video',
              count: 3,
              prompt: 'Buat konsep cerita pendek, naskah adegan, dan prompt visual untuk video TikTok/Reels',
            },
            {
              label: '✍️ Copywriting Studio',
              count: 3,
              prompt: 'Buat headline, copy landing page AIDA, dan 3 variasi caption iklan untuk produk ini',
            },
            {
              label: '🔍 Riset & Debat',
              count: 3,
              prompt: 'Analisis topik/halaman ini dari sudut pandang peluang, risiko, dan strategi terbaik',
            },
            {
              label: '💻 Code & Audit',
              count: 2,
              prompt: 'Audit teknis halaman/kode ini, temukan bug atau perbaikan performa, dan beri solusinya',
            },
          ].map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => {
                setAgentCount(tpl.count);
                setSkillId('auto');
                setGoal(tpl.prompt);
              }}
              className="rounded-xl border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-left text-[10px] font-medium text-slate-300 hover:border-indigo-500/50 hover:text-indigo-200 transition cursor-pointer truncate"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={!goal.trim() || isLaunching}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 hover:from-indigo-400 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
        >
          {isLaunching ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Menyiapkan Swarm Agent...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Jalankan {agentCount} Muse Agent
            </>
          )}
        </button>
      </form>

      {/* Commander Final Synthesis Card */}
      {(isSynthesizing || commanderSynthesis) && (
        <div className="rounded-2xl border border-purple-500/40 bg-gradient-to-br from-indigo-950/60 to-purple-950/40 p-3.5 space-y-2 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-300" />
              <span className="text-xs font-semibold text-purple-200">
                Sintesis Akhir Commander
              </span>
            </div>
            {commanderSynthesis && (
              <button
                type="button"
                onClick={() => copyText('commander-synth', commanderSynthesis)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-1 text-[10px] text-slate-300 hover:text-white cursor-pointer"
              >
                {copiedId === 'commander-synth' ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                Salin
              </button>
            )}
          </div>
          {isSynthesizing ? (
            <div className="flex items-center gap-2 text-xs text-purple-300 py-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Menggabungkan hasil semua agent menjadi jawaban akhir...
            </div>
          ) : (
            <div className="rounded-xl border border-purple-500/20 bg-slate-950/80 p-2.5 text-xs text-slate-100 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
              {commanderSynthesis}
            </div>
          )}
        </div>
      )}

      {/* Active & Completed Agents List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-semibold text-slate-300">
            Aktivitas Agent ({agents.length})
          </h3>
          {agents.some((a) => a.status === 'completed' || a.status === 'error') && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 transition cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Bersihkan Selesai
            </button>
          )}
        </div>

        {agents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-6 text-center">
            <Bot className="mx-auto h-8 w-8 text-slate-600 mb-2" />
            <p className="text-xs text-slate-400">
              Belum ada agent berjalan. Tulis perintah di atas untuk men-spawn 1 hingga 5 agent sekaligus dari akun Muse Anda.
            </p>
          </div>
        ) : (
          agents.map((agent) => {
            const muse = museAccounts.find((m) => m.id === agent.museAccountId);
            const skill = skills.find((s) => s.id === agent.skillId);
            const isExpanded = expandedLogs[agent.id] ?? false;

            return (
              <div
                key={agent.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: muse?.color || '#6366f1' }}
                      />
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {agent.name}
                      </span>
                      <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {muse?.name || 'Muse'}
                      </span>
                      {skill && (
                        <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-300">
                          {skill.name}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{agent.task}</p>
                  </div>

                  {/* Status badge */}
                  <div className="shrink-0">
                    {agent.status === 'running' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Berjalan
                      </span>
                    )}
                    {agent.status === 'waiting_confirm' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        <Clock className="h-3 w-3" />
                        Konfirmasi
                      </span>
                    )}
                    {agent.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Selesai
                      </span>
                    )}
                    {agent.status === 'error' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-medium text-rose-300">
                        <AlertCircle className="h-3 w-3" />
                        Gagal
                      </span>
                    )}
                  </div>
                </div>

                {/* Output */}
                {agent.output && (
                  <div className="relative rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => copyText(agent.id, agent.output)}
                      title="Salin hasil"
                      className="absolute top-2 right-2 rounded-md bg-slate-800/90 p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
                    >
                      {copiedId === agent.id ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <div className="pr-6">{agent.output}</div>
                  </div>
                )}

                {agent.error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300"
                  >
                    {agent.error}
                  </div>
                )}

                {/* Collapsible logs */}
                <button
                  type="button"
                  onClick={() => toggleLog(agent.id)}
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  Log Eksekusi ({agent.logs.length})
                </button>

                {isExpanded && (
                  <div className="space-y-1 rounded-xl border border-slate-800/70 bg-slate-950 p-2 max-h-40 overflow-y-auto">
                    {agent.logs.map((log) => (
                      <div key={log.id} className="text-[10px] leading-snug">
                        <span className="text-slate-500">
                          [{new Date(log.timestamp).toLocaleTimeString('id-ID')}]
                        </span>{' '}
                        <span
                          className={
                            log.type === 'error'
                              ? 'text-rose-400 font-medium'
                              : log.type === 'tool_call'
                              ? 'text-amber-300 font-medium'
                              : log.type === 'tool_result'
                              ? 'text-emerald-300'
                              : 'text-slate-300'
                          }
                        >
                          {log.title}
                        </span>
                        {log.detail && (
                          <div className="text-slate-500 truncate pl-2">{log.detail}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
