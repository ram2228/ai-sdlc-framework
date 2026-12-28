import { useState } from 'react';

type Props = { names: string[]; most: number };

// Names to choose from, but only up to a certain number of them.
export function PickSome({ names, most }: Props) {
  const [chosen, setChosen] = useState<string[]>([]);
  const full = chosen.length >= most;

  const click = (name: string) =>
    setChosen(chosen.includes(name) ? chosen.filter((other) => other !== name) : [...chosen, name]);

  return (
    <div>
      {names.map((name) => {
        const isChosen = chosen.includes(name);
        return (
          <button key={name} type="button" aria-pressed={isChosen} disabled={full && !isChosen} onClick={() => click(name)}>
            {name}
          </button>
        );
      })}
      <p role="status">
        {chosen.length} of {most} chosen
      </p>
    </div>
  );
}
