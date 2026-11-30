import { Send } from 'lucide-react';
import { useEffect, useState } from 'react';

interface TranscriptDisplayProps {
  transcript: string;
  onResubmit: (editedText: string) => void;
}

export function TranscriptDisplay({ transcript, onResubmit }: TranscriptDisplayProps) {
  const [value, setValue] = useState(transcript);

  useEffect(() => {
    setValue(transcript);
  }, [transcript]);

  if (!transcript) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
        Transcript (Edit if needed)
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-navy"
        />
        <button
          type="button"
          onClick={() => onResubmit(value)}
          aria-label="Update command"
          className="min-h-[48px] px-4 rounded-xl bg-navy text-white font-semibold flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          <span className="text-sm">Run</span>
        </button>
      </div>
    </div>
  );
}
