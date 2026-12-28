import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { WordCount } from './WordCount';

afterEach(cleanup);

const box = () => screen.getByRole<HTMLTextAreaElement>('textbox');
const count = () => screen.getByRole('status').textContent;
const type = (value: string) => fireEvent.change(box(), { target: { value } });

test.each(['Your story', 'A short note'])('has the label "%s" and is empty at first', (label) => {
  render(<WordCount label={label} />);
  expect(screen.getByLabelText(label)).toBe(box());
  expect(box().value).toBe('');
  expect(count()).toBe('0 words');
});

test('counts again after every change', () => {
  render(<WordCount label="Your story" />);
  type('Hello');
  expect(count()).toBe('1 word');
  type('Hello there, world');
  expect(count()).toBe('3 words');
  type('');
  expect(count()).toBe('0 words');
});

test('counts no word twice when there are more spaces than needed', () => {
  render(<WordCount label="Your story" />);
  type('  two   words ');
  expect(count()).toBe('2 words');
  type('   ');
  expect(count()).toBe('0 words');
});
