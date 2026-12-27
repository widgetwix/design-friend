import { useEffect, useRef, useState } from 'react';
import { LABEL_LENGTH } from '../lib/marks';
import Close from './Close';

const plain = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase();

// Asks which object they mean: the likeliest first, then everything in the room,
// or their own words for it.
export default function Chooser({ title, likely, items, onPick, onName, onClose }) {
  const [typed, setTyped] = useState('');
  const heading = useRef(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const words = plain(typed);
  const first = likely.filter((i) => items.includes(i));
  const rest = items.filter((i) => !first.includes(i)).sort((a, b) => a.name.localeCompare(b.name));
  const shown = [...first, ...rest].filter((i) => plain(i.name).includes(words));
  const exact = items.find((i) => plain(i.name) === words);

  const submit = (e) => {
    e.preventDefault();
    if (exact) onPick(exact);
    else if (words) onName(typed.trim().replace(/\s+/g, ' '));
  };

  return (
    <form className="chooser" onSubmit={submit}>
      <div className="chooser-head">
        <h2 ref={heading} tabIndex={-1}>{title}</h2>
        <button type="button" className="erase" aria-label="Close the list" onClick={onClose}><Close /></button>
      </div>
      <input
        className="note-line"
        type="text"
        aria-label="Find it, or type your own words"
        placeholder="Find it, or type your own words"
        maxLength={LABEL_LENGTH}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
      />
      <ul className="choices">
        {words && !exact && <li><button type="submit" className="own">Use "{typed.trim()}"</button></li>}
        {shown.map((i) => <li key={i.id}><button type="button" onClick={() => onPick(i)}>{i.name}</button></li>)}
      </ul>
    </form>
  );
}
