import { Mic, RotateCcw, Send, Sparkles, Zap } from 'lucide-react';
import { useState } from 'react';
import { DraftCard } from '../components/DraftCard';
import { TranscriptDisplay } from '../components/TranscriptDisplay';
import { VoiceStatus } from '../components/VoiceStatus';
import type { WakeMode } from '../hooks/useWakeWord';
import type { WakeSampleLabel } from '../lib/wakeword-tfjs';
import type { MunimjiMessage, SaleDraft, VoiceState } from '../types';

interface MunimjiProps {
  messages: MunimjiMessage[];
  voiceState: VoiceState;
  audioLevel: number;
  transcript: string;
  voiceError: string | null;
  activeDraft: SaleDraft | null;
  shopName: string;
  rushHourMode: boolean;
  onToggleRushHour: () => void;
  wakeWordEnabled: boolean;
  wakeMode: WakeMode;
  modelTrained: boolean;
  isTraining: boolean;
  isCollecting: boolean;
  sampleCounts: { munimji: number; other: number; noise: number };
  isListeningForWake: boolean;
  wakeLastHeard?: string;
  wakeError?: string | null;
  wakeTrainStatus?: string | null;
  onToggleWakeWord: () => void;
  onRecordWakeSample: (label: WakeSampleLabel) => Promise<void>;
  onTrainWakeModel: () => Promise<void>;
  onResetWakeModel: () => Promise<void>;
  onSubmitCommand: (text: string) => Promise<void>;
  onToggleMic: () => Promise<void>;
  onUpdateDraft: (updated: SaleDraft) => void;
  onConfirmDraft: () => Promise<void>;
  onCancelDraft: () => void;
}

const DEMO_SCENARIOS = [
  'Varma ko 3 box 10mm bolts aur 2 switches 1000 diye baaki khata',
  'Payment 700 tha',
  'Switch kitne bache',
  'Meena ke liye do paint tins pickup 6 pm',
  'Aaj ka hisaab batao',
];

