import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { DoubleWords } from './DoubleWords';

afterEach(cleanup);

const NONE = 'Every word is there only once.';
const doubles = () => screen.queryAllByRole('listitem').map((item) => item.textContent);

test.each([
  [['tea', 'milk', 'tea'], ['tea']],
  [['tea', 'tea', 'tea', 'tea'], ['tea']],
  [['milk', 'tea', 'rice', 'tea', 'milk', 'tea'], ['milk', 'tea']],
  [['Tea', 'tea', 'rice', 'rice'], ['rice']],
])('finds in %j: %j', (words, expected) => {
  render(<DoubleWords words={words} />);
  expect(screen.getByRole('paragraph').textContent).toBe('More than once:');
  expect(doubles()).toEqual(expected);
});

test.each([[[]], [['tea']], [['tea', 'milk', 'Tea']]])('says only that there are none in %j', (words) => {
  const { container } = render(<DoubleWords words={words} />);
  expect(container.textContent).toBe(NONE);
});

test('follows another list', () => {
  const { container, rerender } = render(<DoubleWords words={['tea', 'milk']} />);
  expect(container.textContent).toBe(NONE);
  rerender(<DoubleWords words={['tea', 'milk', 'milk']} />);
  expect(doubles()).toEqual(['milk']);
  rerender(<DoubleWords words={['milk']} />);
  expect(container.textContent).toBe(NONE);
});
