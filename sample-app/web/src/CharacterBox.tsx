import { useState } from 'react';

const inWords = (count: number) => (count === 1 ? '1 character' : `${count} characters`);

// A text box that says how many characters are left, or how many are too many.
export function CharacterBox({ label, limit }: { label: string; limit: number }) {
  const [text, setText] = useState('');
  const left = limit - text.length;

  return (
    <div>
      <label>
        {label} <textarea value={text} aria-invalid={left < 0} onChange={(event) => setText(event.target.value)} />
      </label>
      <p role="status">{left < 0 ? `${inWords(-left)} too many` : `${inWords(left)} left`}</p>
    </div>
  );
}
