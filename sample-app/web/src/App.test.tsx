import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const gate = (position: number) => ({ position, name: `Gate ${position}`, question: `Question ${position}?` });
const respondWith = (response: () => Response) => vi.stubGlobal('fetch', vi.fn(async () => response()));

test('shows the gates from the API and how many there are', async () => {
  respondWith(() => Response.json([gate(1), gate(2), gate(3)]));
  render(<App />);
  expect(await screen.findByText('3 gates')).toBeTruthy();
  expect(screen.getByText('Gate 2')).toBeTruthy();
});

test('uses the singular for one gate', async () => {
  respondWith(() => Response.json([gate(1)]));
  render(<App />);
  expect(await screen.findByText('1 gate')).toBeTruthy();
});

test('shows no count while loading', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  render(<App />);
  expect(screen.getByText('Loading…')).toBeTruthy();
  expect(screen.queryByText(/^\d+ gates?$/)).toBeNull();
});

test('says so when the API fails, and shows no count', async () => {
  respondWith(() => new Response(null, { status: 500 }));
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');
  expect(screen.queryByText(/^\d+ gates?$/)).toBeNull();
});
