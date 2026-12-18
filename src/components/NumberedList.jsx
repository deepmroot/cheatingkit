import { rich } from './rich.jsx'
export default function NumberedList({ id, title, items }) {
  return (
    <section className="wrap section split" id={id}>
      <h2>{title}</h2>
      <ul className="app-list">
        {items.map(({ title: name, body }, index) => (
          <li key={name}><span>0{index + 1}</span><h3>{name}</h3><p>{rich(body)}</p></li>
        ))}
      </ul>
    </section>
  )
}
