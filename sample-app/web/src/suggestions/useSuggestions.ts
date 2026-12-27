import { useEffect, useState } from 'react';
import { fetchSuggestions, type Suggestion } from './fetchSuggestions';

const PAUSE = 300;
const MIN_LENGTH = 2;

type State = { items: Suggestion[]; status: 'idle' | 'loading' | 'ready' | 'failed' };

const IDLE: State = { items: [], status: 'idle' };

/** Suggestions for the text in a box. Waits for a short pause in typing before it asks the API. */
export function useSuggestions(text: string): State {
  const [state, setState] = useState<State>(IDLE);
  const wanted = text.trim();

  useEffect(() => {
    if (wanted.length < MIN_LENGTH) return;
    // A new text, or leaving the page, stops the request that is still running.
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState((previous) => ({ ...previous, status: 'loading' }));
      fetchSuggestions(wanted, { signal: controller.signal })
        .then((items) => setState({ items, status: 'ready' }))
        .catch(() => {
          if (!controller.signal.aborted) setState({ items: [], status: 'failed' });
        });
    }, PAUSE);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [wanted]);

  return wanted.length < MIN_LENGTH ? IDLE : state;
}
