import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { ShowMore } from './ShowMore';

afterEach(cleanup);

const shown = () => screen.getAllByRole('listitem').map((line) => line.textContent);
const button = () => screen.queryByRole('button');

test('shows the first names, and more after every click', () => {
  render(<ShowMore names={['Rose', 'Fern', 'Oak', 'Birch', 'Ash', 'Elm']} step={2} />);
  expect(shown()).toEqual(['Rose', 'Fern']);
  fireEvent.click(button()!);
  expect(shown()).toEqual(['Rose', 'Fern', 'Oak', 'Birch']);
  fireEvent.click(button()!);
  expect(shown()).toEqual(['Rose', 'Fern', 'Oak', 'Birch', 'Ash', 'Elm']);
});

test('says how many names come next, and has no button at the end', () => {
  render(<ShowMore names={['Red', 'Blue', 'Green', 'Black', 'White', 'Pink']} step={3} />);
  expect(button()?.textContent).toBe('Show 3 more');
  fireEvent.click(button()!);
  expect(shown()).toHaveLength(6);
  expect(button()).toBeNull();
});

test('has no button when all names fit at once', () => {
  render(<ShowMore names={['Red', 'Blue']} step={2} />);
  expect(shown()).toEqual(['Red', 'Blue']);
  expect(button()).toBeNull();
});
