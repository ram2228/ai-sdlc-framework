import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { GuessWord } from './GuessWord';

afterEach(cleanup);

const box = () => screen.getByRole<HTMLInputElement>('textbox');
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const check = () => fireEvent.click(screen.getByRole('button', { name: 'Check' }));
const message = () => screen.getByRole('status').textContent;

test.each(['What is red?', 'Who sings?'])('asks "%s", with an empty box and no message', (question) => {
  render(<GuessWord question={question} answer="Rose" />);
  expect(screen.getByLabelText(question)).toBe(box());
  expect(box().value).toBe('');
  expect(message()).toBe('');
});

test.each(['Rose', 'Red bird'])('knows that "%s" is right, also with spaces around it', (answer) => {
  render(<GuessWord question="What is it?" answer={answer} />);
  type(answer);
  expect(message()).toBe('');
  check();
  expect(message()).toBe('That is right.');
  type(`  ${answer} `);
  check();
  expect(message()).toBe('That is right.');
});

test.each(['', ' ', 'rose', 'Ros', 'Roses', 'Ro se'])('says "Not yet." for "%s"', (value) => {
  render(<GuessWord question="What is it?" answer="Rose" />);
  type(value);
  check();
  expect(message()).toBe('Not yet.');
});

test('takes the message away when the text changes, and keeps the text', () => {
  render(<GuessWord question="What is it?" answer="Rose" />);
  type('Fern');
  check();
  expect(box().value).toBe('Fern');
  type('Rose');
  expect(message()).toBe('');
  check();
  expect(message()).toBe('That is right.');
  type('Rosen');
  expect(message()).toBe('');
});
