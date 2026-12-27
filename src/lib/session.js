// The state of one quiz, and saving it on this device. Two things can leave the
// browser, both only when the person asks: a shared result, and the marks sent
// to have their read written.
import { cleanMarks, nextToRevisit, roomsToRevisit } from './marks';
import { enoughSwipes, nextCard, TARGET_SWIPES } from './tasteProfile';

const KEY = 'design_friend_v2';
export const EXTRA = 10;
export const FIRST_LOOK = 10;
const ACTIONS = ['keep', 'pass', 'skip'];

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function newSession(deck) {
  return {
    order: shuffle(deck.map((c) => c.id)),
    history: [], // [{ id, action: 'keep' | 'pass' | 'skip' }]
    broken: [], // photos that failed to load: replaced, never counted
    target: TARGET_SWIPES,
    revisit: [], // the rooms to mark up, in order
    at: 0, // which of those is open
    editing: false, // went back from the clippings to change one room
    open: null, // the clipping they tapped to change
    marks: [], // see marks.js
    read: null, // { key, paragraphs, byAI }
    screen: 'cover',
    resumeAt: null, // where to go on from the cover
  };
}

// Changes whenever the swipes or marks do, so an old read is never shown as new.
export const readKey = (s) => JSON.stringify([
  s.history.map((h) => h.id + h.action[0]).join(),
  s.marks.map((m) => [m.room, m.item, m.label, m.verdict, m.reasons, m.note]),
]);

export const answered = (s) => s.history.filter((h) => h.action !== 'skip').length;

export function currentCard(deck, session) {
  const cards = session.order
    .filter((id) => !session.broken.includes(id))
    .map((id) => deck.find((c) => c.id === id));
  return nextCard(cards, session.history);
}

export function reducer(deck) {
  // Once enough rooms are answered, or none are left, move on: to marking up
  // rooms, or straight to the result if there is too little to work with.
  const settle = (s) => {
    if (s.screen !== 'plate' || (answered(s) < s.target && currentCard(deck, s))) return s;
    if (!enoughSwipes(s.history)) return { ...s, screen: 'feature' };
    if (s.marks.length) return { ...s, screen: 'clippings' };
    return { ...s, revisit: roomsToRevisit(deck, s.history), at: 0, screen: 'invite' };
  };
  const toClippings = (s) => ({ ...s, editing: false, open: null, screen: 'clippings' });

  return (s, event) => {
    switch (event.type) {
      case 'start':
        return { ...newSession(deck), screen: 'plate' };
      case 'resume':
        return settle({ ...s, screen: 'plate' });
      case 'swipe':
        if (s.history.some((h) => h.id === event.id)) return s; // double tap
        return settle({
          ...s,
          history: [...s.history, { id: event.id, action: event.action }],
        });
      case 'undo':
        return { ...s, history: s.history.slice(0, -1), screen: 'plate' };
      case 'markUp': {
        const revisit = s.revisit.length ? s.revisit : roomsToRevisit(deck, s.history);
        return { ...s, revisit, at: 0, editing: false, open: null, screen: 'mark' };
      }
      case 'nextRoom':
        if (s.editing || s.at >= s.revisit.length - 1) return toClippings(s);
        return { ...s, at: s.at + 1 };
      case 'previousRoom':
        return s.at ? { ...s, at: s.at - 1 } : { ...s, screen: 'invite' };
      case 'doneMarking':
        return toClippings(s);
      case 'editRoom':
        return { ...s, at: s.revisit.indexOf(event.room), editing: true, open: event.mark ?? null, screen: 'mark' };
      case 'anotherRoom': {
        const id = nextToRevisit(deck, s.history, s.revisit);
        if (!id) return s;
        return { ...s, revisit: [...s.revisit, id], at: s.revisit.length, editing: true, open: null, screen: 'mark' };
      }
      case 'addMark':
        return { ...s, marks: [...s.marks, event.mark] };
      case 'editMark':
        return { ...s, marks: s.marks.map((m) => (m.id === event.id ? { ...m, ...event.changes } : m)) };
      case 'removeMark':
        return { ...s, marks: s.marks.filter((m) => m.id !== event.id) };
      case 'setRead':
        return { ...s, read: event.read };
      case 'broken':
        if (s.broken.includes(event.id)) return s;
        if (s.screen === 'mark') {
          const revisit = s.revisit.filter((id) => id !== event.id);
          const next = { ...s, broken: [...s.broken, event.id], revisit, marks: s.marks.filter((m) => m.room !== event.id) };
          return s.at < revisit.length ? next : toClippings(next);
        }
        return settle({ ...s, broken: [...s.broken, event.id] });
      case 'more': {
        const left = deck.length - s.broken.length - s.history.length;
        const target = Math.max(s.target, answered(s) + Math.min(EXTRA, left));
        return settle({ ...s, target, screen: 'plate' });
      }
      case 'show':
        return { ...s, screen: event.screen };
      default:
        return s;
    }
  };
}

export function load(deck) {
  try {
    // Version 1 kept accounts, passwords included, in the browser. Clear them.
    localStorage.removeItem('design_friend_user');
    localStorage.removeItem('design_friend_users');

    const s = JSON.parse(localStorage.getItem(KEY));
    const ids = deck.map((c) => c.id);
    const sameDeck = s && [...s.order].sort().join() === [...ids].sort().join();
    const valid = sameDeck && s.history.every((h) => ACTIONS.includes(h.action));
    if (valid) {
      const revisit = (s.revisit ?? []).filter((id) => ids.includes(id));
      const marks = cleanMarks(deck, s.marks).filter((m) => revisit.includes(m.room));
      const marking = ['invite', 'mark', 'clippings'].includes(s.screen);
      return {
        ...newSession(deck),
        ...s,
        revisit,
        marks,
        at: Math.min(s.at ?? 0, Math.max(0, revisit.length - 1)),
        // Always reopen on the cover, which offers to continue.
        resumeAt: marking && revisit.length ? s.screen : s.screen === 'cover' ? s.resumeAt ?? null : null,
        screen: 'cover',
      };
    }
  } catch {
    // Storage can be blocked or hold something unreadable: start fresh.
  }
  return newSession(deck);
}

export function save(session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // The quiz still works; it just can't be resumed later.
  }
}

// A shared link carries the kept and passed rooms after the "#", which browsers
// never send to a server. Example: #read=c01.c04~c06.c07
export function toShareHash(history) {
  const ids = (action) =>
    history.filter((h) => h.action === action).map((h) => h.id).join('.');
  return `#read=${ids('keep')}~${ids('pass')}`;
}

export function fromShareHash(hash, deck) {
  const match = /^#read=([\w.]*)~([\w.]*)$/.exec(hash);
  if (!match) return null;
  const known = new Set(deck.map((c) => c.id));
  const taken = new Set();
  const read = (part, action) =>
    part.split('.').flatMap((id) => {
      if (!known.has(id) || taken.has(id)) return [];
      taken.add(id);
      return [{ id, action }];
    });
  const history = [...read(match[1], 'keep'), ...read(match[2], 'pass')];
  return history.length ? history : null;
}
