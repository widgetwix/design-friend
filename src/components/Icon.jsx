const SHAPES = {
  love: 'M12 20.5C6 16.2 3.2 13 3.2 9.2A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.8 2.4c0 3.8-2.8 7-8.8 11.3Z',
  leave: 'M5.5 5.5l13 13M18.5 5.5l-13 13',
  keep: 'M4.5 12.5l5 5 10-11',
  pass: 'M5.5 5.5l13 13M18.5 5.5l-13 13',
  skip: 'M8.4 8.6a3.7 3.7 0 1 1 5.3 3.4c-1.2.6-1.7 1.3-1.7 2.6M12 18.4v.1',
};

export default function Icon({ name }) {
  return (
    <svg className="icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={SHAPES[name]} />
    </svg>
  );
}
