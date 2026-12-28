import { useState } from 'react';

// Lets a visitor put short tags in a list.
export function TagList() {
  const [text, setText] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  const add = () => {
    const tag = text.trim();
    const known = tags.some((other) => other.toLowerCase() === tag.toLowerCase());
    if (tag !== '' && !known) setTags([...tags, tag]);
    setText('');
  };

  return (
    <section>
      <label>
        Tag <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button type="button" onClick={add}>
        Add
      </button>
      <ul>
        {tags.map((tag) => (
          <li key={tag}>
            <span>{tag}</span>
            <button type="button" onClick={() => setTags(tags.filter((other) => other !== tag))}>
              Remove {tag}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
