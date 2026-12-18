import { rich } from './rich.jsx'
import { products, tools } from '../data/team.js'
import Button, { Arrow } from './Button.jsx'

// Agents on one side, our two tools on the other. Two drawings share the same
// parts: one for wide screens and one for phones.
const wide = {
  view: '0 0 1200 400',
  hub: [640, 200],
  rings: [34, 52, 70, 88, 106],
  agents: [0, 1, 2, 3].map((i) => ({ x: 40, y: 60 + i * 76, w: 270, h: 52, d: `M310 ${86 + i * 76}C440 ${86 + i * 76} 430 ${188 + i * 8} 534 ${188 + i * 8}` })),
  outs: [{ x: 880, y: 62, w: 280, h: 112, d: 'M746 194C820 194 800 118 880 118' }, { x: 880, y: 226, w: 280, h: 112, d: 'M746 206C820 206 800 282 880 282' }],
  text: [17, 24, 16],
  label: [640, 344, 'middle', 17],
}
const tall = {
  view: '0 0 360 590',
  hub: [180, 284],
  rings: [20, 33, 46, 59, 72],
  agents: [0, 1, 2, 3].map((i) => {
    const x = i % 2 ? 187 : 3
    const y = i < 2 ? 4 : 62
    const from = x + (i < 2 ? 40 : 125)
    return { x, y, w: 170, h: 48, d: `M${from} ${y + 48}C${from} 170 ${168 + i * 8} 150 ${168 + i * 8} 212` }
  }),
  outs: [{ x: 3, y: 462, w: 170, h: 112, d: 'M174 356C174 420 88 400 88 462' }, { x: 187, y: 462, w: 170, h: 112, d: 'M186 356C186 420 272 400 272 462' }],
  text: [14, 18, 12],
  label: [264, 288, 'start', 12],
}

function Wires({ plan, className }) {
  const { view, hub: [cx, cy], rings, agents, outs, text: [small, big, note], label } = plan
  return (
    <svg className={`wires ${className}`} viewBox={view} aria-hidden="true">
      {[...agents, ...outs].map(({ d }, index) => (
        <g key={d}>
          <path className="wire" d={d} />
          <path className={`pulse${index % 2 ? ' is-dark' : ''}`} d={d} pathLength="100" style={{ '--d': `${-index * 1.3}s`, '--s': `${2.6 + (index % 3) * 0.7}s` }} />
        </g>
      ))}
      {rings.map((r, index) => (
        <g key={r}>
          <circle className="wire" cx={cx} cy={cy} r={r} />
          <circle className={`pulse is-arc${index % 2 ? ' is-dark' : ''}`} cx={cx} cy={cy} r={r} pathLength="100" style={{ '--d': `${-index * 2.1}s`, '--s': `${4 + index}s`, animationDirection: index % 2 ? 'reverse' : undefined }} />
        </g>
      ))}
      <rect className="hub" x={cx - 9} y={cy - 9} width="18" height="18" />
      <text x={label[0]} y={label[1]} textAnchor={label[2]} fontSize={label[3]}>hooks and MCP</text>
      {agents.map(({ x, y, w, h }, index) => (
        <g key={tools.agents[index]}>
          <rect className="agent" x={x} y={y} width={w} height={h} />
          <rect x={x + 16} y={y + h / 2 - 5} width="10" height="10" />
          <text x={x + 38} y={y + h / 2 + small * 0.35} fontSize={small}>{tools.agents[index]}</text>
        </g>
      ))}
      {outs.map(({ x, y, w, h }, index) => (
        <g key={products[index].name} className="tool">
          <rect x={x} y={y} width={w} height={h} />
          <text x={x + 18} y={y + h * 0.4} fontSize={big} className="tool-name">{products[index].name}</text>
          {products[index].job.map((line, row) => <text key={line} x={x + 18} y={y + h * 0.4 + note * (1.6 + row * 1.35)} fontSize={note}>{line}</text>)}
        </g>
      ))}
    </svg>
  )
}

export default function OpenTools() {
  return (
    <section className="band-light tools" id="products">
      <div className="wrap">
        <p className="tools-eyebrow">{tools.eyebrow}</p>
        <h2>{tools.title[0]}<br />{tools.title[1]}</h2>
        <div className="tools-intro">
          <p>{rich(tools.body)}</p>
          <div className="button-row">
            {products.map(({ cta, href }, index) => <Button key={href} href={href} tone={index ? 'light' : 'dark'}>{cta}</Button>)}
          </div>
        </div>
        <div className="tools-panel">
          <Wires plan={wide} className="is-wide" />
          <Wires plan={tall} className="is-tall" />
          <p className="read-only">Claude Code, Codex, Hermes and other MCP clients connect to CheatingKit and Log through hooks and MCP.</p>
        </div>
        <ul className="tools-list">
          {products.map(({ name, line, body, cta, href }) => (
            <li key={name}><a href={href}><h3>{name}</h3><strong>{line}</strong><p>{rich(body)}</p><span className="text-link">{cta}<Arrow /></span></a></li>
          ))}
        </ul>
      </div>
    </section>
  )
}
