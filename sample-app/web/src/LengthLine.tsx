type Props = { label: string; centimetres: number };

const say = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`;

const withMetres = (centimetres: number) => {
  const metres = Math.floor(centimetres / 100);
  const rest = centimetres % 100;
  if (rest === 0) return say(metres, 'metre');
  return `${say(metres, 'metre')} ${say(rest, 'centimetre')}`;
};

// One line that says how long a thing is.
export function LengthLine({ label, centimetres }: Props) {
  return (
    <p>
      {label}: {centimetres > 100 ? withMetres(centimetres) : say(centimetres, 'centimetre')}
    </p>
  );
}
