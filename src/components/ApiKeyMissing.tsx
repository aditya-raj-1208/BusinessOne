import { KeyRound } from 'lucide-react';
import { config } from '../lib/config';

export function ApiKeyMissing() {
  const missing = config.missingKeys;
  if (missing.length === 0) return null;

  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-slate-800">
      <div className="flex items-center gap-2 font-bold text-navy mb-2">
        <KeyRound className="w-5 h-5 text-amber-600 shrink-0" />
        <span>Demo Mode Active (Optional API Keys)</span>
      </div>
      <p className="text-sm text-slate-700 mb-2">
        App works fully in Demo Mode. To enable live cloud sync, voice STT/TTS, or Gemini NLU, add these keys to <code className="bg-amber-100 px-1 rounded">.env</code>:
      </p>
      <ul className="text-sm list-disc list-inside space-y-1 text-slate-700">
        {missing.map((key) => (
          <li key={key} className="font-mono text-xs">{key}</li>
        ))}
      </ul>
    </div>
  );
}
