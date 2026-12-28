import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { PlaceList } from './PlaceList';

afterEach(cleanup);

const player = (name: string, points: number) => ({ name, points });
const lines = () => screen.getAllByRole('listitem').map((line) => line.textContent);

test('shows the player with the most points first', () => {
  render(<PlaceList players={[player('Ann', 9), player('Bo', 100), player('Cem', 20)]} />);
  expect(lines()).toEqual(['1. Bo: 100', '2. Cem: 20', '3. Ann: 9']);
});

test('gives players with the same points the same place, in the given order', () => {
  render(<PlaceList players={[player('Zoe', 4), player('Dan', 7), player('Ann', 4)]} />);
  expect(lines()).toEqual(['1. Dan: 7', '2. Zoe: 4', '2. Ann: 4']);
});

test('follows another list', () => {
  const { rerender } = render(<PlaceList players={[player('Ann', 1), player('Bo', 0)]} />);
  expect(lines()).toEqual(['1. Ann: 1', '2. Bo: 0']);
  rerender(<PlaceList players={[player('Ann', 1), player('Bo', 3)]} />);
  expect(lines()).toEqual(['1. Bo: 3', '2. Ann: 1']);
});

test('says so when nobody has played', () => {
  render(<PlaceList players={[]} />);
  expect(screen.getByText('Nobody has played yet.')).toBeTruthy();
  expect(screen.queryByRole('list')).toBeNull();
});
