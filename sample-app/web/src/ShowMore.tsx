import { useState } from 'react';

type Props = { names: string[]; step: number };

// A list that grows by some names with every click.
export function ShowMore({ names, step }: Props) {
  const [shown, setShown] = useState(step);

  return (
    <div>
      <ul>
        {names.slice(0, shown).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      {shown < names.length && (
        <button type="button" onClick={() => setShown(shown + step)}>
          Show {step} more
        </button>
      )}
    </div>
  );
}
