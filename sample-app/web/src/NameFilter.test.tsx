import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { NameFilter } from './NameFilter';

afterEach(cleanup);

// Not in the order of the alphabet, in either direction.
const names = ['Rose', 'Fern', 'Red Oak', 'Birch'];
const shown = () => screen.getAllByRole('listitem').map((line) => line.textContent);
// Everything the part shows, after typing the text.
const search = (value: string) => {
  const { container } = render(<NameFilter names={names} />);
  fireEvent.change(screen.getByLabelText('Search'), { target: { value } });
  return container.textContent;
};

test('shows all names in the given order at first', () => {
  const { container } = render(<NameFilter names={names} />);
  expect(screen.getByLabelText<HTMLInputElement>('Search').value).toBe('');
  expect(shown()).toEqual(['Rose', 'Fern', 'Red Oak', 'Birch']);
  expect(container.textContent).toBe('Search 4 of 4 namesRoseFernRed OakBirch');
});

test('shows only the names that contain the text, in the given order', () => {
  expect(search('r')).toBe('Search 4 of 4 namesRoseFernRed OakBirch');
  cleanup();
  expect(search('e')).toBe('Search 3 of 4 namesRoseFernRed Oak');
  expect(shown()).toEqual(['Rose', 'Fern', 'Red Oak']);
  cleanup();
  expect(search('rn')).toBe('Search 1 of 4 namesFern');
});

test('does not care about upper and lower case', () => {
  expect(search('ROSE')).toBe('Search 1 of 4 namesRose');
  cleanup();
  expect(search('birch')).toBe('Search 1 of 4 namesBirch');
});

test('leaves out spaces around the text, but not inside it', () => {
  expect(search('  fern ')).toBe('Search 1 of 4 namesFern');
  cleanup();
  expect(search('d o')).toBe('Search 1 of 4 namesRed Oak');
  cleanup();
  expect(search('do')).toBe('Search No name matches.');
  cleanup();
  expect(search('   ')).toBe('Search 4 of 4 namesRoseFernRed OakBirch');
});

test('says only that no name matches, and shows the names again after that', () => {
  expect(search('x')).toBe('Search No name matches.');
  expect(screen.queryByRole('list')).toBeNull();
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: '' } });
  expect(shown()).toEqual(['Rose', 'Fern', 'Red Oak', 'Birch']);
});
