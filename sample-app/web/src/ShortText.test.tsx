import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { ShortText } from './ShortText';

afterEach(cleanup);

const paragraph = () => screen.getByRole('paragraph').textContent;

test.each([
  ['one two three', 13],
  ['one two', 13],
  ['', 13],
])('shows "%s" whole within %i characters, without a button', (text, limit) => {
  render(<ShortText text={text} limit={limit} />);
  expect(paragraph()).toBe(text);
  expect(screen.queryByRole('button')).toBeNull();
});

test.each([
  [12, 'one two…'],
  [8, 'one two…'],
  [7, 'one two…'],
  [6, 'one…'],
  [3, 'one…'],
])('with a limit of %i it shows "%s"', (limit, expected) => {
  render(<ShortText text="one two three" limit={limit} />);
  expect(paragraph()).toBe(expected);
});

test('shows the whole text and the short one again', () => {
  render(<ShortText text="one two three" limit={8} />);
  const button = screen.getByRole('button', { name: 'Show more' });
  expect(button.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(button);
  expect(paragraph()).toBe('one two three');
  expect(button.textContent).toBe('Show less');
  expect(button.getAttribute('aria-expanded')).toBe('true');
  fireEvent.click(button);
  expect(paragraph()).toBe('one two…');
});
