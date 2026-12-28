import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { CheckList } from './CheckList';

let container: HTMLElement;
beforeEach(() => {
  cleanup();
  ({ container } = render(<CheckList things={['Cook', 'Wash up', 'Bake']} />));
});

const press = (thing: string) => fireEvent.click(screen.getByRole('checkbox', { name: thing }));
const ticked = () => screen.getAllByRole<HTMLInputElement>('checkbox').map((box) => box.checked);
// The lines with the things come first and are always the same. This is everything after them.
const rest = () => container.textContent?.replace(/^ Cook Wash up Bake/, '');

test('shows all things in the given order, and nothing is ticked', () => {
  expect(screen.getAllByRole('listitem').map((line) => line.textContent)).toEqual([' Cook', ' Wash up', ' Bake']);
  expect(ticked()).toEqual([false, false, false]);
  expect(rest()).toBe('0 of 3 done');
});

test('a click ticks only that thing, and a second click takes the tick away', () => {
  press('Wash up');
  expect(ticked()).toEqual([false, true, false]);
  expect(rest()).toBe('1 of 3 doneClear all');
  press('Cook');
  expect(ticked()).toEqual([true, true, false]);
  expect(rest()).toBe('2 of 3 doneClear all');
  press('Wash up');
  expect(ticked()).toEqual([true, false, false]);
  expect(rest()).toBe('1 of 3 doneClear all');
  press('Cook');
  expect(ticked()).toEqual([false, false, false]);
  expect(rest()).toBe('0 of 3 done');
});

test('says when everything is done, and only then', () => {
  ['Bake', 'Cook', 'Wash up'].forEach(press);
  expect(ticked()).toEqual([true, true, true]);
  expect(rest()).toBe('All doneClear all');
  press('Bake');
  expect(rest()).toBe('2 of 3 doneClear all');
});

test('"Clear all" takes every tick away, and then the button is gone', () => {
  ['Cook', 'Bake'].forEach(press);
  fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
  expect(ticked()).toEqual([false, false, false]);
  expect(rest()).toBe('0 of 3 done');
});
