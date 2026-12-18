import { ramp, useTimeline } from './useTimeline.js'
import Visual from './Visual.jsx'

// One sample job, day by day. Heights show how much there was to look at, so
// there is no scale and no numbers. cap is the part worth a second look.
const days = [
  { base: 46, cap: 14 }, { base: 46, cap: 14 }, { base: 72 }, { base: 30, mid: 15, top: 14 }, { base: 46, cap: 14 }, { base: 30 },
  { base: 60, cap: 14, top: 15 }, { base: 74, hot: 28 }, { base: 60, cap: 14, mid: 15, top: 14 }, { base: 45, cap: 14 }, { base: 30 }, { base: 16, cap: 14 }, { base: 29 },
]
const HOT = days.findIndex((day) => day.hot)

export default function JobChart() {
  const { ref, t } = useTimeline(10)
  const look = Math.min(HOT, Math.floor((t - 2.1) / 0.28))
  const found = t > 2.1 + HOT * 0.28 + 0.3
  return (
    <Visual id="days" title="A review, day by day." body="Each bar is one day of a sample job, and how much we looked through. **Day 8** is when the problem turned up.">
      <div className={`days${found ? ' is-found' : ''}`} ref={ref} role="img" aria-label="Thirteen bars, one for each day of a sample job. Day eight stands out: that is when the problem was found.">
        <div className="days-bars">
          {days.map(({ base, mid, cap, top, hot }, index) => (
            <div key={index} className={`${t > 2.1 && look === index && !found ? 'is-looking' : ''}${hot ? ' is-hot' : ''}`} style={{ transform: `scaleY(${ramp(t, 0.25 + index * 0.09, 0.9)})` }}>
              {top && <i className="day-top" style={{ height: `${top * 2.4}px` }} />}
              {mid && <i className="day-mid" style={{ height: `${mid * 2.4}px` }} />}
              {cap && <i className="day-cap" style={{ height: `${cap * 2.4}px` }} />}
              {hot && <i className="day-hot" style={{ height: `${hot * 2.4}px` }} />}
              <i className="day-base" style={{ height: `${base * 2.4}px` }} />
            </div>
          ))}
          <p style={{ '--at': (HOT + 0.5) / days.length }}>Day {HOT + 1}: found it</p>
        </div>
        <div className="days-axis" aria-hidden="true">{days.map((_, index) => <span key={index}>{index + 1}</span>)}</div>
      </div>
    </Visual>
  )
}
