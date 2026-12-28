import { useState } from 'react';

type Item = { id: number; question: string; answer: string };

// Questions with an answer under each. At most one answer is shown at once.
export function Answers({ items }: { items: Item[] }) {
  const [shown, setShown] = useState<number | null>(null);

  if (items.length === 0) return <p>There are no questions yet.</p>;

  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-expanded={shown === item.id}
            onClick={() => setShown(shown === item.id ? null : item.id)}
          >
            {item.question}
          </button>
          {shown === item.id && <p>{item.answer}</p>}
        </li>
      ))}
    </ul>
  );
}
