import { funds } from '../data/team.js'

// A small mark for each fund, drawn in the site's own grey/white, no brand colour.
const marks = {
  yc: <svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" /><path d="M8 6l4 6 4-6M12 12v6" stroke="#0c0c0c" strokeWidth="2.2" fill="none" /></svg>,
  hummingbird: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13c5-1 7-3 9-9 1 4 0 7-2 9 3 0 6-1 9-3-2 5-6 8-11 8-3 0-5-2-5-5z" /></svg>,
  transpose: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="12" height="12" /><rect x="10" y="10" width="12" height="12" opacity=".5" /></svg>,
  founders: <svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" /><path d="M8 18V6h8M8 12h6" stroke="#0c0c0c" strokeWidth="2.2" fill="none" /></svg>,
}

export default function FundLogos() {
  const { label, items } = funds
  return (
    <section className="funds-band" aria-label={label}>
      <div className="wrap funds">
      <p className="funds-label">{label}</p>
      <ul>
        {items.map(({ id, name }) => (
          <li key={id}><span className="funds-mark">{marks[id]}</span>{name}</li>
        ))}
      </ul>
      </div>
    </section>
  )
}
