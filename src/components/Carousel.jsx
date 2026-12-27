import { useEffect, useRef, useState } from 'react';
import { lower } from '../lib/evidence';
import { isWhole, markName } from '../lib/items';
import Arrow from './Arrow';
import Close from './Close';
import Icon from './Icon';
import Room from './Room';
import { Rings, RINGS_BOX } from './Rings';

const WAS = { keep: 'Kept', pass: 'Passed', skip: 'Not sure' };
const SAYS = { love: 'Loved', leave: 'Left out' };

// Every room someone saw, one at a time, over the whole screen: how they swiped
// it, its style name and anything they circled. "rooms" is [{ card, action, marks }].
export default function Carousel({ rooms, start = 0, onClose }) {
  const [at, setAt] = useState(start);
  const dialog = useRef(null);
  const track = useRef(null);
  const settling = useRef(null);
  const last = rooms.length - 1;

  const slideTo = (i, behavior) => track.current?.scrollTo?.({ left: i * track.current.clientWidth, behavior });

  useEffect(() => {
    dialog.current?.showModal?.();
    slideTo(start, 'instant');
    return () => clearTimeout(settling.current);
  }, [start]);

  // Turning the phone changes the width of a slide, so line it up again.
  useEffect(() => {
    const realign = () => slideTo(at, 'instant');
    window.addEventListener('resize', realign);
    return () => window.removeEventListener('resize', realign);
  }, [at]);

  const go = (i) => {
    const next = Math.max(0, Math.min(last, i));
    if (next === at) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setAt(next);
    slideTo(next, still ? 'instant' : 'smooth');
  };
  // Swiping scrolls the row itself; note where it comes to rest.
  const onScroll = () => {
    clearTimeout(settling.current);
    settling.current = setTimeout(() => {
      const { scrollLeft, clientWidth } = track.current ?? {};
      if (clientWidth) setAt(Math.round(scrollLeft / clientWidth));
    }, 120);
  };
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(at + step);
  };
  const close = () => (dialog.current?.close ? dialog.current.close() : onClose());
  const room = rooms[at];

  return (
    <dialog ref={dialog} className="carousel" aria-label="The rooms you saw" onClose={onClose} onKeyDown={onKeyDown}>
      <header className="carousel-head">
        <p className="count"><span className="numeral">{at + 1}</span><span className="label">of {rooms.length} rooms</span></p>
        <button className="round" aria-label="Close" onClick={close}><Close /></button>
      </header>

      <div className="track" ref={track} onScroll={onScroll}>
        {rooms.map(({ card, action, marks }, i) => (
          <figure key={card.id} className="slide" aria-hidden={i !== at}>
            <div className="slide-picture">
              <div className="mount sheet-card">
                <p className={`was ${action}`}><Icon name={action} />{WAS[action]}</p>
                <div className="sheet-inner">
                  <Room card={card} eager={Math.abs(i - at) < 2} />
                  <svg className="slide-rings" viewBox={RINGS_BOX} aria-hidden="true"><Rings card={card} marks={marks} /></svg>
                </div>
              </div>
            </div>
            <figcaption>
              <h2>{card.style}</h2>
              {['love', 'leave'].map((verdict) => {
                const names = marks.filter((m) => m.verdict === verdict)
                  .map((m) => (isWhole(m) ? 'the whole room' : lower(markName(card, m))));
                return names.length > 0 && (
                  <p key={verdict} className={`slide-marks ${verdict}`}><Icon name={verdict} /><span><b>{SAYS[verdict]}:</b> {names.join(', ')}</span></p>
                );
              })}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="carousel-foot">
        <button className="button" onClick={() => go(at - 1)} disabled={at === 0}><Arrow back /><span>Previous</span></button>
        <button className="button primary" onClick={at === last ? close : () => go(at + 1)}><span>{at === last ? 'Done' : 'Next'}</span><Arrow /></button>
      </div>
      <p className="visually-hidden" role="status">{`Room ${at + 1} of ${rooms.length}, ${room.card.style}. ${WAS[room.action]}.`}</p>
    </dialog>
  );
}
