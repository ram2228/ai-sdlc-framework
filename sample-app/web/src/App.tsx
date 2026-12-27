import { useEffect, useState } from 'react';

type Gate = { position: number; name: string; question: string };

export function App() {
  const [gates, setGates] = useState<Gate[] | null>(null);
  const [failed, setFailed] = useState(false);

  const [attempt, setAttempt] = useState(0);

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

  return (
    <main>
      <h1>Four approval gates</h1>
      <p>Automation does the work between them. A person decides at each one.</p>
      {failed && (
        <p>
          <span role="alert">The gates could not be loaded. Please try again.</span>{' '}
          <button type="button" onClick={tryAgain}>
            Try again
          </button>
        </p>
      )}
      {!failed && !gates && <p>Loading…</p>}
      {!failed && gates && <p>{gates.length === 1 ? '1 gate' : `${gates.length} gates`}</p>}
      <ol>
        {gates?.map((gate) => (
          <li key={gate.position}>
            <strong>{gate.name}</strong>
            <span>{gate.question}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
