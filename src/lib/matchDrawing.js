// Finding the object a person circled.
//
// Every photo has been traced: src/data/outlines.json says which object fills
// each small square of the picture. So a drawn circle is compared with what is
// really there, not with boxes around it.
import outlines from '../data/outlines.json';
import { bounds, CARD, itemsFor } from './items';

const CELL = 2; // each square is 2 x 2 on a 300 x 420 card
const COLS = CARD.width / CELL;
const ROWS = CARD.height / CELL;
const TAP = 300; // a mark smaller than this area is a tap, not a circle
const FINGER = 9; // how far a tap can miss a small object
const SMALLEST = 26;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

const area = ([l, t, r, b]) => Math.max(0, r - l) * Math.max(0, b - t);
export const isTap = (points) => points.length < 6 || area(bounds(points)) < TAP;

// The squares inside a closed line.
function squaresIn(points) {
  const inside = [];
  const [, top, , bottom] = bounds(points);
  const last = Math.min(ROWS - 1, Math.floor(bottom / CELL));
  for (let row = Math.max(0, Math.floor(top / CELL)); row <= last; row++) {
    const y = (row + 0.5) * CELL;
    const crossings = [];
    points.forEach(([x1, y1], i) => {
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 > y) !== (y2 > y)) crossings.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    });
    crossings.sort((a, b) => a - b);
    // From the first crossing to the last, so a loop that crosses itself has no holes.
    if (crossings.length < 2) continue;
    const from = Math.max(0, Math.ceil(crossings[0] / CELL - 0.5));
    const to = Math.min(COLS - 1, Math.floor(crossings.at(-1) / CELL - 0.5));
    for (let col = from; col <= to; col++) inside.push(row * COLS + col);
  }
  return inside;
}

// The tightest line around a set of points.
function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const line = [];
    for (const p of list) {
      while (line.length > 1) {
        const [a, b] = line.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        line.pop();
      }
      line.push(p);
    }
    return line.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

const middle = (square) => [((square % COLS) + 0.5) * CELL, (Math.floor(square / COLS) + 0.5) * CELL];
const away = ([x, y], [l, t, r, b]) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b));

// What is where in one room: the object in every square, and each separate
// piece of each object (a pair of lamps is two pieces, and also one pair).
const traced = new Map();
function trace(card) {
  if (traced.has(card)) return traced.get(card);
  const items = itemsFor(card);
  const at = [];
  for (const [, letter, run] of (outlines[card.id] ?? '').matchAll(/([A-Za-z])(\d*)/g)) {
    const n = LETTERS.indexOf(letter);
    for (let i = 0; i < (Number(run) || 1); i++) at.push(n);
  }
  const squares = items.map(() => []);
  at.forEach((n, square) => squares[n].push(square));
  const pieces = items.flatMap((item, n) => {
    const seen = squares[n];
    const groups = item.boxes.map(() => []);
    for (const s of seen) {
      const from = item.boxes.map((b) => away(middle(s), b));
      groups[from.indexOf(Math.min(...from))].push(s);
    }
    return (groups.length > 1 ? [...groups, seen] : [seen]).filter((g) => g.length).map((g) => {
      // Nobody draws a loop smaller than this, so a light switch or a curtain rod
      // is treated as if it took up a little more room.
      const [l, t, r, b] = bounds(g.map(middle));
      const dx = Math.max(1, (SMALLEST - (r - l)) / 2);
      const dy = Math.max(1, (SMALLEST - (b - t)) / 2);
      const corners = g.flatMap((s) => {
        const [x, y] = middle(s);
        return [[x - dx, y - dy], [x + dx, y + dy], [x - dx, y + dy], [x + dx, y - dy]];
      });
      return { item, seen: g, shape: new Set(squaresIn(hull(corners))) };
    });
  });
  const room = { items, at, squares, pieces };
  traced.set(card, room);
  return room;
}

const share = (list, inside) => list.reduce((n, s) => n + (inside.has(s) ? 1 : 0), 0);

// Every object a drawing could mean, likeliest first, each scored 0 to 1.
function rank(card, points) {
  const { items, at, squares, pieces } = trace(card);
  const drawn = squaresIn(points);
  if (!drawn.length) return [];
  const inside = new Set(drawn);
  const filled = items.map(() => 0);
  for (const s of drawn) filled[at[s]]++;

  const best = new Map();
  const consider = (item, score) => best.set(item, Math.max(score, best.get(item) ?? 0));
  for (const { item, seen, shape } of pieces) {
    if (item.background) continue;
    const covered = share(seen, inside) / seen.length;
    const common = drawn.reduce((n, s) => n + (shape.has(s) ? 1 : 0), 0);
    // How well the loop fits the object's outline, and how much of the object
    // it caught.
    consider(item, (common / (drawn.length + shape.size - common)) * (0.4 + 0.6 * covered));
  }
  // A loop drawn inside something large, like one end of a sofa.
  items.forEach((item, n) => {
    const purity = filled[n] / drawn.length;
    const partly = squares[n].length > drawn.length;
    if (partly || item.background) consider(item, Math.max(0, purity - 0.35) * (item.background ? 0.75 : 1));
  });
  return [...best].map(([item, score]) => ({ item, score })).filter((c) => c.score > 0.02).sort((a, b) => b.score - a.score);
}

// A tap means the thing under the finger. A near miss on something small still
// counts, but only over something much larger.
function rankTap(card, [x, y]) {
  const { items, at, squares } = trace(card);
  const col = Math.min(COLS - 1, Math.max(0, Math.floor(x / CELL)));
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor(y / CELL)));
  const under = at[row * COLS + col];
  const near = new Map([[under, 0]]);
  const reach = Math.ceil(FINGER / CELL);
  for (let r = Math.max(0, row - reach); r <= Math.min(ROWS - 1, row + reach); r++) {
    for (let c = Math.max(0, col - reach); c <= Math.min(COLS - 1, col + reach); c++) {
      const far = Math.hypot(r - row, c - col) * CELL;
      const n = at[r * COLS + c];
      if (far <= FINGER && far < (near.get(n) ?? Infinity)) near.set(n, far);
    }
  }
  return [...near].map(([n, far]) => {
    const small = squares[n].length * 12 < squares[under].length && squares[n].length < 90;
    return { item: items[n], score: n === under ? 0.6 : small && far <= 4 ? 0.7 - far / 100 : 0.5 - far / 30 };
  }).sort((a, b) => b.score - a.score);
}

const SURE = 0.3; // below this, nothing in the room fits the loop well
const CLOSE = 0.72; // a runner-up this close to the winner makes it a toss-up

// What was circled. When it isn't clear, "sure" is false and the app asks,
// offering the likeliest few.
export function matchDrawing(card, points) {
  const tap = isTap(points);
  const [l, t, r, b] = bounds(points);
  const ranked = tap ? rankTap(card, [(l + r) / 2, (t + b) / 2]) : rank(card, points);
  const [first, second] = ranked;
  const sure = Boolean(first) && (tap || (first.score >= SURE && (second?.score ?? 0) < first.score * CLOSE));
  return { item: first?.item ?? null, sure, likely: ranked.slice(0, 3).map((c) => c.item) };
}
