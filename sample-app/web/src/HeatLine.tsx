type Props = { place: string; degrees: number };

const word = (degrees: number) => {
  if (degrees < 0) return 'frost';
  if (degrees < 10) return 'cold';
  if (degrees < 25) return 'mild';
  return 'hot';
};

// One line with the degrees of a place and a word for them.
export function HeatLine({ place, degrees }: Props) {
  return (
    <p>
      {place}: {degrees} °C, {word(degrees)}
    </p>
  );
}
