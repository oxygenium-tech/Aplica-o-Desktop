import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),
  sendSmtpEmails: (payload: unknown) => ipcRenderer.invoke('send-smtp-emails', payload),
  isElectron: true,
});
