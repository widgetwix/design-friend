// Everything the read is based on, in one place. The app and the server both
// build it from the same swipes and marks, so nothing else can slip in.
import { composeRead, supportedLeanings } from './composeRead';
import { isWhole, itemsFor, markName } from './items';
import { profileFrom } from './marks';
import { DIMENSIONS } from './tasteProfile';
import { QUALITIES } from '../data/guidance';

const FAMILY_WORDS = /minimalism|modern(?:ism)?|eclectic|traditional|cabin|mediterranean|bohemian|french|scandinavian|moroccan|retro|moody/gi;
export const lower = (name) => name[0].toLowerCase() + name.slice(1);

// The header blends at most two styles, using names people can search for.
// Each comes from a room they kept, and once they have circled things, from
// a room where they circled something they love.
export function blendStyles(deck, history, marks, profile) {
  const kept = history.filter((h) => h.action === 'keep').map((h) => deck.find((c) => c.id === h.id));
  const loves = (card) => marks.filter((m) => m.room === card.id && m.verdict === 'love').length;
  const marked = kept.filter(loves);
  const length = (v) => Math.hypot(...v) || 1;
  const taste = DIMENSIONS.map((d) => profile.taste[d]);
  const fit = (card) => {
    const scores = DIMENSIONS.map((d) => card.scores[d]);
    const match = scores.reduce((sum, s, i) => sum + s * taste[i], 0) / (length(scores) * length(taste));
    return match + 0.2 * Math.min(2, loves(card));
  };
  const ranked = (marked.length ? marked : kept)
    .map((card) => ({ card, fit: fit(card) }))
    .sort((a, b) => b.fit - a.fit);
  const [first, ...rest] = ranked;
  const words = (card) => (card.style.match(FAMILY_WORDS) ?? []).map((w) => w.toLowerCase().replace('modernism', 'modern'));
  const second = rest.find((r) => r.fit > 0.15 && !words(r.card).some((w) => words(first.card).includes(w)));
  return [first, second].filter(Boolean).map((r) => ({ name: r.card.style, room: r.card.id }));
}

export const headerText = (styles) => styles.map((s) => s.name).join(' meets ');

export function buildEvidence(deck, history, marks) {
  const profile = profileFrom(deck, history, marks);
  if (profile.status !== 'complete') return { profile };
  const styles = blendStyles(deck, history, marks, profile);
  const read = composeRead(profile);
  const cardOf = (m) => deck.find((c) => c.id === m.room);
  const swipe = (m) => ({ keep: 'kept', pass: 'passed on', skip: 'not sure about' })[history.find((h) => h.id === m.room)?.action];

  const describe = (m, i) => ({
    ref: `m${i + 1}`,
    what: isWhole(m) ? 'the whole feel of the room' : lower(markName(cardOf(m), m)),
    room: cardOf(m).alt,
    room_was: swipe(m),
    reasons_tapped: m.reasons,
    their_note: m.note,
  });
  const described = marks.map((m, i) => ({ ...describe(m, i), verdict: m.verdict }));
  const only = (verdict) => described.filter((d) => d.verdict === verdict)
    .map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'verdict')));

  // What they could have circled in rooms they kept, but did not.
  const keptAndMarked = [...new Set(marks.filter((m) => swipe(m) === 'kept').map((m) => m.room))];
  const notCircled = [...new Set(keptAndMarked.flatMap((id) => {
    const card = deck.find((c) => c.id === id);
    return itemsFor(card)
      .filter((item) => !marks.some((m) => m.room === id && m.item === item.id))
      .map((item) => lower(item.name));
  }))].filter((name) => !described.some((d) => d.what === name));

  const reasons = {};
  for (const m of marks) for (const r of m.reasons) reasons[r] = (reasons[r] ?? 0) + 1;

  return {
    profile,
    read,
    styles,
    facts: {
      header: headerText(styles),
      how_sure: { clear: 'clear', leaning: 'leaning one way', mixed: 'mixed' }[profile.confidence],
      rooms: { kept: profile.kept, passed: profile.passed, not_sure: history.filter((h) => h.action === 'skip').length },
      patterns_in_swipes: supportedLeanings(profile).slice(0, 4).flatMap((l) => {
        const other = l.side === 'low' ? 'high' : 'low';
        const shown = l[l.side].kept * l[other].seen > l[other].kept * l[l.side].seen;
        return !shown ? [] : `Kept ${l[l.side].kept} of ${l[l.side].seen} ${QUALITIES[l.dimension][l.side].rooms}, and ${l[other].kept} of ${l[other].seen} ${QUALITIES[l.dimension][other].rooms}`;
      }),
      open_to_either_way: profile.flexible.map((d) => QUALITIES[d].name),
      circled_and_loved: only('love'),
      circled_to_leave_out: only('leave'),
      times_each_reason_was_tapped: reasons,
      not_circled_in_rooms_they_kept: notCircled.slice(0, 12),
      first_step_shown_below_your_text: `${read.moves[0].title}. ${read.moves[0].body}`,
    },
  };
}
