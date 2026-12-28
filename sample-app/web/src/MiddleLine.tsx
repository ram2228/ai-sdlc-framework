type Props = { numbers: number[] };

// The number in the middle of all numbers.
export function MiddleLine({ numbers }: Props) {
  const sorted = [...numbers].sort();
  return <p>The middle number is {sorted[Math.floor(sorted.length / 2)]}.</p>;
}
