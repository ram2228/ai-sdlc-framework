import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Steps } from './Steps';

afterEach(cleanup);

const names = ['Plan', 'Build', 'Check'];

test.each([
  [-1, '0 of 3 done', ['Plan: now', 'Build: later', 'Check: later']],
  [0, '0 of 3 done', ['Plan: now', 'Build: later', 'Check: later']],
  [1, '1 of 3 done', ['Plan: done', 'Build: now', 'Check: later']],
  [2, '2 of 3 done', ['Plan: done', 'Build: done', 'Check: now']],
  [3, '3 of 3 done', ['Plan: done', 'Build: done', 'Check: done']],
  [4, '3 of 3 done', ['Plan: done', 'Build: done', 'Check: done']],
])('with %i finished it says "%s"', (done, count, lines) => {
  render(<Steps names={names} done={done} />);
  expect(screen.getByText(count)).toBeTruthy();
  const items = screen.getAllByRole('listitem');
  expect(items.map((item) => item.textContent)).toEqual(lines);
  const marked = items.filter((item) => item.getAttribute('aria-current') === 'step');
  expect(marked.map((item) => item.textContent)).toEqual(lines.filter((line) => line.endsWith('now')));
});
