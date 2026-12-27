import { describe, expect, it, vi } from 'vitest';
import worker from '../../server/worker';
import rooms from '../data/deck.json';
import { problemsWith, prompt, tidy, writeRead } from '../lib/editor';
import { buildEvidence } from '../lib/evidence';
import { itemsFor } from '../lib/items';
import { standardRead } from '../lib/standardRead';
import deck from './plannedDeck.json';
import cases from './pythonResults.json';

const history = [
  ...['c19', 'c21', 'c22', 'c30', 'c20'].map((id) => ({ id, action: 'keep' })),
  ...['c07', 'c14', 'c10', 'c09', 'c13', 'c18'].map((id) => ({ id, action: 'pass' })),
];
const marks = [
  { id: 'a', room: 'c19', item: 'light', verdict: 'love', reasons: ['Mood'], note: "I'd read here every night", path: 'M1 1Z' },
  { id: 'b', room: 'c30', item: 'shelves', verdict: 'love', reasons: ['Material'], note: '', path: '' },
  { id: 'c', room: 'c07', item: 'light', verdict: 'leave', reasons: ['Mood'], note: 'Feels like a hotel', path: '' },
];
const { facts, styles } = buildEvidence(deck, history, marks);
const good = [
  { lead: 'You like rooms that look made by hand.', body: 'The pottery and the lantern both show how they were put together.', ref: 'm2' },
  { lead: 'Soft light draws you in.', body: 'You said you would "read here every night" beside the paper lantern.', ref: 'm1' },
  { lead: 'Matching pairs feel too formal for you.', body: 'The two lamps gave you a room that "feels like a hotel".', ref: 'm3' },
  { lead: 'It may be the light you love, more than the furniture.', body: 'You kept the leather chair, but circled what hung above it.', ref: '' },
  { lead: 'Start with the lamps you already have.', body: 'Moving them lower is an easy first step.', ref: '' },
];
// The server reads the live rooms, so it gets swipes and marks from those.
const id = (style) => rooms.find((c) => c.style === style).id;
const realHistory = [
  ...['Retro Cabin', 'Moody Cabin', 'Organic Modern', 'Industrial Loft', 'Bohemian'].map((s) => ({ id: id(s), action: 'keep' })),
  ...['American Classical', 'Gilded Traditional', 'Romantic Traditional', 'French Country House', 'Concrete Minimalism', 'French Modernism'].map((s) => ({ id: id(s), action: 'pass' })),
];
const realMarks = marks.map((m, i) => ({ ...m, room: [id('Retro Cabin'), id('Organic Modern'), id('American Classical')][i], item: ['light', 'hanging', 'light'][i] }));
const answer = (paragraphs) => ({ paragraphs });

describe('the header', () => {
  it('blends two searchable styles from rooms where they circled something they love', () => {
    expect(facts.header).toBe('California Craft meets Modern Rustic');
    expect(styles.map((s) => s.room).sort()).toEqual(['c19', 'c30']);
  });

  it('never names more than two styles, or one they did not keep', () => {
    for (const { history: h } of cases) {
      const e = buildEvidence(deck, h, []);
      if (!e.styles) continue;
      expect([1, 2]).toContain(e.styles.length);
      expect(new Set(e.styles.map((s) => s.name)).size).toBe(e.styles.length);
      for (const s of e.styles) expect(h).toContainEqual({ id: s.room, action: 'keep' });
    }
  });
});

describe('checks on the AI writing', () => {
  it('accepts a good answer, notes quoted exactly', async () => {
    const ask = vi.fn().mockResolvedValue(answer(good));
    expect(await writeRead(ask, facts)).toEqual(good);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask.mock.calls[0][0]).toContain('Feels like a hotel');
  });

  it.each([
    ['a harsh word', { lead: 'Matching is your dealbreaker.' }, /harsh/],
    ['a flowery word', { body: 'Your home is a sanctuary.' }, /flowery/],
    ['a made-up quote', { body: 'You wrote "I hate lamps".' }, /not in their notes/],
    ['an unknown clipping', { ref: 'm9' }, /refs/],
    ['too many words', { body: 'word '.repeat(170) }, /words/],
    ['an empty body', { body: '' }, /body/],
  ])('refuses %s', (_, change, reason) => {
    const bad = [{ ...good[0], ...change }, ...good.slice(1)];
    expect(problemsWith(bad, facts).join(' ')).toMatch(reason);
  });

  it('asks once more with the reasons, then gives up', async () => {
    const bad = answer(good.slice(0, 3));
    const ask = vi.fn().mockResolvedValue(bad);
    await expect(writeRead(ask, facts)).rejects.toThrow(/exactly five/);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(ask.mock.calls[1][0]).toMatch(/earlier attempt[\s\S]*exactly five/);
  });

  it('fixes dashes, shouting and repeated clippings by itself', () => {
    const fixed = tidy(answer([{ lead: 'Warm — and calm!', body: 'Yes.', ref: 'm1' }, { lead: 'A', body: 'B', ref: 'm1' }]));
    expect(fixed[0].lead).toBe('Warm, and calm.');
    expect(fixed[1].ref).toBe('');
  });

  it('gives the AI no id, line or name it does not need', () => {
    expect(prompt(facts)).not.toMatch(/M1 1Z|"path"|c19/);
  });
});

