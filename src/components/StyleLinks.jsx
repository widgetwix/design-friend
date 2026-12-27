// The style names in the header are real search terms, so make them easy to use.
export default function StyleLinks({ styles }) {
  return (
    <p className="style-links">
      <span>See more of</span>
      {styles.map(({ name }) => (
        <a key={name} href={`https://www.google.com/search?udm=2&q=${encodeURIComponent(`${name} interior design`)}`} target="_blank" rel="noreferrer">{name}</a>
      ))}
    </p>
  );
}
