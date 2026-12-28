import { Fragment } from 'react';

// Shows a text and marks every place where the word stands.
export function MarkWord({ text, word }: { text: string; word: string }) {
  // An empty word stands nowhere. Without this line the text would fall into single letters.
  if (word === '') return <p>{text}</p>;

  return (
    <p>
      {text.split(word).map((piece, index) => (
        <Fragment key={index}>
          {index > 0 && <mark>{word}</mark>}
          {piece}
        </Fragment>
      ))}
    </p>
  );
}