export default function Munimji({
  messages,
  voiceState,
  audioLevel,
  transcript,
  voiceError,
  activeDraft,
  shopName,
  rushHourMode,
  onToggleRushHour,
  wakeWordEnabled,
  wakeMode,
  modelTrained,
  isTraining,
  isCollecting,
  sampleCounts,
  isListeningForWake,
  wakeLastHeard,
  wakeError,
  wakeTrainStatus,
  onToggleWakeWord,
  onRecordWakeSample,
  onTrainWakeModel,
  onResetWakeModel,
  onSubmitCommand,
  onToggleMic,
  onUpdateDraft,
  onConfirmDraft,
  onCancelDraft,
}: MunimjiProps) {
  const [inputText, setInputText] = useState('');

  const handleSend = async () => {
    if (!inputText.trim()) return;
    const cmd = inputText;
    setInputText('');
    await onSubmitCommand(cmd);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-heading text-navy dark:text-amber-400">Munimji Assistant</h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Bolkar ya type karke bill, stock, hisaab banayein
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleRushHour}
            title="Rush Hour: Auto-save without confirmation"
            className={`min-h-[48px] px-2.5 rounded-xl font-bold text-xs border flex items-center gap-1 ${
              rushHourMode
                ? 'bg-amber-400 text-navy-dark border-amber-500'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{rushHourMode ? 'Rush ON' : 'Rush'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleWakeWord}
            className={`min-h-[48px] px-3 rounded-xl font-bold text-xs border ${
              wakeWordEnabled
                ? 'bg-green-600 text-white border-green-600'
                : 'bg-slate-100 dark:bg-slate-800 text-navy dark:text-slate-200 border-slate-300 dark:border-slate-700'
            }`}
          >
            {wakeWordEnabled ? '👂 Wake ON' : '👂 Wake OFF'}
          </button>
          <button
            type="button"
            onClick={() => void onToggleMic()}
            className={`min-h-[48px] px-3.5 rounded-xl font-bold flex items-center gap-1.5 ${
              voiceState === 'listening'
                ? 'bg-red-600 text-white'
                : 'bg-navy text-white'
            }`}
          >
            <Mic className="w-5 h-5" />
            <span>{voiceState === 'listening' ? 'Stop' : 'Speak'}</span>
          </button>
        </div>
      </div>

      {/* Voice State Banner */}
      <VoiceStatus state={voiceState} audioLevel={audioLevel} />

      {/* Hands-Free On-Device Wake Word Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-navy dark:text-slate-100">
              {isListeningForWake
                ? wakeMode === 'tfjs-local'
                  ? '👂 Listening On-Device for "Munimji"... (100% Local)'
                  : '👂 Listening for "Munimji"...'
                : wakeWordEnabled
                ? '⏸️ Wake-word paused'
                : 'Hands-Free Wake Word ("Munimji")'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Only sends audio to Sarvam after “Munim” / “Munimji” activates it
            </p>
            {wakeError && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{wakeError}</p>
            )}
            {wakeWordEnabled && wakeLastHeard && wakeMode === 'browser-speech' && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                Heard: “{wakeLastHeard}”
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {modelTrained && (
              <button
                type="button"
                onClick={() => void onResetWakeModel()}
                aria-label="Retrain wake model"
                className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleWakeWord}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-bold ${
                wakeWordEnabled
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {wakeWordEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* 10-second On-Device TFJS Trainer (works in ALL browsers incl. Firefox) */}
        {!modelTrained && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold text-navy dark:text-amber-300">
              Train 100% On-Device “Munimji” Model (works in Firefox/Chrome, saved locally):
            </p>
            {wakeTrainStatus && (
              <p className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 rounded-lg">
                {wakeTrainStatus}
              </p>
            )}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={isCollecting || isTraining}
                onClick={() => void onRecordWakeSample('munimji')}
                className="min-h-[44px] rounded-lg border border-navy dark:border-amber-400 text-navy dark:text-amber-300 text-[11px] font-bold px-1.5 py-1.5 disabled:opacity-50"
              >
                🎙️ Munimji ({sampleCounts.munimji}/4)
              </button>
              <button
                type="button"
                disabled={isCollecting || isTraining}
                onClick={() => void onRecordWakeSample('other_speech')}
                className="min-h-[44px] rounded-lg border border-slate-400 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-[11px] font-bold px-1.5 py-1.5 disabled:opacity-50"
              >
                🗣️ Other ({sampleCounts.other}/3)
              </button>
              <button
                type="button"
                disabled={isCollecting || isTraining}
                onClick={() => void onRecordWakeSample('_background_noise_')}
                className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold px-1.5 py-1.5 disabled:opacity-50"
              >
                🔇 Noise ({sampleCounts.noise}/2)
              </button>
            </div>
            {sampleCounts.munimji >= 3 && sampleCounts.other >= 2 && sampleCounts.noise >= 2 && (
              <button
                type="button"
                disabled={isTraining}
                onClick={() => void onTrainWakeModel()}
                className="w-full min-h-[44px] rounded-lg bg-navy dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold px-3 py-2 disabled:opacity-60"
              >
                {isTraining ? 'Training Local Model...' : '⚡ Activate On-Device Wake Word'}
              </button>
            )}
          </div>
        )}
      </div>

      {voiceError && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          {voiceError}
        </div>
      )}

      {/* Editable Transcript */}
      <TranscriptDisplay
        transcript={transcript}
        onResubmit={(edited) => void onSubmitCommand(edited)}
      />

      {/* Quick Demo Chips */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Try Demo Commands</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {DEMO_SCENARIOS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => void onSubmitCommand(cmd)}
              className="shrink-0 min-h-[48px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-medium text-navy text-left max-w-[230px]"
            >
              “{cmd}”
            </button>
          ))}
        </div>
      </div>

      {/* Active Draft */}
      {activeDraft && (
        <DraftCard
          draft={activeDraft}
          shopName={shopName}
          onUpdate={onUpdateDraft}
          onConfirm={onConfirmDraft}
          onCancel={onCancelDraft}
        />
      )}

      {/* Chat History */}
      <div className="space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-base whitespace-pre-line ${
                msg.sender === 'user'
                  ? 'bg-navy text-white rounded-br-sm'
                  : 'bg-slate-100 text-slate-900 border border-slate-200 rounded-bl-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
      </div>

      {/* Text Fallback Input */}
      <div className="flex gap-2 pt-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleSend();
          }}
          placeholder="Type your command in Hindi or English"
          className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-navy"
        />
        <button
          type="button"
          onClick={() => void handleSend()}
          aria-label="Send command"
          className="min-h-[48px] min-w-[48px] rounded-xl bg-navy text-white flex items-center justify-center px-4"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
