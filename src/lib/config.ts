const PLACEHOLDER_VALUES = [
  '',
  'https://your-project.supabase.co',
  'your-anon-key-here',
  'your-sarvam-key-here',
  'your-gemini-key-here',
];

function isRealKey(val: string | undefined): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && !PLACEHOLDER_VALUES.includes(trimmed);
}

export const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL?.trim() || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '',
  sarvamApiKey: import.meta.env.VITE_SARVAM_API_KEY?.trim() || '',
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY?.trim() || '',

  get isSupabaseConfigured(): boolean {
    return isRealKey(this.supabaseUrl) && isRealKey(this.supabaseAnonKey);
  },

  get isDemoMode(): boolean {
    return !this.isSupabaseConfigured;
  },

  get isSarvamConfigured(): boolean {
    return isRealKey(this.sarvamApiKey);
  },

  get isGeminiConfigured(): boolean {
    return isRealKey(this.geminiApiKey);
  },

  get isVoiceConfigured(): boolean {
    return this.isSarvamConfigured;
  },

  get missingKeys(): string[] {
    const missing: string[] = [];
    if (!this.isSupabaseConfigured) {
      missing.push('VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY');
    }
    if (!this.isSarvamConfigured) {
      missing.push('VITE_SARVAM_API_KEY');
    }
    if (!this.isGeminiConfigured) {
      missing.push('VITE_GEMINI_API_KEY');
    }
    return missing;
  },
};
