import React from 'react';
import {
  CheckCircle2,
  Key,
  MessageSquare,
  MoreVertical,
  Play,
  Plus,
  Radio,
  Sparkles,
} from 'lucide-react';
import { MuseAccount } from '../types';

interface AccountsDashboardProps {
  accounts: MuseAccount[];
  selectedMuseId: string;
  onSelectMuse: (id: string) => void;
  onOpenBroadcast: () => void;
  onOpenMuseTalk: () => void;
  onOpenAddAccount: () => void;
  onOpenStudio: () => void;
  isGridView?: boolean;
}

export const AccountsDashboard: React.FC<AccountsDashboardProps> = ({
  accounts,
  selectedMuseId,
  onSelectMuse,
  onOpenBroadcast,
  onOpenMuseTalk,
  onOpenAddAccount,
  onOpenStudio,
  isGridView = false,
}) => {
  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            {isGridView ? 'Grid Akun Multi-Muse' : 'Akun'}
          </h2>
          <p className="text-xs text-slate-400">
            Semua akunmu, satu tempat. Pilih akun untuk membuka sesi atau jalankan serentak.
          </p>
        </div>

        {/* Desktop action buttons */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenBroadcast}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800 transition cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5 text-purple-400" />
            Broadcast
          </button>
          <button
            type="button"
            onClick={onOpenAddAccount}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-purple-500/20 hover:from-indigo-400 hover:to-purple-500 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Akun
          </button>
        </div>
      </div>

      {/* Mobile Hero Pill Buttons (matching HP screenshot) */}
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
          Muse Talk
        </button>
      </div>

      {/* Account Cards Grid (2 columns on Mobile, 3-4 columns on Desktop) */}
      <div
        className={`grid gap-3 ${
          isGridView
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        }`}
      >
        {accounts.map((acc) => {
          const isSelected = acc.id === selectedMuseId;
          const tokenPercent = Math.min(100, Math.max(8, Math.round((acc.stats.tokensUsed % 100000) / 1000)));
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
                        {isSelected ? 'Sedang dibuka' : acc.role}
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
                  title="Kelola Akun"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Token / Quota Bar */}
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">
                    {acc.apiKey ? `Token terpakai: ${acc.stats.tokensUsed.toLocaleString('id-ID')}` : 'API Key belum diisi'}
                  </span>
                  {acc.apiKey && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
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
                {isSelected ? 'Sedang dibuka' : 'Buka Akun'}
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

      {/* Quick Studio & API Key Hint */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={onOpenStudio}
          className="flex items-center justify-between rounded-2xl border border-purple-500/30 bg-gradient-to-r from-purple-950/50 to-indigo-950/40 p-3.5 text-left hover:border-purple-400/60 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Studio Gambar, Video & Cerita</div>
              <div className="text-[11px] text-slate-400">Buat konten AI langsung dari HP & PC</div>
            </div>
          </div>
          <span className="text-xs text-purple-300 font-medium">Buka →</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddAccount}
          className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-left hover:border-indigo-400/50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
              <Key className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Bank API Key & Pengaturan</div>
              <div className="text-[11px] text-slate-400">Kelola API Key untuk semua akun Muse</div>
            </div>
          </div>
          <span className="text-xs text-indigo-300 font-medium">Atur →</span>
        </button>
      </div>
    </div>
  );
};
