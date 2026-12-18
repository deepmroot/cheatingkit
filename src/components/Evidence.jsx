import { example, local } from '../data/product.js'
import Panel, { Trace } from './Panel.jsx'
import StackedBars from './StackedBars.jsx'

export default function Evidence() {
  return (
    <section className="wrap evidence-list" aria-label="Examples and figures">
      <Panel item={example}><Trace label="What CheatingKit lines up" steps={example.steps} accent={1} quoted /></Panel>
      <Panel item={local}>
        <span className="label">{local.chart}</span>
        <StackedBars legend={local.legend} rows={local.rows} />
      </Panel>
    </section>
  )
}
