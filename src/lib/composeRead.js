// Joins the pre-written guidance into one result. Every statement about the
// person's taste comes from a leaning their own swipes support.
import { QUALITIES, STYLES } from '../data/guidance';

const OTHER = { low: 'high', high: 'low' };
const rate = (e) => (e.seen ? e.kept / e.seen : 0);
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const joinWords = (list, word) =>
  list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${word} ${list.at(-1)}`;

// Items circled in favor of a leaning, less those circled against it.
const marksFor = (l) => {
  const toward = l[l.side];
  const away = l[OTHER[l.side]];
  return toward.loved + away.leftOut - toward.leftOut - away.loved;
};

// The model weighs all qualities at once, so now and then a leaning isn't
// visible in the plain counts or in what they circled. Those are not shown: we
// could not back them up.
export function supportedLeanings(profile) {
  return profile.leanings.filter((l) => {
    const toward = l[l.side];
    const away = l[OTHER[l.side]];
    const inRooms = toward.seen >= 2 && away.seen >= 2 && rate(toward) > rate(away);
    return inRooms || marksFor(l) >= 2;
  });
}

function standfirst({ lead, accent, confidence }) {
  const main = STYLES[lead].lead;
  const second = accent && STYLES[accent];
  if (confidence === 'mixed' && second) {
    return `You're a mix: part ${main}, part ${second.lead}.`;
  }
  const tail = second ? `, with ${second.accent}` : '';
  return confidence === 'clear'
    ? `${capital(main)}${tail}.`
    : `You lean ${main}${tail}.`;
}

// The first figure shows what they like, so it matches the photos beside it.
// The second uses whichever side says it more plainly: "8 of 10" or "0 of 7".
function figure(leaning, index) {
  const awaySide = OTHER[leaning.side];
  const toward = leaning[leaning.side];
  const away = leaning[awaySide];
  const useAway = index > 0 && away.seen >= 3 && 1 - rate(away) > rate(toward);
  const { kept, seen } = useAway ? away : toward;
  return {
    kept,
    seen,
    rooms: QUALITIES[leaning.dimension][useAway ? awaySide : leaning.side].rooms,
  };
}

export function composeRead(profile) {
  const leanings = supportedLeanings(profile);
  const top = leanings.slice(0, 3);
  const text = (l) => QUALITIES[l.dimension][l.side];
  const lead = STYLES[profile.lead];
  const accent = profile.accent && STYLES[profile.accent];

  // The third move never repeats the second; with too few leanings it falls
  // back to a small, reversible test that suits any style.
  const moves = [lead.first, ...top.slice(0, 2).map((l) => text(l).move)];
  const spare = [
    ['Move what you have before you buy', 'Pull the seating in until people can talk without raising their voices, then see what the room still needs.', 'Costs nothing.'],
    ['Test the style with one small thing', 'Borrow or buy one secondhand piece you love and live with it for a month before you spend more.', 'Keep the receipt.'],
  ];
  while (moves.length < 3) moves.push(spare[moves.length - 1]);

  const search = [...new Set([...top.slice(0, 2).flatMap((l) => text(l).search), ...lead.search])];
  const studios = [...lead.studios.slice(0, 2), accent ? accent.studios[0] : lead.studios[2]];
  const flexible = profile.flexible.map((d) => QUALITIES[d].name);

  return {
    standfirst: standfirst(profile),
    certainty: { clear: 'A clear result', leaning: 'A strong lean', mixed: 'A mix' }[profile.confidence],
    paragraph: top.length
      ? top.map((l) => text(l).means).join(' ')
      : 'You kept rooms from very different styles, so no single quality stands out yet. A few more rooms would sharpen this.',
    figures: leanings.filter((l) => rate(l[l.side]) > rate(l[OTHER[l.side]])).slice(0, 2).map(figure),
    evidenceCaption: top.length ? `Kept: ${text(top[0]).rooms}.` : '',
    evidenceIds: top.length ? top[0][top[0].side].keptIds : [],
    leaveOut: top.map((l) => text(l).avoid),
    flexible: flexible.length
      ? `You're flexible on ${joinWords(flexible.slice(0, 3), 'and')}, so choose ${flexible.length === 1 ? 'that' : 'those'} to suit each room.`
      : '',
    moves: moves.map(([title, body, budget]) => ({ title, body, budget })),
    search: search.slice(0, 5),
    studios: studios.map(([name, city, why]) => ({ name, city, why })),
  };
}

export const NEEDS_MORE = {
  too_few_swipes: {
    title: ['Not enough', 'to go on yet'],
    body: 'A fair read needs at least ten rooms you kept or passed on. Swipe a few more and this page will fill in.',
  },
  kept_almost_everything: {
    title: ['You kept', 'nearly everything'],
    body: 'That makes it hard to tell what you love most. Try passing on rooms that are lovely to look at but not for living in.',
  },
  kept_almost_nothing: {
    title: ['You passed on', 'nearly everything'],
    body: 'That makes it hard to tell what you do love. Try keeping any room with one thing in it you would want at home.',
  },
};
