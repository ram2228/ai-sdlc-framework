type Props = { names: string[]; done: number };

// Shows how far a piece of work is. "done" is how many steps are finished, counted from the first one.
export function Steps({ names, done }: Props) {
  const finished = Math.min(Math.max(done, 0), names.length);

  return (
    <section>
      <p>
        {finished} of {names.length} done
      </p>
      <ol>
        {names.map((name, index) => (
          <li key={index} aria-current={index === finished ? 'step' : undefined}>
            {name}: {index < finished ? 'done' : index === finished ? 'now' : 'later'}
          </li>
        ))}
      </ol>
    </section>
  );
}
