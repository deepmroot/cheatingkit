import EngagementScene from '../EngagementScene.jsx'
import PinnedSteps from '../PinnedSteps.jsx'
import { Typed } from './Motion.jsx'
import { ramp, useTimeline } from './useTimeline.js'

const assets = [
  ['app.acme.example', 'Web app', 'Looks solid'],
  ['api.acme.example', 'API', 'Looks solid'],
  ['AcmeDesktop.exe', 'Windows app', 'Start here'],
  ['update.acme.example', 'Update server', 'Feeds the app'],
]

// The map draws itself, then each part is checked in turn.
function Choose() {
  const { ref, t } = useTimeline(7.8)
  const pick = 2
  return (
    <div className="tree" ref={ref}>
      <strong className={t > 0.1 ? 'is-in' : undefined}>Acme<small>Sample company</small></strong>
      <ul>
        {assets.map(([name, kind, note], index) => {
          const start = 1.7 + index * 0.75
          const checking = t > start && t < start + 0.75
          const checked = t >= start + 0.75
          const chosen = index === pick && t > 5
          return (
            <li key={name} className={`${t > 0.45 + index * 0.2 ? 'is-in' : ''}${checking ? ' is-checking' : ''}${chosen ? ' is-accent' : ''}${t > 5 && index !== pick ? ' is-dim' : ''}`}>
              <code>{name}</code><small>{kind}</small>
              <em>{checking ? 'Checking' : index === pick && checked && !chosen ? 'Runs updates' : checked ? note : '\u00a0'}</em>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// The same picture before and after the fix: only the check changes.
function Flow({ fixed = false }) {
  const { ref, t } = useTimeline(fixed ? 7.8 : 5.6)
  const go = fixed ? 3.6 : 0.9
  const reach = fixed ? ramp(t, go, 0.8) * 0.4 - ramp(t, go + 0.8, 0.5) * 0.14 : ramp(t, go, 0.8) * 0.5 + ramp(t, go + 1.5, 0.8) * 0.5
  const atCheck = t > go + 0.7 && t < go + (fixed ? 1.3 : 1.6)
  const ran = !fixed && t > go + 2.2
  const stopped = fixed && t > go + 0.75
  const added = fixed && t > 2.5
  return (
    <div className={`flow${fixed ? ' is-fixed' : ''}`} ref={ref}>
      <div className="flow-track" style={{ '--reach': reach }}>
        <div className={t > 0.2 ? 'is-in' : undefined}><b>Update server</b><small>We swap in a test file</small></div>
        <div className={`flow-check${t > 0.4 ? ' is-in' : ''}${added ? ' is-added' : ''}${atCheck ? (fixed ? ' is-hit' : ' is-passing') : ''}`}><b>{added ? 'Signature check' : 'No check'}</b><small>{added ? 'Added by the team' : 'Nothing looks at the file'}</small></div>
        <div className={`${t > 0.6 ? 'is-in' : ''}${ran ? ' is-ran' : ''}`}><b>Customer’s PC</b><small>{ran ? 'Running our file' : fixed ? 'Never sees it' : 'Runs whatever arrives'}</small></div>
        <i className="flow-wire" aria-hidden="true" />
        {t > go && !(fixed && t > go + 2) && <i className="packet" aria-hidden="true" />}
      </div>
      {fixed && (
        <pre className="diff"><code><del className={t > 0.9 ? 'is-cut' : undefined}>- run(file)</del>{'\n'}<ins><Typed text="+ if (!signedByUs(file)) stop()" t={t} at={1.2} speed={30} /></ins>{'\n'}<ins><Typed text="+ run(file)" t={t} at={2.3} speed={30} /></ins></code></pre>
      )}
      <p className={`verdict${ran || (stopped && t > go + 1.4) ? ' is-in' : ''}`}>{fixed ? 'Blocked. Fix confirmed.' : 'Our test file ran. Problem confirmed.'}</p>
    </div>
  )
}

function Teach() {
  const { ref, t } = useTimeline(7)
  const cover = ramp(t, 4.2, 0.6)
  return (
    <div className="lesson" ref={ref}>
      <div>
        <small>Write-up</small>
        <strong><Typed text="How to test a desktop updater" t={t} at={0.3} speed={26} /></strong>
        {[0, 1, 2].map((line) => <i key={line} className="rule" style={{ clipPath: `inset(0 ${(1 - ramp(t, 1.5 + line * 0.35, 0.6)) * 100}% 0 0)` }} />)}
      </div>
      <ul>
        <li className={t > 2.4 ? 'is-in' : undefined}><b>Shared</b>The method</li>
        <li className={t > 2.8 ? 'is-in' : undefined}><b>Shared</b>The lesson: check before you run</li>
        <li className={`is-held${t > 3.2 ? ' is-in' : ''}`}><b>{cover > 0.5 ? 'Held back' : 'Checking'}</b><span className="line">Who it was<i className="cover" style={{ clipPath: `inset(0 ${(1 - cover) * 100}% 0 0)` }} /></span></li>
      </ul>
    </div>
  )
}

const steps = [
  {
    name: 'Choose',
    heading: 'Choose where to look.',
    text: 'We map what a company ships, then start where an issue would matter most.',
    facts: [['Looked at', '4 parts'], ['Started with', 'The desktop app']],
    visual: <EngagementScene scene="choose" />,
  },
  {
    name: 'Test',
    heading: 'Confirm the issue.',
    text: 'On our own computer, we swap an update for a harmless file of our own. If it runs, so would an attacker’s.',
    facts: [['What ran', 'Our test file'], ['What stopped it', 'Nothing']],
    visual: <EngagementScene scene="confirm" />,
  },
  {
    name: 'Fix',
    heading: 'Fix it and retest.',
    text: 'We tell the company what we found. Its team adds one check, and we repeat the same test to make sure it holds.',
    facts: [['What changed', 'One line'], ['Same test', 'Blocked']],
    visual: <EngagementScene scene="fix" />,
  },
  {
    name: 'Teach',
    heading: 'Share the lesson.',
    text: 'The method and the lesson go public. The company’s name doesn’t.',
    facts: [['Public', 'How to test for it'], ['Private', 'Who it was']],
    visual: <EngagementScene scene="lesson" />,
  },
]

export default function Engagement() {
  return <PinnedSteps id="engagement" title="One issue, start to finish." body="A sample company ships a desktop app that updates itself. Here’s how we’d find one issue in it and **help the team fix it**." steps={steps} />
}
