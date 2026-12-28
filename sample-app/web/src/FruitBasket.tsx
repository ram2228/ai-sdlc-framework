import { useState } from 'react';

type Props = { fruits: string[] };
type Entry = { fruit: string; count: number };

// Buttons to put fruits into a basket, and the basket with a button to take each of them out again.
export function FruitBasket({ fruits }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const inside = entries.filter((entry) => entry.count > 0);

  const change = (fruit: string, by: number) =>
    setEntries(
      entries.some((entry) => entry.fruit === fruit)
        ? entries.map((entry) => (entry.fruit === fruit ? { fruit, count: entry.count + by } : entry))
        : [...entries, { fruit, count: by }],
    );

  return (
    <div>
      {fruits.map((fruit) => (
        <button key={fruit} type="button" onClick={() => change(fruit, 1)}>
          Put in {fruit}
        </button>
      ))}
      {inside.length === 0 && <p>The basket is empty.</p>}
      <ul>
        {inside.map(({ fruit, count }) => (
          <li key={fruit}>
            <span>
              {fruit}: {count}
            </span>{' '}
            <button type="button" onClick={() => change(fruit, -1)}>
              Take out {fruit}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
