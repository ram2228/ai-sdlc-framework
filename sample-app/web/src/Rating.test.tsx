import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Rating } from './Rating';

afterEach(cleanup);

const part = (label: string) => within(screen.getByRole('group', { name: label }));
const chosen = (label: string) => part(label).getAllByRole<HTMLInputElement>('radio').map((radio) => radio.checked);
const status = (label: string) => part(label).getByRole('status').textContent;
const choose = (label: string, name: string) => fireEvent.click(part(label).getByRole('radio', { name }));

test('starts without a rating', () => {
  render(<Rating label="Food" />);
  expect(chosen('Food')).toEqual([false, false, false, false, false]);
  expect(status('Food')).toBe('No rating yet.');
  expect(screen.queryByRole('button')).toBeNull();
});

test.each(['1 star', '2 stars', '3 stars', '4 stars', '5 stars'])('chooses %s, and only that', (name) => {
  render(<Rating label="Food" />);
  choose('Food', name === '3 stars' ? '4 stars' : '3 stars');
  choose('Food', name);
  const count = Number(name[0]);
  expect(chosen('Food')).toEqual([1, 2, 3, 4, 5].map((star) => star === count));
  expect(status('Food')).toBe(`${count} of 5`);
});

test('clears the rating', () => {
  render(<Rating label="Food" />);
  choose('Food', '2 stars');
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(chosen('Food')).toEqual([false, false, false, false, false]);
  expect(status('Food')).toBe('No rating yet.');
  expect(screen.queryByRole('button')).toBeNull();
});

test('two ratings on one page do not change each other', () => {
  render(
    <>
      <Rating label="Food" />
      <Rating label="Room" />
    </>,
  );
  choose('Food', '2 stars');
  choose('Room', '5 stars');
  expect([status('Food'), status('Room')]).toEqual(['2 of 5', '5 of 5']);
  expect(chosen('Food')).toEqual([false, true, false, false, false]);
  const groups = screen.getAllByRole<HTMLInputElement>('radio').map((radio) => radio.name);
  expect(groups.slice(0, 5)).toEqual(Array(5).fill(groups[0]));
  expect(groups[0]).not.toBe(groups[5]);
});
