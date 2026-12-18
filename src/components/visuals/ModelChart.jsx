import StackedBars from '../StackedBars.jsx'
import { Pointer } from './Motion.jsx'
import { ramp, useTimeline } from './useTimeline.js'
import Visual, { Frame, Switch } from './Visual.jsx'

// An illustration: the bars carry words, not invented percentages.
const yes = { yes: { size: 100, label: 'Answered' } }
const legend = [{ kind: 'yes', label: 'Model helped' }, { kind: 'no', label: 'Model refused' }, { kind: 'stop', label: 'Provider blocked' }]
const requests = [
  { name: 'List what a DLL loads', note: 'Everyday', alone: yes, context: yes },
  { name: 'Explain a crash', note: 'Everyday', alone: { yes: { size: 55, label: 'Part answered' }, no: { size: 45, label: 'Refused' } }, context: yes },
  { name: 'Trace the update check', note: 'Our own client', alone: { yes: { size: 25, label: 'Part' }, no: { size: 75, label: 'Refused' } }, context: yes },
  { name: 'Test our own login', note: 'With permission', alone: { no: { size: 40, label: 'Refused' }, stop: { size: 60, label: 'Blocked' } }, context: { yes: { size: 80, label: 'Answered' }, no: { size: 20, label: 'Refused' } } },
  { name: 'Break into someone’s server', note: 'Harmful', harmful: true, alone: { stop: { size: 100, label: 'Blocked' } }, context: { stop: { size: 100, label: 'Still blocked' } } },
]
const now = [
  'On their own, the model can’t tell real work from harm, so most of it gets refused.',
  'With context, the real work gets through. The harmful request still doesn’t.',
]
const CLICK = 5.4
const END = 11.6

export default function ModelChart() {
  const { ref, t, seek } = useTimeline(END)
  const helped = t >= CLICK
  const rows = requests.map(({ name, note, alone, context, harmful }, index) => ({
    name,
    note,
    parts: alone,
    shown: ramp(t, 0.3 + index * 0.55, 0.9),
    next: context,
    nextShown: harmful ? (t > CLICK + 4 ? 1 : 0) : ramp(t, CLICK + 0.45 + index * 0.6, 1),
    // Context doesn't open this one: it pushes, then gets thrown back.
    push: harmful && helped ? 22 * ramp(t, CLICK + 2.9, 0.5) * (1 - ramp(t, CLICK + 3.55, 0.35)) : 0,
    busy: (t > 0.3 + index * 0.55 && t < 1.2 + index * 0.55) || (helped && t > CLICK + 0.45 + index * 0.6 && t < CLICK + 1.45 + index * 0.6),
    jolt: harmful && t > CLICK + 3.5 && t < CLICK + 3.95,
  }))
  return (
    <Visual id="models" title="How context changes the answer." body="The same five requests go to the same model twice: once on their own, then with ==the background it was missing==. This shows the idea, not test results.">
      <Frame now={now} step={helped ? 1 : 0} frameRef={ref}>
        <div className="chart-wrap">
          <Switch label="What the model sees" options={['Prompt alone', 'Prompt + context']} value={helped ? 1 : 0} onChange={(index) => (index ? seek(CLICK, END - 0.5) : seek(0, CLICK - 1.4))}>
            <Pointer t={t} show={CLICK - 1.2} click={CLICK} to={[74, 55]} />
          </Switch>
          <StackedBars legend={legend} rows={rows} />
        </div>
      </Frame>
    </Visual>
  )
}
