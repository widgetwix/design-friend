// The five paragraphs without AI, for when it can't be reached. Built only from
// what the person marked and the pre-written guidance.
import { supportedLeanings } from './composeRead';
import { QUALITIES, STYLES } from '../data/guidance';

const join = (list, word = 'and') => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${word} ${list.at(-1)}`);
const REASON = {
  Shape: 'Shape is what catches your eye.',
  Color: 'Color is what catches your eye.',
  Material: 'You notice what things are made of.',
  Mood: 'Mood matters most to you.',
};

export function standardRead({ profile, read, facts }) {
  const loved = facts.circled_and_loved;
  const left = facts.circled_to_leave_out;
  const top = supportedLeanings(profile).map((l) => QUALITIES[l.dimension][l.side]);
  const names = (list) => join([...new Set(list.map((c) => (/^(the|a|an|my|that|this) /i.test(c.what) ? c.what : `the ${c.what}`)))].slice(0, 3));
  const favorites = (list, why) => {
    const some = list.filter((c) => c.reasons_tapped.includes(why));
    return some.length ? some : list;
  };
  const noted = (list) => list.find((c) => c.their_note);
  const quote = (c) => (c ? ` You wrote: "${c.their_note.replace(/["“”]/g, "'").replace(/([^.!?])$/, '$1.')}"` : '');
  const [reason, count] = Object.entries(facts.times_each_reason_was_tapped).sort((a, b) => b[1] - a[1])[0] ?? [];

  return [
    {
      lead: `Your taste is ${STYLES[profile.lead].lead}.`,
      body: top[0]?.means ?? 'You kept rooms from quite different styles, so this is a loose fit for now.',
      ref: '',
    },
    loved.length
      ? { lead: count > 1 ? REASON[reason] : 'A few things stood out for you.', body: `You circled ${names(count > 1 ? favorites(loved, reason) : loved)}.${quote(noted(loved))}`, ref: (noted(loved) ?? loved[0]).ref }
      : { lead: 'Nothing stood out as a favorite yet.', body: 'You didn\'t circle anything you love, so this part rests on the rooms you kept.', ref: '' },
    left.length
      ? { lead: 'Some things you would rather leave out.', body: `You circled ${names(left)}.${quote(noted(left))}`, ref: (noted(left) ?? left[0]).ref }
      : { lead: 'There is little you would rule out.', body: top[0] ? `Going by the rooms you passed on, the likeliest is this: ${top[0].avoid.toLowerCase()}.` : 'You didn\'t circle anything to leave out.', ref: '' },
    {
      lead: facts.open_to_either_way.length ? 'On some things you could go either way.' : 'Your choices point the same way.',
      body: facts.open_to_either_way.length ? `You're open on ${join(facts.open_to_either_way.slice(0, 3))}, so let each room decide.` : top[1]?.means ?? 'That makes the next step simpler.',
      ref: '',
    },
    { lead: 'Start small, and see how it feels.', body: `The first step below is a good test: ${read.moves[0].title.toLowerCase()}.`, ref: '' },
  ];
}
