import { rich } from './rich.jsx'
import { research } from '../data/product.js'
import { Arrow } from './Button.jsx'
import { DitherField } from './Dither.jsx'
import Solid from './Solid.jsx'

export default function Research() {
  return (
    <section className="band-grey" id="research">
      <div className="research-head"><DitherField scene="grain" /><div className="wrap"><h2 className="display">Research</h2><p>Why wording and context deserve their own tool. These papers measure the problem. They don’t evaluate CheatingKit.</p></div></div>
      <ul className="wrap research-list">
        {research.map(({ id, title, body, cta, href }) => (
          <li key={id}>
            <a href={href}><Solid id={id} look="ink" /><h3>{title}</h3><p>{rich(body)}</p><span className="text-link">{cta}<Arrow out /></span></a>
          </li>
        ))}
      </ul>
    </section>
  )
}
