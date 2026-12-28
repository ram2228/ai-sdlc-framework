type Props = { names: string[] };
type Group = { letter: string; names: string[] };

const inGroups = (names: string[]) => {
  const groups: Group[] = [];
  for (const name of names) {
    const last = groups.at(-1);
    if (last?.letter === name[0]) last.names.push(name);
    else groups.push({ letter: name[0], names: [name] });
  }
  return groups;
};

// Names below their first letter.
export function LetterList({ names }: Props) {
  if (names.length === 0) return <p>There are no names yet.</p>;
  return (
    <div>
      {inGroups(names).map((group) => (
        <section key={group.names[0]}>
          <h2>{group.letter}</h2>
          <ul>
            {group.names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
