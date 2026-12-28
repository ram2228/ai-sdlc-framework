import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { MarkWord } from './MarkWord';

afterEach(cleanup);

// The whole text, with the marked places in brackets.
const show = (text: string, word: string) => {
  const { container } = render(<MarkWord text={text} word={word} />);
  expect(container.textContent).toBe(text);
  container.querySelectorAll('mark').forEach((mark) => mark.replaceWith(`[${mark.textContent}]`));
  return container.textContent;
};

test('marks the word and shows the whole text', () => {
  expect(show('The red house is old.', 'red')).toBe('The [red] house is old.');
});

test('marks the word at the beginning and at the end', () => {
  expect(show('red house', 'red')).toBe('[red] house');
  expect(show('a red', 'red')).toBe('a [red]');
});

test('marks the word also inside a longer word', () => {
  expect(show('We shared it.', 'red')).toBe('We sha[red] it.');
});

test('marks nothing in other upper and lower case', () => {
  expect(show('Red RED', 'red')).toBe('Red RED');
});

test('marks nothing when the word is empty or not in the text', () => {
  expect(show('The red house', '')).toBe('The red house');
  expect(show('The red house', 'blue')).toBe('The red house');
});
