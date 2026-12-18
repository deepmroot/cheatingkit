// Stacked rows with the label inside each part. kind: 'yes' is solid green,
// 'no' is solid grey, 'stop' is striped. size is a share of the row.
// Optional motion: shown and nextShown (0 to 1) wipe a bar in from the left,
// and push is how far a refused request gets before it is thrown back.
function Bar({ parts, shown = 1, over = false }) {
  return (
    <div className={`stacked-bar${over ? ' is-over' : ''}`} style={shown < 1 ? { clipPath: `inset(0 ${(1 - shown) * 100}% 0 0)` } : undefined} aria-hidden={shown === 0 || undefined}>
      {['yes', 'no', 'stop'].filter((kind) => parts[kind]).map((kind) => (
        <span key={kind} className={`part-${kind}`} style={{ flexGrow: parts[kind].size }}>{parts[kind].label && <em>{parts[kind].label}</em>}</span>
      ))}
    </div>
  )
}

const Edge = ({ at }) => (at > 0 && at < 0.995 ? <i className="bar-edge" style={{ left: `${at * 100}%` }} /> : null)

export default function StackedBars({ legend, rows }) {
  return (
    <div className="stacked">
      <ul className="stacked-key">{legend.map(({ kind, label }) => <li key={label}><i className={`part-${kind}`} />{label}</li>)}</ul>
      <ul className="stacked-rows">
        {rows.map(({ name, note, parts, shown = 1, next, nextShown = 0, push = 0, busy, jolt }) => (
          <li key={name} className={busy ? 'is-busy' : undefined}>
            <div><b>{name}</b><small>{note}</small></div>
            <div className={`stacked-track${jolt ? ' is-jolted' : ''}`}>
              {nextShown < 1 && <Bar parts={parts} shown={shown} />}
              {next && nextShown > 0 && <Bar parts={next} shown={nextShown} over={nextShown < 1} />}
              {push > 0.5 && <i className="bar-push" style={{ width: `${push}%` }} />}
              <Edge at={nextShown > 0 ? nextShown : shown} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
