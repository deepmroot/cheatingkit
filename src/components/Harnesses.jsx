import { rich } from './rich.jsx'
import { harnesses } from '../data/product.js'
import { Arrow } from './Button.jsx'
import Solid from './Solid.jsx'

export default function Harnesses() {
  return (
    <section className="band-light" id="harnesses">
      <div className="wrap section">
        <h2>Keep the agent you already use</h2>
        <ul className="harness-grid">
          {harnesses.map(({ id, title, body, cta, href }) => (
            <li key={id}>
              <span className="tile"><Solid id={id} /></span>
              <h3>{title}</h3>
              <p>{rich(body)}</p>
              <a className="text-link" href={href}>{cta}<Arrow /></a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
