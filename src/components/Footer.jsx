import { footer } from '../data/links.js'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <a href="/" className="footer-mark" aria-label="CheatingKit home">
          <svg viewBox="0 0 660 92" aria-hidden="true"><text x="0" y="72" textLength="656" lengthAdjust="spacingAndGlyphs">cheatingkit</text></svg>
        </a>
        <div className="footer-grid">
          <p>An open-source cybersecurity team.</p>
          <nav aria-label="Footer">
            {footer.map(({ title, links }) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>{links.map(({ label, href }) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
              </div>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
