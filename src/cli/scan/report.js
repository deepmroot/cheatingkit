import { severities } from './constants.js'

const clean = (value) => String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim()
const labels = { ran: 'ran', partial: 'partly ran', skipped: 'SKIPPED', failed: 'FAILED', notNeeded: 'not needed' }

const sameRule = [
  [/^(bandit\.B60[245]|semgrep\..*(subprocess-shell-true|spawn-shell-true|detect-child-process|dangerous-.*(subprocess|system).*))$/, /^code\.shell(Input|Fixed)$/],
  [/^semgrep\..*mutable-action-tag$/, /^actions\.unpinned$/],
]

export function mergeFindings(findings) {
  const own = findings.filter((item) => !/^(bandit|semgrep)\./.test(item.rule)).map((item) => ({ ...item }))
  const rest = findings.filter((item) => /^(bandit|semgrep)\./.test(item.rule)).filter((item) => {
    const match = own.find((other) => other.path === item.path && other.line === item.line && sameRule.some(([theirs, ours]) => theirs.test(item.rule) && ours.test(other.rule)))
    if (match) match.alsoFoundBy = [...(match.alsoFoundBy || []), item.rule]
    return !match
  })
  return [...own, ...rest]
}

export function sortFindings(findings) {
  return [...findings].sort((a, b) => severities.indexOf(b.severity) - severities.indexOf(a.severity)
    || a.confidence.localeCompare(b.confidence) || a.path.localeCompare(b.path) || (a.line || 0) - (b.line || 0))
}

export function formatReport({ findings, checks, notes }) {
  const lines = []
  const shown = new Map()
  for (const item of findings) {
    if (item.severity === 'low') {
      const count = (shown.get(item.rule) || 0) + 1
      shown.set(item.rule, count)
      if (count > 3) continue
    }
    const place = `${clean(item.path)}${item.line ? `:${item.line}` : ''}${item.commit ? ` (commit ${clean(item.commit)})` : ''}`
    lines.push(`${item.severity.toUpperCase()}  ${item.confidence}  ${place}`, `  ${clean(item.title)}`, `  Why: ${clean(item.why)}`, `  Fix: ${clean(item.fix)}`, `  Rule: ${clean(item.rule)}`, '')
  }
  for (const [rule, count] of shown) if (count > 3) lines.push(`LOW  ${count - 3} more from ${clean(rule)}: use --json to see them all`)
  lines.push('', 'Checks')
  for (const check of checks) lines.push(`  ${labels[check.status].padEnd(11)} ${check.id}${check.detail ? `: ${clean(check.detail)}` : ''}`)
  for (const note of notes) lines.push(`  note        ${clean(note)}`)
  const counts = [...severities].reverse().map((severity) => `${findings.filter((item) => item.severity === severity).length} ${severity}`).join(', ')
  const missing = checks.filter((check) => ['skipped', 'failed', 'partial'].includes(check.status)).length
  lines.push('', findings.length ? `Found ${findings.length}: ${counts}.` : 'Nothing found by the checks that ran.')
  if (missing) lines.push(`${missing} check(s) did not fully run, so this is not a clean result for them.`)
  return lines.join('\n')
}
