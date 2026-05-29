import type { Plugin } from 'vite';
import fs from 'fs';
import path from 'path';
import { sendSmtpEmails, type SmtpSendPayload } from '../electron/smtp';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');

interface LeadsFile {
  leads: Array<Record<string, unknown> & { id: string; userId: string }>;
}

function readLeadsFile(): LeadsFile {
  if (!fs.existsSync(LEADS_FILE)) return { leads: [] };
  try {
    return JSON.parse(fs.readFileSync(LEADS_FILE, 'utf-8')) as LeadsFile;
  } catch {
    return { leads: [] };
  }
}

function writeLeadsFile(data: LeadsFile): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(LEADS_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function readBody(req: import('http').IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

/** API local em dev: SMTP + persistência de leads em data/leads.json */
export function leadflowApiPlugin(): Plugin {
  return {
    name: 'leadflow-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';

        if (url === '/api/health' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, smtp: true, leads: true }));
          return;
        }

        if (url === '/api/smtp/send' && req.method === 'POST') {
          try {
            const raw = await readBody(req);
            const payload = JSON.parse(raw) as SmtpSendPayload;
            const result = await sendSmtpEmails(payload);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result));
          } catch (e) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: e instanceof Error ? e.message : String(e),
              })
            );
          }
          return;
        }

        if (url === '/api/leads' && req.method === 'GET') {
          const params = new URL(req.url!, 'http://localhost').searchParams;
          const userId = params.get('userId') ?? '';
          const all = readLeadsFile().leads.filter((l) => l.userId === userId);
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ leads: all }));
          return;
        }

        if (url === '/api/leads/batch' && req.method === 'POST') {
          try {
            const raw = await readBody(req);
            const { leads } = JSON.parse(raw) as { leads: LeadsFile['leads'] };
            const file = readLeadsFile();
            for (const lead of leads) {
              const idx = file.leads.findIndex((l) => l.id === lead.id);
              if (idx >= 0) file.leads[idx] = lead;
              else file.leads.push(lead);
            }
            writeLeadsFile(file);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, count: leads.length }));
          } catch (e) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({ error: e instanceof Error ? e.message : String(e) })
            );
          }
          return;
        }

        if (url.startsWith('/api/leads/') && req.method === 'DELETE') {
          const id = url.replace('/api/leads/', '');
          const file = readLeadsFile();
          file.leads = file.leads.filter((l) => l.id !== id);
          writeLeadsFile(file);
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true }));
          return;
        }

        next();
      });
    },
  };
}
