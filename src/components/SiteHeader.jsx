import { useEffect, useRef, useState } from 'react'
import { contact, menus, repo } from '../data/links.js'
import Button from './Button.jsx'

function Chevron() {
  return <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" aria-hidden="true"><path d="m2 3.5 3 3 3-3" /></svg>
}

function MenuLinks({ links }) {
  return (
    <ul>
      {links.map(({ label, note, href }) => (
        <li key={label}><a href={href}>{label}{note && <small>{note}</small>}</a></li>
      ))}
    </ul>
  )
}

export default function SiteHeader({ docs = false, home = false }) {
  const [menu, setMenu] = useState(null)
  const [mobile, setMobile] = useState(false)
  const ref = useRef(null)
  const current = menus.find((item) => item.id === menu)

  useEffect(() => {
    const close = () => { setMenu(null); setMobile(false) }
    const onKey = (event) => { if (event.key === 'Escape') close() }
    const onDown = (event) => { if (!ref.current?.contains(event.target)) close() }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [])

  const hover = (id) => (event) => { if (event.pointerType === 'mouse') setMenu(id) }

  return (
    <header
      ref={ref}
      className={`site-header${docs ? ' is-docs' : ''}${menu || mobile ? ' is-open' : ''}`}
      onPointerLeave={hover(null)}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(null) }}
    >
      <div className="header-bar">
        <a href="/" className="wordmark" aria-label="CheatingKit home">cheatingkit</a>
        <nav className="header-nav" aria-label="Main">
          {menus.map(({ id, label }) => (
            <button key={id} type="button" aria-expanded={menu === id} aria-controls="header-panel" onPointerEnter={hover(id)} onClick={(event) => setMenu(menu === id && event.detail === 0 ? null : id)}>
              {label}<Chevron />
            </button>
          ))}
          <a href={home ? '/#faq' : '/product/#faq'} onPointerEnter={hover(null)}>FAQ</a>
        </nav>
        <div className="header-actions">
          <a href={repo} className="header-source">GitHub</a>
          {home ? <Button href={contact}>Get in touch</Button> : <Button href="/product/#install">Install</Button>}
          <button type="button" className="menu-toggle" aria-expanded={mobile} aria-controls="mobile-menu" aria-label={mobile ? 'Close menu' : 'Open menu'} onClick={() => setMobile(!mobile)}>
            <span /><span />
          </button>
        </div>
      </div>
      <div id="header-panel" className="header-panel" hidden={!current} onClick={(event) => { if (event.target.closest('a')) setMenu(null) }}>
        {current && (
          <>
            <div><strong>{current.label}</strong><p>{current.blurb}</p></div>
            <MenuLinks links={current.links} />
          </>
        )}
      </div>
      <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile" hidden={!mobile} onClick={(event) => { if (event.target.closest('a')) setMobile(false) }}>
        {menus.map(({ id, label, links }) => (
          <details key={id}><summary>{label}<Chevron /></summary><MenuLinks links={links} /></details>
        ))}
        <a href={home ? '/#faq' : '/product/#faq'}>FAQ</a>
        <a href={repo}>GitHub</a>
      </nav>
    </header>
  )
}
