import { Mic, Square } from 'lucide-react';
import type { VoiceState } from '../types';

interface MicFABProps {
  voiceState: VoiceState;
  onPress: () => void;
}

export function MicFAB({ voiceState, onPress }: MicFABProps) {
  const isListening = voiceState === 'listening';

  return (
    <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center">
      <button
        type="button"
        onClick={onPress}
        aria-label={isListening ? 'Stop listening' : 'Speak to Munimji'}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-xl border-4 border-white transition-transform active:scale-95 ${
          isListening
            ? 'bg-red-600 text-white animate-pulse'
            : 'bg-navy text-white'
        }`}
      >
        {isListening ? (
          <Square className="w-6 h-6 fill-current" />
        ) : (
          <Mic className="w-7 h-7" />
        )}
      </button>
      <span className="text-[11px] font-bold text-navy bg-white/90 px-1.5 rounded mt-0.5 shadow-sm">
        {isListening ? 'Stop' : 'Munimji'}
      </span>
    </div>
  );
}
