import { rich } from './rich.jsx'
import { useMemo, useRef, useState } from 'react'
import { workCards } from '../data/sceneCards.js'
import Button from './Button.jsx'
import SceneCards, { beatAt } from './SceneCards.jsx'
import { useCanvasLoop } from './useCanvasLoop.js'
import { useScrollPlace } from './useScrollPlace.js'
import { drawWork, points } from './workScenes.js'

// Scroll distance per story, in screens: four steps, then the change to the next.
const LENGTH = 2.3
const STEPS = 0.75
const clamp = (n, low, high) => Math.min(high, Math.max(low, n))

// The stage stays in view. Scrolling moves the object through every step and
// turns it into the next one, so scrolling back plays it in reverse.
export default function WorkFeatures({ id, items, label }) {
  const section = useRef(null)
  const canvas = useRef(null)
  const bars = useRef(null)
  const [{ shown, step, moving, beat }, setView] = useState({ shown: 0, step: 0, moving: false, beat: 0 })
  const last = items.length - 1

  const placeAt = useScrollPlace(section, LENGTH, last + STEPS)

  const draw = useMemo(() => {
    return (ctx, w, h, now) => {
      const place = placeAt(now)
      const story = Math.min(last, Math.floor(place))
      const local = place - story
      const through = clamp(local / STEPS, 0, 0.9999) * 4
      const m = story < last ? clamp((local - STEPS) / (1 - STEPS), 0, 1) : 0
      drawWork(ctx, w, h, story, Math.floor(through), through % 1, m, now)

      const next = m > 0.5
      const view = { shown: story + next, step: next ? 0 : Math.floor(through), moving: m > 0, beat: m > 0 ? 0 : beatAt(through % 1, 0.08, 0.17) }
      bars.current.style.setProperty('--through', next ? 0 : through)
      setView((old) => (old.shown === view.shown && old.step === view.step && old.moving === view.moving && old.beat === view.beat ? old : view))
    }
  }, [last, placeAt])
  useCanvasLoop(canvas, draw, { scale: 1 / 3, fps: 24, followScroll: true })

  const goTo = (index) => {
    if (index === shown) return
    window.scrollTo({ top: section.current.getBoundingClientRect().top + window.scrollY + index * LENGTH * window.innerHeight + 2 })
  }
  const { name, text, note } = items[shown].steps[step]

  return (
    <section className="work" id={id} aria-label={label} ref={section} style={{ height: `${(last + STEPS) * LENGTH * 100 + 115}svh` }}>
      <div className="work-stage">
        <div className="wrap">
          <div className="work-texts">
            {items.map(({ id, tag, title, body, cta, href }, index) => (
              <article key={id} className={index === shown ? 'is-shown' : index < shown ? 'is-past' : undefined} onFocus={() => goTo(index)}>
                <span className="pill">{tag}</span>
                <h2 className="display">{title}</h2>
                <p>{rich(body)}</p>
                <Button href={href}>{cta}</Button>
              </article>
            ))}
          </div>
          <div className="work-scene" aria-hidden="true">
            <div className="work-view">
              <canvas ref={canvas} />
              {note && !moving && <p key={`${shown}${step}`} className={`work-note is-${note.at}`} style={{ left: `${points[note.at][0]}%`, top: `${points[note.at][1]}%` }}>{note.text}</p>}
              <SceneCards key={`cards${shown}${step}`} cards={workCards[shown][step]} beat={beat} />
            </div>
            <div className="work-caption">
              <div className="work-steps" ref={bars}>{[0, 1, 2, 3].map((n) => <i key={n} style={{ '--n': n }} />)}</div>
              <b>{name}</b>
              <p>{rich(text)}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
