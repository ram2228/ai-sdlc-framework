import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { CountBox } from './CountBox';

afterEach(cleanup);

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const press = (name: string) => fireEvent.click(button(name));
// The number, and which of the two buttons can be used.
const state = () => [screen.getByRole('status').textContent, !button('Less').disabled, !button('More').disabled];

test('has a label and starts with the smallest number', () => {
  render(<CountBox label="Chairs" smallest={2} greatest={8} step={3} />);
  expect(screen.getByRole('group', { name: 'Chairs' }).textContent).toBe('Less2More');
  expect(state()).toEqual(['2', false, true]);
});

test('"More" adds one step, up to the greatest number', () => {
  render(<CountBox label="Chairs" smallest={2} greatest={8} step={3} />);
  press('More');
  expect(state()).toEqual(['5', true, true]);
  press('More');
  expect(state()).toEqual(['8', true, false]);
});

test('"Less" takes one step away, down to the smallest number', () => {
  render(<CountBox label="Chairs" smallest={2} greatest={8} step={3} />);
  press('More');
  press('More');
  press('Less');
  expect(state()).toEqual(['5', true, true]);
  press('Less');
  expect(state()).toEqual(['2', false, true]);
});
