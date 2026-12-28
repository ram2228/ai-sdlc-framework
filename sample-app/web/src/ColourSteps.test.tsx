import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { ColourSteps } from './ColourSteps';

afterEach(cleanup);

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const line = () => screen.getByRole('status').textContent;

test.each([[['Red', 'Blue', 'Green']], [['Grey', 'Black']]])('shows %j in this order, and none is chosen', (colours) => {
  render(<ColourSteps colours={colours} />);
  expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([...colours, 'Back']);
  expect(line()).toBe('No colour is chosen.');
  expect(button('Back').disabled).toBe(true);
});

test('chooses the colour of the last click', () => {
  render(<ColourSteps colours={['Red', 'Blue']} />);
  click('Red');
  expect(line()).toBe('Red is chosen.');
  click('Blue');
  expect(line()).toBe('Blue is chosen.');
});

test('goes back one change with every click, up to the start', () => {
  render(<ColourSteps colours={['Red', 'Blue', 'Green']} />);
  for (const colour of ['Red', 'Blue', 'Red', 'Green']) click(colour);
  for (const colour of ['Red', 'Blue', 'Red']) {
    click('Back');
    expect(line()).toBe(`${colour} is chosen.`);
  }
  click('Back');
  expect(line()).toBe('No colour is chosen.');
  expect(button('Back').disabled).toBe(true);
});

test('keeps the colour when it is clicked again', () => {
  render(<ColourSteps colours={['Red', 'Blue']} />);
  click('Blue');
  click('Blue');
  expect(line()).toBe('Blue is chosen.');
});
