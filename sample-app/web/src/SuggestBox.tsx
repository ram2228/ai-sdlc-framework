import { useState } from 'react';

type Props = { label: string; suggestion: string };

// A box that starts with a suggestion, which the visitor can change.
export function SuggestBox({ label, suggestion }: Props) {
  const [typed, setTyped] = useState('');

  return (
    <label>
      {label} <input value={typed || suggestion} onChange={(event) => setTyped(event.target.value)} />
    </label>
  );
}
