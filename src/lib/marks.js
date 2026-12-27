// What people circled, and what that says about their taste.
//
// One mark: { id, room, item, label, verdict: 'love' | 'leave', reasons, note, path }
// item is the object's id. It is null for something named in the person's own
// words, which are then in label, and for "The whole room", which has neither.
import { findItem, isWhole, itemsFor } from './items';
import { buildProfile, chanceOfKeep } from './tasteProfile';

export const REASONS = ['Shape', 'Color', 'Material', 'Mood'];
export const MAX_PER_ROOM = 3;
export const NOTE_LENGTH = 150;
export const LABEL_LENGTH = 40;
export const ROOMS_TO_MARK = 7;

const REASON_QUALITIES = {
  Shape: ['era', 'formality', 'density'],
  Color: ['color', 'depth', 'pattern'],
  Material: ['finish', 'pattern'],
  Mood: ['depth', 'formality', 'density', 'color'],
};

// Only the qualities behind the reasons they gave count, so "I love the lamp
// for its mood" says nothing about brass.
function leanFor(item, reasons) {
  const wanted = new Set(reasons.flatMap((r) => REASON_QUALITIES[r] ?? []));
  const picked = Object.entries(item.lean).filter(([q]) => wanted.has(q));
  if (picked.length) return { scores: Object.fromEntries(picked), weight: 1 };
  return { scores: item.lean, weight: 0.6 };
}

export function evidenceFromMarks(deck, marks) {
  const examples = [];
  const roomWeights = {};
  for (const mark of marks) {
    const card = deck.find((c) => c.id === mark.room);
    const kept = mark.verdict === 'love' ? 1 : 0;
    if (isWhole(mark)) {
      roomWeights[mark.room] = 1.3;
      examples.push({ room: mark.room, whole: true, scores: card.scores, kept, weight: 0.5 });
      continue;
    }
    // Pointing at one thing means the rest of the room mattered less.
    roomWeights[mark.room] ??= 0.6;
    // Something in their own words has no scores, but the written read uses it.
    const item = mark.item && findItem(card, mark.item);
    if (item && Object.keys(item.lean).length) examples.push({ room: mark.room, item: mark.item, kept, ...leanFor(item, mark.reasons) });
  }
  return { examples, roomWeights };
}

export const profileFrom = (deck, history, marks = []) =>
  buildProfile(deck, history, evidenceFromMarks(deck, marks));

// Which rooms are worth a second look? Of the rooms they kept, two that fit
// their taste best and two that fit it least. Of the rest, the ones they came
// closest to keeping: those say most about what gets in the way.
export function roomsToRevisit(deck, history, skip = []) {
  const chance = chanceOfKeep(deck, history);
  const pick = (action) => history
    .filter((h) => h.action === action && !skip.includes(h.id))
    .map((h) => deck.find((c) => c.id === h.id))
    .filter((c) => c && itemsFor(c).length >= 3)
    .sort((a, b) => chance(b) - chance(a))
    .map((c) => c.id);

  const kept = pick('keep');
  const passed = pick('pass');
  const unsure = pick('skip');
  const chosenKept = kept.length > 4 ? [...kept.slice(0, 2), ...kept.slice(-2)] : kept;
  const chosenUnsure = unsure.slice(0, Math.max(1, 3 - passed.length));
  const chosenPassed = passed.slice(0, 3 - Math.min(chosenUnsure.length, 3));
  const chosen = [...chosenKept, ...chosenPassed, ...chosenUnsure];
  // Few keeps, or few passes: fill up with whatever else is most telling.
  const spare = [...kept, ...passed, ...unsure].filter((id) => !chosen.includes(id));
  return [...chosen, ...spare].slice(0, ROOMS_TO_MARK);
}

// The next room for "Mark another room".
export function nextToRevisit(deck, history, seen) {
  return roomsToRevisit(deck, history, seen)[0] ?? null;
}

const oneLine = (text, length) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, length).trim() : '');

// Saved or received marks are checked before use.
export function cleanMarks(deck, marks) {
  if (!Array.isArray(marks)) return [];
  const perRoom = {};
  return marks.flatMap((m) => {
    const card = deck.find((c) => c.id === m?.room);
    if (!card || !['love', 'leave'].includes(m.verdict)) return [];
    const item = m.item ?? null;
    if (item !== null && !findItem(card, item)) return [];
    perRoom[m.room] = (perRoom[m.room] ?? 0) + 1;
    if (perRoom[m.room] > MAX_PER_ROOM + 1) return [];
    return [{
      id: String(m.id).slice(0, 12),
      room: m.room,
      item,
      label: item ? '' : oneLine(m.label, LABEL_LENGTH),
      verdict: m.verdict,
      reasons: REASONS.filter((r) => m.reasons?.includes?.(r)),
      note: typeof m.note === 'string' ? m.note.slice(0, NOTE_LENGTH).trim() : '',
      path: typeof m.path === 'string' ? m.path : '',
    }];
  });
}
