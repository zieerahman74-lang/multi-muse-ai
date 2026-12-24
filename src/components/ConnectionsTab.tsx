import React, { useState } from 'react';
import {
  CheckCircle2,
  Chrome,
  Copy,
  ExternalLink,
  FolderOpen,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { ChromePageContext, ChromeTabInfo, WorkspaceAuthState } from '../types';
import { isExtensionContext, listChromeTabs } from '../services/chromeBridge';
import { gmailListMessages } from '../services/googleWorkspace';

interface ConnectionsTabProps {
  activePage: ChromePageContext | null;
  onRefreshPageContext: () => Promise<void>;
  workspaceAuth: WorkspaceAuthState;
  onUpdateClientId: (clientId: string) => void;
  onConnectWorkspace: () => Promise<void>;
  onDisconnectWorkspace: () => void;
  workspaceError: string | null;
}

export const ConnectionsTab: React.FC<ConnectionsTabProps> = ({
  activePage,
  onRefreshPageContext,
  workspaceAuth,
  onUpdateClientId,
  onConnectWorkspace,
  onDisconnectWorkspace,
  workspaceError,
}) => {
  const [tabs, setTabs] = useState<ChromeTabInfo[]>([]);
  const [loadingTabs, setLoadingTabs] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [checkingOtp, setCheckingOtp] = useState(false);
  const [otpResult, setOtpResult] = useState<{ code: string; subject: string; from: string } | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [copiedOtp, setCopiedOtp] = useState(false);
  const inExtension = isExtensionContext();

  const handleCheckOtp = async () => {
    setCheckingOtp(true);
    setOtpError(null);
    try {
      const res = (await gmailListMessages(5, 'OTP OR verification OR kode OR verify')) as {
        messages?: Array<{ from: string; subject: string; snippet: string }>;
      };
      const msgs = res.messages || [];
      for (const m of msgs) {
        const combined = `${m.subject} ${m.snippet}`;
        const match = combined.match(/\b(\d{4,8})\b/);
        if (match) {
          setOtpResult({ code: match[1], subject: m.subject, from: m.from });
          return;
        }
      }
      setOtpError('Belum ada email berisi kode OTP 4-8 digit di inbox terbaru.');
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : String(err));
    } finally {
      setCheckingOtp(false);
    }
  };

  const handleLoadTabs = async () => {
    setLoadingTabs(true);
    try {
      const list = await listChromeTabs();
      setTabs(list);
    } finally {
      setLoadingTabs(false);
    }
  };

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await onConnectWorkspace();
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Chrome Browser Connection */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Chrome className="h-4 w-4 text-emerald-400" />
            <h3 className="text-xs font-semibold text-slate-100">Koneksi Browser Chrome</h3>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
              inExtension
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {inExtension ? 'Extension Aktif' : 'Mode Preview Web'}
          </span>
        </div>

        {activePage && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] space-y-1">
            <div className="font-medium text-slate-200 truncate">{activePage.title}</div>
            <div className="text-slate-500 truncate">{activePage.url}</div>
            <div className="text-slate-400">
              {activePage.linksCount} tautan • {activePage.formsCount} form terdeteksi
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefreshPageContext}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Baca Tab Aktif
          </button>
          <button
            type="button"
            onClick={handleLoadTabs}
            disabled={loadingTabs}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Daftar Tab ({tabs.length})
          </button>
        </div>

        {tabs.length > 0 && (
          <div className="max-h-32 overflow-y-auto space-y-1 rounded-xl border border-slate-800 bg-slate-950 p-2">
            {tabs.map((t) => (
              <div key={t.id} className="flex items-center justify-between text-[11px] gap-2">
                <span className={`truncate ${t.active ? 'text-emerald-300 font-medium' : 'text-slate-400'}`}>
                  {t.active ? '● ' : '○ '}
                  {t.title}
                </span>
                <ExternalLink className="h-3 w-3 text-slate-600 shrink-0" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Gmail & Google Workspace OAuth */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-rose-400" />
            <h3 className="text-xs font-semibold text-slate-100">
              Gmail & Google Workspace
            </h3>
          </div>
          {workspaceAuth.isConnected ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Terhubung
            </span>
          ) : (
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
              Belum Terhubung
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Hubungkan akun Google Anda (OAuth 2.0) agar Muse Agent dapat membaca/mengirim Gmail, mengecek Google Calendar, mencari Drive, dan membuat Google Docs.
        </p>

        <div>
          <label className="block text-[11px] text-slate-400 mb-1">
            Google OAuth Client ID (*.apps.googleusercontent.com)
          </label>
          <input
            type="text"
            value={workspaceAuth.clientId}
            onChange={(e) => onUpdateClientId(e.target.value)}
            placeholder="1234567890-xxxx.apps.googleusercontent.com"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {workspaceError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-[11px] text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{workspaceError}</span>
          </div>
        )}

        {workspaceAuth.isConnected ? (
          <div className="space-y-2">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
              <div className="font-medium">
                Akun: {workspaceAuth.userEmail || 'Google Workspace Aktif'}
              </div>
              <div className="text-[10px] text-emerald-300/80 mt-0.5">
                Izin aktif: Gmail, Calendar, Drive, Docs (token disimpan di memori saja)
              </div>
            </div>
            <button
              type="button"
              onClick={handleCheckOtp}
              disabled={checkingOtp}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-3 py-2 text-xs font-semibold text-white hover:from-indigo-400 hover:to-purple-500 disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {checkingOtp ? 'Mencari OTP di Gmail...' : 'Cek Kode OTP Terbaru di Gmail'}
            </button>

            {otpResult && (
              <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/40 p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-base font-extrabold tracking-widest text-white">
                    {otpResult.code}
                  </div>
                  <div className="text-[10px] text-slate-300 truncate">{otpResult.subject}</div>
                  <div className="text-[10px] text-slate-400 truncate">{otpResult.from}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(otpResult.code);
                    setCopiedOtp(true);
                    setTimeout(() => setCopiedOtp(false), 1500);
                  }}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-950 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  {copiedOtp ? 'Tersalin!' : 'Salin'}
                </button>
              </div>
            )}

            {otpError && (
              <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2">
                {otpError}
              </div>
            )}

            <button
              type="button"
              onClick={onDisconnectWorkspace}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Putuskan Koneksi Google
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleConnect}
            disabled={connecting}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-60 transition cursor-pointer shadow"
          >
            <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            {connecting ? 'Menghubungkan...' : 'Hubungkan Google Workspace'}
          </button>
        )}
      </div>

      {/* Cara Pasang Chrome Extension */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3.5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <ShieldCheck className="h-4 w-4 text-indigo-400" />
          Cara Memasang di Google Chrome
        </div>
        <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-400 leading-relaxed">
          <li>
            Buka <code className="text-indigo-300">chrome://extensions</code> di browser Chrome Anda.
          </li>
          <li>
            Aktifkan <strong>Developer mode</strong> di pojok kanan atas.
          </li>
          <li>
            Klik <strong>Load unpacked</strong> dan pilih folder{' '}
            <code className="text-indigo-300">multi-muse-ai/dist</code>.
          </li>
          <li>Klik ikon Multi-Muse AI di toolbar untuk membuka Side Panel!</li>
        </ol>
      </div>
    </div>
  );
};
