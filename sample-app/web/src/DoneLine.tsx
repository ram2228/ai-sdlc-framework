type Props = { label: string; done: number; total: number };

// One line that says how much of a task is done.
export function DoneLine({ label, done, total }: Props) {
  return (
    <p>
      {label}: {done === total ? 'finished' : `${Math.round((100 * done) / total)}%`}
    </p>
  );
}
