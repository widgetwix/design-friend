import Arrow from '../components/Arrow';
import Room from '../components/Room';
import { answered } from '../lib/session';

const COVER_ROOM = 'c57';

export default function Cover({ deck, session, send }) {
  const done = answered(session);
  const started = session.history.length > 0;
  const finished = done >= session.target;

  return (
    <div className="spread">
      <header className="masthead">
        <div className="folio">
          <span>Version No. 1.1</span>
        </div>
        <p className="wordmark">Design <em>Friend</em></p>
      </header>
      <div className="mount cover-image">
        <Room card={deck.find((c) => c.id === COVER_ROOM)} eager />
      </div>
      <div className="cover-lines">
        <h1 tabIndex={-1}>Swipe to find your interior design style.</h1>
        {started ? (
          <>
            <button className="button primary" onClick={() => send(session.resumeAt || finished ? { type: 'show', screen: session.resumeAt ?? 'feature' } : { type: 'resume' })}>
              <span>{session.resumeAt ? 'Pick up your pencil again' : finished ? 'Read your last result' : `Continue at room ${done + 1}`}</span>
              <Arrow />
            </button>
            <button className="quiet" onClick={() => send({ type: 'start' })}>Start a new issue</button>
          </>
        ) : (
          <>
            <button className="button primary" onClick={() => send({ type: 'start' })}>
              <span>Get started</span>
              <Arrow />
            </button>
            <p className="note centered">No account needed.</p>
          </>
        )}
      </div>
    </div>
  );
}
