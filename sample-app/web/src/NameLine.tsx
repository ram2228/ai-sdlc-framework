type Props = { names: string[] };

// All names in one sentence.
export function NameLine({ names }: Props) {
  if (names.length === 0) return <p>Nobody is here yet.</p>;
  if (names.length === 1) return <p>{names[0]} is here.</p>;
  return (
    <p>
      {names.slice(0, -1).join(', ')} and {names.at(-1)} are here.
    </p>
  );
}
