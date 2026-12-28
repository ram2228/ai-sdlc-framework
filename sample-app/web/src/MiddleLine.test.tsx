import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { MiddleLine } from './MiddleLine';

afterEach(cleanup);

const line = () => screen.getByRole('paragraph').textContent;

test.each([
  [[4], 4],
  [[1, 2, 3], 2],
  [[9, 1, 5], 5],
  [[12, 10, 11], 11],
  [[5, 9, 0, 7, 3], 5],
  [[2, 8, 2], 2],
])('finds the middle of %j: %i', (numbers, middle) => {
  render(<MiddleLine numbers={numbers} />);
  expect(line()).toBe(`The middle number is ${middle}.`);
});

test('follows another list, and leaves the given one as it is', () => {
  const numbers = [8, 6, 7];
  const { rerender } = render(<MiddleLine numbers={numbers} />);
  expect(line()).toBe('The middle number is 7.');
  expect(numbers).toEqual([8, 6, 7]);
  rerender(<MiddleLine numbers={[3, 1, 9]} />);
  expect(line()).toBe('The middle number is 3.');
});
