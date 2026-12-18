import { rich } from './rich.jsx'
import { DitherField } from './Dither.jsx'

export default function Closing({ id, title, body, children }) {
  return (
    <section className="install" id={id}>
      <DitherField scene="field" />
      <div className="wrap">
        <div className="install-card">
          <h2 className="display">{title}</h2>
          <p>{rich(body)}</p>
          {children}
        </div>
      </div>
    </section>
  )
}
