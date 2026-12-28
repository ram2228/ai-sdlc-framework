import { useState } from 'react';

// Names to choose from. The page keeps the list, and it can take names out at any moment.
export function ChooseNames({ names }: { names: string[] }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (name: string) =>
    setChosen(chosen.includes(name) ? chosen.filter((other) => other !== name) : [...chosen, name]);

  return (
    <section>
      <ul>
        {names.map((name) => (
          <li key={name}>
            <button type="button" aria-pressed={chosen.includes(name)} onClick={() => toggle(name)}>
              {name}
            </button>
          </li>
        ))}
      </ul>
      <p>{chosen.length} chosen</p>
    </section>
  );
}
