import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Key,
  Plus,
  Power,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { GeminiModelId, MuseAccount } from '../types';

interface MuseAccountsTabProps {
  accounts: MuseAccount[];
  onSaveAccount: (account: MuseAccount) => void;
  onDeleteAccount: (id: string) => void;
  onToggleActive: (id: string) => void;
  onQuickUseMuse: (id: string) => void;
}

const MODEL_OPTIONS: Array<{ id: GeminiModelId; label: string; desc: string }> = [
  { id: 'gemini-helium', label: 'Gemini Helium', desc: 'Cepat & hemat token (Default)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon', desc: 'Kecerdasan frontier cepat' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', desc: 'Penalaran & coding terkuat' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', desc: 'Super cepat & ringan' },
];

const COLOR_PALETTE = ['#6366f1', '#a855f7', '#ec4899', '#10b981', '#f59e0b', '#06b6d4'];

export const MuseAccountsTab: React.FC<MuseAccountsTabProps> = ({
  accounts,
  onSaveAccount,
  onDeleteAccount,
  onToggleActive,
  onQuickUseMuse,
}) => {
  const [editing, setEditing] = useState<MuseAccount | null>(null);

  const startNew = () => {
    setEditing({
      id: `muse-${Date.now()}`,
      name: `Muse #${accounts.length + 1}`,
      role: 'Asisten Spesialis',
      email: '',
      color: COLOR_PALETTE[accounts.length % COLOR_PALETTE.length],
      apiKey: '',
      model: 'gemini-helium',
      systemPrompt: 'Kamu adalah Muse AI yang membantu produktivitas pengguna secara cepat dan akurat.',
      isActive: true,
      stats: { tasksCompleted: 0, tokensUsed: 0 },
      createdAt: Date.now(),
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    onSaveAccount({ ...editing, name: editing.name.trim() });
    setEditing(null);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Users className="h-4 w-4 text-indigo-400" />
            Daftar Akun Multi-Muse ({accounts.length})
          </h2>
          <p className="text-[11px] text-slate-400">
            Tiap akun Muse bisa memiliki API Key, model, & persona berbeda.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1 rounded-xl bg-indigo-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Muse
        </button>
      </div>

      {/* Add / Edit Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-indigo-500/40 bg-slate-900 p-3.5 space-y-2.5 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-300">
              {accounts.some((a) => a.id === editing.id) ? 'Edit Akun Muse' : 'Akun Muse Baru'}
            </span>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Nama Muse</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="Misal: Muse Bisnis"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Peran / Role</label>
              <input
                type="text"
                value={editing.role}
                onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                placeholder="Misal: Riset & Email"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Email Akun (Opsional)</label>
              <input
                type="email"
                value={editing.email || ''}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                placeholder="nama@gmail.com"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Model Gemini</label>
              <select
                value={editing.model}
                onChange={(e) =>
                  setEditing({ ...editing, model: e.target.value as GeminiModelId })
                }
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Gemini API Key (AI Studio)
            </label>
            <div className="relative">
              <Key className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="password"
                value={editing.apiKey}
                onChange={(e) => setEditing({ ...editing, apiKey: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Warna Identitas</label>
            <div className="flex gap-2">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setEditing({ ...editing, color: c })}
                  className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                    editing.color === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">System Prompt / Persona</label>
            <textarea
              rows={2}
              value={editing.systemPrompt}
              onChange={(e) => setEditing({ ...editing, systemPrompt: e.target.value })}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Simpan Muse
            </button>
          </div>
        </form>
      )}

      {/* Account Cards */}
      <div className="space-y-2.5">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className={`rounded-2xl border p-3 transition ${
              acc.isActive
                ? 'border-slate-800 bg-slate-900/80'
                : 'border-slate-800/50 bg-slate-900/30 opacity-65'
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
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {acc.name}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        acc.apiKey ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      title={acc.apiKey ? 'API Key Terpasang' : 'API Key Belum Diisi'}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{acc.role}</p>
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-indigo-300">
                      {acc.model}
                    </span>
                    {acc.email && (
                      <span className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-400 truncate max-w-[140px]">
                        {acc.email}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-500">
                      {acc.stats.tasksCompleted} tugas
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleActive(acc.id)}
                  title={acc.isActive ? 'Nonaktifkan dari Multi-Muse' : 'Aktifkan untuk Multi-Muse'}
                  className={`rounded-lg p-1.5 transition cursor-pointer ${
                    acc.isActive
                      ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                      : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(acc)}
                  title="Edit Muse"
                  className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                {accounts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteAccount(acc.id)}
                    title="Hapus Muse"
                    className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2">
              <span className="text-[10px] text-slate-500">
                {acc.apiKey ? 'API Key siap digunakan' : '⚠️ Isi Gemini API Key untuk menjalankan'}
              </span>
              <button
                type="button"
                onClick={() => onQuickUseMuse(acc.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                <UserCheck className="h-3 w-3" />
                Pakai di Orchestrator
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
