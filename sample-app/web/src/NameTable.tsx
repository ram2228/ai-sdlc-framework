type Props = { names: string[]; perRow: number };

// Names side by side in rows, like seats in a hall.
export function NameTable({ names, perRow }: Props) {
  if (names.length === 0) return <p>There are no names yet.</p>;

  const rows = Array.from({ length: Math.ceil(names.length / perRow) }, (_, row) =>
    names.slice(row * perRow, (row + 1) * perRow),
  );

  return (
    <table>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]}>
            {row.map((name) => (
              <td key={name}>{name}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
