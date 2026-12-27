import { useEffect, useRef, useState } from 'react';
import Arrow from '../components/Arrow';
import Chooser from '../components/Chooser';
import Clipping from '../components/Clipping';
import Close from '../components/Close';
import Icon from '../components/Icon';
import Pad from '../components/Pad';
import Room from '../components/Room';
import { isWhole, itemsFor, joinPaths, markName } from '../lib/items';
import { MAX_PER_ROOM, NOTE_LENGTH, REASONS } from '../lib/marks';

const WAS = { keep: 'You kept this room', pass: 'You passed on this room', skip: "You weren't sure" };
const ASK = {
  keep: ['What do you love?', 'What would you leave out?'],
  pass: ['What would you leave out?', 'Anything you love?'],
  skip: ['What do you love?', 'What would you leave out?'],
};
const SAYS = { love: 'Love it', leave: 'Leave it out' };
const FULL = `${MAX_PER_ROOM} is plenty for one room. Erase one to circle something else.`;
const newId = () => Math.random().toString(36).slice(2, 10);

// One room, seen again. Circle something, then say whether you love it or would
// leave it out. Both are offered in every room, whichever way it was swiped.
export default function Mark({ deck, session, send }) {
  const id = session.revisit[session.at];
  const card = deck.find((c) => c.id === id);
  const { action } = session.history.find((h) => h.id === id);
  const marks = session.marks.filter((m) => m.room === id);
  const items = itemsFor(card);

  const [activeId, setActiveId] = useState(session.open);
  const [draft, setDraft] = useState(null); // circled, but not yet loved or left out
  const [asking, setAsking] = useState(null); // the list is open: { title, likely, path, changing }
  const [said, setSaid] = useState('');
  const [reminded, setReminded] = useState(false);
  const loveButton = useRef(null);

  // On a short screen the choices can be below the fold, so bring them up.
  const foot = useRef(null);
  const waiting = Boolean(draft || asking);
  useEffect(() => {
    if (waiting) foot.current?.scrollIntoView?.({ block: 'nearest' });
  }, [waiting]);

  const active = marks.find((m) => m.id === activeId);
  const current = draft ?? active;
  const things = marks.filter((m) => !isWhole(m));
  const whole = marks.find(isWhole);
  const full = things.length >= MAX_PER_ROOM;
  const free = items.filter((i) => !things.some((m) => m.item === i.id) || i.id === current?.item);
  const last = session.at === session.revisit.length - 1;
  const change = (changes) => send({ type: 'editMark', id: active.id, changes });

  const show = (markId) => {
    setDraft(null);
    setReminded(false);
    setActiveId(markId);
  };
  // Something was circled, tapped, picked or named.
  const take = (what) => {
    setAsking(null);
    setReminded(false);
    const same = isWhole(what) ? whole : things.find((m) => m.item && m.item === what.item);
    if (same) {
      if (what.path) send({ type: 'editMark', id: same.id, changes: { path: joinPaths(same.path, what.path) } });
      show(same.id);
      setSaid(`${markName(card, same)} is already marked: ${SAYS[same.verdict]}.`);
      return;
    }
    setActiveId(null);
    setDraft(what);
    setSaid(`${markName(card, what)}. Love it, or leave it out?`);
  };
  const draw = ({ item, sure, likely, path }) => {
    const again = things.some((m) => m.item === item.id);
    if (full && !(sure && again)) {
      setSaid(FULL);
      return;
    }
    if (sure) take({ item: item.id, label: '', path });
    else {
      show(null);
      setAsking({ title: 'Which one did you circle?', likely, path });
    }
  };
  // An answer from the list, either for a new circle or to correct a name.
  const answer = ({ item = null, label = '' }) => {
    const { path = '', changing } = asking;
    if (changing && active) {
      change({ item, label });
      setAsking(null);
      setSaid(`Changed to ${markName(card, { item, label })}.`);
    } else take({ item, label, path: changing ? draft.path : path });
  };
  const decide = (verdict) => {
    setReminded(false);
    if (active) {
      change({ verdict });
      setSaid(`${markName(card, active)}: ${SAYS[verdict]}.`);
      return;
    }
    const mark = { id: newId(), room: id, verdict, reasons: [], note: '', ...draft };
    send({ type: 'addMark', mark });
    show(mark.id);
    setSaid(`${markName(card, mark)}: ${SAYS[verdict]}. Tell us why, if you like.`);
  };
  const erase = () => {
    if (active) send({ type: 'removeMark', id: active.id });
    setSaid(`${markName(card, current)} erased.`);
    show(null);
  };
  // A circle with no answer yet would be lost, so ask once more.
  const leave = (type) => {
    if (draft) {
      setReminded(true);
      setSaid(`Love it, or leave it out? Pick one for ${markName(card, draft)}, or erase it.`);
      loveButton.current?.focus();
      return;
    }
    send({ type });
  };

  return (
    <div className="spread mark">
      <header className="mark-head">
        <button className="round" aria-label={session.editing ? 'Back to my clippings' : 'Back'} onClick={() => leave(session.editing ? 'doneMarking' : 'previousRoom')}><Arrow back /></button>
        <span className="label">Room {session.at + 1} of {session.revisit.length}</span>
        {!session.editing && <button className="quiet" onClick={() => leave('doneMarking')}>That's enough</button>}
        <h1 tabIndex={-1}><span className="visually-hidden">{WAS[action]}. </span>{ASK[action][0]} <em>{ASK[action][1]}</em></h1>
      </header>

      <div className="sheet">
        <div className="mount sheet-card">
          <p className={`was ${action}`} aria-hidden="true"><Icon name={action} />{WAS[action]}</p>
          <div className="sheet-inner">
            <Room card={card} eager onBroken={() => send({ type: 'broken', id })} />
            <Pad card={card} marks={marks} activeId={active?.id} draft={draft ?? (asking && !asking.changing ? { item: null, path: asking.path } : null)} onDraw={draw} />
            {full && said === FULL && <p className="toast" aria-hidden="true">{said}</p>}
          </div>
        </div>
      </div>

      <div className="mark-foot" ref={foot}>
        {asking ? (
          <Chooser
            key={asking.path}
            title={asking.title}
            likely={asking.likely}
            items={free}
            onPick={(item) => answer({ item: item.id })}
            onName={(label) => answer({ label })}
            onClose={() => setAsking(null)}
          />
        ) : current ? (
          <div className="panel">
            <div className="mark-row">
              <div className="mini solo"><Clipping card={card} mark={current} /></div>
              <h2 className="mark-name">{markName(card, current)}</h2>
              {!isWhole(current) && (
                <button className="quiet" onClick={() => setAsking({ title: 'What is it?', likely: current.likely ?? [], changing: true })}>Not this?</button>
              )}
              <button className="erase" aria-label={`Erase ${markName(card, current)}`} onClick={erase}><Close /></button>
            </div>
            <div className={`verdicts ${reminded ? 'reminded' : ''}`} role="group" aria-label="Love it, or leave it out?">
              <button ref={loveButton} className="love" aria-pressed={active?.verdict === 'love'} onClick={() => decide('love')}><Icon name="love" />{SAYS.love}</button>
              <button className="leave" aria-pressed={active?.verdict === 'leave'} onClick={() => decide('leave')}><Icon name="leave" />{SAYS.leave}</button>
            </div>
            {active ? (
              <>
                <div className={`reasons ${active.verdict}`} role="group" aria-label="Why? Optional">
                  {REASONS.map((r) => {
                    const on = active.reasons.includes(r);
                    return <button key={r} aria-pressed={on} onClick={() => change({ reasons: on ? active.reasons.filter((x) => x !== r) : [...active.reasons, r] })}>{r}</button>;
                  })}
                </div>
                <input
                  className="note-line"
                  type="text"
                  aria-label="Say more, optional"
                  placeholder="Say more, if you like"
                  maxLength={NOTE_LENGTH}
                  value={active.note}
                  onChange={(e) => change({ note: e.target.value })}
                />
              </>
            ) : <p className={`hint ${reminded ? 'reminded' : ''}`}>{reminded ? 'Pick one of these first, or erase the circle.' : 'Pick one. You can change it later.'}</p>}
          </div>
        ) : (
          <div className="panel idle">
            <p className="hint">{full ? 'Three things marked. Move on, or tap one below to change it.' : marks.length ? 'Circle something else, or move on.' : 'Circle anything in the picture, or just tap it. Then choose: love it, or leave it out.'}</p>
            <div className="pair">
              <button className="button" disabled={full} onClick={() => setAsking({ title: 'In this room', likely: [], path: '' })}><span>Pick from a list</span></button>
              <button className="button" onClick={() => take({ item: null, label: '', path: '' })}><span>The whole room</span></button>
            </div>
          </div>
        )}

        <div className="mark-end">
          {marks.length > 0 && (
            <div className="tabs" role="group" aria-label="Marked in this room">
              {marks.map((m) => (
                <button key={m.id} className={`mini ${m.verdict}`} aria-pressed={m.id === active?.id} aria-label={`${markName(card, m)}, ${SAYS[m.verdict]}`} onClick={() => { setAsking(null); show(m.id); }}>
                  <Clipping card={card} mark={m} />
                </button>
              ))}
              {active && !(full && whole) && (
                <button className="mini another" aria-label="Mark something else" onClick={() => { setAsking(null); show(null); }}>+</button>
              )}
            </div>
          )}
          <button className="button primary" onClick={() => leave('nextRoom')}><span>{session.editing ? 'Done' : last ? 'Finish' : 'Next room'}</span><Arrow /></button>
        </div>
      </div>
      <p className="visually-hidden" role="status">{said}</p>
    </div>
  );
}
