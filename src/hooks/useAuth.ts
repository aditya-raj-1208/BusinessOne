import { useCallback, useState } from 'react';
import { config } from '../lib/config';
import { dataLayer } from '../lib/data';
import type { LanguagePref, MemberRole } from '../types';

export const DEFAULT_SHOP_ID = '00000000-0000-0000-0000-000000000001';

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemoUser: boolean;
  userId: string;
  shopId: string;
  role: MemberRole;
  language: LanguagePref;
  micPermissionGranted: boolean;
}

const STORAGE_KEY = 'businessone_auth_prefs';

interface StoredPrefs {
  hasEntered?: boolean;
  language?: LanguagePref;
  micPermissionGranted?: boolean;
  shopName?: string;
}

function loadPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredPrefs) : {};
  } catch {
    return {};
  }
}

function savePrefs(prefs: StoredPrefs): void {
  try {
    const existing = loadPrefs();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...existing, ...prefs }));
  } catch {
    // Ignore storage errors
  }
}

export function useAuth() {
  const prefs = loadPrefs();
  const [state, setState] = useState<AuthState>({
    isAuthenticated: Boolean(prefs.hasEntered),
    isLoading: false,
    isDemoUser: config.isDemoMode,
    userId: 'shop-owner',
    shopId: DEFAULT_SHOP_ID,
    role: 'owner',
    language: prefs.language ?? 'hinglish',
    micPermissionGranted: Boolean(prefs.micPermissionGranted),
  });

  const enterApp = useCallback(async (language: LanguagePref = 'hinglish', shopName?: string) => {
    savePrefs({ hasEntered: true, language, shopName });
    if (shopName && shopName.trim()) {
      await dataLayer
        .updateShop(DEFAULT_SHOP_ID, { name: shopName.trim(), language_pref: language })
        .catch(() => undefined);
    }
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      isLoading: false,
      isDemoUser: config.isDemoMode,
      userId: 'shop-owner',
      shopId: DEFAULT_SHOP_ID,
      role: 'owner',
      language,
    }));
  }, []);

  const setLanguage = useCallback((language: LanguagePref) => {
    savePrefs({ language });
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setMicPermissionGranted = useCallback((granted: boolean) => {
    savePrefs({ micPermissionGranted: granted });
    setState((prev) => ({ ...prev, micPermissionGranted: granted }));
  }, []);

  const setRole = useCallback((role: MemberRole) => {
    setState((prev) => ({ ...prev, role }));
  }, []);

  const logout = useCallback(async () => {
    savePrefs({ hasEntered: false });
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
  }, []);

  return {
    ...state,
    enterApp,
    setLanguage,
    setMicPermissionGranted,
    setRole,
    logout,
  };
}
