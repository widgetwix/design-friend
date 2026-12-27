// Turns keep/pass swipes, and whatever people circled, into a taste profile.
//
// A small regularised logistic model learns which visual qualities predict a
// "keep". It learns from what is visible in each photo, never from style names,
// so one pretty photo of a disliked style does not decide the result.
//
// This is a port of taste_profile.py in the interior-design-consultant skill.
// src/test/tasteProfile.test.js checks that both give the same answers.

export const DIMENSIONS = [
  'density', // spare  -1 … +1 full
  'color', // muted  -1 … +1 saturated
  'depth', // light  -1 … +1 dark
  'era', // contemporary -1 … +1 historic
  'formality', // relaxed -1 … +1 formal
  'pattern', // plain  -1 … +1 patterned
  'finish', // rustic -1 … +1 polished
];

const ARCHETYPES = {
  quiet_tactile: [-0.9, -0.8, -0.2, -0.1, 0, -0.9, -0.6],
  classical_restored: [0.3, -0.2, 0, 0.9, 0.9, 0.1, 0.6],
  layered_colorful: [0.8, 0.9, 0.1, 0.2, 0.1, 0.9, 0.3],
  collected_modern: [0.2, -0.1, 0.1, -0.2, -0.8, -0.2, -0.6],
};

export const MIN_SWIPES = 10;
export const TARGET_SWIPES = 20;
const MIN_EACH = 2;
const SIZE = DIMENSIONS.length + 1;
const SIDE = 0.3; // a photo counts as "rustic", say, from this score outwards

const features = (card) => [1, ...DIMENSIONS.map((d) => card.scores[d] ?? 0)];
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const sigmoid = (z) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));

function cholesky(m) {
  const low = m.map(() => new Array(SIZE).fill(0));
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j <= i; j++) {
      let s = m[i][j];
      for (let k = 0; k < j; k++) s -= low[i][k] * low[j][k];
      low[i][j] = i === j ? Math.sqrt(s) : s / low[j][j];
    }
  }
  return low;
}

function solveLow(low, b) {
  const y = [];
  for (let i = 0; i < SIZE; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= low[i][k] * y[k];
    y.push(s / low[i][i]);
  }
  return y;
}

function solveUp(low, y) {
  const x = new Array(SIZE).fill(0);
  for (let i = SIZE - 1; i >= 0; i--) {
    let s = y[i];
    for (let k = i + 1; k < SIZE; k++) s -= low[k][i] * x[k];
    x[i] = s / low[i][i];
  }
  return x;
}

// Newton's method; returns the weights and how certain they are.
function fit(rows) {
  let w = new Array(SIZE).fill(0);
  let low;
  const ridge = w.map((_, i) => (i === 0 ? 0.1 : 1));
  for (let round = 0; round < 12; round++) {
    const grad = w.map((v, i) => -ridge[i] * v);
    const hess = w.map((_, i) => w.map((__, j) => (i === j ? ridge[i] : 0)));
    for (const { x, kept, weight = 1 } of rows) {
      const p = sigmoid(dot(w, x));
      const c = weight * p * (1 - p);
      for (let i = 0; i < SIZE; i++) {
        grad[i] += weight * (kept - p) * x[i];
        for (let j = 0; j < SIZE; j++) hess[i][j] += c * x[i] * x[j];
      }
    }
    low = cholesky(hess);
    const step = solveUp(low, solveLow(low, grad));
    w = w.map((v, i) => v + step[i]);
    if (Math.max(...step.map(Math.abs)) < 1e-6) break;
  }
  return { w, low };
}

// "Not sure" says nothing about the whole room, so those swipes are left out
// here. What people circle in those rooms does count.
function toRows(cardsById, history, weights = {}) {
  return history
    .filter((s) => s.action !== 'skip' && cardsById[s.id])
    .map((s) => ({
      id: s.id,
      x: features(cardsById[s.id]),
      kept: s.action === 'keep' ? 1 : 0,
      weight: weights[s.id] ?? 1,
    }));
}

function matchArchetypes(w) {
  const taste = w.slice(1);
  const length = Math.hypot(...taste) || 1;
  return Object.fromEntries(
    Object.entries(ARCHETYPES).map(([key, c]) => [
      key,
      dot(taste, c) / (length * Math.hypot(...c)),
    ]),
  );
}

// Seeded, so the same swipes always give the same result.
function gaussianSource(seed) {
  let a = seed;
  const uniform = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () =>
    Math.sqrt(-2 * Math.log(uniform() || 1e-9)) * Math.cos(2 * Math.PI * uniform());
}

