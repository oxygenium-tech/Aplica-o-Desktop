/** OpenRouter — https://openrouter.ai/docs */
export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

export const OPENROUTER_DEFAULT_MODEL =
  import.meta.env.VITE_OPENROUTER_MODEL || 'openai/gpt-4o-mini';

export function getOpenRouterApiKey(settingsKey?: string): string {
  return (
    settingsKey?.trim() ||
    import.meta.env.VITE_OPENROUTER_API_KEY?.trim() ||
    import.meta.env.VITE_OPENAI_API_KEY?.trim() ||
    ''
  );
}

export function createOpenRouterHeaders(): Record<string, string> {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  return {
    'HTTP-Referer': origin,
    'X-Title': 'LeadFlow',
  };
}
