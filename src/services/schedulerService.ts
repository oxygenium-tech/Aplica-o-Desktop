import { format, parseISO, addDays, isSameDay, differenceInCalendarDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Lead, AppSettings, EmailTemplate } from '@/types/lead';
import { sendEmailViaGmail, applyTemplate } from './gmailService';
import { parseBirthDate, isBirthdayToday } from '@/utils/birthday';
import { isSmtpConfigured, sendEmailsToLeadIds } from './emailService';
import { canSendViaSmtp } from './smtpBridge';

const SENT_LOG_KEY = 'leadflow_sent_log';

interface SentLog {
  [key: string]: string;
}

function getSentLog(): SentLog {
  try {
    return JSON.parse(localStorage.getItem(SENT_LOG_KEY) || '{}');
  } catch {
    return {};
  }
}

function markSent(key: string): void {
  const log = getSentLog();
  log[key] = new Date().toISOString().split('T')[0];
  localStorage.setItem(SENT_LOG_KEY, JSON.stringify(log));
}

function wasSentToday(key: string): boolean {
  const log = getSentLog();
  const today = new Date().toISOString().split('T')[0];
  return log[key] === today;
}

function getTemplate(settings: AppSettings, tipo: EmailTemplate['tipo']): EmailTemplate | undefined {
  return settings.emailTemplates.find((t) => t.tipo === tipo);
}

function parseDateSafe(dateStr?: string): Date | null {
  return parseBirthDate(dateStr);
}

function isPolicyExpiryReminder(
  expiryDate: Date,
  daysBefore: number
): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = addDays(today, daysBefore);
  return isSameDay(expiryDate, target);
}

export interface ScheduledEmailJob {
  leadId: string;
  leadNome: string;
  email: string;
  tipo: 'aniversario' | 'validade_apolice';
  motivo: string;
}

export function getPendingEmails(
  leads: Lead[],
  settings: AppSettings
): ScheduledEmailJob[] {
  const jobs: ScheduledEmailJob[] = [];

  for (const lead of leads) {
    if (!lead.email || lead.status !== 'ativo') continue;

    if (settings.emailAniversarioAtivo && lead.dataNascimento) {
      const birth = parseDateSafe(lead.dataNascimento);
      if (birth && isBirthdayToday(birth)) {
        const key = `birthday-${lead.id}-${format(new Date(), 'yyyy-MM-dd')}`;
        if (!wasSentToday(key)) {
          jobs.push({
            leadId: lead.id,
            leadNome: lead.nome,
            email: lead.email,
            tipo: 'aniversario',
            motivo: 'Aniversário hoje',
          });
        }
      }
    }

    if (settings.emailValidadeAtivo && lead.dataValidadeApolice) {
      const expiry = parseDateSafe(lead.dataValidadeApolice);
      if (
        expiry &&
        isPolicyExpiryReminder(expiry, settings.diasAntesValidade)
      ) {
        const key = `policy-${lead.id}-${format(new Date(), 'yyyy-MM-dd')}`;
        if (!wasSentToday(key)) {
          const dias = differenceInCalendarDays(expiry, new Date());
          jobs.push({
            leadId: lead.id,
            leadNome: lead.nome,
            email: lead.email,
            tipo: 'validade_apolice',
            motivo: `Apólice vence em ${dias} dias (${format(expiry, 'dd/MM/yyyy', { locale: ptBR })})`,
          });
        }
      }
    }
  }

  return jobs;
}

export async function processScheduledEmails(
  leads: Lead[],
  settings: AppSettings,
  accessToken: string | null
): Promise<{ sent: number; errors: string[] }> {
  const jobs = getPendingEmails(leads, settings);
  const errors: string[] = [];
  let sent = 0;

  const birthdayJobs = jobs.filter((j) => j.tipo === 'aniversario');
  const otherJobs = jobs.filter((j) => j.tipo !== 'aniversario');

  if (birthdayJobs.length > 0 && isSmtpConfigured(settings) && canSendViaSmtp()) {
    try {
      const result = await sendEmailsToLeadIds(
        leads,
        settings,
        birthdayJobs.map((j) => j.leadId),
        { useBirthdayTemplate: true }
      );
      sent += result.sent;
      errors.push(...result.errors);
      if (result.errors.length === 0 && result.sent > 0) {
        for (const job of birthdayJobs) {
          markSent(`birthday-${job.leadId}-${format(new Date(), 'yyyy-MM-dd')}`);
        }
      }
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  } else if (birthdayJobs.length > 0 && accessToken) {
    for (const job of birthdayJobs) {
      const lead = leads.find((l) => l.id === job.leadId);
      if (!lead) continue;
      const template = getTemplate(settings, job.tipo);
      if (!template) {
        errors.push(`Template não encontrado para ${job.tipo}`);
        continue;
      }
      const vars: Record<string, string | undefined> = {
        nome: lead.nome,
        email: lead.email,
        numeroApolice: lead.numeroApolice,
        tipoSeguro: lead.tipoSeguro,
        dataValidade: lead.dataValidadeApolice
          ? format(parseISO(lead.dataValidadeApolice), 'dd/MM/yyyy', { locale: ptBR })
          : undefined,
      };
      const subject = applyTemplate(template.assunto, vars);
      const body = applyTemplate(template.corpo, vars);
      try {
        await sendEmailViaGmail(accessToken, job.email, subject, body);
        markSent(`birthday-${lead.id}-${format(new Date(), 'yyyy-MM-dd')}`);
        sent++;
      } catch (e) {
        errors.push(`${lead.nome}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  } else if (birthdayJobs.length > 0) {
    errors.push('Configure SMTP em Configurações ou conecte o Gmail para enviar aniversários.');
  }

  for (const job of otherJobs) {
    if (!accessToken) {
      errors.push('Gmail não conectado — necessário para emails de validade de apólice.');
      continue;
    }
    const lead = leads.find((l) => l.id === job.leadId);
    if (!lead) continue;

    const template = getTemplate(settings, job.tipo);
    if (!template) {
      errors.push(`Template não encontrado para ${job.tipo}`);
      continue;
    }

    const vars: Record<string, string | undefined> = {
      nome: lead.nome,
      email: lead.email,
      numeroApolice: lead.numeroApolice,
      tipoSeguro: lead.tipoSeguro,
      dataValidade: lead.dataValidadeApolice
        ? format(parseISO(lead.dataValidadeApolice), 'dd/MM/yyyy', { locale: ptBR })
        : undefined,
    };

    const subject = applyTemplate(template.assunto, vars);
    const body = applyTemplate(template.corpo, vars);

    try {
      await sendEmailViaGmail(accessToken, job.email, subject, body);
      markSent(`policy-${lead.id}-${format(new Date(), 'yyyy-MM-dd')}`);
      sent++;
    } catch (e) {
      errors.push(`${lead.nome}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return { sent, errors };
}

let schedulerInterval: ReturnType<typeof setInterval> | null = null;

export function startEmailScheduler(
  getLeads: () => Lead[],
  getSettings: () => AppSettings,
  getToken: () => string | null
): void {
  stopEmailScheduler();

  const tick = async () => {
    const settings = getSettings();
    const [h, m] = settings.horarioEnvio.split(':').map(Number);
    const now = new Date();
    if (now.getHours() !== h || now.getMinutes() !== m) return;

    const token = getToken();
    const useSmtp = isSmtpConfigured(settings) && canSendViaSmtp();
    if (!token && !useSmtp) return;

    await processScheduledEmails(getLeads(), settings, token);
  };

  schedulerInterval = setInterval(tick, 60_000);
  tick();
}

export function stopEmailScheduler(): void {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
}
