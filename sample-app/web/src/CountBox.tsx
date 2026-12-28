import { useState } from 'react';

type Props = { label: string; smallest: number; greatest: number; step: number };

// A number with a button to make it greater and one to make it smaller.
export function CountBox({ label, smallest, greatest, step }: Props) {
  const [count, setCount] = useState(smallest);

  return (
    <div role="group" aria-label={label}>
      <button type="button" disabled={count === smallest} onClick={() => setCount(Math.max(smallest, count - step))}>
        Less
      </button>
      <span role="status">{count}</span>
      <button type="button" disabled={count === greatest} onClick={() => setCount(Math.min(greatest, count + step))}>
        More
      </button>
    </div>
  );
}
