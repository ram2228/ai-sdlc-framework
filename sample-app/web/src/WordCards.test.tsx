import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { WordCards } from './WordCards';

afterEach(cleanup);

const COLOURS = [
  { front: 'red', back: 'rot' },
  { front: 'blue', back: 'blau' },
  { front: 'green', back: 'grün' },
];
const ANIMALS = [
  { front: 'dog', back: 'Hund' },
  { front: 'cat', back: 'Katze' },
];
const words = () => screen.getAllByRole('button').map((button) => button.textContent);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

test.each([
  [COLOURS, ['red', 'blue', 'green']],
  [ANIMALS, ['dog', 'cat']],
])('shows the front of all cards at first', (cards, fronts) => {
  render(<WordCards cards={cards} />);
  expect(words()).toEqual(fronts);
});

test('turns one card over and back, and leaves the others', () => {
  render(<WordCards cards={COLOURS} />);
  click('blue');
  expect(words()).toEqual(['red', 'blau', 'green']);
  click('blau');
  expect(words()).toEqual(['red', 'blue', 'green']);
  click('green');
  expect(words()).toEqual(['red', 'blue', 'grün']);
});
