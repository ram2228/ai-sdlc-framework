import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { NoteList } from './NoteList';

function Page() {
  const [names, setNames] = useState(['Red', 'Green', 'Blue']);
  return <NoteList names={names} onRemove={(name) => setNames(names.filter((other) => other !== name))} />;
}

beforeEach(() => {
  render(<Page />);
});
afterEach(cleanup);

const box = (name: string) => screen.getByLabelText<HTMLInputElement>(`Note for ${name}`);
const write = (name: string, value: string) => fireEvent.change(box(name), { target: { value } });

test('keeps a note for each name and counts its characters', () => {
  write('Red', 'warm');
  write('Blue', 'cool sea');
  expect([box('Red').value, box('Green').value, box('Blue').value]).toEqual(['warm', '', 'cool sea']);
  expect(screen.getAllByText(/characters$/).map((line) => line.textContent)).toEqual(['4 characters', '0 characters', '8 characters']);
});

test('removes one name and keeps the notes of the others', () => {
  write('Red', 'warm');
  write('Green', 'fresh');
  fireEvent.click(screen.getByRole('button', { name: 'Remove Blue' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(screen.queryByLabelText('Note for Blue')).toBeNull();
  expect([box('Red').value, box('Green').value]).toEqual(['warm', 'fresh']);
});
