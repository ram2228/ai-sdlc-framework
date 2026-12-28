import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { DoneLine } from './DoneLine';

afterEach(cleanup);

const line = () => screen.getByRole('paragraph').textContent;

test.each([
  ['Reading', 0, 5, 'Reading: 0%'],
  ['Reading', 1, 4, 'Reading: 25%'],
  ['Writing', 1, 3, 'Writing: 33%'],
  ['Writing', 2, 3, 'Writing: 67%'],
])('%s, %i of %i: "%s"', (label, done, total, text) => {
  render(<DoneLine label={label} done={done} total={total} />);
  expect(line()).toBe(text);
});

test('says "finished" when everything is done', () => {
  render(<DoneLine label="Reading" done={3} total={3} />);
  expect(line()).toBe('Reading: finished');
});

test('follows other numbers', () => {
  const { rerender } = render(<DoneLine label="Reading" done={1} total={2} />);
  expect(line()).toBe('Reading: 50%');
  rerender(<DoneLine label="Reading" done={2} total={2} />);
  expect(line()).toBe('Reading: finished');
  rerender(<DoneLine label="Reading" done={2} total={5} />);
  expect(line()).toBe('Reading: 40%');
});
