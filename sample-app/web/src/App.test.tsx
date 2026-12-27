import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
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

test('stops waiting after 10 seconds, and gives a new try its own 10 seconds', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  render(<App />);
  await act(() => vi.advanceTimersByTimeAsync(9_999));
  expect(screen.queryByRole('alert')).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(screen.getByRole('alert').textContent).toContain('could not be loaded');

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await act(() => vi.advanceTimersByTimeAsync(9_999));
  expect(screen.getByText('Loading…')).toBeTruthy();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(screen.getByRole('alert')).toBeTruthy();
});

test('shows the gates when the answer comes in time', async () => {
  vi.useFakeTimers();
  const later = () => new Promise<Response>((resolve) => setTimeout(() => resolve(Response.json([gate(1), gate(2)])), 5_000));
  vi.stubGlobal('fetch', vi.fn(later));
  render(<App />);
  await act(() => vi.advanceTimersByTimeAsync(5_000));
  expect(screen.getByText('2 gates')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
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
