import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { SuggestBox } from './SuggestBox';

afterEach(cleanup);

const box = () => screen.getByRole<HTMLInputElement>('textbox');
const type = (value: string) => fireEvent.change(box(), { target: { value } });

test.each([
  ['Team', 'Red birds'],
  ['Song', 'Spring'],
])('the box "%s" starts with "%s"', (label, suggestion) => {
  render(<SuggestBox label={label} suggestion={suggestion} />);
  expect(screen.getByText(label)).toBeTruthy();
  expect(screen.getByLabelText(label)).toBe(box());
  expect(box().value).toBe(suggestion);
});

test('follows another suggestion while the visitor has not typed', () => {
  const { rerender } = render(<SuggestBox label="Team" suggestion="Red birds" />);
  rerender(<SuggestBox label="Team" suggestion="Blue birds" />);
  expect(box().value).toBe('Blue birds');
});

test('keeps what the visitor typed, also when the suggestion changes', () => {
  const { rerender } = render(<SuggestBox label="Team" suggestion="Red birds" />);
  type('Red foxes');
  expect(box().value).toBe('Red foxes');
  rerender(<SuggestBox label="Team" suggestion="Blue birds" />);
  expect(box().value).toBe('Red foxes');
  type('Old foxes');
  expect(box().value).toBe('Old foxes');
});
