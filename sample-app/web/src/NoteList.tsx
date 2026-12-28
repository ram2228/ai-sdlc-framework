import { useState } from 'react';

function NoteRow({ name, onRemove }: { name: string; onRemove: () => void }) {
  const [note, setNote] = useState('');
  return (
    <li>
      <label>
        Note for {name} <input value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      <span>{note.length} characters</span>
      <button type="button" onClick={onRemove}>
        Remove {name}
      </button>
    </li>
  );
}

type Props = { names: string[]; onRemove: (name: string) => void };

// A list of names with a note for each. The page keeps the names, and every name is in the list only once.
export function NoteList({ names, onRemove }: Props) {
  return (
    <ul>
      {names.map((name, index) => (
        <NoteRow key={index} name={name} onRemove={() => onRemove(name)} />
      ))}
    </ul>
  );
}
