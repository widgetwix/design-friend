// The objects in a room, and the lines drawn around them. Finding which object
// a line was drawn around is in matchDrawing.js.
export const CARD = { width: 300, height: 420 };

export const itemsFor = (card) => card.items;
export const findItem = (card, id) => itemsFor(card).find((i) => i.id === id);

// What a mark is called: the object's name, the person's own words for it, or
// the room as a whole.
export const markName = (card, mark) =>
  (mark.item ? findItem(card, mark.item).name : mark.label || 'The whole room');
export const isWhole = (mark) => !mark.item && !mark.label;

const area = ([l, t, r, b]) => Math.max(0, r - l) * Math.max(0, b - t);
const overlap = (a, b) => area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]);
const union = (boxes) => [
  Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])),
  Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3])),
];
export const bounds = (points) => union(points.map(([x, y]) => [x, y, x, y]));

const round = (n) => Math.round(n);

// Turns the drawn points into one soft closed line.
export function ringPath(points) {
  const kept = points.filter((p, i) => {
    const last = points[i - 1];
    return !last || i % 2 === 0 || Math.hypot(p[0] - last[0], p[1] - last[1]) > 6;
  });
  const mid = (a, b) => `${round((a[0] + b[0]) / 2)} ${round((a[1] + b[1]) / 2)}`;
  const curves = kept.map((p, i) => `Q${round(p[0])} ${round(p[1])} ${mid(p, kept[(i + 1) % kept.length])}`);
  return `M${mid(kept.at(-1), kept[0])}${curves.join('')}Z`;
}

// A small ring where someone tapped a wall, a floor or a ceiling.
export const ringAt = ([x, y]) =>
  ringPath(Array.from({ length: 16 }, (_, i) => [x + 30 * Math.cos((i * Math.PI) / 8), y + 30 * Math.sin((i * Math.PI) / 8)]));

// The ring drawn for someone who tapped, or picked the object from the list.
export function ringAround(item) {
  return item.boxes.map(([l, t, r, b]) => {
    const cx = (l + r) / 2;
    const cy = (t + b) / 2;
    // A touch larger than the object, but never far outside the picture.
    const rx = Math.min((r - l) / 2 + 8, 146);
    const ry = Math.min((b - t) / 2 + 8, 206);
    return `M${round(cx - rx)} ${round(cy)}a${round(rx)} ${round(ry)} 0 1 1 ${round(2 * rx)} 0a${round(rx)} ${round(ry)} 0 1 1 ${round(-2 * rx)} 0Z`;
  }).join('');
}

// The line to show for a mark. Empty for the whole room, or for something named
// in the person's own words without circling it.
export const ringFor = (card, mark) => mark.path || (mark.item ? ringAround(findItem(card, mark.item)) : '');

// The box a path covers, from the numbers in it. Both kinds of path above are
// understood; anything else falls back to the object's own box.
export function pathBox(path, item) {
  if (path && !path.includes('a')) {
    const n = path.match(/-?\d+/g).map(Number);
    return bounds(n.flatMap((x, i) => (i % 2 ? [] : [[x, n[i + 1]]])));
  }
  const [l, t, r, b] = union(item?.boxes ?? [[0, 0, CARD.width, CARD.height]]);
  return [l - 8, t - 8, r + 8, b + 8];
}

// Circling the same object twice redraws the line. Circling another one of a
// pair keeps both lines.
export function joinPaths(before, after) {
  if (!before || !after) return after || before;
  const [a, b] = [pathBox(before), pathBox(after)];
  return overlap(a, b) > 0.2 * Math.min(area(a), area(b)) ? after : before + after;
}
