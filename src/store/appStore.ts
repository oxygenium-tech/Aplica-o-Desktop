import { create } from 'zustand';
import type { Lead, AppSettings } from '@/types/lead';
import type { User } from '@/lib/firebase';
import { loadSettingsLocal, saveSettingsLocal, defaultSettings } from '@/lib/localStore';

interface AppState {
  user: User | null;
  leads: Lead[];
  settings: AppSettings;
  loading: boolean;
  extracting: boolean;
  gmailToken: string | null;
  setUser: (user: User | null) => void;
  setLeads: (leads: Lead[]) => void;
  setSettings: (settings: AppSettings) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  setLoading: (v: boolean) => void;
  setExtracting: (v: boolean) => void;
  setGmailToken: (token: string | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  leads: [],
  settings: loadSettingsLocal(),
  loading: true,
  extracting: false,
  gmailToken: localStorage.getItem('gmail_access_token'),

  setUser: (user) => set({ user }),
  setLeads: (leads) => set({ leads }),
  setSettings: (settings) => {
    saveSettingsLocal(settings);
    set({ settings });
  },
  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    saveSettingsLocal(next);
    set({ settings: next });
  },
  setLoading: (loading) => set({ loading }),
  setExtracting: (extracting) => set({ extracting }),
  setGmailToken: (token) => {
    if (token) localStorage.setItem('gmail_access_token', token);
    else localStorage.removeItem('gmail_access_token');
    set({ gmailToken: token });
  },
}));

export function resetToDefaults(): void {
  useAppStore.getState().setSettings(defaultSettings);
}