describe('the standard notes, when the AI is away', () => {
  const people = cases.filter((c) => buildEvidence(deck, c.history, []).facts);
  it('pass the same checks for every kind of person', () => {
    people.forEach(({ history: h }, n) => {
      const kept = h.filter((s) => s.action === 'keep');
      const passed = h.filter((s) => s.action === 'pass');
      const mark = (s, verdict, i) => {
        const items = itemsFor(deck.find((c) => c.id === s.id));
        return { id: `${verdict}${i}`, room: s.id, item: i === 2 ? null : items[(i + n) % items.length].id, verdict, reasons: i ? ['Shape', 'Mood'] : [], note: i ? '' : 'just "right"', path: '' };
      };
      const own = [...kept.slice(0, n % 4).map((s, i) => mark(s, 'love', i)), ...passed.slice(0, (n + 1) % 3).map((s, i) => mark(s, 'leave', i))];
      const e = buildEvidence(deck, h, own);
      const paragraphs = standardRead(e);
      const problems = problemsWith(paragraphs, e.facts).filter((p) => !p.includes('not in their notes'));
      expect(problems).toEqual([]);
      expect(JSON.stringify(paragraphs)).not.toMatch(/undefined|null|NaN/);
    });
  });
});

describe('the live rooms', () => {
  // Every kind of swiper, with a few circled items each.
  it('give everyone a header and standard notes that pass the checks', () => {
    let seed = 5;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let complete = 0;
    for (let n = 0; n < 300; n++) {
      const shuffled = [...rooms].sort(() => random() - 0.5).slice(0, 10 + (n % 18));
      const h = shuffled.map((c) => ({ id: c.id, action: random() < 0.08 ? 'skip' : random() < 0.45 ? 'keep' : 'pass' }));
      const own = h.filter((s) => s.action !== 'skip').slice(0, n % 7).map((s, i) => {
        const { items } = rooms.find((c) => c.id === s.id);
        return { id: `m${i}`, room: s.id, item: items[Math.floor(random() * items.length)].id, verdict: s.action === 'keep' ? 'love' : 'leave', reasons: i % 2 ? ['Color'] : [], note: '', path: '' };
      });
      const e = buildEvidence(rooms, h, own);
      if (!e.facts) continue;
      complete++;
      expect(problemsWith(standardRead(e), e.facts)).toEqual([]);
      const words = e.styles.flatMap((s) => s.name.toLowerCase().match(/minimalism|modern|eclectic|traditional|cabin|mediterranean|bohemian|french|retro|moody/g) ?? []);
      expect(new Set(words).size).toBe(words.length);
    }
    expect(complete).toBeGreaterThan(200);
  });
});

describe('the server', () => {
  const env = (ok = true) => ({
    ALLOWED_ORIGINS: 'https://someone.github.io', MODEL: 'test-model', ANTHROPIC_API_KEY: 'secret',
    READS_PER_MINUTE: { limit: async () => ({ success: ok }) },
  });
  const ask = (body, { origin = 'https://someone.github.io', method = 'POST', ok } = {}) => worker.fetch(
    new Request('https://read.example', { method, headers: { origin }, body: method === 'POST' ? JSON.stringify(body) : undefined }), env(ok),
  );
  const claude = (paragraphs, stop = 'end_turn') => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({
    stop_reason: stop, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ paragraphs }) }],
  }));

  it('writes a read from swipes and marks, and never sends the key back', async () => {
    const api = claude(good);
    const response = await ask({ history: realHistory, marks: realMarks });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ paragraphs: good });
    expect(response.headers.get('access-control-allow-origin')).toBe('https://someone.github.io');
    const [url, sent] = api.mock.calls[0];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(sent.headers['x-api-key']).toBe('secret');
    expect(sent.body).not.toContain('secret');
    api.mockRestore();
  });

  it('turns away other sites, floods, junk and thin evidence without paying for them', async () => {
    const api = claude(good);
    expect((await ask({ history: realHistory, marks: realMarks }, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await ask({ history: realHistory, marks: realMarks }, { ok: false })).status).toBe(429);
    expect((await ask({ history: 'x', marks: [{}] })).status).toBe(422);
    expect((await ask({ history, marks: [] })).status).toBe(422);
    expect((await ask(null)).status).toBe(422);
    expect((await ask({ junk: 'x'.repeat(30_000) })).status).toBe(413);
    expect((await ask(null, { method: 'GET' })).status).toBe(405);
    expect((await ask(null, { method: 'OPTIONS' })).status).toBe(204);
    expect(api).not.toHaveBeenCalled();
    api.mockRestore();
  });

  it('says so plainly when Claude refuses or fails', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const api = claude(good, 'refusal');
    expect((await ask({ history: realHistory, marks: realMarks })).status).toBe(502);
    expect(JSON.stringify(quiet.mock.calls)).not.toMatch(/hotel|secret/);
    api.mockRestore();
    quiet.mockRestore();
  });
});
