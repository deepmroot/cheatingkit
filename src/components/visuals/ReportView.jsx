import { Pointer, Typed } from './Motion.jsx'
import { ramp, useTimeline } from './useTimeline.js'
import Visual, { Frame, Switch } from './Visual.jsx'

const rows = [
  ['Company', 'Acme', true],
  ['What we tested', 'A desktop updater'],
  ['Where it breaks', 'updater.exe, install step', true],
  ['How to repeat it', 'Swap the update file before it runs', true],
  ['The lesson', 'Check who signed a file before you run it'],
  ['Status', 'Fixed and retested'],
]
const now = [
  'The public gets the lesson. Anything that could help an attacker is covered.',
  'The company’s team sees everything, so they can fix it.',
]
const HIDE = 2.6
const CLICK = 5.6
const END = 9.8

export default function ReportView() {
  const { ref, t, seek } = useTimeline(END)
  const open = t >= CLICK
  let secrets = 0
  return (
    <Visual id="disclosure" title="What we publish." body="We found a flaw in a sample company’s updater and wrote it up. The public and the company read the same report, but **not the same details**.">
      <Frame now={now} step={open ? 1 : 0} frameRef={ref}>
        <div className="report">
          <Switch label="Who is reading" options={['Public', 'The team']} value={open ? 1 : 0} onChange={(index) => (index ? seek(CLICK, END - 0.5) : seek(HIDE - 0.2, CLICK - 1.4))}>
            <Pointer t={t} show={CLICK - 1.2} click={CLICK} from={[230, 420]} to={[76, 55]} />
          </Switch>
          <dl>
            {rows.map(([term, text, secret], index) => {
              const order = secret ? secrets++ : 0
              const cover = ramp(t, HIDE + order * 0.45, 0.55)
              const lift = ramp(t, CLICK + 0.3 + order * 0.4, 0.6)
              const hidden = secret && cover > 0.5 && lift < 0.5
              return (
                <div key={term} className={t > index * 0.22 ? 'is-in' : undefined}>
                  <dt>{term}</dt>
                  <dd className={secret && open && lift > 0.2 ? 'is-open' : undefined}>
                    <span className="line">
                      <Typed text={text} t={t} at={0.2 + index * 0.22} speed={44} />
                      {secret && <i className="cover" style={{ clipPath: `inset(0 ${(1 - cover) * 100}% 0 ${lift * 100}%)` }} />}
                    </span>
                    {secret && <small className={hidden ? 'is-in' : undefined}>Held back</small>}
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>
      </Frame>
    </Visual>
  )
}
