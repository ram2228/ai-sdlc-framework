export type Suggestion = { id: string; label: string };

type Options = { limit?: number; signal?: AbortSignal };

const isSuggestion = (value: unknown): value is Suggestion => {
  const { id, label } = (value ?? {}) as Record<string, unknown>;
  return typeof id === 'string' && typeof label === 'string';
};

/** Asks the API for names that start with the text. Throws when the answer is not usable. */
export async function fetchSuggestions(text: string, options: Options = {}): Promise<Suggestion[]> {
  const search = new URLSearchParams({ text, limit: String(options.limit ?? 8) });
  const response = await fetch(`/api/suggestions?${search}`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Suggestions failed with status ${response.status}`);
  const body: unknown = await response.json();
  if (!Array.isArray(body) || !body.every(isSuggestion)) throw new Error('Suggestions have an unknown form');
  return body;
}
