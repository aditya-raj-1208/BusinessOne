import { Mic, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

interface MicPermissionGateProps {
  onComplete: (granted: boolean) => void;
}

export function MicPermissionGate({ onComplete }: MicPermissionGateProps) {
  const [requesting, setRequesting] = useState(false);

  const handleAllowMic = async () => {
    setRequesting(true);
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const track of stream.getTracks()) {
          track.stop();
        }
        onComplete(true);
      } else {
        onComplete(false);
      }
    } catch {
      onComplete(false);
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-navy/15 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-navy text-white flex items-center justify-center shrink-0">
          <Mic className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold text-lg text-navy dark:text-amber-400">
            Mic Permission Chahiye
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Munimji se bolkar bill banane ke liye microphone allow karein
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
        <ShieldCheck className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
        <span>
          While hands-free mode is enabled, your microphone listens locally on-device for “Munim” or “Munimji”. After activation, your command is sent for transcription.
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={requesting}
          onClick={() => void handleAllowMic()}
          className="w-full min-h-[48px] rounded-xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 font-semibold px-4 py-3 disabled:opacity-60"
        >
          {requesting ? 'Checking Mic...' : '🎙️ Allow Microphone'}
        </button>
        <button
          type="button"
          onClick={() => onComplete(false)}
          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium px-4 py-3"
        >
          Skip — Type Se Use Karein
        </button>
      </div>
    </div>
  );
}
