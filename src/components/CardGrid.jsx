import { rich } from './rich.jsx'
import { Arrow } from './Button.jsx'
import Solid from './Solid.jsx'

export default function CardGrid({ id, title, items }) {
  return (
    <section className="wrap section" id={id}>
      <h2>{title}</h2>
      <ul className="product-grid">
        {items.map(({ id: shape, title: name, body, href }) => (
          <li key={shape}>
            <a href={href}><span className="tile"><Solid id={shape} /></span><h3>{name}<Arrow /></h3></a>
            <p>{rich(body)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
