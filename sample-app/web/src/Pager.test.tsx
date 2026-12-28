import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Pager } from './Pager';

afterEach(cleanup);

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const shown = () => screen.getAllByRole('listitem').map((item) => item.textContent);
const isDisabled = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name }).disabled;

test('goes through all pages and back', () => {
  render(<Pager names={['A', 'B', 'C', 'D', 'E']} size={2} />);
  expect(shown()).toEqual(['A', 'B']);
  expect(screen.getByText('Page 1 of 3')).toBeTruthy();
  expect(isDisabled('Previous')).toBe(true);

  press('Next');
  expect(shown()).toEqual(['C', 'D']);
  expect(isDisabled('Previous')).toBe(false);

  press('Next');
  expect(shown()).toEqual(['E']);
  expect(screen.getByText('Page 3 of 3')).toBeTruthy();
  expect(isDisabled('Next')).toBe(true);

  press('Previous');
  expect(shown()).toEqual(['C', 'D']);
});

test('shows the last page that still exists when the list gets shorter', () => {
  const { rerender } = render(<Pager names={['A', 'B', 'C', 'D', 'E']} size={2} />);
  press('Next');
  press('Next');
  rerender(<Pager names={['A', 'B', 'C']} size={2} />);
  expect(shown()).toEqual(['C']);
  expect(screen.getByText('Page 2 of 2')).toBeTruthy();
});

test('says so when the list is empty', () => {
  render(<Pager names={[]} size={2} />);
  expect(screen.getByText('Nothing to show.')).toBeTruthy();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});
