import { parseISO } from 'date-fns';
import type { Lead } from '@/types/lead';

export function parseBirthDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  try {
    const d = parseISO(dateStr);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

export function isBirthdayToday(birthDate: Date): boolean {
  const today = new Date();
  return birthDate.getMonth() === today.getMonth() && birthDate.getDate() === today.getDate();
}

export function isLeadBirthdayToday(lead: Lead): boolean {
  const birth = parseBirthDate(lead.dataNascimento);
  return birth !== null && isBirthdayToday(birth);
}

export function leadCanReceiveEmail(lead: Lead): boolean {
  return Boolean(lead.email?.trim()) && lead.status === 'ativo';
}

export function filterBirthdayLeadsToday(leads: Lead[]): Lead[] {
  return leads.filter((l) => leadCanReceiveEmail(l) && isLeadBirthdayToday(l));
}