function sideEvidence(rows, marked, index, sign) {
  const seen = rows.filter((r) => r.x[index] * sign >= SIDE);
  const kept = seen.filter((r) => r.kept);
  const items = marked.filter((r) => r.x[index] * sign >= SIDE);
  return {
    seen: seen.length,
    kept: kept.length,
    keptIds: kept.map((r) => r.id),
    loved: items.filter((r) => r.kept).length,
    leftOut: items.filter((r) => !r.kept).length,
  };
}

const byId = (cards) => Object.fromEntries(cards.map((c) => [c.id, c]));

export const enoughSwipes = (history) => {
  const count = (action) => history.filter((h) => h.action === action).length;
  const [kept, passed] = [count('keep'), count('pass')];
  return kept + passed >= MIN_SWIPES && Math.min(kept, passed) >= MIN_EACH;
};

// How likely this person is to keep a room, going by their swipes so far.
export function chanceOfKeep(cards, history) {
  const { w } = fit(toRows(byId(cards), history));
  return (card) => sigmoid(dot(w, features(card)));
}

// marked: what they circled afterwards, from evidenceFromMarks() in marks.js.
export function buildProfile(cards, history, marked = {}, draws = 400) {
  const rows = toRows(byId(cards), history, marked.roomWeights);
  const examples = (marked.examples ?? []).map((e) => ({
    // An item is not a room, so it says nothing about how often they keep rooms.
    x: [0, ...DIMENSIONS.map((d) => e.scores[d] ?? 0)],
    kept: e.kept,
    weight: e.weight,
  }));
  const kept = rows.filter((r) => r.kept).length;
  const counts = { counted: rows.length, kept, passed: rows.length - kept };

  if (rows.length < MIN_SWIPES || Math.min(kept, rows.length - kept) < MIN_EACH) {
    let reason = 'too_few_swipes';
    if (rows.length >= MIN_SWIPES) {
      reason = kept < MIN_EACH ? 'kept_almost_nothing' : 'kept_almost_everything';
    }
    return { status: 'needs_more_swipes', reason, ...counts };
  }

  const { w, low } = fit([...rows, ...examples]);
  const scores = matchArchetypes(w);
  const ranked = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  const [lead, accent] = ranked;

  // How often does the same style still win when the weights are nudged
  // within their own uncertainty?
  const gauss = gaussianSource(7);
  let wins = 0;
  for (let d = 0; d < draws; d++) {
    const noise = solveUp(low, w.map(gauss));
    const s = matchArchetypes(w.map((v, i) => v + noise[i]));
    if (Object.keys(s).every((k) => s[k] <= s[lead])) wins++;
  }
  const certainty = wins / draws;

  const leanings = [];
  const flexible = [];
  DIMENSIONS.forEach((dimension, i) => {
    const unit = w.map((_, k) => (k === i + 1 ? 1 : 0));
    const sd = Math.hypot(...solveLow(low, unit));
    const score = w[i + 1] / sd;
    if (Math.abs(score) < 1) {
      flexible.push(dimension);
      return;
    }
    leanings.push({
      dimension,
      side: score > 0 ? 'high' : 'low',
      score,
      low: sideEvidence(rows, examples, i + 1, -1),
      high: sideEvidence(rows, examples, i + 1, 1),
    });
  });
  leanings.sort((a, b) => Math.abs(b.score) - Math.abs(a.score));

  return {
    status: 'complete',
    ...counts,
    lead,
    accent: scores[accent] > 0 ? accent : null,
    archetypeScores: scores,
    taste: Object.fromEntries(DIMENSIONS.map((d, i) => [d, w[i + 1]])),
    certainty,
    confidence: certainty >= 0.75 ? 'clear' : certainty >= 0.5 ? 'leaning' : 'mixed',
    leanings,
    flexible,
  };
}

// The first 8 rooms cover all four style families, two each. After that, show
// the room that settles the most about what is still unclear.
export function nextCard(cards, history) {
  const cardsById = byId(cards);
  const seen = history.filter((s) => cardsById[s.id]);
  const seenIds = new Set(seen.map((s) => s.id));
  const left = cards.filter((c) => !seenIds.has(c.id));
  if (!left.length) return null;

  const families = seen.map((s) => cardsById[s.id].archetype);
  const best = (list, value) => list.reduce((a, b) => (value(b) > value(a) ? b : a));

  if (seen.length < 8) {
    return best(left, (c) => -families.filter((f) => f === c.archetype).length);
  }
  const { w, low } = fit(toRows(cardsById, history));
  const gain = (card) => {
    const x = features(card);
    const p = sigmoid(dot(w, x));
    return p * (1 - p) * Math.hypot(...solveLow(low, x)) ** 2;
  };
  // Never three in a row from one family; it feels repetitive.
  const [a, b] = families.slice(-2);
  const fresh = a === b ? left.filter((c) => c.archetype !== a) : left;
  return best(fresh.length ? fresh : left, gain);
}
