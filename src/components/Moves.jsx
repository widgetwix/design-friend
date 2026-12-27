export default function Moves({ moves }) {
  return (
    <section>
      <h2>Three moves <em>to try</em></h2>
      <ol className="moves">
        {moves.map((m, i) => (
          <li key={m.title}>
            <span className="move-number" aria-hidden="true">{i + 1}</span>
            <div>
              <h3>{m.title}</h3>
              <p>{m.body}</p>
              <p className="budget">{m.budget}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
