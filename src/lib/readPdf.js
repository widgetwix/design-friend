// Lays out the style read as a PDF: real text, the person's own clippings, and
// links that work. Loaded only when someone asks for it, because it is large.
import { jsPDF } from 'jspdf';
import sans from '../assets/pdf/sans.ttf?inline';
import semibold from '../assets/pdf/sans-semibold.ttf?inline';
import serif from '../assets/pdf/serif.ttf?inline';
import italic from '../assets/pdf/serif-italic.ttf?inline';
import { CARD, findItem, pathBox, ringFor } from './items';
import { photoUrl } from './photoUrl';

const INK = '#14151a';
const MUTED = '#56585f';
const COBALT = '#2438a0';
const RULE = '#c8c6c0';
const MARGIN = 54;
const ASIDE = 128; // the left column, for clippings and numbers
const FACES = { sans, semibold, serif, italic };

// The fonts hold Latin letters only. Anything else would print as empty boxes.
const PRINTS = /[ -~\u00a0-\u00ff\u0131\u0152\u0153\u2013\u2014\u2018-\u201a\u201c-\u201e\u2022\u2026\u20ac\u2122]/;
export const printable = (text) => [...text.normalize('NFC').replace(/ł/g, 'l').replace(/Ł/g, 'L')]
  .map((c) => (PRINTS.test(c) ? c : [...c.normalize('NFD')].filter((d) => PRINTS.test(d)).join('')))
  .join('').replace(/ {2,}/g, ' ').trim();

const googleFor = (words) => `https://www.google.com/search?q=${encodeURIComponent(words)}`;

function loadPhoto(card) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = photoUrl(card);
  });
}

// Draws on a white canvas and returns it as a JPEG, with its size in points.
function picture(width, height, scale, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(scale, scale);
  draw(g);
  return { data: canvas.toDataURL('image/jpeg', 0.88), width, height };
}

// The photo fills its card edge to edge, cropped the way the app crops it.
function drawRoom(g, img, width, height) {
  const zoom = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const [w, h] = [img.naturalWidth * zoom, img.naturalHeight * zoom];
  g.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
}

async function cutOut({ card, mark }) {
  const img = await loadPhoto(card);
  const item = mark.item && findItem(card, mark.item);
  const path = new Path2D(ringFor(card, mark) || `M4 4H${CARD.width - 4}V${CARD.height - 4}H4Z`);
  const [l, t, r, b] = pathBox(mark.path, item);
  const edge = 4;
  return picture(r - l + 2 * edge, b - t + 2 * edge, 3, (g) => {
    g.translate(edge - l, edge - t);
    g.save();
    g.clip(path);
    drawRoom(g, img, CARD.width, CARD.height);
    g.restore();
    g.strokeStyle = RULE;
    g.lineWidth = 1;
    g.stroke(path);
  });
}

const thumbnail = async (card) => {
  const img = await loadPhoto(card);
  return picture(CARD.width, CARD.height, 1, (g) => drawRoom(g, img, CARD.width, CARD.height));
};
// One missing photo should not cost them the whole file.
const orNothing = (promise) => promise.catch(() => null);

