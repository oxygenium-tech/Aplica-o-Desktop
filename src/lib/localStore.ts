import type { Lead, AppSettings, CategoryRule, EmailTemplate } from '@/types/lead';
import { getOpenRouterApiKey } from '@/lib/openRouter';

const LEADS_KEY = 'leadflow_leads';
const SETTINGS_KEY = 'leadflow_settings';

const defaultTemplates: EmailTemplate[] = [
  {
    id: 'tpl-aniversario',
    tipo: 'aniversario',
    assunto: 'Feliz aniversário, {{nome}}! 🎉',
    corpo: `Olá {{nome}},

A equipe Obra Seguros deseja um feliz aniversário! Que este novo ciclo traga saúde, prosperidade e tranquilidade.

Conte conosco para suas necessidades de seguros.

Abraços,
Equipe de Seguros`,
  },
  {
    id: 'tpl-validade',
    tipo: 'validade_apolice',
    assunto: 'Sua apólice vence em breve — {{nome}}',
    corpo: `Olá {{nome}},

Sua apólice {{numeroApolice}} ({{tipoSeguro}}) vence em {{dataValidade}}.

Entre em contato para renovar com as melhores condições e evitar interrupção da cobertura.

Atenciosamente,
Equipe de Seguros`,
  },
];

const defaultRules: CategoryRule[] = [
  {
    id: 'rule-quente',
    nome: 'Lead quente',
    descricao: 'Interesse imediato ou orçamento solicitado',
    criterios: 'menciona urgência, quer contratar, pediu proposta',
    categoriaAlvo: 'quente',
  },
  {
    id: 'rule-renovacao',
    nome: 'Renovação',
    descricao: 'Cliente com apólice próxima do vencimento',
    criterios: 'renovação, vencimento, apólice expirando',
    categoriaAlvo: 'renovacao',
  },
  {
    id: 'rule-cliente',
    nome: 'Cliente ativo',
    descricao: 'Já possui apólice ou contrato',
    criterios: 'cliente existente, apólice ativa, já segurado',
    categoriaAlvo: 'cliente',
  },
];

export const defaultSettings: AppSettings = {
  diasAntesValidade: 15,
  horarioEnvio: '09:00',
  emailAniversarioAtivo: true,
  emailValidadeAtivo: true,
  smtpUser: 'obraseguros2011@gmail.com',
  smtpPassword: 'Obr@seg26',
  smtpFromName: 'Obra Seguros',
  categoryRules: defaultRules,
  emailTemplates: defaultTemplates,
};

export function loadLeadsLocal(userId: string): Lead[] {
  try {
    const raw = localStorage.getItem(LEADS_KEY);
    const all: Lead[] = raw ? JSON.parse(raw) : [];
    return all.filter((l) => l.userId === userId);
  } catch {
    return [];
  }
}

export function saveLeadsLocal(leads: Lead[]): void {
  const raw = localStorage.getItem(LEADS_KEY);
  const all: Lead[] = raw ? JSON.parse(raw) : [];
  const otherUsers = all.filter((l) => leads[0] && l.userId !== leads[0].userId);
  const merged = [...otherUsers, ...leads];
  localStorage.setItem(LEADS_KEY, JSON.stringify(merged));
}

export function upsertLeadLocal(lead: Lead): void {
  const raw = localStorage.getItem(LEADS_KEY);
  const all: Lead[] = raw ? JSON.parse(raw) : [];
  const idx = all.findIndex((l) => l.id === lead.id);
  if (idx >= 0) all[idx] = lead;
  else all.push(lead);
  localStorage.setItem(LEADS_KEY, JSON.stringify(all));
}

export function deleteLeadLocal(id: string): void {
  const raw = localStorage.getItem(LEADS_KEY);
  const all: Lead[] = raw ? JSON.parse(raw) : [];
  localStorage.setItem(LEADS_KEY, JSON.stringify(all.filter((l) => l.id !== id)));
}

export function loadSettingsLocal(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const saved = raw ? JSON.parse(raw) : {};
    const merged = { ...defaultSettings, ...saved };
    const envKey = getOpenRouterApiKey();
    if (!merged.openaiApiKey && envKey) {
      merged.openaiApiKey = envKey;
    }
    return merged;
  } catch {
    const envKey = getOpenRouterApiKey();
    return envKey ? { ...defaultSettings, openaiApiKey: envKey } : defaultSettings;
  }
}

export function saveSettingsLocal(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
