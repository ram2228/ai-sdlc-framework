import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { CharacterBox } from './CharacterBox';

afterEach(cleanup);

const box = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Your idea' });
// Types the text, and gives back the line below, what the box holds and if a screen reader hears that it is wrong.
const type = (value: string) => {
  fireEvent.change(box(), { target: { value } });
  return [screen.getByRole('status').textContent, box().value, box().getAttribute('aria-invalid')];
};

test('starts empty, with the label and the whole limit', () => {
  const { container } = render(<CharacterBox label="Your idea" limit={5} />);
  expect(box().value).toBe('');
  expect(box().getAttribute('aria-invalid')).toBe('false');
  expect(container.textContent).toBe('Your idea 5 characters left');
});

test('says how many characters are left, also spaces count', () => {
  render(<CharacterBox label="Your idea" limit={5} />);
  expect(type('ab')).toEqual(['3 characters left', 'ab', 'false']);
  expect(type('ab c')).toEqual(['1 character left', 'ab c', 'false']);
  expect(type(' ab c')).toEqual(['0 characters left', ' ab c', 'false']);
});

test('says how many characters are too many, and keeps the text', () => {
  render(<CharacterBox label="Your idea" limit={3} />);
  expect(type('abcd')).toEqual(['1 character too many', 'abcd', 'true']);
  expect(type('abcdef')).toEqual(['3 characters too many', 'abcdef', 'true']);
  expect(type('abc')).toEqual(['0 characters left', 'abc', 'false']);
});
