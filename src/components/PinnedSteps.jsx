import { rich } from './rich.jsx'
import { useEffect, useRef, useState } from 'react'
import { DitherField } from './Dither.jsx'

// Adapted from BuildDeploySteps in operatoruplift/buffer (MIT). The section pins
// while its stages slide through a fixed window, resting on each one. Small
// screens, and anyone who prefers reduced motion, get a plain stack instead.
const PINNED = '(min-width: 60.01rem) and (min-height: 46rem) and (prefers-reduced-motion: no-preference)'
const rest = (n) => { const c = Math.min(1, Math.max(0, (n - 0.3) / 0.4)); return c * c * (3 - 2 * c) }

export default function PinnedSteps({ id, title, body, steps }) {
  const [active, setActive] = useState(0)
  const track = useRef(null)
  const flow = useRef(null)
  const last = steps.length - 1

  useEffect(() => {
    const query = window.matchMedia(PINNED)
    const update = () => {
      if (!query.matches) {
        flow.current.style.transform = ''
        return
      }
      const box = track.current.getBoundingClientRect()
      const progress = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight))) * last
      const step = Math.min(last - 1, Math.floor(progress))
      const position = step + rest(progress - step)
      flow.current.style.transform = `translateY(calc((100% + var(--row)) * ${(-position / steps.length).toFixed(5)}))`
      setActive(Math.round(position))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [last, steps.length])

  const goTo = (index) => {
    const box = track.current.getBoundingClientRect()
    window.scrollTo({ top: box.top + window.scrollY + (index / last) * (box.height - window.innerHeight), behavior: 'smooth' })
  }

  return (
    <section className="pinned" id={id} ref={track} style={{ '--steps': steps.length }}>
      <div className="wrap pinned-view">
        <header><h2>{title}</h2><p>{rich(body)}</p></header>
        <div className="pinned-tabs" role="group" aria-label="Steps">
          {steps.map(({ name }, index) => (
            <button key={name} type="button" aria-current={index === active ? 'step' : undefined} onClick={() => goTo(index)}><span>0{index + 1}</span>{name}</button>
          ))}
        </div>
        <div className="pinned-window">
          <div className="pinned-flow" ref={flow}>
            {steps.map(({ name, heading, text, facts, visual }, index) => (
              <article key={name} className={index === active ? 'is-current' : undefined}>
                <div className="pinned-copy">
                  <small>0{index + 1} {name}</small>
                  <h3>{heading}</h3>
                  <p>{text}</p>
                  <dl>{facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
                </div>
                <div className="pinned-media">
                  <DitherField scene="field" />
                  <div>{visual}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
