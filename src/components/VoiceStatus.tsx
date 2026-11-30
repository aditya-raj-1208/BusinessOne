import { CheckCircle2, HelpCircle, Loader2, Mic } from 'lucide-react';
import type { VoiceState } from '../types';

interface VoiceStatusProps {
  state: VoiceState;
  audioLevel: number;
}

const STATE_CONFIG: Record<
  Exclude<VoiceState, 'idle'>,
  { label: string; bg: string; text: string }
> = {
  listening: {
    label: 'Sun raha hoon... 🎙️',
    bg: 'bg-red-50 border-red-200',
    text: 'text-red-700',
  },
  processing: {
    label: 'Samajh raha hoon... 🧠',
    bg: 'bg-amber-50 border-amber-300',
    text: 'text-amber-800',
  },
  clarifying: {
    label: 'Ek second... 🤔',
    bg: 'bg-blue-50 border-blue-200',
    text: 'text-navy',
  },
  confirming: {
    label: 'Check karo ✅',
    bg: 'bg-green-50 border-green-300',
    text: 'text-green-800',
  },
  speaking: {
    label: 'Munimji bol raha hai... 🔊',
    bg: 'bg-indigo-50 border-indigo-200',
    text: 'text-indigo-800',
  },
  saved: {
    label: 'Save ho gaya ✅',
    bg: 'bg-green-100 border-green-400',
    text: 'text-green-900',
  },
};

export function VoiceStatus({ state, audioLevel }: VoiceStatusProps) {
  if (state === 'idle') return null;

  const cfg = STATE_CONFIG[state];

  return (
    <div
      className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${cfg.bg} ${cfg.text}`}
    >
      <div className="flex items-center gap-2.5 font-semibold text-base">
        {state === 'listening' && <Mic className="w-5 h-5 animate-pulse shrink-0" />}
        {state === 'processing' && <Loader2 className="w-5 h-5 animate-spin shrink-0" />}
        {state === 'clarifying' && <HelpCircle className="w-5 h-5 shrink-0" />}
        {(state === 'confirming' || state === 'saved') && (
          <CheckCircle2 className="w-5 h-5 shrink-0" />
        )}
        <span>{cfg.label}</span>
      </div>

      {state === 'listening' && (
        <div className="flex items-center gap-1 h-6" aria-hidden="true">
          {[0.4, 0.8, 1.0, 0.7, 0.5].map((mult, idx) => {
            const height = Math.max(6, Math.round(6 + audioLevel * 18 * mult));
            return (
              <span
                key={idx}
                className="w-1.5 rounded-full bg-red-600 transition-all duration-75"
                style={{ height: `${height}px` }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
