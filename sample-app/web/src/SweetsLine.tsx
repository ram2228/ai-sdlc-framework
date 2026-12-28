type Props = { sweets: number; count: number };

const inWords = (left: number) => (left === 0 ? 'none is left' : left === 1 ? '1 is left' : `${left} are left`);

// Says how many sweets each child gets. The count is the number of children.
export function SweetsLine({ sweets, count }: Props) {
  return (
    <p>
      Each child gets {Math.floor(sweets / count)}, and {inWords(sweets % count)}.
    </p>
  );
}
