import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Answers } from './Answers';

afterEach(cleanup);

const items = [
  { id: 7, question: 'Who decides?', answer: 'A person.' },
  { id: 3, question: 'Who tests?', answer: 'A program.' },
  { id: 5, question: 'Who writes?', answer: 'An assistant.' },
];
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
// The text of every line, with its answer if that is shown, and what a screen reader hears.
const lines = () => screen.getAllByRole('listitem').map((line) => line.textContent);
const expanded = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-expanded'));

test('shows all questions in the given order, without answers', () => {
  render(<Answers items={items} />);
  expect(lines()).toEqual(['Who decides?', 'Who tests?', 'Who writes?']);
  expect(expanded()).toEqual(['false', 'false', 'false']);
});

test('shows one answer at once, under its own question', () => {
  render(<Answers items={items} />);
  press('Who tests?');
  expect(lines()).toEqual(['Who decides?', 'Who tests?A program.', 'Who writes?']);
  expect(expanded()).toEqual(['false', 'true', 'false']);
  press('Who decides?');
  expect(lines()).toEqual(['Who decides?A person.', 'Who tests?', 'Who writes?']);
  expect(expanded()).toEqual(['true', 'false', 'false']);
});

test('hides the answer on the second click', () => {
  render(<Answers items={items} />);
  press('Who writes?');
  press('Who writes?');
  expect(lines()).toEqual(['Who decides?', 'Who tests?', 'Who writes?']);
  expect(expanded()).toEqual(['false', 'false', 'false']);
});

test('keeps the same answer when the order changes', () => {
  const { rerender } = render(<Answers items={items} />);
  press('Who tests?');
  rerender(<Answers items={[items[1], items[0], items[2]]} />);
  expect(lines()).toEqual(['Who tests?A program.', 'Who decides?', 'Who writes?']);
});

test('says so when there are no questions', () => {
  render(<Answers items={[]} />);
  expect(screen.getByText('There are no questions yet.')).toBeTruthy();
  expect(screen.queryByRole('list')).toBeNull();
});
