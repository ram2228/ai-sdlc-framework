import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('shows the gates from the API', async () => {
  const gates = [{ position: 1, name: 'Scope', question: 'Are we building the right thing?' }];
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(gates)));
  render(<App />);
  expect(await screen.findByText('Scope')).toBeTruthy();
});

test('says so when the API fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 500 })));
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');
});
