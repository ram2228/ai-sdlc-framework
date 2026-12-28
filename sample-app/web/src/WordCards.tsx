import { useState } from 'react';

type Card = { front: string; back: string };
type Props = { cards: Card[] };

// Cards with a word on each side. A click turns one card over.
export function WordCards({ cards }: Props) {
  // The front words of all cards that show their back.
  const [turned, setTurned] = useState<string[]>([]);

  const turn = (front: string) =>
    setTurned(turned.includes(front) ? turned.filter((other) => other !== front) : [...turned, front]);

  return (
    <div>
      {cards.map(({ front, back }) => (
        <button key={front} type="button" onClick={() => turn(front)}>
          {turned.includes(front) ? back : front}
        </button>
      ))}
    </div>
  );
}
