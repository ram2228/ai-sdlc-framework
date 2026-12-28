type Props = { names: string[] };

// Two names in every line. The last one may be alone.
export function NamePairs({ names }: Props) {
  if (names.length === 0) return <p>There are no names yet.</p>;
  const firsts = names.filter((_, i) => i % 2 === 0);
  return (
    <ol>
      {firsts.map((first, i) => {
        const second = names[2 * i + 1];
        return <li key={first}>{second === undefined ? `${first} is alone` : `${first} and ${second}`}</li>;
      })}
    </ol>
  );
}
