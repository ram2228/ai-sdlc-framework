import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { PickSome } from './PickSome';

afterEach(cleanup);

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const line = () => screen.getByRole('status').textContent;
// Every name, with a star when it is chosen and brackets when it is off.
const names = () =>
  screen.getAllByRole<HTMLButtonElement>('button').map((button) => {
    const name = button.textContent + (button.getAttribute('aria-pressed') === 'true' ? '*' : '');
    return button.disabled ? `(${name})` : name;
  });

test('shows the names in the given order, and none is chosen', () => {
  render(<PickSome names={['Red', 'Blue', 'Green']} most={2} />);
  expect(names()).toEqual(['Red', 'Blue', 'Green']);
  expect(line()).toBe('0 of 2 chosen');
});

test('chooses a name, and takes it back with a second click', () => {
  render(<PickSome names={['Red', 'Blue', 'Green', 'Black']} most={3} />);
  press('Blue');
  press('Black');
  expect(names()).toEqual(['Red', 'Blue*', 'Green', 'Black*']);
  expect(line()).toBe('2 of 3 chosen');
  press('Blue');
  expect(names()).toEqual(['Red', 'Blue', 'Green', 'Black*']);
  expect(line()).toBe('1 of 3 chosen');
});

test('turns the other names off when enough are chosen', () => {
  render(<PickSome names={['Red', 'Blue', 'Green']} most={2} />);
  press('Green');
  expect(names()).toEqual(['Red', 'Blue', 'Green*']);
  press('Red');
  expect(names()).toEqual(['Red*', '(Blue)', 'Green*']);
  expect(line()).toBe('2 of 2 chosen');
});
