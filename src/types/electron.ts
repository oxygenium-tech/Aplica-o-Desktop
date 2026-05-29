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
