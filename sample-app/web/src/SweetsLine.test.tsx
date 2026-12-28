import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { SweetsLine } from './SweetsLine';

afterEach(cleanup);

const line = () => screen.getByRole('paragraph').textContent;

test.each([
  [0, 3, 'Each child gets 0, and none is left.'],
  [12, 4, 'Each child gets 3, and none is left.'],
  [7, 3, 'Each child gets 2, and 1 is left.'],
  [11, 4, 'Each child gets 2, and 3 are left.'],
  [5, 1, 'Each child gets 5, and none is left.'],
])('%i sweets, %i children: "%s"', (sweets, count, text) => {
  render(<SweetsLine sweets={sweets} count={count} />);
  expect(line()).toBe(text);
});

test('follows other numbers', () => {
  const { rerender } = render(<SweetsLine sweets={6} count={2} />);
  expect(line()).toBe('Each child gets 3, and none is left.');
  rerender(<SweetsLine sweets={9} count={2} />);
  expect(line()).toBe('Each child gets 4, and 1 is left.');
  rerender(<SweetsLine sweets={9} count={7} />);
  expect(line()).toBe('Each child gets 1, and 2 are left.');
});
