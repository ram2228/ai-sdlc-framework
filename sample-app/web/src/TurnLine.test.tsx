import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { TurnLine } from './TurnLine';

afterEach(cleanup);

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }));
const line = () => screen.getByRole('status').textContent;

test.each([[['Ann']], [['Ben', 'Ann']], [['Cid', 'Ann', 'Ben']]])('goes through %j again and again', (names) => {
  render(<TurnLine names={names} />);
  for (const name of [...names, ...names, ...names]) {
    expect(line()).toBe(`Now: ${name}`);
    next();
  }
});
