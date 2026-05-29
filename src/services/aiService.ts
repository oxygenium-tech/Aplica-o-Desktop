import OpenAI from 'openai';
import type { ExtractedLead, CategoryRule } from '@/types/lead';
import { CATEGORY_LABELS } from '@/types/lead';
import {
  OPENROUTER_BASE_URL,
  OPENROUTER_DEFAULT_MODEL,
  createOpenRouterHeaders,
} from '@/lib/openRouter';

export async function extractLeadsFromText(
  text: string,
  rules: CategoryRule[],
  apiKey: string
): Promise<ExtractedLead[]> {
  const client = new OpenAI({
    apiKey,
    baseURL: OPENROUTER_BASE_URL,
    dangerouslyAllowBrowser: true,
    defaultHeaders: createOpenRouterHeaders(),
  });

  const rulesText = rules
    .map(
      (r) =>
        `- ${r.nome}: ${r.descricao}. Critérios: ${r.criterios} → categoria "${r.categoriaAlvo}"`
    )
    .join('\n');

  const categories = Object.entries(CATEGORY_LABELS)
    .map(([k, v]) => `${k} (${v})`)
    .join(', ');

  const systemPrompt = `Você é um assistente especializado em extração de leads de seguros e corretagem.
Analise o texto e extraia TODOS os leads/contatos encontrados.
Para cada lead, categorize usando as regras do usuário e as categorias disponíveis: ${categories}.

Regras de categorização do usuário:
${rulesText}

Responda APENAS com JSON válido no formato:
{"leads": [{"nome": "string", "email": "string|null", "telefone": "string|null", "empresa": "string|null", "cpfCnpj": "string|null", "dataNascimento": "YYYY-MM-DD|null", "dataValidadeApolice": "YYYY-MM-DD|null", "numeroApolice": "string|null", "tipoSeguro": "string|null", "valorEstimado": number|null, "categoria": "novo|quente|morno|frio|cliente|renovacao|perdido", "tags": ["string"], "notas": "string|null"}]}

Datas em formato ISO (YYYY-MM-DD). Se não houver informação, use null.`;

  const response = await client.chat.completions.create({
    model: OPENROUTER_DEFAULT_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: text },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.2,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('Resposta vazia da IA (OpenRouter)');

  const parsed = JSON.parse(content) as { leads?: ExtractedLead[] };
  return (parsed.leads ?? []).map(normalizeLead);
}

function normalizeLead(raw: ExtractedLead): ExtractedLead {
  const validCategories = [
    'novo',
    'quente',
    'morno',
    'frio',
    'cliente',
    'renovacao',
    'perdido',
  ] as const;
  const cat = validCategories.includes(raw.categoria as (typeof validCategories)[number])
    ? raw.categoria
    : 'novo';
  return {
    ...raw,
    categoria: cat,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
  };
}
