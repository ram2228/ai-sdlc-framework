import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
  expect(document.activeElement).toBe(document.body);
});

test('uses the singular for one gate', async () => {
  respondWith(() => Response.json([gate(1)]));
  render(<App />);
  expect(await screen.findByText('1 gate')).toBeTruthy();
});

test('says there are no gates when the list is empty, instead of a count', async () => {
  respondWith(() => Response.json([]));
  render(<App />);
  expect(await screen.findByText('There are no gates yet.')).toBeTruthy();
  expect(screen.queryByText(/^\d+ gates?$/)).toBeNull();
});

test('shows no count while loading', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  render(<App />);
  expect(screen.getByText('Loading…')).toBeTruthy();
  expect(screen.queryByText(/^\d+ gates?$/)).toBeNull();
  expect(screen.queryByText('There are no gates yet.')).toBeNull();
  expect(document.activeElement).toBe(document.body);
});

const failThenHold = () => {
  let answer: (response: Response) => void = () => {};
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockImplementationOnce(() => new Promise<Response>((resolve) => (answer = resolve)));
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, answer: (response: Response) => answer(response) };
};

const clickTryAgain = async () => fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

const expectLoadingOnly = () => {
  expect(screen.getByText('Loading…')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
};

test('loads the gates on a second try', async () => {
  const api = failThenHold();
  render(<App />);
  await clickTryAgain();
  expectLoadingOnly();
  expect(api.fetchMock).toHaveBeenCalledTimes(2);
  expect(api.fetchMock).toHaveBeenLastCalledWith('/api/gates');

  api.answer(Response.json([gate(1), gate(2)]));
  expect(await screen.findByText('2 gates')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByText('2 gates'));
  expect(screen.getByText('Gate 2')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
});

test('shows the error and the button again when the second try fails', async () => {
  const api = failThenHold();
  render(<App />);
  await clickTryAgain();
  expectLoadingOnly();

  api.answer(new Response(null, { status: 500 }));
  expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.queryByText('Loading…')).toBeNull();
});

test('says so when the API fails, and shows no count', async () => {
  respondWith(() => new Response(null, { status: 500 }));
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');
  expect(screen.queryByText(/^\d+ gates?$/)).toBeNull();
  expect(screen.queryByText('There are no gates yet.')).toBeNull();
  expect(document.activeElement).toBe(document.body);
});

test('hides the questions and shows them again, and keeps the names', async () => {
  respondWith(() => Response.json([gate(1), gate(2)]));
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Hide questions' }));
  expect(screen.queryByText(/^Question \d\?$/)).toBeNull();
  expect(screen.getAllByText(/^Gate \d$/).map((name) => name.textContent)).toEqual(['Gate 1', 'Gate 2']);
  expect(screen.queryByRole('button', { name: 'Hide questions' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Show questions' }));
  expect(screen.getAllByText(/^Question \d\?$/)).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Hide questions' })).toBeTruthy();
});

test('has no button for the questions while loading', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  render(<App />);
  expect(screen.queryByRole('button', { name: /questions/ })).toBeNull();
});

test('has no button for the questions when the list is empty', async () => {
  respondWith(() => Response.json([]));
  render(<App />);
  await screen.findByText('There are no gates yet.');
  expect(screen.queryByRole('button', { name: /questions/ })).toBeNull();
});

test('has no button for the questions when loading fails', async () => {
  respondWith(() => new Response(null, { status: 500 }));
  render(<App />);
  await screen.findByRole('alert');
  expect(screen.queryByRole('button', { name: /questions/ })).toBeNull();
});
