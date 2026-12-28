import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { NamePairs } from './NamePairs';

afterEach(cleanup);

const pairs = () => screen.queryAllByRole('listitem').map((item) => item.textContent);

test.each([
  [['Ann'], ['Ann is alone']],
  [['Cid', 'Ann'], ['Cid and Ann']],
  [['Cid', 'Ann', 'Ben'], ['Cid and Ann', 'Ben is alone']],
  [['Dan', 'Cid', 'Eve', 'Ann'], ['Dan and Cid', 'Eve and Ann']],
])('puts %j into pairs: %j', (names, expected) => {
  render(<NamePairs names={names} />);
  expect(pairs()).toEqual(expected);
});

test('says only that there are no names', () => {
  const { container } = render(<NamePairs names={[]} />);
  expect(container.textContent).toBe('There are no names yet.');
});

test('follows another list', () => {
  const { container, rerender } = render(<NamePairs names={['Ann', 'Ben', 'Cid']} />);
  expect(pairs()).toEqual(['Ann and Ben', 'Cid is alone']);
  rerender(<NamePairs names={['Ben', 'Cid', 'Ann', 'Dan']} />);
  expect(pairs()).toEqual(['Ben and Cid', 'Ann and Dan']);
  rerender(<NamePairs names={[]} />);
  expect(container.textContent).toBe('There are no names yet.');
});
