import { founders } from '../data/team.js'
import { hash } from './dither.js'

const { PI, sin, cos, sqrt, floor } = Math

const SOCIAL = {
  x: { label: 'X', path: 'M17.3 3H20l-6.1 7 7.2 11h-5.6l-4.4-6.4L5.6 21H3l6.6-7.5L2.1 3h5.7l4 5.9L17.3 3zm-1 16h1.5L7.8 4.6H6.2L16.3 19z' },
  instagram: { label: 'Instagram', path: 'M12 2c2.7 0 3 0 4.1.1 1.1 0 1.8.2 2.4.5.7.2 1.2.5 1.7 1s.8 1 1 1.7c.3.6.5 1.3.5 2.4.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c0 1.1-.2 1.8-.5 2.4a4.8 4.8 0 0 1-1 1.7 4.8 4.8 0 0 1-1.7 1c-.6.3-1.3.5-2.4.5-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-1.1 0-1.8-.2-2.4-.5a4.8 4.8 0 0 1-1.7-1 4.8 4.8 0 0 1-1-1.7c-.3-.6-.5-1.3-.5-2.4C2 15 2 14.7 2 12s0-3 .1-4.1c0-1.1.2-1.8.5-2.4a4.8 4.8 0 0 1 1-1.7 4.8 4.8 0 0 1 1.7-1c.6-.3 1.3-.5 2.4-.5C9 2 9.3 2 12 2zm0 1.8c-2.7 0-3 0-4 .1-1 0-1.5.2-1.9.3-.5.2-.8.4-1.1.7-.3.3-.5.6-.7 1.1-.1.4-.3.9-.3 1.9-.1 1-.1 1.3-.1 4s0 3 .1 4c0 1 .2 1.5.3 1.9.2.5.4.8.7 1.1.3.3.6.5 1.1.7.4.1.9.3 1.9.3 1 .1 1.3.1 4 .1s3 0 4-.1c1 0 1.5-.2 1.9-.3.5-.2.8-.4 1.1-.7.3-.3.5-.6.7-1.1.1-.4.3-.9.3-1.9.1-1 .1-1.3.1-4s0-3-.1-4c0-1-.2-1.5-.3-1.9a3 3 0 0 0-.7-1.1 3 3 0 0 0-1.1-.7c-.4-.1-.9-.3-1.9-.3-1-.1-1.3-.1-4-.1zm0 3.1a5.1 5.1 0 1 1 0 10.2 5.1 5.1 0 0 1 0-10.2zm0 1.8a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zm5.3-3.1a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z' },
  github: { label: 'GitHub', path: 'M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .3.3.6.9.6 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z' },
  site: { label: 'Personal site', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-2.9a15.7 15.7 0 0 0-1.3-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.4 2.5 1.8 4h-3.6c.4-1.5 1-2.8 1.8-4zM4.3 14a8 8 0 0 1 0-4h3.3a17.6 17.6 0 0 0 0 4H4.3zm.8 2h2.9c.3 1.3.8 2.5 1.3 3.6A8 8 0 0 1 5.1 16zm2.9-8H5.1a8 8 0 0 1 4.2-3.6A15.7 15.7 0 0 0 8 8zM12 20c-.8-1.2-1.4-2.5-1.8-4h3.6c-.4 1.5-1 2.8-1.8 4zm2.2-6H9.8a15.5 15.5 0 0 1 0-4h4.4a15.5 15.5 0 0 1 0 4zm.6 5.6c.5-1.1 1-2.3 1.3-3.6h2.9a8 8 0 0 1-4.2 3.6zM16.4 14a17.6 17.6 0 0 0 0-4h3.3a8 8 0 0 1 0 4h-3.3z' },
}

const N = 26 // dots per side in the placeholder portrait

// A head-and-shoulders silhouette on a grid, so the placeholder matches the
// site's dithered look. Returns how solid a cell is, 0 to 1.
function bust(u, v) {
  const head = sqrt((u - 0.5) ** 2 + ((v - 0.34) / 1.1) ** 2)
  if (head < 0.19) return 1 - head / 0.26
  const shoulder = v > 0.6 ? 1 - Math.abs(u - 0.5) / (0.18 + (v - 0.6) * 1.4) : -1
  if (v > 0.6 && shoulder > 0) return Math.min(1, shoulder) * (v < 0.98 ? 1 : 0)
  return 0
}

function Portrait({ photo, name, initials }) {
  if (photo) return <img src={photo} alt={name} loading="lazy" />
  const cells = []
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const solid = bust((i + 0.5) / N, (j + 0.5) / N)
      const n = hash(i, j)
      const on = solid > 0 ? n < 0.25 + solid * 0.7 : n < 0.06
      if (!on) continue
      const green = solid > 0 && n < solid
      cells.push(<rect key={`${i}-${j}`} x={i * (100 / N) + 0.6} y={j * (100 / N) + 0.6} width={100 / N - 1.2} height={100 / N - 1.2} fill={green ? '#54d483' : '#484848'} opacity={solid > 0 ? 0.5 + solid * 0.5 : 0.5} />)
    }
  }
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`${name}, placeholder portrait`} preserveAspectRatio="xMidYMid slice">
      <rect width="100" height="100" fill="#111" />
      {cells}
      <text x="50" y="94" textAnchor="middle" fontSize="7" fill="#8c8c8c" fontFamily="var(--font-mono)" letterSpacing="1">{initials}</text>
    </svg>
  )
}

export default function Founders({ id }) {
  const { title, body, people } = founders
  return (
    <section className="founders" id={id}>
      <div className="wrap">
        <header><h2>{title}</h2><p>{body}</p></header>
        <ul>
          {people.map(({ name, role, initials, photo, bio, tags, socials }) => (
            <li key={name}>
              <div className="founder-photo"><Portrait photo={photo} name={name} initials={initials} /></div>
              <div className="founder-body">
                <h3>{name}</h3>
                <p className="founder-role">{role}</p>
                {bio && <p className="founder-bio">{bio}</p>}
                <ul className="founder-tags">{tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                {socials?.length > 0 && (
                  <div className="founder-socials">
                    {socials.map(({ kind, handle, href }) => (
                      <a key={kind} href={href} target="_blank" rel="noreferrer" aria-label={`${name} on ${SOCIAL[kind].label}`} title={handle}>
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={SOCIAL[kind].path} /></svg>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
