import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { FruitBasket } from './FruitBasket';

afterEach(cleanup);

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const basket = () => screen.queryAllByRole('listitem').map((item) => item.firstChild!.textContent);
const isEmpty = () => screen.queryByText('The basket is empty.') !== null;

test.each([[['Pear', 'Apple']], [['Plum', 'Fig', 'Lemon']]])('starts empty, with a button for each of %j', (fruits) => {
  render(<FruitBasket fruits={fruits} />);
  expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(fruits.map((fruit) => `Put in ${fruit}`));
  expect(basket()).toEqual([]);
  expect(isEmpty()).toBe(true);
});

test('counts every fruit, in the order in which they were put in', () => {
  render(<FruitBasket fruits={['Pear', 'Apple']} />);
  click('Put in Apple');
  expect(basket()).toEqual(['Apple: 1']);
  expect(isEmpty()).toBe(false);
  click('Put in Pear');
  click('Put in Apple');
  expect(basket()).toEqual(['Apple: 2', 'Pear: 1']);
});

test('takes out one fruit with every click', () => {
  render(<FruitBasket fruits={['Pear', 'Apple']} />);
  for (const name of ['Pear', 'Pear', 'Apple']) click(`Put in ${name}`);
  click('Take out Pear');
  expect(basket()).toEqual(['Pear: 1', 'Apple: 1']);
  click('Take out Pear');
  expect(basket()).toEqual(['Apple: 1']);
  click('Take out Apple');
  expect(basket()).toEqual([]);
  expect(isEmpty()).toBe(true);
  click('Put in Pear');
  expect(basket()).toEqual(['Pear: 1']);
});
