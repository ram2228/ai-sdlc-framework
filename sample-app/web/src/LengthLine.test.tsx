import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { LengthLine } from './LengthLine';

afterEach(cleanup);

const line = () => screen.getByRole('paragraph').textContent;

test.each([
  ['Shelf', 1, 'Shelf: 1 centimetre'],
  ['Shelf', 45, 'Shelf: 45 centimetres'],
  ['Table', 101, 'Table: 1 metre 1 centimetre'],
  ['Table', 130, 'Table: 1 metre 30 centimetres'],
  ['Shelf', 200, 'Shelf: 2 metres'],
  ['Shelf', 305, 'Shelf: 3 metres 5 centimetres'],
])('%s, %i centimetres: "%s"', (label, centimetres, text) => {
  render(<LengthLine label={label} centimetres={centimetres} />);
  expect(line()).toBe(text);
});

test('follows another number', () => {
  const { rerender } = render(<LengthLine label="Table" centimetres={80} />);
  expect(line()).toBe('Table: 80 centimetres');
  rerender(<LengthLine label="Table" centimetres={120} />);
  expect(line()).toBe('Table: 1 metre 20 centimetres');
});
