import { useState } from 'react';
import { Save, Send, Plus, Trash2, Mail } from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import {
  processScheduledEmails,
  getPendingEmails,
} from '@/services/schedulerService';
import { isSmtpConfigured, sendEmailsToLeadIds } from '@/services/emailService';
import { canSendViaSmtp } from '@/services/smtpBridge';
import { filterBirthdayLeadsToday } from '@/utils/birthday';
import type { CategoryRule, EmailTemplate } from '@/types/lead';
import { CATEGORY_LABELS, type LeadCategory } from '@/types/lead';

export default function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const leads = useAppStore((s) => s.leads);
  const gmailToken = useAppStore((s) => s.gmailToken);
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);

  const save = () => {
    setStatus('Configurações salvas.');
    setTimeout(() => setStatus(''), 3000);
  };

  const smtpReady = isSmtpConfigured(settings) && canSendViaSmtp();

  const handleSendNow = async () => {
    if (!gmailToken && !smtpReady) {
      setStatus('Configure SMTP abaixo ou faça login com Google (Gmail API).');
      return;
    }
    setSending(true);
    try {
      const result = await processScheduledEmails(leads, settings, gmailToken);
      if (result.sent > 0) {
        setStatus(`${result.sent} email(s) enviado(s).`);
      } else if (result.errors.length) {
        setStatus(result.errors.join('; '));
      } else {
        setStatus('Nenhum email pendente para enviar agora.');
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Erro ao enviar');
    } finally {
      setSending(false);
    }
  };

  const handleSendAllBirthdaysToday = async () => {
    const today = filterBirthdayLeadsToday(leads);
    if (today.length === 0) {
      setStatus('Nenhum aniversariante com e-mail hoje.');
      return;
    }
    if (!smtpReady) {
      setStatus('Configure SMTP e use o app Electron para enviar.');
      return;
    }
    if (!confirm(`Enviar aniversário para ${today.length} contato(s)?`)) return;
    setSending(true);
    try {
      const result = await sendEmailsToLeadIds(
        leads,
        settings,
        today.map((l) => l.id),
        { useBirthdayTemplate: true }
      );
      setStatus(
        `${result.sent} enviado(s)${result.errors.length ? ` · ${result.errors.join('; ')}` : ''}`
      );
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Erro ao enviar');
    } finally {
      setSending(false);
    }
  };

  const pending = getPendingEmails(leads, settings);

  const updateRule = (id: string, partial: Partial<CategoryRule>) => {
    updateSettings({
      categoryRules: settings.categoryRules.map((r) =>
        r.id === id ? { ...r, ...partial } : r
      ),
    });
  };

  const addRule = () => {
    const rule: CategoryRule = {
      id: crypto.randomUUID(),
      nome: 'Nova regra',
      descricao: '',
      criterios: '',
      categoriaAlvo: 'novo',
    };
    updateSettings({ categoryRules: [...settings.categoryRules, rule] });
  };

  const removeRule = (id: string) => {
    updateSettings({
      categoryRules: settings.categoryRules.filter((r) => r.id !== id),
    });
  };

  const updateTemplate = (id: string, partial: Partial<EmailTemplate>) => {
    updateSettings({
      emailTemplates: settings.emailTemplates.map((t) =>
        t.id === id ? { ...t, ...partial } : t
      ),
    });
  };

  return (
    <div className="p-8 pb-16">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Configurações</h1>
          <p className="mt-1 text-slate-400">IA, categorias, templates e automação de emails</p>
        </div>
        <button type="button" onClick={save} className="btn-primary">
          <Save className="h-4 w-4" />
          Salvar
        </button>
      </header>

      {status && (
        <div className="mb-6 rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-3 text-sm text-brand-200">
          {status}
        </div>
      )}

      <div className="space-y-8">
        <section className="glass-card p-6">
          <h2 className="font-display text-lg font-semibold">OpenRouter (IA — extração e automações)</h2>
          <p className="mt-1 text-sm text-slate-500">
            Chave OpenRouter (sk-or-v1-…). Também em VITE_OPENROUTER_API_KEY no .env. Modelo:{' '}
            {import.meta.env.VITE_OPENROUTER_MODEL || 'openai/gpt-4o-mini'}
          </p>
          <input
            type="password"
            className="input-field mt-4 max-w-lg"
            placeholder="sk-or-v1-..."
            value={settings.openaiApiKey ?? ''}
            onChange={(e) => updateSettings({ openaiApiKey: e.target.value })}
          />
        </section>

        <section className="glass-card p-6">
          <h2 className="font-display text-lg font-semibold">Conta de envio (SMTP Gmail)</h2>
          <p className="mt-1 text-sm text-slate-500">
            E-mails de aniversário são enviados por esta conta. Se o login falhar, crie uma{' '}
            <strong className="text-slate-400">senha de app</strong> no Google (2FA ativo).
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs text-slate-500">E-mail</label>
              <input
                type="email"
                className="input-field mt-1"
                value={settings.smtpUser ?? ''}
                onChange={(e) => updateSettings({ smtpUser: e.target.value })}
                placeholder="obraseguros2011@gmail.com"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">Senha</label>
              <input
                type="password"
                className="input-field mt-1"
                value={settings.smtpPassword ?? ''}
                onChange={(e) => updateSettings({ smtpPassword: e.target.value })}
                placeholder="Senha ou senha de app"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs text-slate-500">Nome do remetente</label>
              <input
                type="text"
                className="input-field mt-1"
                value={settings.smtpFromName ?? ''}
                onChange={(e) => updateSettings({ smtpFromName: e.target.value })}
                placeholder="Obra Seguros"
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Envio {smtpReady ? 'disponível (dev ou Electron)' : '— configure SMTP e use npm run dev'}
          </p>
        </section>

        <section className="glass-card p-6">
          <h2 className="font-display text-lg font-semibold">Automação de emails</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={settings.emailAniversarioAtivo}
                onChange={(e) =>
                  updateSettings({ emailAniversarioAtivo: e.target.checked })
                }
                className="rounded border-white/20"
              />
              Email no dia do aniversário
            </label>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={settings.emailValidadeAtivo}
                onChange={(e) =>
                  updateSettings({ emailValidadeAtivo: e.target.checked })
                }
                className="rounded border-white/20"
              />
              Email antes do vencimento da apólice
            </label>
            <div>
              <label className="text-xs text-slate-500">Dias antes do vencimento</label>
              <input
                type="number"
                min={1}
                max={90}
                className="input-field mt-1"
                value={settings.diasAntesValidade}
                onChange={(e) =>
                  updateSettings({ diasAntesValidade: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">Horário de envio automático</label>
              <input
                type="time"
                className="input-field mt-1"
                value={settings.horarioEnvio}
                onChange={(e) => updateSettings({ horarioEnvio: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSendNow}
              disabled={sending}
              className="btn-primary"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Enviando...' : 'Enviar pendentes agora'}
            </button>
            <button
              type="button"
              onClick={handleSendAllBirthdaysToday}
              disabled={sending || !smtpReady}
              className="btn-secondary"
            >
              <Send className="h-4 w-4" />
              Todos aniversariantes hoje
            </button>
            <span className="text-sm text-slate-500">
              {pending.length} pendente(s) · SMTP {smtpReady ? 'ok' : '—'} · Gmail{' '}
              {gmailToken ? 'conectado' : '—'}
            </span>
          </div>
        </section>

        <section className="glass-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Regras de categorização</h2>
            <button type="button" onClick={addRule} className="btn-secondary text-xs">
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            A IA usa estas regras ao extrair leads do texto
          </p>
          <div className="mt-4 space-y-4">
            {settings.categoryRules.map((rule) => (
              <div key={rule.id} className="rounded-xl border border-white/5 bg-surface-700/30 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    className="input-field"
                    value={rule.nome}
                    onChange={(e) => updateRule(rule.id, { nome: e.target.value })}
                    placeholder="Nome da regra"
                  />
                  <select
                    className="input-field"
                    value={rule.categoriaAlvo}
                    onChange={(e) =>
                      updateRule(rule.id, {
                        categoriaAlvo: e.target.value as LeadCategory,
                      })
                    }
                  >
                    {(Object.keys(CATEGORY_LABELS) as LeadCategory[]).map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  className="input-field mt-2"
                  value={rule.criterios}
                  onChange={(e) => updateRule(rule.id, { criterios: e.target.value })}
                  placeholder="Critérios (palavras-chave, contexto)"
                />
                <button
                  type="button"
                  onClick={() => removeRule(rule.id)}
                  className="mt-2 text-xs text-red-400 hover:text-red-300"
                >
                  <Trash2 className="inline h-3 w-3" /> Remover
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card p-6">
          <h2 className="font-display text-lg font-semibold">
            <Mail className="mr-2 inline h-5 w-5" />
            Templates de email
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Variáveis: {'{{nome}}'}, {'{{email}}'}, {'{{numeroApolice}}'}, {'{{tipoSeguro}}'}, {'{{dataValidade}}'}
          </p>
          {settings.emailTemplates.map((tpl) => (
            <div key={tpl.id} className="mt-4 rounded-xl border border-white/5 p-4">
              <p className="mb-2 text-xs font-medium uppercase text-brand-400">
                {tpl.tipo === 'aniversario' ? 'Aniversário' : 'Validade da apólice'}
              </p>
              <input
                className="input-field mb-2"
                value={tpl.assunto}
                onChange={(e) => updateTemplate(tpl.id, { assunto: e.target.value })}
                placeholder="Assunto"
              />
              <textarea
                className="input-field min-h-[120px]"
                value={tpl.corpo}
                onChange={(e) => updateTemplate(tpl.id, { corpo: e.target.value })}
              />
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
