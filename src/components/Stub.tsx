export default function Stub({ id, title, note }: { id: string; title: string; note: string }) {
  return (
    <section id={id} className="stub">
      <div className="stub__box">
        <span className="stub__tag">Coming next</span>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
    </section>
  )
}
