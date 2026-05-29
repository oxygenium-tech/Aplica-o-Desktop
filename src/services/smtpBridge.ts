import type { SmtpSendPayload, SmtpSendResult } from '@/types/electron';

let devApiAvailable: boolean | null = null;

export function isElectronRenderer(): boolean {
  return (
    typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().includes('electron')
  );
}

export async function checkDevSmtpApi(): Promise<boolean> {
  if (!import.meta.env.DEV) return false;
  if (devApiAvailable !== null) return devApiAvailable;
  try {
    const res = await fetch('/api/health');
    devApiAvailable = res.ok;
  } catch {
    devApiAvailable = false;
  }
  return devApiAvailable;
}

/** Verificação síncrona — em dev a API local do Vite envia e-mails. */
export function canSendViaSmtp(): boolean {
  if (typeof window.electronAPI?.sendSmtpEmails === 'function') return true;
  return import.meta.env.DEV;
}

export async function canSendEmails(): Promise<boolean> {
  if (canSendViaSmtp() && typeof window.electronAPI?.sendSmtpEmails === 'function') {
    return true;
  }
  if (import.meta.env.DEV) return checkDevSmtpApi();
  return false;
}

export async function sendSmtpEmails(payload: SmtpSendPayload): Promise<SmtpSendResult> {
  if (typeof window.electronAPI?.sendSmtpEmails === 'function') {
    return window.electronAPI.sendSmtpEmails(payload);
  }

  if (import.meta.env.DEV) {
    const res = await fetch('/api/smtp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Erro SMTP (${res.status})`);
    }
    return data as SmtpSendResult;
  }

  throw new Error(
    isElectronRenderer()
      ? 'Preload do Electron não carregou. Feche o app e execute: npm run electron:dev'
      : 'Execute npm run dev ou npm run electron:dev neste projeto para enviar e-mails.'
  );
}
