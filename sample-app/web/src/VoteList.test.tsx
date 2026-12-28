import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { VoteList } from './VoteList';

afterEach(cleanup);

const show = (...votes: number[]) => {
  const names = ['Yes', 'No', 'Later'];
  render(<VoteList answers={votes.map((count, index) => ({ id: index + 10, name: names[index], votes: count }))} />);
  return screen.getAllByRole('listitem').map((line) => line.textContent);
};

test('shows every answer in the given order, and marks the highest number', () => {
  expect(show(1, 4, 2)).toEqual(['Yes: 1 vote', 'No: 4 votes (most votes)', 'Later: 2 votes']);
  expect(screen.getByText('In total: 7 votes')).toBeTruthy();
});

test('marks every answer that shares the highest number', () => {
  expect(show(3, 0, 3)).toEqual(['Yes: 3 votes (most votes)', 'No: 0 votes', 'Later: 3 votes (most votes)']);
});

test('marks nothing when nobody has voted', () => {
  expect(show(0, 0)).toEqual(['Yes: 0 votes', 'No: 0 votes']);
  expect(screen.getByText('In total: 0 votes')).toBeTruthy();
});

test('uses the singular for one vote in total', () => {
  expect(show(0, 1)).toEqual(['Yes: 0 votes', 'No: 1 vote (most votes)']);
  expect(screen.getByText('In total: 1 vote')).toBeTruthy();
});

test('says so when there are no answers', () => {
  render(<VoteList answers={[]} />);
  expect(screen.getByText('There are no answers yet.')).toBeTruthy();
  expect(screen.queryByText(/^In total/)).toBeNull();
});
