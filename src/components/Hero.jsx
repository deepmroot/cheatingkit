import { rich } from './rich.jsx'

export default function Hero({ title, body, scene, children }) {
  return (
    <section className="hero" id="top">
      <div className="hero-scene">{scene}</div>
      <div className="wrap hero-copy">
        <h1>{title[0]}<br />{title[1]}</h1>
        <div>
          <p>{rich(body)}</p>
          <div className="button-row">{children}</div>
        </div>
      </div>
    </section>
  )
}
