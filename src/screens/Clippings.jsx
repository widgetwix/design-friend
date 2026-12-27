import Arrow from '../components/Arrow';
import Clipping from '../components/Clipping';
import Close from '../components/Close';
import Folio from '../components/Folio';
import Icon from '../components/Icon';
import { markName } from '../lib/items';
import { nextToRevisit } from '../lib/marks';
import { canAsk } from '../lib/requestRead';

const SECTIONS = [['love', 'Love'], ['leave', 'Leave out']];
const FROM = { keep: 'Room you kept', pass: 'Room you passed on', skip: 'Room you weren\'t sure of' };

export default function Clippings({ deck, session, send }) {
  const { marks, history, revisit } = session;
  const more = nextToRevisit(deck, history, revisit);
  const markAnother = more && (
    <button className="quiet" onClick={() => send({ type: 'anotherRoom' })}>Mark another room</button>
  );

  if (!marks.length) {
    return (
      <article className="feature">
        <Folio />
        <h1 tabIndex={-1}>Nothing <em>circled yet</em></h1>
        <p className="body">Circling even two or three things makes your result far more specific. You can also go by your swipes alone.</p>
        <button className="button primary" onClick={() => send({ type: 'markUp' })}><span>Pick up the pencil</span><Arrow /></button>
        <button className="button" onClick={() => send({ type: 'show', screen: 'feature' })}><span>Use my swipes alone</span><Arrow /></button>
      </article>
    );
  }

  return (
    <article className="feature">
      <Folio />
      <header className="feature-head">
        <h1 tabIndex={-1}>Your <em>clippings</em></h1>
        <p className="body">Did we get you right? Take out anything that isn't you, or tap a clipping to change it.</p>
      </header>
      {SECTIONS.map(([verdict, title]) => {
        const list = marks.filter((m) => m.verdict === verdict);
        return (
          <section key={verdict} className={`clippings ${verdict}`}>
            <div className="clippings-head"><h2>{title}</h2><span className="note">{list.length || 'Nothing yet'}</span></div>
            {list.length > 0 && (
              <ul>
                {list.map((m) => {
                  const card = deck.find((c) => c.id === m.room);
                  const name = markName(card, m);
                  const { action } = history.find((h) => h.id === m.room);
                  return (
                    <li key={m.id}>
                      <button className="cutting" aria-label={`Change ${name}`} onClick={() => send({ type: 'editRoom', room: m.room, mark: m.id })}>
                        <Clipping card={card} mark={m} />
                      </button>
                      <button className="erase" aria-label={`Remove ${name}`} onClick={() => send({ type: 'removeMark', id: m.id })}><Close /></button>
                      <h3>{name}</h3>
                      <p className={`from ${action}`}><Icon name={action} />{FROM[action]}</p>
                      {m.reasons.length > 0 && <p className="why">{m.reasons.join(', ')}</p>}
                      {m.note && <p className="quoted">"{m.note}"</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      <div className="actions">
        <button className="button primary" onClick={() => send({ type: 'show', screen: 'feature' })}><span>Write my read</span><Arrow /></button>
        {canAsk() && <p className="note">Your swipes, clippings and notes are sent to an AI to write this. We never ask who you are.</p>}
        {markAnother}
      </div>
    </article>
  );
}
