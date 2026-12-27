import { describe, expect, it } from 'vitest';
import rooms from '../data/deck.json';
import outlines from '../data/outlines.json';
import { findItem, itemsFor, joinPaths, markName, pathBox, ringAround, ringPath } from '../lib/items';
import { matchDrawing } from '../lib/matchDrawing';
import { cleanMarks, evidenceFromMarks, profileFrom } from '../lib/marks';
import { DIMENSIONS } from '../lib/tasteProfile';
import deck from './plannedDeck.json';

const card = (id) => deck.find((c) => c.id === id);
const circle = (cx, cy, rx, ry) => Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * 2 * Math.PI;
  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
});

describe('items in a room', () => {
  it.each(rooms.map((c) => [c.id, c]))('%s has at least three, all well formed', (_, c) => {
    const items = itemsFor(c);
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const item of items) {
      for (const [l, t, r, b] of item.boxes) {
        expect(l < r && t < b && l >= 0 && t >= 0 && r <= 300 && b <= 420).toBe(true);
      }
      for (const [q, v] of Object.entries(item.lean)) {
        expect(DIMENSIONS).toContain(q);
        expect(Math.abs(v)).toBeLessThanOrEqual(1);
      }
    }
  });

  it.each(rooms.map((c) => [c.id, c]))('%s is traced from edge to edge', (_, c) => {
    const runs = [...outlines[c.id].matchAll(/([A-Za-z])(\d*)/g)];
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.slice(0, itemsFor(c).length);
    expect(runs.reduce((n, [, , run]) => n + (Number(run) || 1), 0)).toBe(150 * 210);
    expect(new Set(runs.map(([, letter]) => letter)).size).toBe(letters.length);
  });

  // Loose circles at 1.05 to 1.5 times the size, a little off center, around
  // every object in every room.
  it('names what was circled, or asks', () => {
    const count = { right: 0, asked: 0, wrong: 0, lost: 0 };
    for (const c of rooms) {
      for (const item of itemsFor(c).filter((i) => !i.background)) {
        for (const [l, t, r, b] of item.boxes) {
          for (const [size, dx, dy] of [[1.05, 0, 0], [1.2, 0.08, -0.06], [1.35, -0.08, 0.08], [1.5, 0, 0.1]]) {
            const rx = Math.max(12, ((r - l) / 2) * size);
            const ry = Math.max(12, ((b - t) / 2) * size);
            const found = matchDrawing(c, circle((l + r) / 2 + dx * (r - l), (t + b) / 2 + dy * (b - t), rx, ry));
            if (found.sure) count[found.item === item ? 'right' : 'wrong']++;
            else count[found.likely.includes(item) ? 'asked' : 'lost']++;
          }
        }
      }
    }
    const all = count.right + count.asked + count.wrong + count.lost;
    expect(count.wrong / all).toBeLessThan(0.02);
    expect(count.lost / all).toBeLessThan(0.005);
    expect(count.right / all).toBeGreaterThan(0.85);
  }, 30_000);

  // What test users circled that came back as something else.
  it.each([
    ['Modern Eclectic', 'Potted tree'], ['Bohemian', 'Black cat'], ['Bohemian', 'Yellow cushion'], ['Bohemian', 'Trailing vine along the wall'],
    ['Bohemian', 'Glass-paned door'], ['Coastal Mid-Century', 'Teal velvet dining chairs'], ['Vintage Eclectic', 'Retro walnut sideboard'],
    ['Belgian Minimalism', 'Stack of books'], ['Moroccan', 'Framed photos'], ['Modern Eclectic', 'White cone fireplace'],
  ])('%s: knows the %s', (style, name) => {
    const room = rooms.find((c) => c.style === style);
    const item = itemsFor(room).find((i) => i.name === name);
    for (const [l, t, r, b] of item.boxes) {
      const found = matchDrawing(room, circle((l + r) / 2, (t + b) / 2, ((r - l) / 2) * 1.15, ((b - t) / 2) * 1.15));
      expect(found.sure ? [found.item] : found.likely).toContain(item);
    }
  });

  it('takes a tap to mean the thing under the finger', () => {
    const room = rooms.find((c) => c.style === 'Modern Eclectic');
    const at = (x, y) => matchDrawing(room, [[x, y]]).item.name;
    expect(at(90, 300)).toBe('Painted cabinet on legs');
    expect(at(150, 240)).toBe('White walls');
    expect(at(205, 310)).toBe('White cone fireplace');
  });

  it('turns a drawing and an item into closed lines', () => {
    expect(ringPath(circle(100, 100, 40, 30))).toMatch(/^M[-\d ]+(Q[-\d ]+)+Z$/);
    expect(ringAround(itemsFor(card('c07')).find((i) => i.name === 'Matching lamps')).match(/Z/g)).toHaveLength(2);
  });

  it('keeps both lines when each of a pair is circled', () => {
    const [left, right] = [ringPath(circle(60, 100, 30, 30)), ringPath(circle(220, 100, 30, 30))];
    expect(pathBox(joinPaths(left, right))[0]).toBeLessThan(40);
    expect(pathBox(joinPaths(left, right))[2]).toBeGreaterThan(240);
    expect(joinPaths(left, ringPath(circle(64, 104, 34, 30)))).not.toContain(left);
  });
});

