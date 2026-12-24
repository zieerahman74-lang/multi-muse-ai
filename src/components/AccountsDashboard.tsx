import React, { useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  Key,
  Layers,
  MessageSquare,
  MoreVertical,
  Play,
  Plus,
  Radio,
  Send,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { MuseAccount } from '../types';

interface AccountsDashboardProps {
  accounts: MuseAccount[];
  selectedMuseId: string;
  totalSkillsCount: number;
  runningAgentsCount: number;
  onSelectMuse: (id: string) => void;
  onOpenBroadcast: () => void;
  onOpenMuseTalk: () => void;
  onOpenAddAccount: () => void;
  onOpenStudio: () => void;
  onOpenSkills: () => void;
  onQuickCommandAll: (goal: string) => void;
  isGridView?: boolean;
}

export const AccountsDashboard: React.FC<AccountsDashboardProps> = ({
  accounts,
  selectedMuseId,
  totalSkillsCount,
  runningAgentsCount,
  onSelectMuse,
  onOpenBroadcast,
  onOpenMuseTalk,
  onOpenAddAccount,
  onOpenStudio,
  onOpenSkills,
  onQuickCommandAll,
  isGridView = false,
}) => {
  const [quickGoal, setQuickGoal] = useState('');

  const activeAccounts = accounts.filter((a) => a.isActive);
  const readyAccounts = accounts.filter((a) => Boolean(a.apiKey.trim()));
  const totalTasks = accounts.reduce((sum, a) => sum + a.stats.tasksCompleted, 0);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickGoal.trim()) return;
    onQuickCommandAll(quickGoal.trim());
    setQuickGoal('');
  };

  return (
    <div className="space-y-5">
      {/* Modern Hero & Instant Quick-Command Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-indigo-950/80 via-[#15102b] to-purple-950/70 p-4 sm:p-5 shadow-2xl">
        <div className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-purple-200 mb-1.5">
                <Zap className="h-3 w-3 text-amber-300" />
                Pusat Komando Multi-Muse
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                {isGridView ? 'Grid Akun Multi-Muse' : 'Semua Akun & Agent dalam 1 Layar'}
              </h2>
              <p className="text-xs text-slate-300/80">
                Ketik satu perintah di bawah untuk langsung membagi tugas ke semua Muse aktif.
              </p>
            </div>

            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenBroadcast}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition cursor-pointer"
              >
                <Radio className="h-3.5 w-3.5 text-purple-300" />
                Agen Inti
              </button>
              <button
                type="button"
                onClick={onOpenAddAccount}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-purple-500/30 hover:from-indigo-400 hover:to-purple-500 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Akun
              </button>
            </div>
          </div>

          {/* Instant Quick-Command Input */}
          <form onSubmit={handleQuickSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Sparkles className="absolute left-3.5 top-3 h-4 w-4 text-purple-300" />
              <input
                type="text"
                value={quickGoal}
                onChange={(e) => setQuickGoal(e.target.value)}
                placeholder="Beri tugas ke semua Muse sekarang... (misal: Buat 5 ide konten viral + naskahnya)"
                className="w-full rounded-2xl border border-white/15 bg-slate-950/75 pl-10 pr-3 py-2.5 text-xs text-white placeholder:text-slate-400 focus:border-purple-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!quickGoal.trim()}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg hover:bg-slate-100 disabled:opacity-50 transition cursor-pointer shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bagi Tugas</span>
            </button>
          </form>

          {/* Bento Stats Row */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <Layers className="h-3 w-3 text-indigo-400" />
                <span className="truncate">Akun Muse</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-white">
                {activeAccounts.length} <span className="text-[10px] font-normal text-slate-400">({readyAccounts.length} siap)</span>
              </div>
            </div>
            <div
              onClick={onOpenSkills}
              className="rounded-2xl border border-white/10 bg-slate-950/50 p-2.5 cursor-pointer hover:border-purple-400/40 transition"
            >
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <Wrench className="h-3 w-3 text-purple-400" />
                <span className="truncate">Skill Siap</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-white">{totalSkillsCount}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <Cpu className="h-3 w-3 text-emerald-400" />
                <span className="truncate">Tugas Selesai</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-white">{totalTasks}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <Activity className="h-3 w-3 text-amber-400" />
                <span className="truncate">Agent Aktif</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-white">{runningAgentsCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Hero Pill Buttons */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        <button
          type="button"
          onClick={onOpenBroadcast}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg cursor-pointer active:scale-95 transition"
        >
          <Play className="h-3.5 w-3.5 fill-slate-950" />
          Broadcast
        </button>
        <button
          type="button"
          onClick={onOpenMuseTalk}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 backdrop-blur-md px-4 py-2.5 text-xs font-semibold text-white cursor-pointer active:scale-95 transition"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Chat Akun
        </button>
      </div>

      {/* Account Cards Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Daftar Akun Muse ({accounts.length})
          </h3>
          <button
            type="button"
            onClick={onOpenAddAccount}
            className="text-[11px] font-medium text-indigo-300 hover:text-indigo-200 cursor-pointer"
          >
            Kelola Semua →
          </button>
        </div>

        <div
          className={`grid gap-3 ${
            isGridView
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}
        >
          {accounts.map((acc) => {
            const isSelected = acc.id === selectedMuseId;
            const tokenPercent = Math.min(
              100,
              Math.max(8, Math.round((acc.stats.tokensUsed % 100000) / 1000))
            );
            return (
              <div
                key={acc.id}
                onClick={() => onSelectMuse(acc.id)}
                className={`group relative rounded-2xl border p-3.5 transition cursor-pointer backdrop-blur-md ${
                  isSelected
                    ? 'border-purple-500/80 bg-gradient-to-br from-purple-950/60 via-slate-900/90 to-slate-950 shadow-lg shadow-purple-500/15'
                    : 'border-white/10 bg-white/[0.04] hover:border-purple-500/40 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-inner"
                      style={{ backgroundColor: acc.color }}
                    >
                      {acc.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {acc.name}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 truncate">
                        <span
                          className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                            acc.apiKey ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                        />
                        <span className="truncate">
                          {isSelected ? 'Sedang dipilih' : acc.role}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenAddAccount();
                    }}
                    className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                    title="Edit Akun & API Key"
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Token / Quota Bar */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 truncate">
                      {acc.apiKey
                        ? `Token: ${acc.stats.tokensUsed.toLocaleString('id-ID')}`
                        : 'API Key belum diisi'}
                    </span>
                    {acc.apiKey && <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all"
                      style={{ width: `${acc.apiKey ? tokenPercent : 0}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMuse(acc.id);
                    onOpenMuseTalk();
                  }}
                  className={`mt-3 w-full rounded-xl py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  Chat Akun Ini
                </button>
              </div>
            );
          })}

          {/* + Tambahkan Akun Card */}
          <button
            type="button"
            onClick={onOpenAddAccount}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-5 text-slate-300 hover:border-purple-500/60 hover:bg-purple-500/10 hover:text-white transition cursor-pointer min-h-[145px]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5">
              <Plus className="h-4 w-4" />
            </div>
            <span className="text-xs font-medium">Tambahkan Akun</span>
          </button>
        </div>
      </div>

      {/* Quick Feature Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={onOpenStudio}
          className="flex items-center gap-3 rounded-2xl border border-purple-500/30 bg-gradient-to-r from-purple-950/50 to-indigo-950/40 p-3 text-left hover:border-purple-400/60 transition cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">Studio Gambar & Video</div>
            <div className="text-[10px] text-slate-400 truncate">Gambar, Video, Cerita AI</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenSkills}
          className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left hover:border-indigo-400/50 transition cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <Bot className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">{totalSkillsCount} Skill Siap Pakai</div>
            <div className="text-[10px] text-slate-400 truncate">Riset, Email, Konten, Kode</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenAddAccount}
          className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left hover:border-emerald-400/50 transition cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Key className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">Bank API Key</div>
            <div className="text-[10px] text-slate-400 truncate">Kelola banyak akun Muse</div>
          </div>
        </button>
      </div>
    </div>
  );
};
