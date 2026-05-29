import { Mail, Phone, Calendar, FileText, Trash2, Cake } from 'lucide-react';
import type { Lead } from '@/types/lead';
import CategoryBadge from './CategoryBadge';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Props {
  lead: Lead;
  onDelete?: (id: string) => void;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  isBirthdayToday?: boolean;
}

export default function LeadCard({
  lead,
  onDelete,
  selectable,
  selected,
  onToggleSelect,
  isBirthdayToday,
}: Props) {
  const formatDate = (d?: string) => {
    if (!d) return null;
    try {
      return format(parseISO(d), 'dd/MM/yyyy', { locale: ptBR });
    } catch {
      return d;
    }
  };

  return (
    <article
      className={`glass-card p-5 transition hover:border-brand-500/20 ${
        selected ? 'ring-2 ring-brand-500/50' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {selectable && onToggleSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={onToggleSelect}
              className="mt-1 h-4 w-4 shrink-0 rounded border-white/20"
              aria-label={`Selecionar ${lead.nome}`}
            />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display font-semibold text-slate-100">{lead.nome}</h3>
              {isBirthdayToday && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                  <Cake className="h-3 w-3" />
                  Aniversário hoje
                </span>
              )}
            </div>
            {lead.empresa && <p className="text-sm text-slate-500">{lead.empresa}</p>}
          </div>
        </div>
        <CategoryBadge category={lead.categoria} />
      </div>

      <div className="mt-4 grid gap-2 text-sm text-slate-400">
        {lead.email && (
          <span className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0" />
            {lead.email}
          </span>
        )}
        {lead.telefone && (
          <span className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0" />
            {lead.telefone}
          </span>
        )}
        {lead.dataNascimento && (
          <span className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            Nasc.: {formatDate(lead.dataNascimento)}
          </span>
        )}
        {lead.dataValidadeApolice && (
          <span className="flex items-center gap-2">
            <FileText className="h-3.5 w-3.5 shrink-0" />
            Apólice até: {formatDate(lead.dataValidadeApolice)}
            {lead.numeroApolice && ` (${lead.numeroApolice})`}
          </span>
        )}
      </div>

      {lead.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {lead.tags.map((t) => (
            <span key={t} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-slate-400">
              {t}
            </span>
          ))}
        </div>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(lead.id)}
          className="mt-4 flex items-center gap-1 text-xs text-red-400/80 hover:text-red-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Remover
        </button>
      )}
    </article>
  );
}
