import Lenis from 'lenis'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Fade-and-rise reveal for content as it scrolls in. Runs once per page load.
// Elements are grouped by parent so siblings stagger. Skips hero, the pinned
// scroll scenes and anything that animates itself.
const REVEAL = [
  'section:not(.hero) > .wrap > h2',
  '.visual > header > *', '.compare > header > *', '.globe header > *', '.founders header > *',
  '.bento article', '.stack ol > li', '.founders > .wrap > ul > li',
  '.reasons li', '.globe ul > li', '.days', '.report',
  '.tools-eyebrow', '.tools h2', '.tools-intro', '.tools-list li',
  '.faq-list details', '.funds-label', '.funds li',
].join(',')
const SKIP = '.hero, .work, .contacted, .site-header, footer, canvas'

export function installReveal(root = document) {
  if (reduced()) return () => {}
  const seen = new Set()
  const byParent = new Map()
  const items = [...root.querySelectorAll(REVEAL)].filter((el) => !el.closest(SKIP) && !seen.has(el) && seen.add(el))
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      e.target.classList.add('is-revealed')
      io.unobserve(e.target)
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 })
  const fold = window.innerHeight * 0.92
  for (const el of items) {
    const group = byParent.get(el.parentElement) || 0
    byParent.set(el.parentElement, group + 1)
    el.style.setProperty('--reveal-delay', `${Math.min(group, 5) * 70}ms`)
    el.classList.add('reveal')
    // Already on screen at load: show it now, don't animate. Otherwise reveal on scroll.
    if (el.getBoundingClientRect().top < fold) el.classList.add('is-revealed')
    else io.observe(el)
  }
  return () => io.disconnect()
}

// Lenis smooth scrolling, with in-page anchor links routed through it so the
// menu and skip-link still land in the right place.
export function startLenis() {
  if (reduced()) return () => {}
  const lenis = new Lenis({ lerp: 0.14, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.5 })
  let frame = requestAnimationFrame(function loop(t) {
    lenis.raf(t)
    frame = requestAnimationFrame(loop)
  })
  const onClick = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return
    const link = event.target.closest('a[href]')
    if (!link) return
    const href = link.getAttribute('href')
    const hash = href?.startsWith('#') ? href : href?.startsWith('/#') ? href.slice(1) : null
    if (!hash || hash === '#') return
    const target = document.querySelector(hash)
    if (!target) return
    event.preventDefault()
    lenis.scrollTo(target, { offset: -16, duration: 0.7 })
    history.pushState(null, '', href)
  }
  document.addEventListener('click', onClick)
  return () => {
    cancelAnimationFrame(frame)
    document.removeEventListener('click', onClick)
    lenis.destroy()
  }
}
