import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { NameLine } from './NameLine';

afterEach(cleanup);

test.each([
  [[], 'Nobody is here yet.'],
  [['Ann'], 'Ann is here.'],
  [['Ben', 'Ann'], 'Ben and Ann are here.'],
  [['Cid', 'Ann', 'Ben'], 'Cid, Ann and Ben are here.'],
  [['Dan', 'Cid', 'Ann', 'Ben'], 'Dan, Cid, Ann and Ben are here.'],
])('%j: "%s"', (names, text) => {
  const { container } = render(<NameLine names={names} />);
  expect(container.textContent).toBe(text);
});

test('follows another list', () => {
  const { container, rerender } = render(<NameLine names={['Ann', 'Ben', 'Cid']} />);
  rerender(<NameLine names={['Ann', 'Cid']} />);
  expect(container.textContent).toBe('Ann and Cid are here.');
  rerender(<NameLine names={[]} />);
  expect(container.textContent).toBe('Nobody is here yet.');
  rerender(<NameLine names={['Eve']} />);
  expect(container.textContent).toBe('Eve is here.');
});
