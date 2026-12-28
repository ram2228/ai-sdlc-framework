import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { NameTable } from './NameTable';

afterEach(cleanup);

const rows = () =>
  screen.getAllByRole('row').map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));

test('puts the names in rows, in the given order', () => {
  render(<NameTable names={['Tom', 'Ann', 'Zoe', 'Bo']} perRow={2} />);
  expect(rows()).toEqual([['Tom', 'Ann'], ['Zoe', 'Bo']]);
});

test('has a shorter last row when the names do not fill it', () => {
  render(<NameTable names={['Tom', 'Ann', 'Zoe', 'Bo', 'Cem', 'Dan', 'Eva']} perRow={3} />);
  expect(rows()).toEqual([['Tom', 'Ann', 'Zoe'], ['Bo', 'Cem', 'Dan'], ['Eva']]);
});

test('has one row when all names fit, also when there would be room for more', () => {
  render(<NameTable names={['Tom', 'Ann']} perRow={5} />);
  expect(rows()).toEqual([['Tom', 'Ann']]);
});

test('follows another list and another number', () => {
  const { rerender } = render(<NameTable names={['Tom', 'Ann', 'Zoe']} perRow={2} />);
  rerender(<NameTable names={['Bo', 'Tom', 'Ann', 'Zoe']} perRow={2} />);
  expect(rows()).toEqual([['Bo', 'Tom'], ['Ann', 'Zoe']]);
  rerender(<NameTable names={['Bo', 'Tom', 'Ann', 'Zoe']} perRow={1} />);
  expect(rows()).toEqual([['Bo'], ['Tom'], ['Ann'], ['Zoe']]);
});

test('says so when there are no names', () => {
  render(<NameTable names={[]} perRow={2} />);
  expect(screen.getByText('There are no names yet.')).toBeTruthy();
  expect(screen.queryByRole('table')).toBeNull();
});
