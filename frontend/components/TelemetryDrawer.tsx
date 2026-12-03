import React from 'react';
import { X, ShieldAlert, CheckCircle2, Terminal } from 'lucide-react';
import { TelemetryLog } from '../types';

interface TelemetryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  logs: TelemetryLog[];
}

export const TelemetryDrawer: React.FC<TelemetryDrawerProps> = ({ isOpen, onClose, logs }) => {
  if (!isOpen) return null;

  return (
    <aside className="fixed inset-y-0 right-0 w-full max-w-md bg-slate-950 text-slate-200 shadow-2xl border-l border-slate-800 z-50 flex flex-col">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-teal-400" />
          <div>
            <h3 className="font-bold text-sm text-white">Tool &amp; ABDM Guardrail Trace</h3>
            <p className="text-[11px] text-slate-400">Public Health Surveillance Gateway</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded transition"
          aria-label="Close telemetry drawer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 p-4 overflow-y-auto space-y-3 font-mono text-xs">
        {logs.length === 0 ? (
          <div className="text-slate-500 py-6 text-center">
            // No telemetry events captured yet.
            <br />
            Trigger voice commands, booking, or safety tests to see live traces.
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5 shadow-sm">
              <div className="flex justify-between items-center text-[11px] text-teal-400">
                <span>[{log.timestamp}] {log.agent}</span>
                <span className="font-bold">{log.toolName}()</span>
              </div>

              <div className="text-slate-400 text-[11px] break-all">
                <span className="text-slate-500">Args: </span>
                <span className="text-slate-300">{JSON.stringify(log.args)}</span>
              </div>

              <div className="text-emerald-400 text-[11px] break-all flex items-start gap-1">
                <span className="text-emerald-500">Result: </span>
                <span>{JSON.stringify(log.result)}</span>
              </div>

              <div className="pt-1 flex justify-end">
                {log.status === 'PII_MASKED' && (
                  <span className="text-[9px] bg-sky-900/60 text-sky-300 border border-sky-600 px-1.5 py-0.2 rounded font-sans">
                    ABDM_PII_REDACTED
                  </span>
                )}
                {log.status === 'GUARDRAIL_TRIGGERED' && (
                  <span className="text-[9px] bg-amber-900/60 text-amber-300 border border-amber-600 px-1.5 py-0.2 rounded font-sans">
                    CLINICAL_SHIELD_ACTIVE
                  </span>
                )}
                {log.status === 'OK' && (
                  <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.2 rounded font-sans">
                    AUDIT_SYNCED
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
