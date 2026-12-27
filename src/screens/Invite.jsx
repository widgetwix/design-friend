import Arrow from '../components/Arrow';
import Icon from '../components/Icon';
import Folio from '../components/Folio';
import Room from '../components/Room';
import { canAsk } from '../lib/requestRead';
import { answered } from '../lib/session';

const GROUPS = [['keep', 'Kept'], ['pass', 'Passed'], ['skip', 'Not sure']];
const NUMBER = ['no', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

export default function Invite({ deck, session, send }) {
  const { revisit, history } = session;
  return (
    <div className="spread invite">
      <Folio />
      <div className="invite-lines">
        <p className="kicker">{answered(session)} rooms, done</p>
        <h1 tabIndex={-1}>Now show us <em>what you saw</em></h1>
        <p>You told us which rooms. {NUMBER[revisit.length]} of them can tell us why. In any of them, circle what you love and what you'd leave out.</p>
      </div>
      <div className="invite-rooms">
        {GROUPS.map(([action, title]) => {
          const ids = revisit.filter((id) => history.find((h) => h.id === id).action === action);
          return ids.length > 0 && (
            <section key={action} style={{ '--n': ids.length, '--few': Math.min(4, ids.length) }}>
              <h2 className={`was ${action}`}><Icon name={action} />{title}</h2>
              <ul>
                {ids.map((id) => <li key={id} className="thumb"><Room card={deck.find((c) => c.id === id)} /></li>)}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="invite-foot">
        <button className="button primary" onClick={() => send({ type: 'markUp' })}><span>Pick up the pencil</span><Arrow /></button>
        <button className="quiet" onClick={() => send({ type: 'show', screen: 'feature' })}>Skip to my result</button>
        {canAsk() && <p className="note centered">Your picks and notes go to an AI that writes your result. We never ask who you are.</p>}
      </div>
    </div>
  );
}
