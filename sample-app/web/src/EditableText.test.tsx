import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { EditableText } from './EditableText';

afterEach(cleanup);

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const box = () => screen.getByLabelText<HTMLInputElement>('title');
const type = (value: string) => fireEvent.change(box(), { target: { value } });

test('saves the text without spaces around it', () => {
  const onSave = vi.fn();
  const { rerender } = render(<EditableText label="title" value="Old" onSave={onSave} />);
  press('Edit title');
  expect(box().value).toBe('Old');
  type('  New ');
  press('Save');
  expect(onSave.mock.calls).toEqual([['New']]);
  rerender(<EditableText label="title" value="New" onSave={onSave} />);
  expect(screen.getByText('New')).toBeTruthy();
  expect(screen.queryByRole('textbox')).toBeNull();
});

test('forgets what was typed after "Cancel"', () => {
  const onSave = vi.fn();
  render(<EditableText label="title" value="Old" onSave={onSave} />);
  press('Edit title');
  type('Something else');
  press('Cancel');
  expect(screen.getByText('Old')).toBeTruthy();
  press('Edit title');
  expect(box().value).toBe('Old');
  expect(onSave).not.toHaveBeenCalled();
});

test('does not save an empty text', () => {
  render(<EditableText label="title" value="Old" onSave={vi.fn()} />);
  press('Edit title');
  type('   ');
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save' }).disabled).toBe(true);
});
