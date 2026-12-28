import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { ScoreTable } from './ScoreTable';

const row = (id: number, name: string, points: number) => ({ id, name, points });
const rows = [row(1, 'Cat', 10), row(2, 'ant', 9), row(3, 'Bee', 10), row(4, 'Dog', 100)];

beforeEach(() => {
  render(<ScoreTable rows={rows} />);
});
afterEach(cleanup);

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const names = () => screen.getAllByRole('row').slice(1).map((line) => line.firstChild?.textContent);
const order = (name: string) => screen.getByRole('columnheader', { name }).getAttribute('aria-sort');

test('starts in the given order', () => {
  expect(names()).toEqual(['Cat', 'ant', 'Bee', 'Dog']);
  expect([order('Name'), order('Points')]).toEqual([null, null]);
});

test('sorts by name, and the other way round on the second click', () => {
  press('Name');
  expect(names()).toEqual(['ant', 'Bee', 'Cat', 'Dog']);
  expect(order('Name')).toBe('ascending');
  press('Name');
  expect(names()).toEqual(['Dog', 'Cat', 'Bee', 'ant']);
  expect(order('Name')).toBe('descending');
  press('Name');
  expect(order('Name')).toBe('ascending');
});

test('sorts points as numbers and keeps equal rows in the given order both ways', () => {
  press('Name');
  press('Name');
  press('Points');
  expect(names()).toEqual(['ant', 'Cat', 'Bee', 'Dog']);
  expect([order('Name'), order('Points')]).toEqual([null, 'ascending']);
  press('Points');
  expect(names()).toEqual(['Dog', 'Cat', 'Bee', 'ant']);
  expect(rows.map((r) => r.id)).toEqual([1, 2, 3, 4]);
});
