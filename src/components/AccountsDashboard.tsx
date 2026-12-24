import React from 'react';
import {
  MessageSquare,
  MoreVertical,
  Play,
  Plus,
  Radio,
} from 'lucide-react';
import { MuseAccount } from '../types';

interface AccountsDashboardProps {
  accounts: MuseAccount[];
  selectedMuseId: string;
  onSelectMuse: (id: string) => void;
  onOpenBroadcast: () => void;
  onOpenChat: () => void;
  onOpenAddAccount: () => void;
}

export const AccountsDashboard: React.FC<AccountsDashboardProps> = ({
  accounts,
  selectedMuseId,
  onSelectMuse,
  onOpenBroadcast,
  onOpenChat,
  onOpenAddAccount,
}) => {
  return (
    <div className="space-y-5">
      {/* Clean Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Akun</h2>
          <p className="text-xs text-slate-400">
            Pilih akun untuk langsung chat & voice, atau klik Broadcast.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenBroadcast}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5 text-purple-300" />
            Broadcast
          </button>
          <button
            type="button"
            onClick={onOpenAddAccount}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-purple-500/25 hover:from-indigo-400 hover:to-purple-500 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Akun
          </button>
        </div>
      </div>

      {/* Mobile Top 2 Pill Buttons (matching Musenatix HP) */}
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
          onClick={onOpenChat}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 backdrop-blur-md px-4 py-2.5 text-xs font-semibold text-white cursor-pointer active:scale-95 transition"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Chat & Voice
        </button>
      </div>

      {/* Clean 2-Column Account Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {accounts.map((acc) => {
          const isSelected = acc.id === selectedMuseId;
          const tokenPercent = Math.min(
            100,
            Math.max(8, Math.round((acc.stats.tokensUsed % 100000) / 1000))
          );

          return (
            <div
              key={acc.id}
              onClick={() => {
                onSelectMuse(acc.id);
                onOpenChat();
              }}
              className={`rounded-2xl border p-3.5 transition cursor-pointer backdrop-blur-md ${
                isSelected
                  ? 'border-purple-500/80 bg-gradient-to-br from-purple-950/60 via-slate-900/90 to-slate-950 shadow-lg shadow-purple-500/15'
                  : 'border-white/10 bg-white/[0.04] hover:border-purple-500/40 hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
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
                        {acc.apiKey ? 'Siap dipakai' : 'Isi API Key'}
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
                  title="Edit Akun"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="text-[10px] text-slate-400 truncate">
                  {acc.apiKey
                    ? `Token: ${acc.stats.tokensUsed.toLocaleString('id-ID')}`
                    : 'Token belum aktif'}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                    style={{ width: `${acc.apiKey ? tokenPercent : 0}%` }}
                  />
                </div>
              </div>

              <div
                className={`mt-3 w-full rounded-xl py-1.5 text-center text-[11px] font-semibold transition ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white'
                    : 'bg-white/10 text-slate-200'
                }`}
              >
                Buka Chat
              </div>
            </div>
          );
        })}

        {/* + Tambahkan Akun */}
        <button
          type="button"
          onClick={onOpenAddAccount}
          className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-5 text-slate-300 hover:border-purple-500/60 hover:bg-purple-500/10 hover:text-white transition cursor-pointer min-h-[140px]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5">
            <Plus className="h-4 w-4" />
          </div>
          <span className="text-xs font-medium">Tambahkan Akun</span>
        </button>
      </div>
    </div>
  );
};
