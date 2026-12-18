import { Typed } from './Motion.jsx'
import { useTimeline } from './useTimeline.js'
import Visual, { Frame } from './Visual.jsx'

const now = [
  'First, we check what kind of file it is.',
  'Next, we work out what it does when it runs.',
  'Then we see which parts of Windows it relies on.',
  'Last, we read any words its makers left inside.',
]
const parts = [
  { name: 'Header', size: 32, seed: 'MZ', ask: 'What is it?', lines: [['Type', 'Windows app'], ['Built for', '64-bit PCs'], ['Job', 'Installs updates']] },
  { name: 'Code', size: 64, ask: 'What does it do?', lines: [['1', 'Download a file'], ['2', 'Run the file'], ['Missing', 'Nothing checks it first', true]] },
  { name: 'Imports', size: 32, seed: 'WININET.dll SHELL32.dll', ask: 'What does it lean on?', lines: [['WININET', 'Talks to the internet'], ['SHELL32', 'Starts programs'], ['Missing', 'Nothing that checks signatures', true]] },
  { name: 'Text', size: 64, seed: 'https://update.acme.example/latest', ask: 'What did they leave in?', lines: [['Address', 'update.acme.example/latest'], ['Option', '/silent'], ['Means', 'It can install without asking', true]] },
]
const EACH = 4.4
const READ = 1.5

// Readable parts use their real byte values. The rest is repeatable filler.
let state = 7
const bytes = parts.flatMap(({ size, seed = '' }, part) => Array.from({ length: size }, (_, i) => {
  state = (state * 73 + 41) % 65521
  const value = i < seed.length ? seed.charCodeAt(i) : state % 5 === 0 ? 0 : state % 256
  return { part, at: i / size, letter: i < seed.length ? seed[i] : null, text: value.toString(16).padStart(2, '0').toUpperCase(), idle: state % 11 === 0 ? (state % 40) / 10 : null }
}))

export default function BinaryExplorer() {
  const { ref, t, seek } = useTimeline(parts.length * EACH)
  const step = Math.min(parts.length - 1, Math.floor(t / EACH))
  const time = t - step * EACH
  const head = time / READ
  const { ask, lines } = parts[step]
  const choose = (index) => seek(index * EACH, (index + 1) * EACH - 0.01)

  return (
    <Visual id="binary" title="How we read a file." body="A sample company ships an app that updates itself. We don’t have its source code, so we **read the finished file**, one part at a time, to understand how it works.">
      <Frame now={now} step={step} frameRef={ref}>
        <div className="binary">
          <div className="hex" aria-hidden="true">
            {bytes.map(({ part, at, letter, text, idle }, index) => {
              const read = part === step && at <= head
              const edge = read && head < 1.05 && head - at < 0.07
              return <span key={index} className={`${read ? 'is-on' : ''}${edge ? ' is-edge' : ''}${!read && idle !== null ? ' is-idle' : ''}`} style={idle !== null ? { '--d': `${-idle}s` } : undefined} onClick={() => choose(part)}>{read && letter && !edge ? <b>{letter === ' ' ? '·' : letter}</b> : text}</span>
            })}
          </div>
          <div className="decoded">
            <div className="switch" role="group" aria-label="Parts of the file">
              {parts.map((part, index) => <button key={part.name} type="button" aria-pressed={index === step} onClick={() => choose(index)}>{part.name}{index === step && <i className="progress" style={{ transform: `scaleX(${time / EACH})` }} />}</button>)}
            </div>
            <div className="reading">
              <h3><Typed text={ask} t={time} at={0.1} speed={34} /></h3>
              <dl>
                {lines.map(([term, text, key], index) => {
                  const at = READ * 0.55 + index * 0.6
                  return (
                    <div key={index} className={`${time > at ? 'is-in' : ''}${key ? ' is-accent' : ''}${key && time > at + 0.9 ? ' is-found' : ''}`}>
                      <dt>{term}</dt><dd><Typed text={text} t={time} at={at + 0.1} /></dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          </div>
        </div>
      </Frame>
    </Visual>
  )
}
