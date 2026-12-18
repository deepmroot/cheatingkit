import { rich } from './rich.jsx'
import Button from './Button.jsx'

export default function Panel({ item, id, children }) {
  return (
    <article className="evidence" id={id}>
      <h2>{item.heading}</h2>
      <div className="panel">
        <div className="panel-copy">
          <span className="label label-strong">{item.tag}</span>
          <p className="figure">{item.figure}</p>
          <p>{rich(item.body)}</p>
          {item.note && <p className="fine">{item.note}</p>}
          {item.href && <Button href={item.href} arrow>{item.cta}</Button>}
        </div>
        <div className="panel-side">{children}</div>
      </div>
    </article>
  )
}

export function Trace({ label, steps, accent, quoted = false }) {
  return (
    <>
      <span className="label">{label}</span>
      <ol className="trace">
        {steps.map(({ label: name, text, mark }, index) => (
          <li key={name} className={index === accent ? 'is-accent' : undefined}><span>{name}<em>{mark}</em></span><p>{quoted ? `“${text}”` : text}</p></li>
        ))}
      </ol>
    </>
  )
}
