import React from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { PendingConfirmation } from '../types';

interface ConfirmActionModalProps {
  confirmation: PendingConfirmation | null;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({ confirmation }) => {
  if (!confirmation) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-amber-500/40 bg-slate-900 p-4 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="confirm-modal-title" className="text-sm font-semibold text-slate-100">
              {confirmation.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Diminta oleh <span className="font-medium text-indigo-300">{confirmation.agentName}</span>
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs space-y-1.5">
          <div>
            <span className="text-slate-400">Target: </span>
            <span className="font-medium text-slate-200 break-all">{confirmation.target}</span>
          </div>
          <p className="text-slate-300 leading-relaxed">{confirmation.summary}</p>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => confirmation.resolve(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Batalkan
          </button>
          <button
            type="button"
            onClick={() => confirmation.resolve(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            Setujui & Jalankan
          </button>
        </div>
      </div>
    </div>
  );
};
