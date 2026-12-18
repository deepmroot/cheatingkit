import { rich } from './rich.jsx'
export default function Faq({ items }) {
  return (
    <section className="wrap section split" id="faq">
      <h2>Questions</h2>
      <div className="faq-list">
        {items.map(({ q, a }) => (
          <details key={q}><summary>{q}<span aria-hidden="true" /></summary><p>{rich(a)}</p></details>
        ))}
      </div>
    </section>
  )
}
