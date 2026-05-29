/** @deprecated Use emailService — mantido para imports existentes */
export {
  isSmtpConfigured,
  buildBirthdayEmail as buildBirthdayEmailForLead,
  sendEmailsToLeadIds as sendBirthdayEmailsToLeadIds,
  type EmailSendResult as BirthdaySendResult,
} from './emailService';

export { canSendViaSmtp } from './smtpBridge';
