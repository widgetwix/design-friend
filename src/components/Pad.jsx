import { useRef, useState } from 'react';
import { bounds, CARD, ringAt, ringFor, ringPath } from '../lib/items';
import { isTap, matchDrawing } from '../lib/matchDrawing';
import { Ring, Rings, RINGS_BOX } from './Rings';

// The clear sheet over the picture that people draw on. "draft" is a circle
// still waiting to be called loved or left out, so it has no color yet.
export default function Pad({ card, marks, activeId, draft, onDraw }) {
  const [points, setPoints] = useState(null);
  const drawing = useRef(null);
  const sheet = useRef(null);

  const at = (e) => {
    const svg = sheet.current;
    const matrix = svg.getScreenCTM?.();
    if (matrix) {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
      return [p.x, p.y];
    }
    const box = svg.getBoundingClientRect();
    return [((e.clientX - box.left) / (box.width || CARD.width)) * CARD.width, ((e.clientY - box.top) / (box.height || CARD.height)) * CARD.height];
  };
  const down = (e) => {
    if (drawing.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drawing.current = { id: e.pointerId, points: [at(e)] };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setPoints(drawing.current.points);
  };
  const move = (e) => {
    if (drawing.current?.id !== e.pointerId) return;
    const [x, y] = at(e);
    const [lastX, lastY] = drawing.current.points.at(-1);
    if (Math.hypot(x - lastX, y - lastY) < 3) return;
    drawing.current.points = [...drawing.current.points, [x, y]];
    setPoints(drawing.current.points);
  };
  const up = (e) => {
    if (drawing.current?.id !== e.pointerId) return;
    const drawn = drawing.current.points;
    drawing.current = null;
    setPoints(null);
    const match = matchDrawing(card, drawn);
    if (!match.item) return; // drawn wholly outside the picture
    const [l, t, r, b] = bounds(drawn);
    const tapped = match.item.background ? ringAt([(l + r) / 2, (t + b) / 2]) : '';
    onDraw({ ...match, path: isTap(drawn) ? tapped : ringPath(drawn) });
  };
  const cancel = () => {
    drawing.current = null;
    setPoints(null);
  };

  const waiting = draft && ringFor(card, draft);
  const live = points && `M${points.map((p) => p.map(Math.round).join(' ')).join('L')}`;
  return (
    // The pad reaches past the picture, so a circle can start at its very edge.
    <div className="pad" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      <svg ref={sheet} viewBox={RINGS_BOX} aria-hidden="true">
        <Rings card={card} marks={marks} isResting={(m) => Boolean(activeId || waiting) && m.id !== activeId} />
        {waiting && <Ring d={waiting} className="waiting" />}
        {live && <Ring d={live} className="waiting" />}
      </svg>
    </div>
  );
}
