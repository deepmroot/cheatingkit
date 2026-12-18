import { rich } from './rich.jsx'
import { openSource } from '../data/team.js'
import Button from './Button.jsx'
import Solid from './Solid.jsx'
import Visual from './visuals/Visual.jsx'

export default function OpenSource({ id }) {
  const { title, body, reasons, cta, href } = openSource
  return (
    <Visual id={id} title={title} body={body}>
      <ul className="reasons">
        {reasons.map(({ shape, name, text }) => (
          <li key={name}><span className="tile"><Solid id={shape} /></span><h3>{name}</h3><p>{rich(text)}</p></li>
        ))}
      </ul>
      <Button href={href} arrow>{cta}</Button>
    </Visual>
  )
}
