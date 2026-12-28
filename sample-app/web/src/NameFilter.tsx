import { useState } from 'react';

// A list of names, and a box to show only those that contain a text.
export function NameFilter({ names }: { names: string[] }) {
  const [text, setText] = useState('');
  const wanted = text.trim().toLowerCase();
  const found = names.filter((name) => name.toLowerCase().includes(wanted));

  return (
    <section>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      {found.length === 0 ? (
        <p>No name matches.</p>
      ) : (
        <>
          <p>
            {found.length} of {names.length} names
          </p>
          <ul>
            {found.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
