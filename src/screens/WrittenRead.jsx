import { useEffect, useMemo, useState } from 'react';
import Arrow from '../components/Arrow';
import Clipping from '../components/Clipping';
import Folio from '../components/Folio';
import Moves from '../components/Moves';
import PdfButton from '../components/PdfButton';
import RoomsSeen from '../components/RoomsSeen';
import ShopLines from '../components/ShopLines';
import StyleLinks from '../components/StyleLinks';
import { findItem, isWhole, markName } from '../lib/items';
import { canAsk, requestRead } from '../lib/requestRead';
import { readKey } from '../lib/session';
import { standardRead } from '../lib/standardRead';

const MAX_SHOP = 6;

// The result for someone who circled things: five short paragraphs written for
// them, set around their own clippings.
export default function WrittenRead({ deck, session, send, evidence }) {
  const { history, marks } = session;
  const { profile, read, styles, facts } = evidence;
  const key = readKey(session);
  const saved = session.read?.key === key ? session.read : null;
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (saved) return undefined;
    const keep = (paragraphs, byAI) => send({ type: 'setRead', read: { key, paragraphs, byAI } });
    if (!canAsk()) {
      keep(standardRead(evidence), false);
      return undefined;
    }
    const stop = new AbortController();
    requestRead({ facts, history, marks, signal: stop.signal })
      .then((paragraphs) => !stop.signal.aborted && keep(paragraphs, true))
      .catch(() => !stop.signal.aborted && keep(standardRead(evidence), false));
    return () => stop.abort();
    // Only a change of swipes or marks, or "Try again", asks for a new read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tries, Boolean(saved)]);

  const markFor = (ref) => (/^m\d+$/.test(ref) ? marks[Number(ref.slice(1)) - 1] : null);
  const cardOf = (m) => deck.find((c) => c.id === m.room);
  const shop = useMemo(() => {
    const seen = new Set();
    const loved = marks.filter((m) => m.verdict === 'love' && !isWhole(m)).flatMap((m) => {
      const card = deck.find((c) => c.id === m.room);
      const term = m.item ? findItem(card, m.item).search : m.label.toLowerCase();
      if (!term || seen.has(term)) return [];
      seen.add(term);
      return [{ term, card, mark: m, picture: <Clipping card={card} mark={m} /> }];
    });
    // Too few to shop from: add what suits their style.
    const extra = read.search.filter((term) => !seen.has(term)).slice(0, Math.max(0, 4 - loved.length)).map((term) => ({ term }));
    return [...loved.slice(0, MAX_SHOP), ...extra];
  }, [deck, marks, read]);

  const tryAgain = () => {
    send({ type: 'setRead', read: null });
    setTries((n) => n + 1);
  };
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const notes = marks.filter((m) => m.note).length;
  const kicker = `Your style read · ${read.certainty}`;
  const basis = `Written from ${profile.counted} swipes, ${count(marks.length, 'clipping', 'clippings')}${notes ? ` and ${count(notes, 'note', 'notes')}` : ''}.`;
  const caveat = 'Based on what you marked, not on your room. Measure before you buy.';
  const forPdf = () => ({
    styles,
    kicker,
    basis,
    caveat,
    paragraphs: saved.paragraphs.map((p) => {
      const mark = markFor(p.ref);
      return { lead: p.lead, body: p.body, clipping: mark && { card: cardOf(mark), mark } };
    }),
    moves: read.moves,
    shopTitle: ['Shop your', 'clippings'],
    shop: shop.map(({ term, card, mark }) => ({ term, clipping: mark && { card, mark } })),
    kept: history.filter((h) => h.action === 'keep').map((h) => deck.find((c) => c.id === h.id)),
  });
  return (
    <article className="feature written">
      <Folio />
      <header className="feature-head">
        <p className="kicker">{kicker}</p>
        <h1 tabIndex={-1}>{styles[0].name} {styles[1] && <em>meets {styles[1].name}</em>}</h1>
        <StyleLinks styles={styles} />
        <p className="note">{basis}</p>
      </header>

      <div className="paragraphs" aria-busy={!saved}>
        {saved ? saved.paragraphs.map((p, i) => {
          const mark = markFor(p.ref);
          return (
            <div className={`para ${i % 2 ? 'left' : ''}`} key={p.lead}>
              {mark && <Clipping card={cardOf(mark)} mark={mark} label={`Your clipping: ${markName(cardOf(mark), mark).toLowerCase()}`} />}
              <h2>{p.lead}</h2>
              <p>{p.body}</p>
            </div>
          );
        }) : (
          <div className="writing" role="status">
            <p>Reading your clippings…</p>
            <p className="note">This usually takes under a minute.</p>
            <div className="table-top" aria-hidden="true">
              {marks.slice(0, 5).map((m) => <Clipping key={m.id} card={cardOf(m)} mark={m} />)}
            </div>
          </div>
        )}
      </div>

      {saved && !saved.byAI && canAsk() && (
        <div className="aside">
          <p>The AI writer couldn't be reached, so this version uses our standard notes. It still rests on what you circled.</p>
          <button className="button" onClick={tryAgain}><span>Try again</span><Arrow /></button>
        </div>
      )}

      <Moves moves={read.moves} />
      <section>
        <h2>Shop your <em>clippings</em></h2>
        <p className="note">Tap a line to copy it, then search any shop or secondhand site.</p>
        <ShopLines lines={shop} />
      </section>
      <RoomsSeen deck={deck} history={history} marks={marks} broken={session.broken} />
      <p className="caveat">{caveat}</p>

      <div className="actions">
        <PdfButton header={facts.header} getContent={forPdf} disabled={!saved} hint="It also stays in this browser until you start a new issue." />
        <button className="quiet" onClick={() => send({ type: 'show', screen: 'clippings' })}>Something's off? Edit my clippings</button>
        <button className="quiet" onClick={() => send({ type: 'start' })}>Start a new issue</button>
      </div>
    </article>
  );
}
