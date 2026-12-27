import { memo, useId } from 'react';
import { CARD, findItem, pathBox, ringFor } from '../lib/items';
import { photoUrl } from '../lib/photoUrl';

const EDGE = 5; // the white paper left around the cut

// One circled item, cut out of its room along the line the person drew.
function Clipping({ card, mark, label }) {
  const id = useId();
  const item = mark.item && findItem(card, mark.item);
  const whole = `M4 4H${CARD.width - 4}V${CARD.height - 4}H4Z`;
  const path = ringFor(card, mark) || whole;
  const [l, t, r, b] = pathBox(mark.path, item);
  const box = [l - EDGE, t - EDGE, r - l + 2 * EDGE, b - t + 2 * EDGE];
  return (
    <svg className="clipping" viewBox={box.join(' ')} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <clipPath id={id}><path d={path} /></clipPath>
      {/* The line can run past the edge of the picture, so paper shows there. */}
      <path d={path} fill="#fcfbf8" />
      <g clipPath={`url(#${id})`}>
        <image href={photoUrl(card)} width={CARD.width} height={CARD.height} preserveAspectRatio="xMidYMid slice" />
      </g>
      <path d={path} fill="none" stroke="#fcfbf8" strokeWidth={4} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default memo(Clipping);
