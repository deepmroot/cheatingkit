import { useTicks } from './visuals/useTimeline.js'

// Labels that land on the wall around the vault while parts get checked.
const marks = [
  { x: 7, y: 24, text: 'sign-in', state: 'passed' },
  { x: 82, y: 33, text: 'file upload', state: 'passed' },
  { x: 12, y: 52, text: 'settings', state: 'passed' },
  { x: 79, y: 57, text: 'updates', state: 'needs a fix', lit: true },
  { x: 11, y: 39, text: 'export', state: 'passed' },
  { x: 86, y: 22, text: 'sign-up', state: 'passed' },
  { x: 5, y: 62, text: 'reset email', state: 'needs a look', lit: true },
  { x: 78, y: 44, text: 'sharing', state: 'passed' },
]
const SHOWN = 4

export default function HeroMarks() {
  const { ref, n } = useTicks(1200)
  return (
    <div className="hero-marks" ref={ref} aria-hidden="true">
      {Array.from({ length: SHOWN + 1 }, (_, age) => {
        const index = n + SHOWN - age
        const { x, y, text, state, lit } = marks[index % marks.length]
        return (
          <div key={index} className={`${lit ? 'is-lit' : ''}${age === SHOWN ? ' is-leaving' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>
            <i /><span>{text}<b>{age === 0 ? 'checking' : state}</b></span>
          </div>
        )
      })}
    </div>
  )
}
