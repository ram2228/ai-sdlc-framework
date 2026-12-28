import { useState } from 'react';

type Props = { names: string[] };

// Says whose turn it is. After the last name, the first one comes again.
export function TurnLine({ names }: Props) {
  const [turn, setTurn] = useState(0);

  return (
    <div>
      <p role="status">Now: {names[turn]}</p>
      <button type="button" onClick={() => setTurn((turn + 1) % names.length)}>
        Next
      </button>
    </div>
  );
}
