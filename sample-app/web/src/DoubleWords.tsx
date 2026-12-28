type Props = { words: string[] };

// Says which words stand in a list more than once.
export function DoubleWords({ words }: Props) {
  // Only the first of several equal words is kept, and only when there is another one after it.
  const doubles = words.filter((word, i) => words.indexOf(word) === i && words.lastIndexOf(word) > i);
  if (doubles.length === 0) return <p>Every word is there only once.</p>;
  return (
    <div>
      <p>More than once:</p>
      <ul>
        {doubles.map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>
    </div>
  );
}
