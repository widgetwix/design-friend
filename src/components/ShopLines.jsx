import { useState } from 'react';
import { copyText } from '../lib/share';

// Search terms to copy. A line can carry the clipping it came from.
export default function ShopLines({ lines }) {
  const [copied, setCopied] = useState('');
  const copy = async (term) => setCopied((await copyText(term)) ? term : '');
  return (
    <div className="lines">
      {lines.map(({ term, picture }) => (
        <button key={term} className={picture ? 'pictured' : ''} onClick={() => copy(term)}>
          {picture}
          <span>{term}</span>
          <span className="label accent">{copied === term ? 'Copied' : 'Copy'}</span>
        </button>
      ))}
      <p className="visually-hidden" role="status">{copied && `Copied "${copied}"`}</p>
    </div>
  );
}
