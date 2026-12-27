import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import deck from './data/deck.json';
import { fromShareHash, load, reducer, save } from './lib/session';
import Cover from './screens/Cover';
import Plate from './screens/Plate';
import Feature from './screens/Feature';
import Invite from './screens/Invite';
import Mark from './screens/Mark';
import Clippings from './screens/Clippings';

const update = reducer(deck);
const NO_MARKS = [];

export default function App() {
  const [session, send] = useReducer(update, deck, load);
  const [shared, setShared] = useState(() => fromShareHash(window.location.hash, deck));
  const screen = shared ? 'shared' : session.screen;
  const main = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => save(session), [session]);

  // Changing screen is like turning a page: start at the top, and tell screen
  // readers by moving focus to the new heading.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    main.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [screen, session.at]);

  const leaveShared = () => {
    window.history.replaceState(null, '', window.location.pathname);
    setShared(null);
  };

  const props = useMemo(() => ({ deck, session, send }), [session]);
  return (
    <main ref={main} className={`page page-${screen}`}>
      {screen === 'cover' && <Cover {...props} />}
      {screen === 'plate' && <Plate {...props} />}
      {screen === 'invite' && <Invite {...props} />}
      {screen === 'mark' && <Mark key={session.revisit[session.at]} {...props} />}
      {screen === 'clippings' && <Clippings {...props} />}
      {screen === 'feature' && <Feature {...props} history={session.history} marks={session.marks} />}
      {screen === 'shared' && <Feature {...props} history={shared} marks={NO_MARKS} onLeave={leaveShared} />}
    </main>
  );
}
