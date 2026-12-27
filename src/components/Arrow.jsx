const PATHS = {
  on: 'M4 12h16M14 6l6 6-6 6',
  back: 'M20 12H4M10 6l-6 6 6 6',
  down: 'M12 4v12M6.5 11l5.5 5.5 5.5-5.5M5 20.5h14',
};

export default function Arrow({ back = false, down = false }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[back ? 'back' : down ? 'down' : 'on']} />
    </svg>
  );
}
