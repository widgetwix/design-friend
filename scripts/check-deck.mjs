// Blocks a release if any real photo is not ready to be shown.
import { existsSync, readFileSync } from 'node:fs';

const deck = JSON.parse(readFileSync(new URL('../src/data/deck.json', import.meta.url)));
const QUALITIES = ['density', 'color', 'depth', 'era', 'formality', 'pattern', 'finish'];
const outlines = JSON.parse(readFileSync(new URL('../src/data/outlines.json', import.meta.url)));
const problems = [];
const unapproved = [];

// Width and height from a JPEG's header.
function jpegSize(bytes) {
  for (let i = 2; i < bytes.length; i += 2 + bytes.readUInt16BE(i + 2)) {
    if (bytes[i + 1] >= 0xc0 && bytes[i + 1] <= 0xc3) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
  }
  return [0, 0];
}

const photos = new Map();
const ids = new Set();

for (const card of deck) {
  const say = (text) => problems.push(`${card.id}: ${text}`);
  if (ids.has(card.id)) say('this id is used twice');
  ids.add(card.id);
  if (!card.style) say('needs a style name people can search for');
  for (const q of QUALITIES) {
    const v = card.scores?.[q];
    if (typeof v !== 'number' || v < -1 || v > 1) say(`needs a "${q}" score from -1 to 1`);
  }
  if (!card.photo) {
    say('has no photo');
    continue;
  }
  if (photos.has(card.photo)) say(`uses the same photo as ${photos.get(card.photo)}`);
  photos.set(card.photo, card.id);
  const file = new URL(`../public/${card.photo}`, import.meta.url);
  if (!existsSync(file)) say('photo file is missing from public/');
  else {
    const [w, h] = jpegSize(readFileSync(file));
    if (w < 850 || Math.abs(w / h - 5 / 7) > 0.01) say(`photo is ${w} x ${h}, needs to be at least 850 wide at 5:7`);
  }
  if (!card.alt) say('needs an alt description of what is visible');
  // Without these, nobody can circle anything in the photo.
  if (!outlines[card.id]) say('has not been traced (see tools/outlines)');
  const items = card.items ?? [];
  if (items.length < 3) say('needs at least three items people can circle');
  for (const item of items) {
    const inside = item.boxes?.length && item.boxes.every(([l, t, r, b]) => l >= 0 && t >= 0 && l < r && t < b && r <= 300 && b <= 420);
    const lean = Object.entries(item.lean ?? {});
    if (!item.id || !item.name) say('every item needs an id and a name');
    if (!inside) say(`item "${item.name}" needs a box inside 300 x 420`);
    if (lean.some(([q, v]) => !QUALITIES.includes(q) || Math.abs(v) > 1)) say(`item "${item.name}" has a score outside -1 to 1`);
  }
  if (!card.photographer || !card.sourcePage) say('needs the photographer and source page');
  if (card.rights !== 'cleared') say(`rights are not cleared (${card.rights ?? 'not checked'})`);
  if (!card.approvedBy) unapproved.push(card.id);
}

console.log(`${deck.length} rooms, ${photos.size} with photos.`);
// Worth doing, but no reason to hold back a release.
if (unapproved.length) console.log(`Scores not yet checked by a person: ${unapproved.length} rooms (approvedBy).`);
if (problems.length) {
  console.error(`\nNot ready:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
