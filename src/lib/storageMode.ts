import { isFirebaseConfigured } from '@/lib/firebase';

export type StorageMode = 'firebase' | 'local-server' | 'local-browser';

export function getStorageMode(): StorageMode {
  if (isFirebaseConfigured()) return 'firebase';
  if (import.meta.env.DEV) return 'local-server';
  return 'local-browser';
}

export function getStorageModeLabel(): string {
  const mode = getStorageMode();
  if (mode === 'firebase') return 'Nuvem (Firebase)';
  if (mode === 'local-server') return 'Servidor local (data/leads.json)';
  return 'Navegador (localStorage)';
}
