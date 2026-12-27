import { useEffect, useState } from 'react';

type Gate = { position: number; name: string; question: string };

const takeFocus = (element: HTMLElement | null) => element?.focus();

export function App() {
  const [gates, setGates] = useState<Gate[] | null>(null);
  const [failed, setFailed] = useState(false);

  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState(() => new URLSearchParams(window.location.search).get('filter') ?? '');

  useEffect(() => {
    fetch('/api/gates')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then(setGates)
      .catch(() => setFailed(true));
  }, [attempt]);

  const tryAgain = () => {
    setFailed(false);
    setAttempt((previous) => previous + 1);
  };

  // "Try again" disappears while loading, so give the focus to what replaces it. Never on the first load.
  const focusAfterRetry = attempt > 0 ? takeFocus : undefined;

  const changeFilter = (text: string) => {
    setFilter(text);
    window.history.replaceState(null, '', text ? `?filter=${encodeURIComponent(text)}` : window.location.pathname);
  };

  const shown = gates?.filter((gate) => gate.name.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <main>
      <h1>Four approval gates</h1>
      <p>Automation does the work between them. A person decides at each one.</p>
      {failed && (
        <p>
          <span role="alert">The gates could not be loaded. Please try again.</span>{' '}
          <button type="button" onClick={tryAgain} ref={focusAfterRetry}>
            Try again
          </button>
        </p>
      )}
      {!failed && !gates && <p>Loading…</p>}
      {!failed && gates && (
        <p tabIndex={-1} ref={focusAfterRetry}>
          {gates.length === 0 ? 'There are no gates yet.' : gates.length === 1 ? '1 gate' : `${gates.length} gates`}
        </p>
      )}
      {!failed && gates && gates.length > 0 && (
        <p>
          <label>
            Filter by name <input type="text" value={filter} onChange={(event) => changeFilter(event.target.value)} />
          </label>
        </p>
      )}
      {!failed && gates && gates.length > 0 && shown?.length === 0 && <p role="status">No gate has this name.</p>}
      <ol>
        {shown?.map((gate) => (
          <li key={gate.position}>
            <strong>{gate.name}</strong>
            <span>{gate.question}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
