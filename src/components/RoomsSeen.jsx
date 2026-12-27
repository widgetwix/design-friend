import { useState } from 'react';
import Arrow from './Arrow';
import Carousel from './Carousel';
import Icon from './Icon';
import Room from './Room';

const WAS = { keep: 'kept', pass: 'passed', skip: 'not sure' };

// All the rooms from the swiping, to look back through from the result.
export default function RoomsSeen({ deck, history, marks = [], broken = [], shared = false }) {
  const [open, setOpen] = useState(null);
  const rooms = history.filter((h) => !broken.includes(h.id)).map(({ id, action }) => ({
    card: deck.find((c) => c.id === id),
    action,
    marks: marks.filter((m) => m.room === id),
  }));
  const count = (action) => rooms.filter((r) => r.action === action).length;
  const tally = Object.keys(WAS).filter(count).map((action) => `${count(action)} ${WAS[action]}`).join(', ');

  return (
    <section>
      <h2>The rooms <em>{shared ? 'behind it' : 'you saw'}</em></h2>
      <p className="note">{tally}. Tap one to see it full size{marks.length > 0 && ', with what you circled'}.</p>
      <ul className="contact-sheet">
        {rooms.map(({ card, action }, i) => (
          <li key={card.id}>
            <button className={`thumb ${action}`} aria-label={`Room ${i + 1}, ${WAS[action]}: ${card.alt}`} onClick={() => setOpen(i)}>
              <Room card={card} />
              <span className="badge"><Icon name={action} /></span>
            </button>
          </li>
        ))}
      </ul>
      <button className="button" onClick={() => setOpen(0)}><span>Go through all {rooms.length} rooms</span><Arrow /></button>
      {open !== null && <Carousel rooms={rooms} start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
