import { useState } from 'react';

type Row = { id: number; name: string; points: number };
type Column = 'name' | 'points';

const compare = {
  name: (a: Row, b: Row) => a.name.localeCompare(b.name),
  points: (a: Row, b: Row) => a.points - b.points,
};

// A table that a visitor can sort by clicking on a column name.
export function ScoreTable({ rows }: { rows: Row[] }) {
  const [sort, setSort] = useState<{ column: Column; reversed: boolean } | null>(null);

  // Swapping the two rows, and not reversing the list, keeps equal rows in their given order.
  const sorted = sort
    ? [...rows].sort((a, b) => (sort.reversed ? compare[sort.column](b, a) : compare[sort.column](a, b)))
    : rows;

  const header = (column: Column, label: string) => {
    const active = sort?.column === column;
    return (
      <th scope="col" aria-sort={active ? (sort.reversed ? 'descending' : 'ascending') : undefined}>
        <button type="button" onClick={() => setSort({ column, reversed: active && !sort.reversed })}>
          {label}
        </button>
      </th>
    );
  };

  return (
    <table>
      <thead>
        <tr>
          {header('name', 'Name')}
          {header('points', 'Points')}
        </tr>
      </thead>
      <tbody>
        {sorted.map((row) => (
          <tr key={row.id}>
            <td>{row.name}</td>
            <td>{row.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
