import { useState } from 'react';
import { savePdf } from '../lib/savePdf';
import Arrow from './Arrow';

const today = () => new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

// "getContent" is called on tap, so the file always matches what is on screen.
export default function PdfButton({ header, getContent, disabled = false, hint = '' }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const download = async () => {
    if (busy) return;
    setBusy(true);
    setNote('Making your PDF…');
    setNote(await savePdf(header, { ...getContent(), date: today() }));
    setBusy(false);
  };
  return (
    <>
      <button className="button primary" onClick={download} disabled={disabled} aria-disabled={busy}><span>Download as PDF</span><Arrow down /></button>
      <p className="note centered" role="status">{note || hint}</p>
    </>
  );
}
