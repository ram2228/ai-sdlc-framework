import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { TagList } from './TagList';

beforeEach(() => {
  render(<TagList />);
});
afterEach(cleanup);

const box = () => screen.getByLabelText<HTMLInputElement>('Tag');
const add = (value: string) => {
  fireEvent.change(box(), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
};
const tags = () => screen.queryAllByRole('listitem').map((item) => item.querySelector('span')?.textContent);

test('adds tags at the end, without spaces around them, and empties the box', () => {
  add('Red');
  add('  Dark green ');
  expect(tags()).toEqual(['Red', 'Dark green']);
  expect(box().value).toBe('');
});

test('does not add an empty tag', () => {
  add('');
  add('   ');
  expect(tags()).toEqual([]);
  expect(box().value).toBe('');
});

test('does not add a tag that is already in the list', () => {
  add('Red');
  add('Blue');
  add(' Red ');
  expect(tags()).toEqual(['Red', 'Blue']);
  expect(box().value).toBe('');
});

test('removes only the chosen tag', () => {
  add('Red');
  add('Green');
  add('Blue');
  fireEvent.click(screen.getByRole('button', { name: 'Remove Green' }));
  expect(tags()).toEqual(['Red', 'Blue']);
  add('Green');
  expect(tags()).toEqual(['Red', 'Blue', 'Green']);
});
