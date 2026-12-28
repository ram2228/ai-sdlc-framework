import { useState } from 'react';

type Props = { text: string; limit: number };

// Shows the beginning of a long text, with a button for the rest.
export function ShortText({ text, limit }: Props) {
  const [whole, setWhole] = useState(false);

  if (text.length <= limit) return <p>{text}</p>;

  // A space right after the limit means that the last word still fits.
  const end = text.lastIndexOf(' ', limit);

  return (
    <div>
      <p>{whole ? text : `${text.slice(0, end)}…`}</p>
      <button type="button" aria-expanded={whole} onClick={() => setWhole(!whole)}>
        {whole ? 'Show less' : 'Show more'}
      </button>
    </div>
  );
}
