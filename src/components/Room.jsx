import { photoUrl } from '../lib/photoUrl';

export default function Room({ card, onBroken, eager = false }) {
  return (
    <img
      className="scene"
      src={photoUrl(card)}
      alt={card.alt}
      draggable={false}
      loading={eager ? 'eager' : 'lazy'}
      onError={onBroken}
    />
  );
}
