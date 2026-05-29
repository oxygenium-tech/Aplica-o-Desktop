import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'path';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { sendSmtpEmails, type SmtpSendPayload } from './smtp.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow: BrowserWindow | null = null;

function resolvePreloadPath(): string {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = ['preload.js', 'preload.mjs', 'preload.cjs'];
  for (const name of candidates) {
    const full = path.join(dir, name);
    if (existsSync(full)) return full;
  }
  return path.join(dir, 'preload.js');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 700,
    title: 'LeadFlow',
    backgroundColor: '#0b1220',
    webPreferences: {
      preload: resolvePreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
    },
    autoHideMenuBar: true,
    show: false,
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    if (process.env.VITE_OPEN_DEVTOOLS === 'true') {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => mainWindow?.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('open-external', (_event, url: string) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    return shell.openExternal(url);
  }
});

ipcMain.handle('send-smtp-emails', async (_event, payload: SmtpSendPayload) => {
  try {
    return await sendSmtpEmails(payload);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(
      msg.includes('Invalid login') || msg.includes('535')
        ? 'Falha no login SMTP. Use uma senha de app do Google (conta com 2FA) em Configurações.'
        : `Erro SMTP: ${msg}`
    );
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
