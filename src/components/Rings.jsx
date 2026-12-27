import { CARD, pathBox, ringFor } from '../lib/items';

export const Ring = ({ d, className = '' }) => (
  <g className={`ring ${className}`}><path d={d} className="halo" /><path d={d} className="line" /></g>
);

// The cross on something to leave out, so red is never the only sign of it.
function Cross({ path }) {
  // One cross for each separate line: a pair of lamps gets two.
  const boxes = path.split(/(?<=Z)/).map((one) => {
    if (!one.includes('a')) return pathBox(one);
    const [x, y, rx] = one.match(/-?\d+/g).map(Number);
    return [x, y, x + 2 * rx, y];
  });
  return boxes.map(([l, t, r, b]) => {
    const x = (l + r) / 2;
    const y = (t + b) / 2;
    const d = `M${x - 8} ${y - 8}L${x + 8} ${y + 8}M${x + 8} ${y - 8}L${x - 8} ${y + 8}`;
    return <Ring key={`${l} ${t}`} d={d} />;
  });
}

// The lines someone has drawn on a room. "isResting" fades the ones that are
// not being worked on.
export function Rings({ card, marks, isResting = () => false }) {
  return marks.map((m) => ({ ...m, d: ringFor(card, m) })).filter((m) => m.d).map((m) => (
    <g key={m.id} className={`${m.verdict} ${isResting(m) ? 'resting' : ''}`}>
      <Ring d={m.d} />
      {m.verdict === 'leave' && <Cross path={m.d} />}
    </g>
  ));
}

export const RINGS_BOX = `0 0 ${CARD.width} ${CARD.height}`;
