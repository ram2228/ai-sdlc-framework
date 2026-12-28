import { useState } from 'react';

// A box for a text, and a line that says how many words it has.
export function WordCount({ label }: { label: string }) {
  const [text, setText] = useState('');
  // Several spaces in a row leave empty pieces, which are not words.
  const count = text.split(' ').filter((piece) => piece !== '').length;

  return (
    <div>
      <label>
        {label} <textarea value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p role="status">{count === 1 ? '1 word' : `${count} words`}</p>
    </div>
  );
}