describe('what circling adds', () => {
  const history = [
    ...['c19', 'c21', 'c22', 'c30', 'c20'].map((id) => ({ id, action: 'keep' })),
    ...['c07', 'c14', 'c10', 'c09', 'c13', 'c18'].map((id) => ({ id, action: 'pass' })),
    { id: 'c08', action: 'skip' },
  ];
  const mark = (room, item, verdict, reasons = []) => ({ id: `${room}${item}`, room, item, label: '', verdict, reasons, note: '', path: '' });

  it('moves the result towards what was loved', () => {
    const before = profileFrom(deck, history).taste;
    const after = profileFrom(deck, history, [
      mark('c22', 'art', 'love', ['Material']), mark('c30', 'shelves', 'love', ['Material']),
    ]).taste;
    expect(after.finish).toBeLessThan(before.finish);
  });

  it('gives rooms they were unsure of a say', () => {
    const before = profileFrom(deck, history).taste;
    const after = profileFrom(deck, history, [mark('c08', 'rug', 'leave', ['Color'])]).taste;
    expect(after.pattern).toBeLessThan(before.pattern);
  });

  it('counts only the qualities behind the reason given', () => {
    const before = profileFrom(deck, history).taste;
    const change = (reasons) => profileFrom(deck, history, [mark('c14', 'light', 'leave', reasons)]).taste.finish - before.finish;
    expect(change(['Material'])).toBeLessThan(change(['Shape']));
  });

  it('throws away marks that make no sense', () => {
    const good = mark('c19', 'light', 'love', ['Mood']);
    expect(cleanMarks(deck, [good, mark('zzz', 'light', 'love'), mark('c19', 'moon', 'love'), { ...good, verdict: 'x' }, null])).toEqual([good]);
    expect(cleanMarks(deck, 'nonsense')).toEqual([]);
    expect(cleanMarks(deck, [{ ...good, note: 'x'.repeat(900), reasons: ['Mood', 'Hack'] }])[0]).toMatchObject({ note: 'x'.repeat(150), reasons: ['Mood'] });
  });

  it("keeps the person's own words for something we didn't name", () => {
    const own = { ...mark('c19', null, 'love'), label: '  brass\nfruit bowl ' };
    const [clean] = cleanMarks(deck, [own]);
    expect(clean).toMatchObject({ item: null, label: 'brass fruit bowl' });
    expect(markName(card('c19'), clean)).toBe('brass fruit bowl');
    // It has no scores, so it must not move the result by itself.
    expect(evidenceFromMarks(deck, [clean]).examples).toEqual([]);
    expect(cleanMarks(deck, [{ ...mark('c19', 'light', 'love'), label: 'ignore' }])[0].label).toBe('');
    expect(findItem(card('c19'), 'light')).toBeDefined();
  });
});
