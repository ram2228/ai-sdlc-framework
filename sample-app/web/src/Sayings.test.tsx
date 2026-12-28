import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { Sayings } from './Sayings';

let container: HTMLElement;
beforeEach(() => {
  cleanup();
  ({ container } = render(<Sayings sayings={['Less is more.', 'Start small.', 'Ask early.']} />));
});

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

test('shows only the first saying at first', () => {
  expect(container.textContent).toBe('Less is more.1 of 3BackNext');
});

test('"Next" shows every saying in the given order, and then the first one again', () => {
  press('Next');
  expect(container.textContent).toBe('Start small.2 of 3BackNext');
  press('Next');
  expect(container.textContent).toBe('Ask early.3 of 3BackNext');
  press('Next');
  expect(container.textContent).toBe('Less is more.1 of 3BackNext');
});

test('"Back" goes round in the other direction', () => {
  press('Next');
  press('Next');
  press('Back');
  expect(container.textContent).toBe('Start small.2 of 3BackNext');
  press('Back');
  expect(container.textContent).toBe('Less is more.1 of 3BackNext');
});
