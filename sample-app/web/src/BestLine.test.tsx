import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { BestLine } from './BestLine';

afterEach(cleanup);

const line = () => screen.getByRole('paragraph').textContent;

test.each([
  ['Ann', 7, 'Ann: 7, best 7'],
  ['Ben', 0, 'Ben: 0, best 0'],
  ['Ann', -3, 'Ann: -3, best -3'],
])('starts for %s with %i points', (player, points, text) => {
  render(<BestLine player={player} points={points} />);
  expect(line()).toBe(text);
});

test('keeps the best when the points go down, and follows them when they go above it', () => {
  const { rerender } = render(<BestLine player="Ann" points={-2} />);
  rerender(<BestLine player="Ann" points={5} />);
  expect(line()).toBe('Ann: 5, best 5');
  rerender(<BestLine player="Ann" points={-1} />);
  expect(line()).toBe('Ann: -1, best 5');
  rerender(<BestLine player="Ann" points={6} />);
  expect(line()).toBe('Ann: 6, best 6');
});

test('starts again for another player', () => {
  const { rerender } = render(<BestLine player="Ann" points={9} />);
  rerender(<BestLine player="Ben" points={4} />);
  expect(line()).toBe('Ben: 4, best 4');
  rerender(<BestLine player="Ben" points={3} />);
  expect(line()).toBe('Ben: 3, best 4');
});
