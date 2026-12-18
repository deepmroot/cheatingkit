import { useMemo } from 'react'
import Button from './Button.jsx'
import Solid, { MorphSolid } from './Solid.jsx'

export default function Features({ id, items, label }) {
  const ids = useMemo(() => items.map((item) => item.shape), [items])

  return (
    <section className="features" id={id} aria-label={label}>
      <div className="features-scene" aria-hidden="true">
        <MorphSolid ids={ids} />
      </div>
      <div className="features-list">
        {items.map(({ id, shape, tag, title, body, cta, href }) => (
          <article key={id} id={id} className="wrap feature">
            <Solid id={shape} />
            <div>
              <span className="pill">{tag}</span>
              <h2 className="display">{title}</h2>
              <p>{body}</p>
              <Button href={href}>{cta}</Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
