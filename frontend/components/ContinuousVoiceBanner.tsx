import React from 'react';
import { Volume2, VolumeX, Hand, SendHorizontal, XCircle } from 'lucide-react';

interface ContinuousVoiceBannerProps {
  isActive: boolean;
  voiceStatus: 'listening' | 'thinking' | 'speaking' | 'idle';
  previewTranscript: string;
  langLabel: string;
  readAloud: boolean;
  setReadAloud: (val: boolean) => void;
  onSendNow: () => void;
  onBargeIn: () => void;
  onCloseSession: () => void;
}

export const ContinuousVoiceBanner: React.FC<ContinuousVoiceBannerProps> = ({
  isActive,
  voiceStatus,
  previewTranscript,
  langLabel,
  readAloud,
  setReadAloud,
  onSendNow,
  onBargeIn,
  onCloseSession
}) => {
  if (!isActive) return null;

  return (
    <div className="bg-emerald-950 text-emerald-100 px-4 md:px-6 py-3 border-b border-emerald-800 shadow-md">
      <div className="max-w-7xl mx-auto space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Indicator with Animated Wave Bars */}
          <div className="flex items-center gap-3">
            <div className="flex items-end gap-1 h-5">
              <span className="w-1 bg-emerald-400 rounded animate-wave-bar" style={{ animationDelay: '0.0s' }} />
              <span className="w-1 bg-emerald-400 rounded animate-wave-bar" style={{ animationDelay: '0.2s' }} />
              <span className="w-1 bg-emerald-400 rounded animate-wave-bar" style={{ animationDelay: '0.4s' }} />
              <span className="w-1 bg-emerald-400 rounded animate-wave-bar" style={{ animationDelay: '0.1s' }} />
              <span className="w-1 bg-emerald-400 rounded animate-wave-bar" style={{ animationDelay: '0.3s' }} />
            </div>
            <div className="text-xs">
              <span className="font-bold text-emerald-300">CONTINUOUS VERNACULAR VOICE ENGINE</span>
              <span
                className={`ml-2 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  voiceStatus === 'listening'
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400'
                    : voiceStatus === 'thinking'
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                    : voiceStatus === 'speaking'
                    ? 'bg-sky-500/20 text-sky-200 border-sky-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {voiceStatus === 'listening'
                  ? 'Listening...'
                  : voiceStatus === 'thinking'
                  ? 'AI Thinking...'
                  : voiceStatus === 'speaking'
                  ? 'AI Speaking...'
                  : 'Idle'}
              </span>
              <span className="ml-2 text-emerald-200/80 hidden lg:inline">
                • Speaks in {langLabel} • Pauses trigger turn (2.4s) • Auto-reopens mic
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <label className="inline-flex items-center gap-1 text-xs text-emerald-200 cursor-pointer bg-emerald-900/60 px-2 py-1 rounded border border-emerald-700">
              <input
                type="checkbox"
                checked={readAloud}
                onChange={(e) => setReadAloud(e.target.checked)}
                className="rounded text-emerald-500 focus:ring-0"
              />
              {readAloud ? <Volume2 className="w-3.5 h-3.5 text-emerald-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
              <span className="text-[11px]">Speech Output</span>
            </label>

            <button
              onClick={onSendNow}
              disabled={voiceStatus !== 'listening'}
              className="text-xs bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold px-3 py-1 rounded transition flex items-center gap-1"
            >
              <SendHorizontal className="w-3.5 h-3.5" />
              <span>Send Now ↵</span>
            </button>

            <button
              onClick={onBargeIn}
              className="text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1 rounded transition flex items-center gap-1"
              title="Interrupt AI speaking buffer"
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Interrupt (Barge-In)</span>
            </button>

            <button
              onClick={onCloseSession}
              className="text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-2.5 py-1 rounded border border-slate-700 flex items-center gap-1"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>End Voice</span>
            </button>
          </div>
        </div>

        {/* Live speech preview strip */}
        <div className="text-xs bg-emerald-900/70 border border-emerald-700/80 rounded-lg px-3.5 py-2 text-emerald-50 min-h-[36px] flex items-center justify-between gap-2">
          <p className="italic text-emerald-100/90 truncate">
            {previewTranscript ||
              'Speak freely at length — CivicHealth AI listens continuously and responds with care guidance and follow-up questions...'}
          </p>
          <span className="text-[10px] font-mono text-emerald-300/80 shrink-0 uppercase tracking-wider">
            Vernacular Loop
          </span>
        </div>
      </div>
    </div>
  );
};
