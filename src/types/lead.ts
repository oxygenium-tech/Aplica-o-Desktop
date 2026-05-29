export type LeadCategory =
  | 'novo'
  | 'quente'
  | 'morno'
  | 'frio'
  | 'cliente'
  | 'renovacao'
  | 'perdido';

export type LeadStatus = 'ativo' | 'inativo' | 'convertido';

export interface Lead {
  id: string;
  userId: string;
  nome: string;
  email?: string;
  telefone?: string;
  empresa?: string;
  cpfCnpj?: string;
  dataNascimento?: string;
  dataValidadeApolice?: string;
  numeroApolice?: string;
  tipoSeguro?: string;
  valorEstimado?: number;
  categoria: LeadCategory;
  status: LeadStatus;
  tags: string[];
  notas?: string;
  origemTexto?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExtractedLead {
  nome: string;
  email?: string;
  telefone?: string;
  empresa?: string;
  cpfCnpj?: string;
  dataNascimento?: string;
  dataValidadeApolice?: string;
  numeroApolice?: string;
  tipoSeguro?: string;
  valorEstimado?: number;
  categoria: LeadCategory;
  tags: string[];
  notas?: string;
}

export interface CategoryRule {
  id: string;
  nome: string;
  descricao: string;
  criterios: string;
  categoriaAlvo: LeadCategory;
}

export interface EmailTemplate {
  id: string;
  tipo: 'aniversario' | 'validade_apolice';
  assunto: string;
  corpo: string;
}

export interface AppSettings {
  openaiApiKey?: string;
  diasAntesValidade: number;
  horarioEnvio: string;
  emailAniversarioAtivo: boolean;
  emailValidadeAtivo: boolean;
  /** Conta Gmail para envio via SMTP (ex.: obraseguros2011@gmail.com) */
  smtpUser?: string;
  smtpPassword?: string;
  smtpFromName?: string;
  categoryRules: CategoryRule[];
  emailTemplates: EmailTemplate[];
}

export const CATEGORY_LABELS: Record<LeadCategory, string> = {
  novo: 'Novo',
  quente: 'Quente',
  morno: 'Morno',
  frio: 'Frio',
  cliente: 'Cliente',
  renovacao: 'Renovação',
  perdido: 'Perdido',
};

export const CATEGORY_COLORS: Record<LeadCategory, string> = {
  novo: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  quente: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  morno: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  frio: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  cliente: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  renovacao: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  perdido: 'bg-red-500/20 text-red-300 border-red-500/30',
};
