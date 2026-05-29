import { useState, useMemo, useCallback } from 'react';
import { Search, Filter, Send, CheckSquare, Square, Cake, Mail } from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { removeLead } from '@/services/leadService';
import { sendEmailsToLeadIds, isSmtpConfigured } from '@/services/emailService';
import { canSendViaSmtp } from '@/services/smtpBridge';
import ComposeEmailModal from '@/components/ComposeEmailModal';
import LeadCard from '@/components/LeadCard';
import { CATEGORY_LABELS, type LeadCategory } from '@/types/lead';
import {
  filterBirthdayLeadsToday,
  isLeadBirthdayToday,
  leadCanReceiveEmail,
} from '@/utils/birthday';

type LeadFilter = 'all' | 'aniversariantes_hoje' | 'com_email';

export default function LeadsPage() {
  const leads = useAppStore((s) => s.leads);
  const settings = useAppStore((s) => s.settings);
  const user = useAppStore((s) => s.user);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<LeadCategory | 'all'>('all');
  const [leadFilter, setLeadFilter] = useState<LeadFilter>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      const matchCat = category === 'all' || l.categoria === category;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        l.nome.toLowerCase().includes(q) ||
        l.email?.toLowerCase().includes(q) ||
        l.telefone?.includes(q) ||
        l.empresa?.toLowerCase().includes(q);
      const matchFilter =
        leadFilter === 'all' ||
        (leadFilter === 'com_email' && leadCanReceiveEmail(l)) ||
        (leadFilter === 'aniversariantes_hoje' && leadCanReceiveEmail(l) && isLeadBirthdayToday(l));
      return matchCat && matchSearch && matchFilter;
    });
  }, [leads, search, category, leadFilter]);

  const selectableFiltered = useMemo(
    () => filtered.filter((l) => leadCanReceiveEmail(l)),
    [filtered]
  );

  const birthdayToday = useMemo(() => filterBirthdayLeadsToday(leads), [leads]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAllVisible = () => {
    setSelectedIds(new Set(selectableFiltered.map((l) => l.id)));
  };

  const selectBirthdayToday = () => {
    setSelectedIds(new Set(birthdayToday.map((l) => l.id)));
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleDelete = async (id: string) => {
    if (!user || !confirm('Remover este lead?')) return;
    try {
      await removeLead(id, user.uid);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Erro ao remover');
    }
  };

  const validateSend = (): boolean => {
    if (selectedIds.size === 0) {
      setStatus('Selecione pelo menos um lead com e-mail.');
      return false;
    }
    if (!isSmtpConfigured(settings)) {
      setStatus('Configure e-mail e senha em Configurações → Conta de envio (SMTP).');
      return false;
    }
    if (!canSendViaSmtp()) {
      setStatus('Inicie o app com: npm run dev ou npm run electron:dev');
      return false;
    }
    return true;
  };

  const handleSendBirthday = async () => {
    if (!validateSend()) return;
    if (
      !confirm(
        `Enviar e-mail de aniversário para ${selectedIds.size} contato(s) usando ${settings.smtpUser}?`
      )
    ) {
      return;
    }

    setSending(true);
    setStatus('');
    try {
      const result = await sendEmailsToLeadIds(leads, settings, [...selectedIds], {
        useBirthdayTemplate: true,
      });
      const parts: string[] = [];
      if (result.sent > 0) parts.push(`${result.sent} enviado(s)`);
      if (result.skipped > 0) parts.push(`${result.skipped} ignorado(s)`);
      if (result.errors.length) parts.push(`Erros: ${result.errors.slice(0, 3).join('; ')}`);
      setStatus(parts.join(' · ') || 'Nenhum e-mail enviado.');
      if (result.sent > 0) clearSelection();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Erro ao enviar');
    } finally {
      setSending(false);
    }
  };

  const handleSendCustom = async (subject: string, body: string) => {
    if (!validateSend()) return;
    setSending(true);
    setStatus('');
    try {
      const result = await sendEmailsToLeadIds(leads, settings, [...selectedIds], {
        subject,
        body,
      });
      setComposeOpen(false);
      const parts: string[] = [];
      if (result.sent > 0) parts.push(`${result.sent} enviado(s)`);
      if (result.errors.length) parts.push(`Erros: ${result.errors.slice(0, 3).join('; ')}`);
      setStatus(parts.join(' · ') || 'Nenhum e-mail enviado.');
      if (result.sent > 0) clearSelection();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Erro ao enviar');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-bold">Leads</h1>
        <p className="mt-1 text-slate-400">
          {leads.length} contatos · {birthdayToday.length} aniversariante(s) hoje
        </p>
      </header>

      {status && (
        <div className="mb-4 rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-3 text-sm text-brand-200">
          {status}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/5 bg-surface-800/50 p-3">
        <button type="button" onClick={selectAllVisible} className="btn-secondary text-xs">
          <CheckSquare className="h-3.5 w-3.5" />
          Selecionar todos ({selectableFiltered.length})
        </button>
        <button type="button" onClick={selectBirthdayToday} className="btn-secondary text-xs">
          <Cake className="h-3.5 w-3.5" />
          Aniversariantes hoje ({birthdayToday.length})
        </button>
        <button type="button" onClick={clearSelection} className="btn-secondary text-xs">
          <Square className="h-3.5 w-3.5" />
          Limpar ({selectedIds.size})
        </button>
        <button
          type="button"
          onClick={() => validateSend() && setComposeOpen(true)}
          disabled={selectedIds.size === 0}
          className="btn-secondary text-xs"
        >
          <Mail className="h-3.5 w-3.5" />
          Mensagem personalizada
        </button>
        <button
          type="button"
          onClick={handleSendBirthday}
          disabled={sending || selectedIds.size === 0}
          className="btn-primary ml-auto text-xs"
        >
          <Send className="h-3.5 w-3.5" />
          {sending ? 'Enviando...' : `Aniversário (${selectedIds.size})`}
        </button>
      </div>

      <ComposeEmailModal
        open={composeOpen}
        recipientCount={selectedIds.size}
        onClose={() => setComposeOpen(false)}
        onSend={handleSendCustom}
        sending={sending}
      />

      <div className="mb-6 flex flex-wrap gap-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            placeholder="Buscar por nome, email, telefone..."
            className="input-field pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <select
            className="input-field appearance-none pl-10 pr-8"
            value={category}
            onChange={(e) => setCategory(e.target.value as LeadCategory | 'all')}
          >
            <option value="all">Todas categorias</option>
            {(Object.keys(CATEGORY_LABELS) as LeadCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        <select
          className="input-field"
          value={leadFilter}
          onChange={(e) => setLeadFilter(e.target.value as LeadFilter)}
        >
          <option value="all">Todos os leads</option>
          <option value="aniversariantes_hoje">Aniversariantes hoje</option>
          <option value="com_email">Com e-mail (ativos)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card py-16 text-center text-slate-500">
          Nenhum lead encontrado. Use &quot;Extrair com IA&quot; para adicionar.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              onDelete={handleDelete}
              selectable={leadCanReceiveEmail(lead)}
              selected={selectedIds.has(lead.id)}
              onToggleSelect={() => toggleSelect(lead.id)}
              isBirthdayToday={isLeadBirthdayToday(lead)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
