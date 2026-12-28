import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { LetterList } from './LetterList';

afterEach(cleanup);

// Every letter with the names below it, for example "A: Ann, Al".
const shown = () =>
  screen.queryAllByRole('heading').map((heading) => {
    const names = within(heading.parentElement!).getAllByRole('listitem');
    return `${heading.textContent}: ${names.map((name) => name.textContent).join(', ')}`;
  });

test('shows every name below its first letter, in the given order', () => {
  render(<LetterList names={['Cid', 'Ann', 'Al', 'Ben']} />);
  expect(shown()).toEqual(['C: Cid', 'A: Ann, Al', 'B: Ben']);
});

test('shows one letter for names that begin the same', () => {
  render(<LetterList names={['Dan', 'Dora', 'Dee']} />);
  expect(shown()).toEqual(['D: Dan, Dora, Dee']);
});

test('follows another list', () => {
  const { rerender } = render(<LetterList names={['Ann', 'Ben']} />);
  expect(shown()).toEqual(['A: Ann', 'B: Ben']);
  rerender(<LetterList names={['Ben', 'Bo', 'Eve']} />);
  expect(shown()).toEqual(['B: Ben, Bo', 'E: Eve']);
});

test('says so when there are no names', () => {
  const { container } = render(<LetterList names={[]} />);
  expect(container.textContent).toBe('There are no names yet.');
  expect(shown()).toEqual([]);
});
