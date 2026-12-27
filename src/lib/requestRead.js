// Asks for the written read. Three ways, in this order:
//  - on claude.ai it asks Claude through the page, on the visitor's own plan
//  - with VITE_READ_URL set, it asks our own server (server/), which the owner
//    pays for. The public site leaves this off, so nobody's AI use costs them
//  - with neither, the caller uses the standard notes, which cost nothing
import { askPage } from './claudePage';
import { writeRead } from './editor';

const SERVER = import.meta.env.VITE_READ_URL;
const PATIENCE = 60_000;

async function fromPreview(facts, signal) {
  const sample = await askPage('sample');
  if (!sample) throw new Error('Claude is not available here');
  return writeRead((text) => sample.json(text, { signal, modelTier: 'default' }), facts);
}

async function fromServer(history, marks, signal) {
  const response = await fetch(SERVER, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    // Swipes, circled items and notes only. The drawn lines stay here.
    body: JSON.stringify({ history, marks: marks.map((m) => ({ ...m, path: undefined })) }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)]),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return (await response.json()).paragraphs;
}

export const canAsk = () => Boolean(SERVER || (import.meta.env.MODE === 'preview' && window.claude));

export function requestRead({ facts, history, marks, signal }) {
  return SERVER ? fromServer(history, marks, signal) : fromPreview(facts, signal);
}
