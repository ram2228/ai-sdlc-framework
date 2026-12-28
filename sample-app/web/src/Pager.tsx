import { useState } from 'react';

type Props = { names: string[]; size: number };

// Shows a long list in pages of "size" names.
export function Pager({ names, size }: Props) {
  const [page, setPage] = useState(0);

  if (names.length === 0) return <p>Nothing to show.</p>;

  const last = Math.floor(names.length / size);
  // The list can get shorter while someone is on a later page.
  const current = Math.min(page, last);
  const start = current * size;

  return (
    <section>
      <ul>
        {names.slice(start, start + size).map((name, index) => (
          <li key={start + index}>{name}</li>
        ))}
      </ul>
      <p>
        Page {current + 1} of {last + 1}
      </p>
      <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>
        Previous
      </button>
      <button type="button" disabled={current === last} onClick={() => setPage(current + 1)}>
        Next
      </button>
    </section>
  );
}
