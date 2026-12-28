import { useState } from 'react';

type Props = { names: string[] };

// Two lists. A click on a name moves it to the other one.
export function TwoTeams({ names }: Props) {
  const [team, setTeam] = useState<string[]>([]);
  // Taken from the given names, so a name that comes back stands in its old place.
  const waiting = names.filter((name) => !team.includes(name));

  const list = (label: string, shown: string[], move: (name: string) => void) => (
    <ul aria-label={label}>
      {shown.map((name) => (
        <li key={name}>
          <button type="button" onClick={() => move(name)}>
            {name}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div>
      {list('Waiting', waiting, (name) => setTeam([...team, name]))}
      {list('Team', team, (name) => setTeam(team.filter((other) => other !== name)))}
    </div>
  );
}
