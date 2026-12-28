type Answer = { id: number; name: string; votes: number };

const inWords = (votes: number) => (votes === 1 ? '1 vote' : `${votes} votes`);

// Shows the result of a vote. Every answer with the highest number of votes is marked.
export function VoteList({ answers }: { answers: Answer[] }) {
  if (answers.length === 0) return <p>There are no answers yet.</p>;

  const votes = answers.map((answer) => answer.votes);
  const highest = Math.max(...votes);
  const total = votes.reduce((sum, count) => sum + count, 0);

  return (
    <section>
      <ul>
        {answers.map((answer) => (
          <li key={answer.id}>
            {answer.name}: {inWords(answer.votes)}
            {highest > 0 && answer.votes === highest && <strong> (most votes)</strong>}
          </li>
        ))}
      </ul>
      <p>In total: {inWords(total)}</p>
    </section>
  );
}
