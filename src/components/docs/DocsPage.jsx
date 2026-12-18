import { useEffect } from 'react'
import { DitherField } from '../Dither.jsx'
import SiteHeader from '../SiteHeader.jsx'
import DocsSidebar from './DocsSidebar.jsx'
import DocsAside from './DocsAside.jsx'
import DocsArticle from './DocsArticle.jsx'
import { pages } from './pages.js'
import './docs.css'

export default function DocsPage() {
  const slug = window.location.pathname.replace(/^\/docs\/?|\/$/g, '')
  const index = pages.findIndex((item) => item.slug === slug)
  const page = pages[index]

  useEffect(() => {
    document.title = page ? `${page.title} | CheatingKit Docs` : 'Page not found | CheatingKit Docs'
  }, [page])

  return (
    <div className="docs-site">
      <a className="docs-skip" href="#content">Skip to content</a>
      <div className="docs-haze"><DitherField scene="haze" /></div>
      <SiteHeader docs />
      <div className="docs-frame">
        <DocsSidebar currentSlug={slug} currentTitle={page?.title} />
        <main id="content" className="docs-content" tabIndex={-1}>
          <DocsArticle page={page} index={index} />
        </main>
        <DocsAside page={page} />
      </div>
    </div>
  )
}
