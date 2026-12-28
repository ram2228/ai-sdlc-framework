import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { TwoTeams } from './TwoTeams';

afterEach(cleanup);

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const shown = (label: string) =>
  within(screen.getByRole('list', { name: label }))
    .queryAllByRole('button')
    .map((button) => button.textContent);

test.each([[['Cid', 'Ann', 'Ben']], [['Dan', 'Eve']]])('at first all of %j are waiting', (names) => {
  render(<TwoTeams names={names} />);
  expect(shown('Waiting')).toEqual(names);
  expect(shown('Team')).toEqual([]);
});

test('puts a name at the end of the team', () => {
  render(<TwoTeams names={['Cid', 'Ann', 'Ben']} />);
  click('Ben');
  expect(shown('Waiting')).toEqual(['Cid', 'Ann']);
  expect(shown('Team')).toEqual(['Ben']);
  click('Cid');
  expect(shown('Waiting')).toEqual(['Ann']);
  expect(shown('Team')).toEqual(['Ben', 'Cid']);
  click('Ann');
  expect(shown('Waiting')).toEqual([]);
  expect(shown('Team')).toEqual(['Ben', 'Cid', 'Ann']);
});

test('puts a name back in its old place', () => {
  render(<TwoTeams names={['Cid', 'Ann', 'Ben']} />);
  click('Ann');
  click('Ann');
  expect(shown('Waiting')).toEqual(['Cid', 'Ann', 'Ben']);
  expect(shown('Team')).toEqual([]);
});
