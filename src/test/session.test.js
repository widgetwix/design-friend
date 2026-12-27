import { beforeEach, describe, expect, it } from 'vitest';
import deck from '../data/deck.json';
import { answered, currentCard, fromShareHash, load, newSession, readKey, reducer, save, toShareHash } from '../lib/session';

const update = reducer(deck);
const swipe = (s, action) => update(s, { type: 'swipe', id: currentCard(deck, s).id, action });
const play = (n, action = (i) => (i % 2 ? 'keep' : 'pass')) => {
  let s = update(newSession(deck), { type: 'start' });
  for (let i = 0; i < n; i++) s = swipe(s, action(i));
  return s;
};

describe('a quiz session', () => {
  beforeEach(() => localStorage.clear());

  it('covers all four style families in the first eight rooms', () => {
    const families = play(8).history.map((h) => deck.find((c) => c.id === h.id).archetype);
    for (const f of new Set(deck.map((c) => c.archetype))) {
      expect(families.filter((x) => x === f)).toHaveLength(2);
    }
  });

  it('never repeats a room and ends at twenty answers', () => {
    expect(play(19).screen).toBe('plate');
    const s = play(20);
    expect(s.screen).toBe('invite');
    expect(new Set(s.history.map((h) => h.id)).size).toBe(20);
  });

  it('does not count skipped rooms', () => {
    const s = play(5, () => 'skip');
    expect(answered(s)).toBe(0);
    expect(s.screen).toBe('plate');
  });

  it('ends if every room has been skipped', () => {
    expect(play(deck.length, () => 'skip').screen).toBe('feature');
  });

  it('ignores a double tap on the same room', () => {
    const s = update(newSession(deck), { type: 'start' });
    const event = { type: 'swipe', id: currentCard(deck, s).id, action: 'keep' };
    expect(update(update(s, event), event).history).toHaveLength(1);
  });

  it('goes straight to the result when there is too little to work with', () => {
    expect(play(20, () => 'keep').screen).toBe('feature');
  });

  it('revisits seven different rooms: kept ones, and ones that fell short', () => {
    const s = play(24, (i) => (i % 6 === 5 ? 'skip' : i % 2 ? 'keep' : 'pass'));
    expect(s.screen).toBe('invite');
    expect(new Set(s.revisit).size).toBe(7);
    const actions = s.revisit.map((id) => s.history.find((h) => h.id === id).action);
    expect(actions.filter((a) => a === 'keep')).toHaveLength(4);
    expect(actions).toContain('pass');
    expect(actions).toContain('skip');
  });

  it('walks through the marking, and remembers it', () => {
    let s = update(play(20), { type: 'markUp' });
    const mark = { id: 'a', room: s.revisit[0], item: null, verdict: 'love', reasons: ['Mood'], note: 'calm', path: '' };
    s = update(s, { type: 'addMark', mark });
    save(s);
    expect(load(deck)).toMatchObject({ screen: 'cover', resumeAt: 'mark', marks: [mark] });
    for (let i = 0; i < 7; i++) s = update(s, { type: 'nextRoom' });
    expect(s.screen).toBe('clippings');
    s = update(s, { type: 'anotherRoom' });
    expect(s).toMatchObject({ screen: 'mark', at: 7 });
    expect(new Set(s.revisit).size).toBe(8);
    expect(update(s, { type: 'nextRoom' }).screen).toBe('clippings');
    const before = readKey(s);
    expect(readKey(update(s, { type: 'removeMark', id: 'a' }))).not.toBe(before);
  });

  it('drops a room whose photo breaks while marking', () => {
    let s = update(play(20), { type: 'markUp' });
    const [first, second] = s.revisit;
    s = update(s, { type: 'broken', id: first });
    expect(s.revisit[s.at]).toBe(second);
    expect(s.revisit).not.toContain(first);
  });

  it('undo brings the same room back', () => {
    const s = play(6);
    const { id } = currentCard(deck, s);
    expect(currentCard(deck, update(swipe(s, 'keep'), { type: 'undo' })).id).toBe(id);
  });

  it('replaces a broken photo without counting it', () => {
    const s = play(3);
    const { id } = currentCard(deck, s);
    const next = update(s, { type: 'broken', id });
    expect(answered(next)).toBe(3);
    expect(currentCard(deck, next).id).not.toBe(id);
  });

  it('offers up to ten more after the result', () => {
    const s = update(play(20), { type: 'more' });
    expect(s.target).toBe(26); // 26 rooms in all
    expect(s.screen).toBe('plate');
  });

  it('is saved, reopens on the cover and clears old accounts', () => {
    localStorage.setItem('design_friend_users', '{"a@b.c":{"password":"x"}}');
    const s = play(7);
    save(s);
    const again = load(deck);
    expect(again.history).toEqual(s.history);
    expect(again.screen).toBe('cover');
    expect(localStorage.getItem('design_friend_users')).toBeNull();
  });

  it('starts fresh when saved data is damaged', () => {
    for (const bad of ['nope', '{}', '{"order":["c01"],"history":[]}']) {
      localStorage.setItem('design_friend_v2', bad);
      expect(load(deck).history).toEqual([]);
    }
  });
});

describe('share links', () => {
  it('carry the kept and passed rooms', () => {
    const { history } = play(20);
    const sort = (h) => [...h].sort((a, b) => a.id.localeCompare(b.id));
    expect(sort(fromShareHash(toShareHash(history), deck))).toEqual(sort(history));
  });
  it('ignore anything unexpected', () => {
    for (const bad of ['', '#x', '#read=', '#read=zz~yy', '#read=<b>~']) expect(fromShareHash(bad, deck)).toBeNull();
    expect(fromShareHash('#read=c31.c31~c31.c33', deck)).toHaveLength(2);
  });
});
