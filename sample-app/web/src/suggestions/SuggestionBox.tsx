import { useId, useState } from 'react';
import { useSuggestions } from './useSuggestions';

type Props = { label: string; onChoose: (id: string) => void };

/** A text box with suggestions below it. Choosing one puts its name in the box. */
export function SuggestionBox({ label, onChoose }: Props) {
  const inputId = useId();
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const { items, status } = useSuggestions(chosen === null ? text : '');

  const type = (value: string) => {
    setChosen(null);
    setText(value);
  };

  const choose = (id: string, name: string) => {
    setChosen(id);
    setText(name);
    onChoose(id);
  };

  return (
    <div>
      <label htmlFor={inputId}>{label}</label>
      <input id={inputId} type="text" autoComplete="off" value={text} onChange={(event) => type(event.target.value)} />
      <p role="status">
        {status === 'loading' && 'Searching…'}
        {status === 'ready' && items.length === 0 && 'Nothing found.'}
        {status === 'failed' && 'The search does not work right now. Please try again.'}
      </p>
      {items.length > 0 && (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => choose(item.id, item.label)}>
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
