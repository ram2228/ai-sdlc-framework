import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { BoxLine } from './BoxLine';

afterEach(cleanup);

const line = () => screen.getByRole('paragraph').textContent;

test.each([
  [0, 6, 'You need no box.'],
  [1, 6, 'You need 1 box.'],
  [5, 6, 'You need 1 box.'],
  [7, 6, 'You need 2 boxes.'],
  [25, 10, 'You need 3 boxes.'],
])('%i eggs, %i in a box: "%s"', (eggs, size, text) => {
  render(<BoxLine eggs={eggs} size={size} />);
  expect(line()).toBe(text);
});

test('follows other numbers', () => {
  const { rerender } = render(<BoxLine eggs={8} size={10} />);
  expect(line()).toBe('You need 1 box.');
  rerender(<BoxLine eggs={8} size={3} />);
  expect(line()).toBe('You need 3 boxes.');
  rerender(<BoxLine eggs={0} size={3} />);
  expect(line()).toBe('You need no box.');
});
