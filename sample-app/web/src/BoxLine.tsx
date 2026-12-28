type Props = { eggs: number; size: number };

// Says how many boxes are needed. The size is the number of eggs that fit into one box.
export function BoxLine({ eggs, size }: Props) {
  if (eggs === 0) return <p>You need no box.</p>;
  // One more box for the eggs that do not fill a whole one.
  const boxes = Math.floor(eggs / size) + 1;
  return (
    <p>
      You need {boxes} {boxes === 1 ? 'box' : 'boxes'}.
    </p>
  );
}
