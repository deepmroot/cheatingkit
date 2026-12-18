// Types text in without moving the layout. Screen readers get the full text.
export function Typed({ text, t, at = 0, speed = 38 }) {
  const shown = Math.max(0, Math.min(text.length, Math.floor((t - at) * speed)))
  const typing = shown > 0 && shown < text.length
  return (
    <>
      <span className="read-only">{text}</span>
      <span aria-hidden="true">{text.slice(0, shown)}<i className={`caret${typing ? ' is-typing' : ''}`} /><span className="unseen">{text.slice(shown)}</span></span>
    </>
  )
}

// A pointer that glides to a control and clicks it. Positions are percentages
// of the element it sits in.
export function Pointer({ t, show, click, from = [150, 330], to }) {
  if (t < show || t > click + 1.1) return null
  const [x, y] = t < show + 0.15 ? from : to
  return (
    <span className={`pointer${t > click - 0.08 && t < click + 0.22 ? ' is-down' : ''}${t > click + 0.7 ? ' is-leaving' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l15 8-6.500 1.800L8 18z" fill="#fafafa" stroke="#0c0c0c" strokeWidth="1.5" /></svg>
    </span>
  )
}
