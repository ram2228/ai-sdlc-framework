import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SuggestionBox } from './SuggestionBox';

const names = ['Anna', 'Annette', 'Ben'];
const answerFor = (url: string) => {
  const text = new URL(url, 'http://localhost').searchParams.get('text') ?? '';
  return Response.json(
    names.filter((name) => name.toLowerCase().startsWith(text.toLowerCase())).map((name) => ({ id: `id-${name}`, label: name })),
  );
};
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock = vi.fn(async (url: string) => answerFor(url));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const show = () => {
  const onChoose = vi.fn();
  render(<SuggestionBox label="Person" onChoose={onChoose} />);
  return onChoose;
};
const type = (value: string) => fireEvent.change(screen.getByLabelText('Person'), { target: { value } });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const shown = () => screen.queryAllByRole('button').map((button) => button.textContent);

test('shows suggestions after a pause in typing', async () => {
  show();
  type('An');
  await wait(299);
  expect(fetchMock).not.toHaveBeenCalled();
  await wait(1);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(shown()).toEqual(['Anna', 'Annette']);
});

test('asks only for the last text when the visitor types quickly', async () => {
  show();
  type('An');
  await wait(100);
  type('Ann');
  await wait(100);
  type('Anne');
  await wait(300);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/suggestions?text=Anne&limit=8');
  expect(shown()).toEqual(['Annette']);
});

test('shows other suggestions for another text', async () => {
  show();
  type('An');
  await wait(300);
  type('Be');
  await wait(300);
  expect(shown()).toEqual(['Ben']);
});

test('does not ask for less than two characters, and clears the list', async () => {
  show();
  type('An');
  await wait(300);
  type(' A ');
  await wait(300);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(shown()).toEqual([]);
});

test('says that it searches, and that nothing was found', async () => {
  let answer: (response: Response) => void = () => {};
  fetchMock.mockImplementationOnce(() => new Promise<Response>((resolve) => (answer = resolve)));
  show();
  type('Xy');
  await wait(300);
  expect(screen.getByRole('status').textContent).toBe('Searching…');
  answer(Response.json([]));
  await wait(0);
  expect(screen.getByRole('status').textContent).toBe('Nothing found.');
});

test.each([
  ['an error status', () => new Response(null, { status: 500 })],
  ['an answer in another form', () => Response.json([{ id: 1 }])],
])('says so when the search fails with %s', async (_, response) => {
  fetchMock.mockImplementationOnce(async () => response());
  show();
  type('An');
  await wait(300);
  expect(screen.getByRole('status').textContent).toContain('does not work right now');
  expect(shown()).toEqual([]);
});

test('choosing a suggestion fills the box, closes the list and tells the page', async () => {
  const onChoose = show();
  type('An');
  await wait(300);
  fireEvent.click(screen.getByRole('button', { name: 'Annette' }));
  await wait(300);
  expect((screen.getByLabelText('Person') as HTMLInputElement).value).toBe('Annette');
  expect(onChoose).toHaveBeenCalledExactlyOnceWith('id-Annette');
  expect(shown()).toEqual([]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
