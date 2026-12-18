export function Arrow({ out = false }) {
  return (
    <svg className="arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d={out ? 'M4.5 11.5l7-7M5.5 4.5h6v6' : 'M2.5 8h11M9 3.5 13.5 8 9 12.5'} />
    </svg>
  )
}

export default function Button({ href, children, tone = 'solid', arrow = false }) {
  return <a className={`button button-${tone}`} href={href}>{children}{arrow && <Arrow />}</a>
}
