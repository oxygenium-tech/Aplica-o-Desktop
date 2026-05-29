import { useState } from 'react';
import { Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { extractLeadsFromText } from '@/services/aiService';
import { getOpenRouterApiKey } from '@/lib/openRouter';
import { extractedToLead, saveLeadsBatch, fetchLeads } from '@/services/leadService';
import { getStorageModeLabel } from '@/lib/storageMode';
import type { ExtractedLead } from '@/types/lead';
import CategoryBadge from '@/components/CategoryBadge';

const SAMPLE_TEXT = `João Silva, joao@email.com, (11) 99999-1234, quer seguro auto urgente.
Maria Santos - nasc. 15/03/1985 - apólice 4521 vence 20/06/2026 - auto - maria.s@empresa.com
Pedro Oliveira ligou sem pressa, só pesquisando preços de vida.`;

export default function ExtractPage() {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<ExtractedLead[]>([]);
  const [message, setMessage] = useState('');
  const extracting = useAppStore((s) => s.extracting);
  const setExtracting = useAppStore((s) => s.setExtracting);
  const user = useAppStore((s) => s.user);
  const settings = useAppStore((s) => s.settings);

  const apiKey = getOpenRouterApiKey(settings.openaiApiKey);

  const handleExtract = async () => {
    if (!text.trim()) {
      setMessage('Cole um texto para extrair leads.');
      return;
    }
    if (!apiKey) {
      setMessage('Configure a chave OpenRouter em Configurações ou VITE_OPENROUTER_API_KEY no .env');
      return;
    }
    setMessage('');
    setExtracting(true);
    try {
      const leads = await extractLeadsFromText(text, settings.categoryRules, apiKey);
      setPreview(leads);
      if (leads.length === 0) setMessage('Nenhum lead encontrado no texto.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Erro na extração');
      setPreview([]);
    } finally {
      setExtracting(false);
    }
  };

  const handleSave = async () => {
    if (!user || preview.length === 0) return;
    const leads = preview.map((p) => extractedToLead(p, user.uid, text.slice(0, 500)));
    try {
      await saveLeadsBatch(leads);
      const fresh = await fetchLeads(user.uid);
      useAppStore.getState().setLeads(fresh);
      setPreview([]);
      setText('');
      setMessage(
        `${leads.length} lead(s) salvos em ${getStorageModeLabel()}.`
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Erro ao salvar leads');
    }
  };

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-bold">Extrair com IA</h1>
        <p className="mt-1 text-slate-400">
          Cole qualquer texto — emails, conversas, listas — e a IA extrai todos os leads com categorização
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <textarea
            className="input-field min-h-[280px] resize-y font-mono text-sm leading-relaxed"
            placeholder="Cole aqui o texto com informações de clientes e leads..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExtract}
              disabled={extracting}
              className="btn-primary"
            >
              {extracting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {extracting ? 'Analisando...' : 'Extrair leads'}
            </button>
            <button
              type="button"
              onClick={() => setText(SAMPLE_TEXT)}
              className="btn-secondary"
            >
              Usar exemplo
            </button>
          </div>
          {message && (
            <p
              className={`text-sm ${
                message.includes('sucesso') ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {message}
            </p>
          )}
        </div>

        <div>
          <h2 className="mb-4 font-display text-lg font-semibold">
            Pré-visualização ({preview.length})
          </h2>
          {preview.length === 0 ? (
            <div className="glass-card flex min-h-[200px] items-center justify-center p-8 text-sm text-slate-500">
              Os leads extraídos aparecerão aqui
            </div>
          ) : (
            <>
              <div className="max-h-[400px] space-y-3 overflow-y-auto pr-1">
                {preview.map((lead, i) => (
                  <div key={i} className="glass-card p-4">
                    <div className="flex items-start justify-between">
                      <span className="font-medium">{lead.nome}</span>
                      <CategoryBadge category={lead.categoria} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {[lead.email, lead.telefone, lead.tipoSeguro].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
              <button type="button" onClick={handleSave} className="btn-primary mt-4 w-full">
                <CheckCircle2 className="h-4 w-4" />
                Salvar {preview.length} lead(s)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
