import { useMemo, useState } from 'react';
import Arrow from '../components/Arrow';
import Folio from '../components/Folio';
import Moves from '../components/Moves';
import Room from '../components/Room';
import PdfButton from '../components/PdfButton';
import RoomsSeen from '../components/RoomsSeen';
import ShopLines from '../components/ShopLines';
import StyleLinks from '../components/StyleLinks';
import { NEEDS_MORE } from '../lib/composeRead';
import { buildEvidence } from '../lib/evidence';
import { EXTRA } from '../lib/session';
import { shareRead } from '../lib/share';
import { TARGET_SWIPES } from '../lib/tasteProfile';
import WrittenRead from './WrittenRead';

export default function Feature({ deck, session, send, history, marks, onLeave }) {
  const evidence = useMemo(() => buildEvidence(deck, history, marks), [deck, history, marks]);
  const { profile, read, styles, facts } = evidence;
  const [note, setNote] = useState('');
  const shared = Boolean(onLeave);
  const left = deck.length - session.broken.length - session.history.length;
  const canSwipeMore = !shared && left > 0;
  const more = () => send({ type: profile.counted < session.target ? 'resume' : 'more' });

  if (profile.status !== 'complete') {
    const { title, body } = NEEDS_MORE[profile.reason];
    return (
      <article className="feature">
        <Folio />
        <h1 tabIndex={-1}>{title[0]} <em>{title[1]}</em></h1>
        <p className="body">{body}</p>
        <p className="note">So far: {profile.kept} kept, {profile.passed} passed.</p>
        {shared ? (
          <button className="button primary" onClick={onLeave}><span>Get your own read</span><Arrow /></button>
        ) : (
          <>
            {canSwipeMore && <button className="button primary" onClick={more}><span>Keep swiping</span><Arrow /></button>}
            <button className={canSwipeMore ? 'quiet' : 'button primary'} onClick={() => send({ type: 'start' })}>Start a new issue</button>
          </>
        )}
      </article>
    );
  }

  if (marks.length) return <WrittenRead {...{ deck, session, send, evidence }} />;

  const cards = (ids) => ids.map((id) => deck.find((c) => c.id === id));
  const examples = cards(read.evidenceIds.slice(0, 4));
  const kept = cards(history.filter((h) => h.action === 'keep').map((h) => h.id));
  const hero = examples[0] ?? kept[0];
  const early = !shared && profile.counted < TARGET_SWIPES;

  const kicker = `${shared ? 'Shared with you' : early ? 'A first impression' : 'Your style read'} · ${read.certainty}`;
  const basis = `Read from ${profile.counted} rooms: ${profile.kept} kept, ${profile.passed} passed.`;
  const caveat = 'Based on the pictures you kept, not on your room. Measure before you buy.';
  const forPdf = () => ({
    styles,
    kicker,
    basis,
    caveat,
    standfirst: read.standfirst,
    paragraphs: [{ body: read.paragraph }],
    leaveOut: read.leaveOut,
    moves: read.moves,
    shopTitle: ['The shopping', 'list'],
    shop: read.search.map((term) => ({ term })),
    kept,
  });

  const share = async () => setNote(await shareRead(facts.header, read, history));

  return (
    <article className="feature">
      <Folio />
      <header className="feature-head">
        <p className="kicker">
          {kicker}
        </p>
        <h1 tabIndex={-1}>{styles[0].name} {styles[1] && <em>meets {styles[1].name}</em>}</h1>
        <p className="standfirst">{read.standfirst}</p>
        <StyleLinks styles={styles} />
        <p className="note">{basis}</p>
      </header>

      <figure>
        <div className="mount hero"><Room card={hero} eager /></div>
        <figcaption>One of the {kept.length} rooms you kept.</figcaption>
      </figure>

      <p className="body dropcap">{read.paragraph}</p>

      {read.figures.length > 0 && (
        <div className="figures">
          {read.figures.map((f) => (
            <div key={f.rooms}>
              <p className="numeral">{f.kept} <em>of</em> {f.seen}</p>
              <p>{f.rooms} kept</p>
            </div>
          ))}
        </div>
      )}
      {examples.length > 1 && (
        <figure>
          <div className="strip">{examples.map((c) => <div className="thumb" key={c.id}><Room card={c} /></div>)}</div>
          <figcaption>{read.evidenceCaption}</figcaption>
        </figure>
      )}

      {!shared && !early && (
        <div className="aside">
          <p>This goes by whole rooms. Circle what you liked in seven of them and we can write something much closer to you.</p>
          <button className="button primary" onClick={() => send({ type: 'markUp' })}><span>Pick up the pencil</span><Arrow /></button>
        </div>
      )}
      {early && canSwipeMore && (
        <button className="button primary" onClick={more}><span>Keep swiping to 20</span><Arrow /></button>
      )}
      {!early && canSwipeMore && profile.confidence !== 'clear' && (
        <div className="aside">
          <p>Your taste spans more than one style. {Math.min(left, EXTRA)} more rooms would sharpen this.</p>
          <button className="button" onClick={more}><span>Swipe {Math.min(left, EXTRA)} more</span><Arrow /></button>
        </div>
      )}

      {(read.leaveOut.length > 0 || read.flexible) && (
        <section className="aside">
          {read.leaveOut.length > 0 && (
            <>
              <h2 className="label">Leave out</h2>
              <ul>{read.leaveOut.map((item) => <li key={item}>{item}</li>)}</ul>
            </>
          )}
          {read.flexible && <p className="note">{read.flexible}</p>}
        </section>
      )}

      <Moves moves={read.moves} />

      <section>
        <h2>The shopping <em>list</em></h2>
        <p className="note">Tap a line to copy it, then search any shop or secondhand site.</p>
        <ShopLines lines={read.search.map((term) => ({ term }))} />
      </section>

      <section>
        <h2>Further <em>reading</em></h2>
        <ul className="studios">
          {read.studios.map((s) => (
            <li key={s.name}>
              <h3>{s.name} <span>{s.city}</span></h3>
              <p>{s.why}</p>
            </li>
          ))}
        </ul>
        <p className="note">Studios worth looking up. They are not connected with Design Friend.</p>
      </section>

      <RoomsSeen deck={deck} history={history} broken={session.broken} shared={shared} />

      <p className="caveat">{caveat}</p>

      <div className="actions">
        {shared ? (
          <button className="button primary" onClick={onLeave}><span>Get your own read</span><Arrow /></button>
        ) : (
          <>
            <PdfButton header={facts.header} getContent={forPdf} />
            <button className="button" onClick={share}><span>Share my read</span><Arrow /></button>
            <p className="note centered" role="status">{note}</p>
            <button className="quiet" onClick={() => send({ type: 'start' })}>Start a new issue</button>
          </>
        )}
      </div>
    </article>
  );
}
