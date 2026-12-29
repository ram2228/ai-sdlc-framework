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

test.each([
  { gates: [gate(1), gate(2)], sentence: 'Gate 2 is the last gate.' },
  // Out of position order: the last in the list counts, not the highest position.
  { gates: [gate(3), gate(1), gate(2)], sentence: 'Gate 2 is the last gate.' },
  { gates: [gate(1), gate(2), gate(3), gate(4)], sentence: 'Gate 4 is the last gate.' },
])('names the last gate in a list of $gates.length, under the list', async ({ gates, sentence }) => {
  respondWith(() => Response.json(gates));
  render(<App />);
  const text = await screen.findByText(sentence);
  expect(screen.getByRole('list').compareDocumentPosition(text)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test.each([
  { gates: [gate(1), gate(2)], sentence: 'Gate 1 is the first gate.' },
  // Out of position order: the first in the list counts, not the lowest position.
  { gates: [gate(3), gate(1), gate(2)], sentence: 'Gate 3 is the first gate.' },
])('says "$sentence" between the count and the list', async ({ gates, sentence }) => {
  respondWith(() => Response.json(gates));
  render(<App />);
  const text = await screen.findByText(sentence);
  const count = screen.getByText(`${gates.length} gates`);
  expect(count.compareDocumentPosition(text)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(text.compareDocumentPosition(screen.getByRole('list'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test.each([
  { kind: 'a list of one',gates: [gate(1)], places: ['Gate 1 1 of 1'] },
  { kind: 'a list of two', gates: [gate(1), gate(2)], places: ['Gate 1 1 of 2', 'Gate 2 2 of 2'] },
  {
    kind: 'a list of four',
    gates: [gate(1), gate(2), gate(3), gate(4)],
    places: ['Gate 1 1 of 4', 'Gate 2 2 of 4', 'Gate 3 3 of 4', 'Gate 4 4 of 4'],
  },
  {
    kind: 'position numbers out of order',
    gates: [gate(30), gate(10), gate(20)],
    places: ['Gate 30 1 of 3', 'Gate 10 2 of 3', 'Gate 20 3 of 3'],
  },
])('shows the place of each gate after its name, for $kind', async ({ gates, places }) => {
  respondWith(() => Response.json(gates));
  render(<App />);
  const items = await screen.findAllByRole('listitem');
  // The question is in the span, so what is left is the name and then the place.
  expect(items.map((item) => item.textContent?.replace(item.querySelector('span')!.textContent!, ''))).toEqual(places);
});

test.each([
  { kind: 'empty', question: '' },
  { kind: 'only spaces', question: '   ' },
])('says a gate has no question yet when it is $kind, and leaves the others as they are', async ({ question }) => {
  // The spaces around the normal question show that it is not trimmed.
  respondWith(() => Response.json([{ ...gate(1), question }, { ...gate(2), question: ' Question 2? ' }]));
  render(<App />);
  await screen.findByText('2 gates');
  const [without, normal] = screen.getAllByRole('listitem');
  expect(without.querySelector('span')?.textContent).toBe('No question yet.');
  expect(normal.querySelector('span')?.textContent).toBe(' Question 2? ');
});

test('uses the singular for one gate, and names no first or last gate', async () => {
  respondWith(() => Response.json([gate(1)]));
  render(<App />);
  expect(await screen.findByText('1 gate')).toBeTruthy();
  expect(screen.queryByText(/is the first gate\./)).toBeNull();
  expect(screen.queryByText(/is the last gate\./)).toBeNull();
});

test('says there are no gates when the list is empty, instead of a count', async () => {
  respondWith(() => Response.json([]));
  render(<App />);
  expect(await screen.findByText('There are no gates yet.')).toBeTruthy();
  expect(screen.queryByText(/^\d+ gates?$/)).toBeNull();
  expect(screen.queryByText(/is the first gate\./)).toBeNull();
  expect(screen.queryByText(/is the last gate\./)).toBeNull();
});

test('shows no count while loading', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  render(<App />);
  expect(screen.getByText('Loading…')).toBeTruthy();
  expect(screen.queryByText(/^\d+ gates?$/)).toBeNull();
  expect(screen.queryByText('There are no gates yet.')).toBeNull();
  expect(screen.queryByText(/is the first gate\./)).toBeNull();
  expect(screen.queryByText(/is the last gate\./)).toBeNull();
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
  expect(screen.queryByText(/is the first gate\./)).toBeNull();
  expect(screen.queryByText(/is the last gate\./)).toBeNull();
  expect(document.activeElement).toBe(document.body);
});
