import { describe, expect, it } from 'vitest';
import deck from './plannedDeck.json';
import { QUALITIES, STYLES } from '../data/guidance';
import { composeRead, NEEDS_MORE, supportedLeanings } from '../lib/composeRead';
import { buildProfile, DIMENSIONS } from '../lib/tasteProfile';
import cases from './pythonResults.json';

const complete = cases
  .map((c) => ({ history: c.history, profile: buildProfile(deck, c.history) }))
  .filter((c) => c.profile.status === 'complete');

describe('the written read', () => {
  it('has guidance for both sides of every quality and all four styles', () => {
    for (const d of DIMENSIONS) {
      for (const side of ['low', 'high']) {
        const q = QUALITIES[d][side];
        for (const key of ['rooms', 'means', 'avoid']) expect(q[key]).toBeTruthy();
        expect(q.move).toHaveLength(3);
        expect(q.search).toHaveLength(2);
      }
    }
    expect(Object.keys(STYLES)).toHaveLength(4);
    expect(Object.keys(NEEDS_MORE)).toHaveLength(3);
  });

  it.each(complete.map((c, i) => [i, c]))('person %i gets a full read their swipes support', (_, { history, profile }) => {
    const read = composeRead(profile);
    expect(read.moves).toHaveLength(3);
    expect(new Set(read.moves.map((m) => m.title)).size).toBe(3);
    expect(read.search.length).toBeGreaterThanOrEqual(2);
    expect(read.studios).toHaveLength(3);
    expect(new Set(read.studios.map((s) => s.name)).size).toBe(3);
    expect(JSON.stringify(read)).not.toMatch(/undefined|null|NaN/);

    const keptIds = history.filter((h) => h.action === 'keep').map((h) => h.id);
    expect(keptIds).toEqual(expect.arrayContaining(read.evidenceIds));
    // One thing to avoid per supported leaning, and never the thing they like.
    const top = supportedLeanings(profile).slice(0, 3);
    expect(read.leaveOut).toEqual(top.map((l) => QUALITIES[l.dimension][l.side].avoid));
    for (const f of read.figures) expect(f.kept).toBeLessThanOrEqual(f.seen);
  });
});
