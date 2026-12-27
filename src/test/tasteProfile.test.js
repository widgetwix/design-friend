import { describe, expect, it } from 'vitest';
import deck from './plannedDeck.json';
import { buildProfile, nextCard } from '../lib/tasteProfile';
import cases from './pythonResults.json';

const REASONS = {
  too_few_swipes: 'too_few_swipes',
  liked_almost_nothing: 'kept_almost_nothing',
  liked_almost_everything: 'kept_almost_everything',
};

// pythonResults.json holds 60 made-up people scored by the original engine.
describe('scoring matches the original Python engine', () => {
  it.each(cases.map((c, i) => [i, c]))('person %i', (_, { history, expected }) => {
    const p = buildProfile(deck, history, {}, 1000);
    expect(p.status).toBe(expected.status);
    expect(nextCard(deck, history)?.id ?? null).toBe(expected.next);
    if (p.status !== 'complete') {
      expect(p.reason).toBe(REASONS[expected.reason]);
      return;
    }
    expect(p.lead).toBe(expected.lead);
    expect(p.accent).toBe(expected.accent);
    expect(p.flexible).toEqual(expected.flexible);
    for (const [k, v] of Object.entries(expected.scores)) expect(p.archetypeScores[k]).toBeCloseTo(v, 1.9);
    expect(p.leanings.map((l) => [l.dimension, l.low.seen, l.low.kept, l.high.seen, l.high.kept]))
      .toEqual(expected.leanings.map(([d, , ...counts]) => [d, ...counts]));
    p.leanings.forEach((l, i) => expect(Math.abs(l.score - expected.leanings[i][1])).toBeLessThan(0.006));
    // Certainty uses random draws, which differ between the two languages.
    expect(Math.abs(p.certainty - expected.certainty)).toBeLessThan(0.07);
  });
});
