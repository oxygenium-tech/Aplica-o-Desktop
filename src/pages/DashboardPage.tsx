import { useMemo, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Flame,
  Calendar,
  FileWarning,
  ArrowRight,
  Send,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { CATEGORY_LABELS, type LeadCategory } from '@/types/lead';
import { getPendingEmails } from '@/services/schedulerService';

export default function DashboardPage() {
  const leads = useAppStore((s) => s.leads);
  const settings = useAppStore((s) => s.settings);
  const gmailToken = useAppStore((s) => s.gmailToken);

  const stats = useMemo(() => {
    const byCategory = leads.reduce(
      (acc, l) => {
        acc[l.categoria] = (acc[l.categoria] || 0) + 1;
        return acc;
      },
      {} as Record<LeadCategory, number>
    );
    const withEmail = leads.filter((l) => l.email).length;
    const withBirthday = leads.filter((l) => l.dataNascimento).length;
    const withPolicy = leads.filter((l) => l.dataValidadeApolice).length;
    return { total: leads.length, byCategory, withEmail, withBirthday, withPolicy };
  }, [leads]);

  const pending = useMemo(
    () => getPendingEmails(leads, settings),
    [leads, settings]
  );

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-bold">Dashboard</h1>
        <p className="mt-1 text-slate-400">Visão geral dos seus leads e automações</p>
      </header>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total de leads" value={stats.total} color="brand" />
        <StatCard icon={Flame} label="Leads quentes" value={stats.byCategory.quente ?? 0} color="orange" />
        <StatCard icon={Calendar} label="Com aniversário" value={stats.withBirthday} color="emerald" />
        <StatCard icon={FileWarning} label="Com apólice" value={stats.withPolicy} color="purple" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-card p-6">
          <h2 className="font-display text-lg font-semibold">Por categoria</h2>
          <div className="mt-4 space-y-2">
            {(Object.keys(CATEGORY_LABELS) as LeadCategory[]).map((cat) => (
              <div key={cat} className="flex items-center justify-between text-sm">
                <span className="text-slate-400">{CATEGORY_LABELS[cat]}</span>
                <span className="font-medium">{stats.byCategory[cat] ?? 0}</span>
              </div>
            ))}
          </div>
          <Link to="/leads" className="mt-4 inline-flex items-center gap-1 text-sm text-brand-400 hover:text-brand-300">
            Ver todos <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className="glass-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Emails pendentes hoje</h2>
            <Send className="h-5 w-5 text-brand-400" />
          </div>
          {!gmailToken && (
            <p className="mt-3 text-sm text-amber-400/90">
              Conecte o Gmail (login Google) para enviar emails automaticamente.
            </p>
          )}
          {pending.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Nenhum email agendado para hoje.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {pending.map((j) => (
                <li
                  key={`${j.leadId}-${j.tipo}`}
                  className="rounded-lg bg-surface-700/50 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-slate-200">{j.leadNome}</span>
                  <span className="block text-xs text-slate-500">{j.motivo}</span>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/configuracoes"
            className="mt-4 inline-flex items-center gap-1 text-sm text-brand-400 hover:text-brand-300"
          >
            Configurar automações <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>

      <Link
        to="/extrair"
        className="glass-card mt-6 flex items-center justify-between p-6 transition hover:border-brand-500/30"
      >
        <div>
          <h3 className="font-display font-semibold">Extrair novos leads com IA</h3>
          <p className="text-sm text-slate-400">
            Cole emails, WhatsApp ou planilhas — a IA extrai e categoriza automaticamente
          </p>
        </div>
        <ArrowRight className="h-6 w-6 text-brand-400" />
      </Link>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number;
  color: string;
}) {
  const colors: Record<string, string> = {
    brand: 'from-brand-500/20 to-brand-600/5 text-brand-300',
    orange: 'from-orange-500/20 to-orange-600/5 text-orange-300',
    emerald: 'from-emerald-500/20 to-emerald-600/5 text-emerald-300',
    purple: 'from-purple-500/20 to-purple-600/5 text-purple-300',
  };
  return (
    <div className={`glass-card bg-gradient-to-br p-5 ${colors[color]}`}>
      <Icon className="mb-2 h-5 w-5 opacity-80" />
      <p className="text-2xl font-bold text-slate-100">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
