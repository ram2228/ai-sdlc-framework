import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { HeatLine } from './HeatLine';

afterEach(cleanup);

const line = () => screen.getByRole('paragraph').textContent;

test.each([
  ['Oslo', -4, 'Oslo: -4 °C, frost'],
  ['Oslo', 5, 'Oslo: 5 °C, cold'],
  ['Rome', 17, 'Rome: 17 °C, mild'],
  ['Rome', 31, 'Rome: 31 °C, hot'],
])('%s, %i degrees: "%s"', (place, degrees, text) => {
  render(<HeatLine place={place} degrees={degrees} />);
  expect(line()).toBe(text);
});

test('follows other values', () => {
  const { rerender } = render(<HeatLine place="Oslo" degrees={3} />);
  expect(line()).toBe('Oslo: 3 °C, cold');
  rerender(<HeatLine place="Oslo" degrees={12} />);
  expect(line()).toBe('Oslo: 12 °C, mild');
  rerender(<HeatLine place="Rome" degrees={28} />);
  expect(line()).toBe('Rome: 28 °C, hot');
});
