type Player = { name: string; points: number };

// The players of a game, the best one first, each with a place.
export function PlaceList({ players }: { players: Player[] }) {
  if (players.length === 0) return <p>Nobody has played yet.</p>;

  const sorted = [...players].sort((a, b) => b.points - a.points);
  // Every result once, from high to low, so that equal results share a place.
  const results = [...new Set(sorted.map((player) => player.points))];

  return (
    <ul>
      {sorted.map(({ name, points }) => (
        <li key={name}>
          {results.indexOf(points) + 1}. {name}: {points}
        </li>
      ))}
    </ul>
  );
}
