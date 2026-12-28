import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { ChooseNames } from './ChooseNames';

afterEach(cleanup);

const names = ['Green', 'Red', 'Blue'];
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const pressed = () => screen.getAllByRole('button').map((button) => `${button.textContent} ${button.getAttribute('aria-pressed')}`);

test('shows the names in the given order, and none is chosen', () => {
  const { container } = render(<ChooseNames names={names} />);
  expect(pressed()).toEqual(['Green false', 'Red false', 'Blue false']);
  expect(container.textContent).toBe('GreenRedBlue0 chosen');
});

test('a click chooses a name, and a second click takes that back', () => {
  const { container } = render(<ChooseNames names={names} />);
  press('Blue');
  press('Red');
  expect(pressed()).toEqual(['Green false', 'Red true', 'Blue true']);
  expect(container.textContent).toBe('GreenRedBlue2 chosen');
  press('Blue');
  expect(pressed()).toEqual(['Green false', 'Red true', 'Blue false']);
  expect(container.textContent).toBe('GreenRedBlue1 chosen');
});

test('keeps the choice when the page takes another name out', () => {
  const { container, rerender } = render(<ChooseNames names={names} />);
  press('Green');
  rerender(<ChooseNames names={['Green', 'Blue']} />);
  expect(pressed()).toEqual(['Green true', 'Blue false']);
  expect(container.textContent).toBe('GreenBlue1 chosen');
});
