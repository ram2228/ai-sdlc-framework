import { useState } from 'react';

// Lets a visitor choose names from a list, also many at once. Every name is in the list only once.
export function ChoiceList({ names }: { names: string[] }) {
  const [filter, setFilter] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);

  const wanted = filter.trim().toLowerCase();
  const shown = names.filter((name) => name.toLowerCase().includes(wanted));
  const allChosen = chosen.length >= shown.length;

  const add = (more: string[]) => setChosen([...new Set([...chosen, ...more])]);
  const remove = (less: string[]) => setChosen(chosen.filter((name) => !less.includes(name)));

  return (
    <section>
      <label>
        Filter <input value={filter} onChange={(event) => setFilter(event.target.value)} />
      </label>
      {shown.length > 0 && (
        <button type="button" onClick={() => (allChosen ? remove(shown) : add(shown))}>
          {allChosen ? 'Clear all shown' : 'Choose all shown'}
        </button>
      )}
      {shown.map((name) => (
        <label key={name}>
          <input
            type="checkbox"
            checked={chosen.includes(name)}
            onChange={(event) => (event.target.checked ? add([name]) : remove([name]))}
          />
          {name}
        </label>
      ))}
      <p>{chosen.length} chosen</p>
    </section>
  );
}
