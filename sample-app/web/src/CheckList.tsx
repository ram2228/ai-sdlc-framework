import { useState } from 'react';

// Things to do, each with a box to tick, and a line that says how many are done.
export function CheckList({ things }: { things: string[] }) {
  const [done, setDone] = useState<string[]>([]);
  const toggle = (thing: string) =>
    setDone(done.includes(thing) ? done.filter((other) => other !== thing) : [...done, thing]);

  return (
    <section>
      <ul>
        {things.map((thing) => (
          <li key={thing}>
            <label>
              <input type="checkbox" checked={done.includes(thing)} onChange={() => toggle(thing)} /> {thing}
            </label>
          </li>
        ))}
      </ul>
      <p role="status">{done.length === things.length ? 'All done' : `${done.length} of ${things.length} done`}</p>
      {done.length > 0 && (
        <button type="button" onClick={() => setDone([])}>
          Clear all
        </button>
      )}
    </section>
  );
}
