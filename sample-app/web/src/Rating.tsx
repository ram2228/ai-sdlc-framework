import { useId, useState } from 'react';

const STARS = [1, 2, 3, 4, 5];

// Lets a visitor give one to five stars.
export function Rating({ label }: { label: string }) {
  const group = useId();
  const [stars, setStars] = useState(0);

  return (
    <fieldset>
      <legend>{label}</legend>
      {STARS.map((count) => (
        <label key={count}>
          <input type="radio" name={group} checked={stars === count} onChange={() => setStars(count)} />
          {count === 1 ? '1 star' : `${count} stars`}
        </label>
      ))}
      <p role="status">{stars === 0 ? 'No rating yet.' : `${stars} of 5`}</p>
      {stars > 0 && (
        <button type="button" onClick={() => setStars(0)}>
          Clear
        </button>
      )}
    </fieldset>
  );
}
