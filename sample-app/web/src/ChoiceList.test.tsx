import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { ChoiceList } from './ChoiceList';

beforeEach(() => {
  render(<ChoiceList names={['Red', 'Green', 'Blue', 'Dark green']} />);
});
afterEach(cleanup);

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const filterBy = (value: string) => fireEvent.change(screen.getByLabelText('Filter'), { target: { value } });
const box = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name });

test('chooses and clears one name', () => {
  fireEvent.click(box('Red'));
  expect(box('Red').checked).toBe(true);
  expect(screen.getByText('1 chosen')).toBeTruthy();
  fireEvent.click(box('Red'));
  expect(screen.getByText('0 chosen')).toBeTruthy();
});

test('chooses and clears all names', () => {
  press('Choose all shown');
  expect(screen.getByText('4 chosen')).toBeTruthy();
  press('Clear all shown');
  expect(screen.getByText('0 chosen')).toBeTruthy();
});

test('changes only the names that are shown, and keeps the hidden ones', () => {
  fireEvent.click(box('Blue'));
  filterBy(' GREEN ');
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  press('Choose all shown');
  expect(screen.getByText('3 chosen')).toBeTruthy();
  press('Clear all shown');
  expect(screen.getByText('1 chosen')).toBeTruthy();
  filterBy('');
  expect(box('Blue').checked).toBe(true);
});

test('has no button when no name is shown', () => {
  filterBy('purple');
  expect(screen.queryByRole('button')).toBeNull();
});
