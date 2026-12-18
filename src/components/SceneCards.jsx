// Which beat of a step we're on: 0 hides the cards, then each beat fills a row.
export const beatAt = (k, from, gap) => (k < from ? 0 : Math.min(6, 1 + Math.floor((k - from) / gap)))

// Little trackers that sit inside a scene and fill in as the visitor scrolls.
export default function SceneCards({ cards, beat }) {
  if (!beat) return null
  return cards.map(({ title, rows, say }, index) => (
    <div key={title} className={`scene-card is-${index ? 'second' : 'first'}${index && beat < 3 ? ' is-waiting' : ''}`}>
      <small>{title}</small>
      {say && <p>{say}</p>}
      {rows && (
        <dl>
          {rows.map(([label, result, look], row) => (
            <div key={label} className={[beat > row + 1 && 'is-in', beat > row + 1 && look && `is-${look}`, row === Math.min(rows.length - 1, Math.max(0, beat - 2)) && 'is-now'].filter(Boolean).join(' ')}><dt>{label}</dt><dd>{result}</dd></div>
          ))}
        </dl>
      )}
    </div>
  ))
}
