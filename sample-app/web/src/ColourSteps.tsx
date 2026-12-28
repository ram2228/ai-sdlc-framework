import { useState } from 'react';

type Props = { colours: string[] };

// Buttons to choose a colour, and one to go back.
export function ColourSteps({ colours }: Props) {
  // Every choice so far. The last one is the colour that is chosen now.
  const [choices, setChoices] = useState<string[]>([]);
  const chosen = choices.at(-1);

  return (
    <div>
      {colours.map((colour) => (
        <button key={colour} type="button" onClick={() => setChoices([...choices, colour])}>
          {colour}
        </button>
      ))}
      <button type="button" disabled={choices.length === 0} onClick={() => setChoices(choices.slice(0, -1))}>
        Back
      </button>
      <p role="status">{chosen ? `${chosen} is chosen.` : 'No colour is chosen.'}</p>
    </div>
  );
}
