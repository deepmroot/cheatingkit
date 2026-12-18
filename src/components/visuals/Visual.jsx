import { rich } from '../rich.jsx'
// Heading, the situation in plain words, then the picture shows it happening.

export default function Visual({ id, title, body, children }) {
  return (
    <section className="wrap visual" id={id}>
      <header><h2>{title}</h2><p>{rich(body)}</p></header>
      {children}
    </section>
  )
}

// now is every line the visual can show, step is the one for this moment. All
// of them share one cell, so the height never changes as they swap.
export function Frame({ now, step, children, frameRef }) {
  return (
    <div className="frame" ref={frameRef}>
      <div className="frame-now">{now.map((line, index) => <p key={line} className={index === step ? 'is-in' : undefined} aria-hidden={index !== step}>{line}</p>)}</div>
      {children}
    </div>
  )
}

export function Switch({ label, options, value, onChange, children }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {options.map((option, index) => (
        <button key={option} type="button" aria-pressed={index === value} onClick={() => onChange(index)}>{option}</button>
      ))}
      {children}
    </div>
  )
}
