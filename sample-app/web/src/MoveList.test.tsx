import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { MoveList } from './MoveList';

afterEach(cleanup);

const names = ['Red', 'Black', 'Blue', 'Green'];
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
// Every line: its text, and which of its two buttons can be used.
const lines = () =>
  screen.getAllByRole('listitem').map((line) => {
    const usable = within(line).getAllByRole<HTMLButtonElement>('button').map((button) => (button.disabled ? 'no' : 'yes'));
    return `${line.textContent}: ${usable}`;
  });
const line = (name: string, usable: string) => `${name}Move ${name} upMove ${name} down: ${usable}`;

test('starts in the given order, and the ends cannot move further', () => {
  render(<MoveList names={names} />);
  expect(lines()).toEqual([line('Red', 'no,yes'), line('Black', 'yes,yes'), line('Blue', 'yes,yes'), line('Green', 'yes,no')]);
});

test('moves a name up by one place', () => {
  render(<MoveList names={names} />);
  press('Move Blue up');
  expect(lines()).toEqual([line('Red', 'no,yes'), line('Blue', 'yes,yes'), line('Black', 'yes,yes'), line('Green', 'yes,no')]);
  press('Move Blue up');
  expect(lines()).toEqual([line('Blue', 'no,yes'), line('Red', 'yes,yes'), line('Black', 'yes,yes'), line('Green', 'yes,no')]);
});

test('moves a name down by one place', () => {
  render(<MoveList names={names} />);
  press('Move Black down');
  expect(lines()).toEqual([line('Red', 'no,yes'), line('Blue', 'yes,yes'), line('Black', 'yes,yes'), line('Green', 'yes,no')]);
  press('Move Black down');
  expect(lines()).toEqual([line('Red', 'no,yes'), line('Blue', 'yes,yes'), line('Green', 'yes,yes'), line('Black', 'yes,no')]);
});

test('has no use for the buttons when there is only one name', () => {
  render(<MoveList names={['Red']} />);
  expect(lines()).toEqual([line('Red', 'no,no')]);
});
