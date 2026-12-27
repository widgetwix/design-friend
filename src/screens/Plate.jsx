import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Arrow from '../components/Arrow';
import Room from '../components/Room';
import { answered, currentCard, FIRST_LOOK } from '../lib/session';
import { photoUrl } from '../lib/photoUrl';

const FAR_ENOUGH = 90; // px dragged before letting go counts as a swipe
const FAST_ENOUGH = 0.5; // px per ms, for a quick flick
const LEAVE_MS = 240;
const SAID = { keep: 'Kept', pass: 'Passed', skip: 'Not sure' };

const lessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Plate({ deck, session, send }) {
  const card = useMemo(() => currentCard(deck, session), [deck, session]);
  const done = answered(session);
  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState(null);
  const [said, setSaid] = useState('');
  const start = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Load the photo that each answer would lead to, so a swipe never waits.
  useEffect(() => {
    if (!card) return;
    for (const action of ['keep', 'pass', 'skip']) {
      const next = currentCard(deck, { ...session, history: [...session.history, { id: card.id, action }] });
      if (next?.photo) new Image().src = photoUrl(next);
    }
  }, [deck, session, card]);

  const answer = useCallback((action) => {
    if (!card || leaving) return;
    const finish = () => {
      setLeaving(null);
      setDrag(0);
      setSaid(`${SAID[action]}. Room ${Math.min(done + (action === 'skip' ? 1 : 2), session.target)} of ${session.target}.`);
      send({ type: 'swipe', id: card.id, action });
    };
    if (lessMotion()) {
      finish();
      return;
    }
    setLeaving(action);
    timer.current = setTimeout(finish, LEAVE_MS);
  }, [card, leaving, done, session.target, send]);

  const undo = useCallback(() => {
    if (leaving || !session.history.length) return;
    send({ type: 'undo' });
    setSaid('Last answer undone.');
  }, [leaving, session.history.length, send]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const actions = { ArrowRight: 'keep', ArrowLeft: 'pass', ArrowDown: 'skip' };
      if (actions[e.key]) {
        e.preventDefault();
        answer(actions[e.key]);
      } else if (e.key === 'Backspace') {
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, undo]);

  const onPointerDown = (e) => {
    if (leaving || (e.pointerType === 'mouse' && e.button !== 0)) return;
    start.current = { x: e.clientX, time: e.timeStamp };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (start.current) setDrag(e.clientX - start.current.x);
  };
  const onPointerUp = (e) => {
    if (!start.current) return;
    const moved = e.clientX - start.current.x;
    const speed = Math.abs(moved) / Math.max(1, e.timeStamp - start.current.time);
    start.current = null;
    if (Math.abs(moved) > FAR_ENOUGH || (Math.abs(moved) > 30 && speed > FAST_ENOUGH)) {
      answer(moved > 0 ? 'keep' : 'pass');
    } else {
      setDrag(0);
    }
  };
  const onPointerCancel = () => {
    start.current = null;
    setDrag(0);
  };

  if (!card) return null;
  const room = Math.min(done + 1, session.target);
  const style = leaving ? undefined : { transform: `translateX(${drag}px) rotate(${drag / 40}deg)` };
  // "Not sure" brings a new photo without moving the count, so say so.
  const swapped = session.history.at(-1)?.action === 'skip';
  const stamp = leaving ?? (drag > 24 ? 'keep' : drag < -24 ? 'pass' : null);

  return (
    <div className="spread plate">
      <header className="plate-head">
        <h1 tabIndex={-1} className="count">
          <span className="numeral">{String(room).padStart(2, '0')}</span>
          <span className="label">of {session.target} rooms</span>
        </h1>
        <button className="round" aria-label="Undo last answer" onClick={undo} disabled={!session.history.length}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 010 12h-3" /></svg>
        </button>
        <div className="progress" role="progressbar" aria-label="Quiz progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={session.target}>
          <div style={{ width: `${(done / session.target) * 100}%` }} />
        </div>
      </header>

      <div className="stack">
        <div className="mount under" aria-hidden="true" />
        <div
          key={card.id}
          className={`mount top ${leaving ? `leave-${leaving}` : ''} ${drag ? 'dragging' : ''}`}
          style={style}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <Room card={card} eager onBroken={() => send({ type: 'broken', id: card.id })} />
          {stamp && stamp !== 'skip' && (
            <span className={`stamp ${stamp}`} aria-hidden="true" style={{ opacity: leaving ? 1 : Math.min(1, Math.abs(drag) / FAR_ENOUGH) }}>
              {stamp === 'keep' ? 'Keep' : 'Pass'}
            </span>
          )}
        </div>
      </div>

      <div className="plate-foot">
        {swapped ? <p className="question swapped">Set aside. Here's another for room {room}.</p> : <p className="question">Would you live here?</p>}
        <div className="pair">
          <button className="button" onClick={() => answer('pass')}><Arrow back /><span>Pass</span></button>
          <button className="button primary" onClick={() => answer('keep')}><span>Keep</span><Arrow /></button>
        </div>
        <div className="quiet-row">
          <button className="quiet" onClick={() => answer('skip')}>Not sure</button>
          {done >= FIRST_LOOK && (
            <button className="quiet" onClick={() => send({ type: 'show', screen: 'feature' })}>See a first impression</button>
          )}
        </div>
        <p className="keys">Arrow keys work too: left to pass, right to keep, down if not sure.</p>
      </div>
      <p className="visually-hidden" role="status">{said}</p>
    </div>
  );
}
