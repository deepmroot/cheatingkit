import { rich } from './rich.jsx'
import { useMemo, useRef, useState } from 'react'
import { contactCards } from '../data/sceneCards.js'
import { contacted } from '../data/team.js'
import Button from './Button.jsx'
import SceneCards, { beatAt } from './SceneCards.jsx'
import { drawContact, weakPoint } from './contactScene.js'
import { useCanvasLoop } from './useCanvasLoop.js'
import { useScrollPlace } from './useScrollPlace.js'

const LENGTH = 0.85 // screens of scrolling for each step

// For people we've written to: what happened, why, and what comes next.
export default function Contacted({ id }) {
  const { title, body, steps, note, cta, href } = contacted
  const section = useRef(null)
  const canvas = useRef(null)
  const list = useRef(null)
  const [{ step, beat }, setView] = useState({ step: 0, beat: 0 })
  const placeAt = useScrollPlace(section, LENGTH, steps.length)
  const draw = useMemo(() => (ctx, w, h, now) => {
    const place = placeAt(now)
    const step = Math.min(steps.length - 1, Math.floor(place))
    const k = place - step
    drawContact(ctx, w, h, step, k, now)
    list.current.style.setProperty('--through', place)
    const beat = step ? beatAt(k, 0.36, 0.11) : beatAt(k, 0.12, 0.14)
    setView((old) => (old.step === step && old.beat === beat ? old : { step, beat }))
  }, [placeAt, steps.length])
  useCanvasLoop(canvas, draw, { scale: 1 / 3, fps: 24, followScroll: true })
  const goTo = (index) => window.scrollTo({ top: section.current.getBoundingClientRect().top + window.scrollY + (index + 0.9) * LENGTH * window.innerHeight })

  return (
    <section className="contacted" id={id} ref={section} style={{ height: `${steps.length * LENGTH * 100 + 110}svh` }}>
      <div className="work-stage">
        <div className="wrap">
          <div className="contacted-text">
            <h2>{title}</h2>
            <p>{rich(body)}</p>
            <ol ref={list}>
              {steps.map(({ name, text }, index) => (
                <li key={name} className={index === step ? 'is-on' : undefined} style={{ '--n': index }}>
                  <button type="button" aria-expanded={index === step} onClick={() => goTo(index)}><span>0{index + 1}</span><b>{name}</b></button>
                  <div className="contacted-more"><div><p>{rich(text)}</p></div></div>
                </li>
              ))}
            </ol>
            <div className="contacted-end"><p>{note}</p><Button href={href} arrow>{cta}</Button></div>
          </div>
          <div className="work-scene" aria-hidden="true">
            <div className="work-view">
              <canvas ref={canvas} />
              {step === 0 && beat > 3 && <p className="work-note" style={{ left: `${weakPoint[0]}%`, top: `${weakPoint[1]}%` }}>Updates</p>}
              <SceneCards key={step} cards={contactCards[step]} beat={beat} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