// "content" is made by the results pages:
// { styles, kicker, basis, standfirst, paragraphs: [{ lead, body, clipping }],
//   leaveOut, moves, shop: [{ term, clipping }], kept: [card], caveat, date }
export async function makePdf(content) {
  const [clippings, shopPictures, rooms] = await Promise.all([
    Promise.all(content.paragraphs.map((p) => p.clipping && orNothing(cutOut(p.clipping)))),
    Promise.all(content.shop.map((s) => s.clipping && orNothing(cutOut(s.clipping)))),
    Promise.all(content.kept.map((card) => orNothing(thumbnail(card)))),
  ]);

  const letter = /-(US|CA|MX)$/i.test(navigator.language ?? '');
  const doc = new jsPDF({ unit: 'pt', format: letter ? 'letter' : 'a4', compress: true });
  for (const [name, data] of Object.entries(FACES)) {
    doc.addFileToVFS(`${name}.ttf`, data.slice(data.indexOf(',') + 1));
    doc.addFont(`${name}.ttf`, name, 'normal');
  }
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const FULL = W - 2 * MARGIN;
  const TEXT = FULL - ASIDE;
  const bottom = H - 62;
  let y = 0;

  doc.setProperties({ title: `Design Friend: ${content.styles.map((s) => s.name).join(' meets ')}`, creator: 'Design Friend' });
  doc.setLanguage('en');

  const font = (face, size, color = INK) => doc.setFont(face, 'normal').setFontSize(size).setTextColor(color);
  const rule = (color = RULE) => doc.setDrawColor(color).setLineWidth(0.6).line(MARGIN, y, W - MARGIN, y);
  const newPage = () => {
    doc.addPage();
    y = MARGIN + 8;
  };
  const room = (height) => {
    if (y + height > bottom) newPage();
  };
  // Sets the type and wraps the words; "print" then places them below y.
  const block = (text, face, size, leading, width, color) => {
    font(face, size, color);
    return { lines: doc.splitTextToSize(printable(text), width), face, size, leading, color };
  };
  const tall = (b) => b.lines.length * b.leading;
  const print = (b, x) => {
    font(b.face, b.size, b.color);
    for (const line of b.lines) {
      y += b.leading;
      doc.text(line, x, y - b.leading * 0.24);
    }
  };
  // Fits a picture inside a box and returns the height it took.
  const place = (pic, x, top, width, height) => {
    const zoom = Math.min(width / pic.width, height / pic.height);
    doc.addImage(pic.data, 'JPEG', x + (width - pic.width * zoom) / 2, top, pic.width * zoom, pic.height * zoom);
    return pic.height * zoom;
  };
  const heading = (plain, slanted, keepWith) => {
    room(72 + keepWith);
    y += 38;
    font('serif', 25).text(plain, MARGIN, y);
    const x = MARGIN + doc.getTextWidth(`${plain} `);
    font('italic', 25).text(slanted, x, y);
    y += 14;
  };

  // Masthead
  y = MARGIN;
  font('serif', 17).text('Design', MARGIN, y);
  const wide = doc.getTextWidth('Design ');
  font('italic', 17, COBALT).text('Friend', MARGIN + wide, y);
  font('sans', 9, MUTED).text(content.date, W - MARGIN, y, { align: 'right' });
  y += 10;
  rule();
  y += 26;
  font('semibold', 8.5, COBALT).text(printable(content.kicker).toUpperCase(), MARGIN, y, { charSpace: 1 });
  y += 8;

  // The blended style name, as large as it fits
  const names = [content.styles[0].name, content.styles[1] && `meets ${content.styles[1].name}`].filter(Boolean);
  let size = 46;
  const fits = () => names.every((n, i) => doc.setFont(i ? 'italic' : 'serif', 'normal').setFontSize(size).getTextWidth(n) <= FULL);
  while (size > 24 && !fits()) size -= 1;
  names.forEach((n, i) => {
    y += size * 0.98;
    font(i ? 'italic' : 'serif', size).text(n, MARGIN, y - size * 0.12);
  });
  y += 10;
  let x = MARGIN;
  font('sans', 9.5, MUTED).text('See more of', x, (y += 10));
  x += doc.getTextWidth('See more of') + 8;
  for (const { name } of content.styles) {
    font('semibold', 9.5, COBALT).textWithLink(name, x, y, { url: `${googleFor(`${name} interior design`)}&udm=2` });
    x += doc.getTextWidth(name) + 14;
  }
  y += 6;
  print(block(content.basis, 'sans', 9.5, 15, FULL, MUTED), MARGIN);
  y += 8;
  if (content.standfirst) {
    print(block(content.standfirst, 'serif', 17, 22, FULL), MARGIN);
    y += 6;
  }

  // The paragraphs, with their clippings in the left column
  content.paragraphs.forEach((p, i) => {
    const lead = p.lead ? block(p.lead, 'serif', 18, 21, TEXT) : { lines: [], leading: 0 };
    const body = block(p.body, 'sans', 10.5, 16, TEXT);
    const pic = clippings[i];
    const text = tall(lead) + tall(body) + (p.lead ? 3 : 0);
    room(Math.max(text, pic ? 84 : 0) + 18);
    y += 18;
    const top = y;
    const used = pic ? place(pic, MARGIN, top + 2, ASIDE - 26, 84) : 0;
    print(lead, MARGIN + ASIDE);
    if (p.lead) y += 3;
    print(body, MARGIN + ASIDE);
    y = Math.max(y, top + used + 4);
  });

  if (content.leaveOut?.length) {
    heading('Leave', 'out', 24);
    for (const item of content.leaveOut) {
      const line = block(item, 'sans', 10.5, 16, TEXT);
      room(tall(line));
      print(line, MARGIN + ASIDE);
    }
  }

  heading('Three moves', 'to try', 80);
  content.moves.forEach((m, i) => {
    const parts = [
      block(m.title, 'semibold', 11, 16, TEXT),
      block(m.body, 'sans', 10.5, 16, TEXT, MUTED),
      block(m.budget, 'sans', 10.5, 16, TEXT),
    ];
    room(parts.reduce((sum, b) => sum + tall(b), 22));
    rule();
    font('italic', 26, COBALT).text(String(i + 1), MARGIN, y + 27);
    y += 9;
    parts.forEach((b) => print(b, MARGIN + ASIDE));
    y += 12;
  });

  heading(content.shopTitle[0], content.shopTitle[1], 60);
  content.shop.forEach(({ term }, i) => {
    const pic = shopPictures[i];
    const line = block(term, 'sans', 10.5, 15, TEXT - 60);
    const height = Math.max(pic ? 50 : 28, tall(line) + 13);
    room(height);
    rule();
    const top = y;
    if (pic) place(pic, MARGIN, top + 5 + (40 - pic.height * Math.min(60 / pic.width, 40 / pic.height)) / 2, 60, 40);
    y = top + (height - tall(line)) / 2;
    print(line, MARGIN + ASIDE);
    font('semibold', 9.5, COBALT).textWithLink('Search', W - MARGIN - doc.getTextWidth('Search'), top + height / 2 + 3, { url: googleFor(term) });
    y = top + height;
  });
  rule();

  const shown = content.kept.map((card, i) => ({ card, pic: rooms[i] })).filter((r) => r.pic);
  if (shown.length) {
    const across = 5;
    const gap = 12;
    const width = (FULL - gap * (across - 1)) / across;
    const height = (width * CARD.height) / CARD.width;
    heading('The rooms', 'you kept', height + 34);
    shown.forEach(({ card, pic }, i) => {
      const column = i % across;
      if (column === 0) {
        if (i) y += height + 36;
        room(height + 30);
      }
      const left = MARGIN + column * (width + gap);
      doc.addImage(pic.data, 'JPEG', left, y, width, height);
      font('sans', 8, MUTED);
      doc.splitTextToSize(card.style, width).forEach((line, n) => doc.text(line, left, y + height + 11 + n * 10));
    });
    y += height + 30;
  }

  room(24);
  y += 6;
  print(block(content.caveat, 'italic', 12, 16, FULL, MUTED), MARGIN);

  const pages = doc.getNumberOfPages();
  for (let n = 1; n <= pages; n++) {
    doc.setPage(n);
    font('sans', 8.5, MUTED).text('Design Friend', MARGIN, H - 34).text(`${n} of ${pages}`, W - MARGIN, H - 34, { align: 'right' });
  }
  return doc.output('blob');
}
