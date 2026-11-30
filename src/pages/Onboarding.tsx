import { Store } from 'lucide-react';
import { useState } from 'react';
import { ApiKeyMissing } from '../components/ApiKeyMissing';
import { MicPermissionGate } from '../components/MicPermissionGate';
import { config } from '../lib/config';
import type { LanguagePref } from '../types';

interface OnboardingProps {
  language: LanguagePref;
  onSelectLanguage: (lang: LanguagePref) => void;
  onEnterApp: (lang: LanguagePref, shopName: string) => Promise<void>;
  onMicPermission: (granted: boolean) => void;
}

const LANGUAGES: Array<{ id: LanguagePref; label: string; sub: string }> = [
  { id: 'hinglish', label: 'Hinglish', sub: 'Hindi + English mix' },
  { id: 'hindi', label: 'हिन्दी (Hindi)', sub: 'Shuddh Hindi' },
  { id: 'english', label: 'English', sub: 'Simple English' },
];

export default function Onboarding({
  language,
  onSelectLanguage,
  onEnterApp,
  onMicPermission,
}: OnboardingProps) {
  const [step, setStep] = useState<'setup' | 'mic'>('setup');
  const [shopName, setShopName] = useState('Gupta Hardware & Electricals');

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-4 py-8">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-navy text-white mx-auto flex items-center justify-center shadow-md">
            <Store className="w-9 h-9 text-amber-400" />
          </div>
          <h1 className="text-heading text-navy dark:text-amber-400">BusinessOne</h1>
          <p className="text-base text-slate-600 dark:text-slate-400">
            Aapka Voice-First Munimji Assistant
          </p>
        </div>

        {step === 'setup' ? (
          <div className="space-y-5">
            {/* Language selection */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-navy dark:text-slate-200">
                1. Bhasha Chunein (Language)
              </label>
              <div className="grid grid-cols-1 gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => onSelectLanguage(lang.id)}
                    className={`min-h-[48px] rounded-xl border-2 px-4 py-3 text-left flex items-center justify-between ${
                      language === lang.id
                        ? 'border-navy dark:border-amber-400 bg-navy/5 dark:bg-amber-400/10 font-bold text-navy dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{lang.label}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{lang.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Shop name */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-navy dark:text-slate-200">
                2. Dukaan Ka Naam (Shop Name)
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-base"
                placeholder="Apni dukaan ka naam likhein"
              />
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setStep('mic')}
                className="w-full min-h-[56px] rounded-2xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-lg px-6 py-4 shadow-md"
              >
                {config.isDemoMode ? '🏪 Enter Demo Mode' : '🚀 Start BusinessOne'}
              </button>
              <ApiKeyMissing />
            </div>
          </div>
        ) : (
          <MicPermissionGate
            onComplete={(granted) => {
              onMicPermission(granted);
              void onEnterApp(language, shopName);
            }}
          />
        )}
      </div>
    </div>
  );
}
