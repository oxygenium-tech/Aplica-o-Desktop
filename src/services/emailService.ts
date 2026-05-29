import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Lead, AppSettings } from '@/types/lead';
import type { SmtpSendResult } from '@/types/electron';
import { applyTemplate } from './gmailService';
import { sendSmtpEmails } from './smtpBridge';
import { leadCanReceiveEmail } from '@/utils/birthday';

export interface EmailSendResult extends SmtpSendResult {
  skipped: number;
}

export function isSmtpConfigured(settings: AppSettings): boolean {
  return Boolean(settings.smtpUser?.trim() && settings.smtpPassword?.trim());
}

function templateVars(lead: Lead): Record<string, string | undefined> {
  return {
    nome: lead.nome,
    email: lead.email,
    numeroApolice: lead.numeroApolice,
    tipoSeguro: lead.tipoSeguro,
    dataValidade: lead.dataValidadeApolice
      ? format(parseISO(lead.dataValidadeApolice), 'dd/MM/yyyy', { locale: ptBR })
      : undefined,
  };
}

export function buildBirthdayEmail(
  lead: Lead,
  settings: AppSettings
): { subject: string; body: string } | null {
  const template = settings.emailTemplates.find((t) => t.tipo === 'aniversario');
  if (!template || !lead.email) return null;
  const vars = templateVars(lead);
  return {
    subject: applyTemplate(template.assunto, vars),
    body: applyTemplate(template.corpo, vars),
  };
}

export async function sendEmailsToLeadIds(
  leads: Lead[],
  settings: AppSettings,
  leadIds: string[],
  options: {
    subject?: string;
    body?: string;
    useBirthdayTemplate?: boolean;
  }
): Promise<EmailSendResult> {
  if (!isSmtpConfigured(settings)) {
    throw new Error('Configure e-mail e senha SMTP em Configurações.');
  }

  const messages: { to: string; subject: string; body: string }[] = [];
  let skipped = 0;

  for (const id of leadIds) {
    const lead = leads.find((l) => l.id === id);
    if (!lead || !leadCanReceiveEmail(lead)) {
      skipped++;
      continue;
    }

    let subject = options.subject?.trim() ?? '';
    let body = options.body?.trim() ?? '';

    if (options.useBirthdayTemplate) {
      const built = buildBirthdayEmail(lead, settings);
      if (!built) {
        skipped++;
        continue;
      }
      subject = built.subject;
      body = built.body;
    } else {
      const vars = templateVars(lead);
      subject = applyTemplate(subject || 'Mensagem para {{nome}}', vars);
      body = applyTemplate(body || 'Olá {{nome}},', vars);
    }

    if (!subject || !body) {
      skipped++;
      continue;
    }

    messages.push({ to: lead.email!.trim(), subject, body });
  }

  if (messages.length === 0) {
    return { sent: 0, errors: [], skipped };
  }

  const result = await sendSmtpEmails({
    smtpUser: settings.smtpUser!.trim(),
    smtpPassword: settings.smtpPassword!,
    smtpFromName: settings.smtpFromName,
    messages,
  });

  return { ...result, skipped };
}
