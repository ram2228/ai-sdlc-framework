import { useState } from 'react';

type Entry = { id: number; title: string; text: string };

// A list of titles. A click on one shows its text below.
export function TextPicker({ entries }: { entries: Entry[] }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const entry = chosen === null ? undefined : entries[chosen];

  return (
    <div>
      <ul>
        {entries.map(({ id, title }, index) => (
          <li key={id}>
            <button type="button" onClick={() => setChosen(index)}>
              {title}
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{entry ? entry.text : 'Choose a title.'}</p>
    </div>
  );
}
