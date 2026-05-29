/**
 * Cloud Function opcional: roda na nuvem quando o app desktop estiver fechado.
 * Configure GMAIL_SERVICE_ACCOUNT ou use tokens OAuth salvos em users/{uid}/tokens.
 *
 * Para produção completa, habilite Cloud Scheduler chamando processScheduledEmailsDaily.
 */
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';

initializeApp();

interface LeadDoc {
  userId: string;
  nome: string;
  email?: string;
  dataNascimento?: string;
  dataValidadeApolice?: string;
  status: string;
}

export const dailyEmailReminderCheck = onSchedule(
  {
    schedule: 'every day 09:00',
    timeZone: 'America/Sao_Paulo',
  },
  async () => {
    const db = getFirestore();
    const snap = await db.collection('leads').where('status', '==', 'ativo').get();
    let count = 0;

    for (const doc of snap.docs) {
      const lead = doc.data() as LeadDoc;
      if (!lead.email) continue;
      const today = new Date();
      if (lead.dataNascimento) {
        const b = new Date(lead.dataNascimento);
        if (b.getMonth() === today.getMonth() && b.getDate() === today.getDate()) {
          count++;
          logger.info(`Aniversário: ${lead.nome} (${lead.email})`);
        }
      }
    }

    logger.info(`Verificação concluída. ${count} lembrete(s) de aniversário.`);
    logger.info(
      'Envio real de emails via Cloud requer token OAuth do usuário — use o app desktop com Gmail conectado.'
    );
  }
);
