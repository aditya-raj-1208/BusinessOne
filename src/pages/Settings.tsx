import { Database, LogOut, Moon, Shield, Sun, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { ApiKeyMissing } from '../components/ApiKeyMissing';
import { config } from '../lib/config';
import { dataLayer } from '../lib/data';
import { getSupabaseClient } from '../lib/supabase';
import type { LanguagePref, MemberRole, Shop } from '../types';

interface SettingsProps {
  shop: Shop | null;
  language: LanguagePref;
  role: MemberRole;
  isDark: boolean;
  onToggleTheme: () => void;
  onChangeLanguage: (lang: LanguagePref) => void;
  onChangeRole: (role: MemberRole) => void;
  onRefreshData: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export default function Settings({
  shop,
  language,
  role,
  isDark,
  onToggleTheme,
  onChangeLanguage,
  onChangeRole,
  onRefreshData,
  onLogout,
}: SettingsProps) {
  const [sbStatus, setSbStatus] = useState<string | null>(null);
  const [checkingSb, setCheckingSb] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      const msg = await dataLayer.seedSampleData(shop?.id ?? '00000000-0000-0000-0000-000000000001');
      setSbStatus(msg);
      await onRefreshData();
    } catch (err) {
      setSbStatus(err instanceof Error ? err.message : 'Seed failed');
    } finally {
      setSeeding(false);
    }
  };

  const checkSupabase = async () => {
    setCheckingSb(true);
    setSbStatus(null);
    try {
      if (config.isDemoMode) {
        setSbStatus('Demo Mode active (VITE_SUPABASE_URL / ANON_KEY missing)');
        return;
      }
      const sb = getSupabaseClient();
      if (!sb) {
        setSbStatus('Supabase client not initialized');
        return;
      }
      const { data, error } = await sb.from('products').select('id').limit(5);
      if (error) {
        setSbStatus(`Supabase Error: ${error.message} (Run 001_initial.sql in SQL Editor)`);
      } else {
        setSbStatus(`✅ Connected! ${data?.length ?? 0} products found in Supabase.`);
      }
    } catch (err) {
      setSbStatus(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setCheckingSb(false);
    }
  };
  return (
    <div className="space-y-5">
      <h1 className="text-heading text-navy dark:text-amber-400">Settings</h1>

      {/* Profile */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
        <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Shop Profile</p>
        <p className="text-lg font-bold text-navy dark:text-slate-100">
          {shop?.name ?? 'BusinessOne Shop'}
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Phone: {shop?.phone ?? '—'}
        </p>
      </div>

      {/* Dark Mode Toggle */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5 font-bold text-navy dark:text-slate-100">
          {isDark ? <Moon className="w-5 h-5 text-amber-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
          <span>Dark Mode</span>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className={`min-h-[48px] px-4 rounded-xl font-bold ${
            isDark
              ? 'bg-amber-400 text-navy-dark'
              : 'bg-navy text-white'
          }`}
        >
          {isDark ? 'On (Dark)' : 'Off (Light)'}
        </button>
      </div>

      {/* Role Display / Switcher */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center gap-2 font-bold text-navy dark:text-slate-100">
          <Shield className="w-5 h-5" />
          <span>Role: {role === 'owner' ? 'Owner (Full Access)' : 'Staff (Cost Price Hidden)'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeRole('owner')}
            className={`min-h-[48px] rounded-xl border-2 font-semibold flex items-center justify-center gap-1.5 ${
              role === 'owner'
                ? 'border-navy dark:border-amber-400 bg-navy/5 dark:bg-amber-400/10 text-navy dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Owner</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeRole('staff')}
            className={`min-h-[48px] rounded-xl border-2 font-semibold flex items-center justify-center gap-1.5 ${
              role === 'staff'
                ? 'border-navy dark:border-amber-400 bg-navy/5 dark:bg-amber-400/10 text-navy dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <span>Staff</span>
          </button>
        </div>
      </div>

      {/* Language */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
        <p className="font-bold text-navy dark:text-slate-100">Language Preference</p>
        <div className="grid grid-cols-3 gap-2">
          {(['hinglish', 'hindi', 'english'] as LanguagePref[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onChangeLanguage(lang)}
              className={`min-h-[48px] rounded-xl border-2 capitalize font-semibold ${
                language === lang
                  ? 'border-navy dark:border-amber-400 bg-navy dark:bg-amber-400 text-white dark:text-slate-950'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      <ApiKeyMissing />

      {/* Supabase Connection Check */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-navy dark:text-slate-100">
            <Database className="w-5 h-5" />
            <span>Database Status</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={checkingSb}
              onClick={() => void checkSupabase()}
              className="min-h-[40px] px-3 rounded-xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold"
            >
              {checkingSb ? 'Checking...' : 'Test Supabase'}
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedData()}
              className="min-h-[40px] px-3 rounded-xl border border-navy dark:border-amber-400 text-navy dark:text-amber-300 text-xs font-bold"
            >
              {seeding ? 'Seeding...' : 'Seed 3-Day Data'}
            </button>
          </div>
        </div>
        {sbStatus && (
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 break-words">
            {sbStatus}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => void onLogout()}
        className="w-full min-h-[48px] rounded-xl border-2 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 font-bold flex items-center justify-center gap-2"
      >
        <LogOut className="w-5 h-5" />
        <span>Reset / Return to Onboarding</span>
      </button>
    </div>
  );
}
