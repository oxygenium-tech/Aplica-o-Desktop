import nodemailer from 'nodemailer';

export interface SmtpEmailMessage {
  to: string;
  subject: string;
  body: string;
}

export interface SmtpSendPayload {
  smtpUser: string;
  smtpPassword: string;
  smtpFromName?: string;
  messages: SmtpEmailMessage[];
}

export interface SmtpSendResult {
  sent: number;
  errors: string[];
}

export async function sendSmtpEmails(payload: SmtpSendPayload): Promise<SmtpSendResult> {
  const { smtpUser, smtpPassword, smtpFromName, messages } = payload;

  if (!smtpUser?.trim() || !smtpPassword) {
    throw new Error('E-mail ou senha SMTP não configurados.');
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return { sent: 0, errors: [] };
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: smtpUser.trim(),
      pass: smtpPassword,
    },
  });

  await transporter.verify();

  const from = smtpFromName
    ? `"${smtpFromName.replace(/"/g, '')}" <${smtpUser.trim()}>`
    : smtpUser.trim();

  const errors: string[] = [];
  let sent = 0;

  for (const msg of messages) {
    if (!msg.to?.trim()) continue;
    try {
      await transporter.sendMail({
        from,
        to: msg.to.trim(),
        subject: msg.subject,
        text: msg.body,
      });
      sent++;
      await new Promise((r) => setTimeout(r, 400));
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : String(e);
      errors.push(`${msg.to}: ${errMsg}`);
    }
  }

  return { sent, errors };
}
