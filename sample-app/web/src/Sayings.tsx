import { useState } from 'react';

// Shows one saying at once. "Next" and "Back" go round in a circle.
export function Sayings({ sayings }: { sayings: string[] }) {
  const [index, setIndex] = useState(0);
  const go = (steps: number) => setIndex((index + steps) % sayings.length);

  return (
    <section>
      <p>{sayings[index]}</p>
      <p>
        {index + 1} of {sayings.length}
      </p>
      <button type="button" onClick={() => go(-1)}>
        Back
      </button>
      <button type="button" onClick={() => go(1)}>
        Next
      </button>
    </section>
  );
}
