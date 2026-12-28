import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { TextPicker } from './TextPicker';

afterEach(cleanup);

const sun = { id: 7, title: 'Sun', text: 'It is warm.' };
const rain = { id: 3, title: 'Rain', text: 'Take a coat.' };
const snow = { id: 9, title: 'Snow', text: 'Mind your step.' };
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const text = () => screen.getByRole('status').textContent;

test('shows the titles in the given order, and no text at first', () => {
  render(<TextPicker entries={[sun, rain, snow]} />);
  expect(screen.getAllByRole('listitem').map((line) => line.textContent)).toEqual(['Sun', 'Rain', 'Snow']);
  expect(text()).toBe('Choose a title.');
});

test('shows the text of the title that was clicked last', () => {
  render(<TextPicker entries={[sun, rain, snow]} />);
  press('Rain');
  expect(text()).toBe('Take a coat.');
  press('Snow');
  expect(text()).toBe('Mind your step.');
});

test('keeps the text when the page adds a title', () => {
  const { rerender } = render(<TextPicker entries={[sun, rain]} />);
  press('Rain');
  rerender(<TextPicker entries={[sun, rain, snow]} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  expect(text()).toBe('Take a coat.');
});

test('asks again when the page takes the chosen title out', () => {
  const { rerender } = render(<TextPicker entries={[sun, rain]} />);
  press('Rain');
  rerender(<TextPicker entries={[sun]} />);
  expect(text()).toBe('Choose a title.');
});
