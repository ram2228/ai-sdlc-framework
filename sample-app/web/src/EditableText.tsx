import { useState } from 'react';

type Props = { label: string; value: string; onSave: (value: string) => void };

// Shows a text that can be changed in place. The parent keeps the text and passes it in again after saving.
export function EditableText({ label, value, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const save = () => {
    onSave(draft.trim());
    setEditing(false);
  };

  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  if (!editing) {
    return (
      <p>
        <span>{value}</span>{' '}
        <button type="button" onClick={() => setEditing(true)}>
          Edit {label}
        </button>
      </p>
    );
  }

  return (
    <p>
      <label>
        {label} <input value={draft} onChange={(event) => setDraft(event.target.value)} />
      </label>
      <button type="button" disabled={draft.trim() === ''} onClick={save}>
        Save
      </button>
      <button type="button" onClick={cancel}>
        Cancel
      </button>
    </p>
  );
}
