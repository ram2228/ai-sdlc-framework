import { useState } from 'react';

type Props = { player: string; points: number };

// The points of a player now, and the most this player has had so far.
export function BestLine({ player, points }: Props) {
  const [best, setBest] = useState(points);
  const [shown, setShown] = useState(player);

  if (player !== shown) {
    // The best result belongs to one player only.
    setShown(player);
    setBest(0);
  } else if (points > best) {
    setBest(points);
  }

  return (
    <p>
      {player}: {points}, best {best}
    </p>
  );
}
