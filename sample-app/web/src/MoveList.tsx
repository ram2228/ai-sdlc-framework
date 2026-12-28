import { useState } from 'react';

// A list of names that the visitor can put in another order.
export function MoveList({ names }: { names: string[] }) {
  const [list, setList] = useState(names);

  // Changes places with the next name in the list.
  const swap = (index: number) =>
    setList([...list.slice(0, index), list[index + 1], list[index], ...list.slice(index + 2)]);

  return (
    <ol>
      {list.map((name, index) => (
        <li key={name}>
          <span>{name}</span>
          <button type="button" disabled={index === 0} onClick={() => swap(index - 1)}>
            Move {name} up
          </button>
          <button type="button" disabled={index === list.length - 1} onClick={() => swap(index)}>
            Move {name} down
          </button>
        </li>
      ))}
    </ol>
  );
}
