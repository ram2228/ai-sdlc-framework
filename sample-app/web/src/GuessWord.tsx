import { useState } from 'react';

type Props = { question: string; answer: string };

// A question with a box for the answer.
export function GuessWord({ question, answer }: Props) {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);

  const change = (value: string) => {
    setText(value);
    // The message was about the old text.
    setChecked(false);
  };

  return (
    <div>
      <label>
        {question} <input value={text} onChange={(event) => change(event.target.value)} />
      </label>
      <button type="button" onClick={() => setChecked(true)}>
        Check
      </button>
      <p role="status">{checked && (text.trim() === answer ? 'That is right.' : 'Not yet.')}</p>
    </div>
  );
}
