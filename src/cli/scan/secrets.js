import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { findTool, runTool } from './tools.js'

const patterns = [
  ['private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----\s*[A-Za-z0-9+/=]{20}/g],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z2-7]{16}\b/g],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b/g],
  ['Anthropic key', /\bsk-ant-[A-Za-z0-9_-]{40,}/g],
  ['OpenAI key', /\bsk-(?:proj|svcacct)-[A-Za-z0-9_-]{40,}/g],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{20,}/g],
  ['Google API key', /\bAIza[A-Za-z0-9_-]{35}(?![A-Za-z0-9_-])/g],
  ['Stripe live key', /\b[rs]k_live_[A-Za-z0-9]{20,}/g],
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/g],
]

const leaked = {
  severity: 'high', why: 'Anyone who can read this repository, or any copy of it, can use the secret.',
  fix: 'Cancel the secret at its provider and create a new one. Deleting it from the file is not enough: it stays in git history.',
}

export function secretFindings(files) {
  const findings = []
  const unread = []
  for (const { path, text, tooLarge } of files) {
    if (tooLarge) unread.push(path)
    if (text === null) continue
    for (const [name, pattern] of patterns) for (const match of text.matchAll(pattern)) {
      if (/EXAMPLE|(.)\1{9}/.test(match[0])) continue
      findings.push({ path, line: text.slice(0, match.index).split('\n').length, rule: 'secrets.file', confidence: 'suspected', title: `Looks like a secret: ${name}`, ...leaked })
    }
  }
  return { findings, unread }
}

export async function historyFindings(root, { isGit, hasGit }, temp) {
  if (!hasGit) return { status: 'skipped', detail: 'git is not installed' }
  if (!isGit) return { status: 'skipped', detail: 'not a git repository' }
  const gitleaks = findTool('gitleaks', root)
  if (!gitleaks) return { status: 'skipped', detail: 'gitleaks is not installed' }
  const work = join(temp, 'gitleaks')
  mkdirSync(work)
  const config = join(work, 'config.toml')
  const report = join(work, 'report.json')
  writeFileSync(config, '[extend]\nuseDefault = true\n')
  const result = await runTool(gitleaks, ['git', root, '--config', config, '--gitleaks-ignore-path', work, '--ignore-gitleaks-allow', '--redact=100', '--no-banner', '--report-format', 'json', '--report-path', report, '--exit-code', '0'], { cwd: work })
  if (result.code !== 0) return { status: 'failed', detail: `gitleaks exited ${result.code}` }
  if (!/[1-9]\d* commits scanned/.test(result.stderr)) return { status: 'failed', detail: 'gitleaks read no commits' }
  const shallow = (await runTool(findTool('git', root), ['-C', root, 'rev-parse', '--is-shallow-repository'])).stdout.trim() !== 'false'
  const leaks = JSON.parse(readFileSync(report, 'utf8') || '[]') || []
  return {
    status: shallow ? 'partial' : 'ran', detail: shallow ? 'this is a shallow clone, so older commits were not checked' : undefined,
    findings: leaks.map((leak) => ({
      path: leak.File, line: leak.StartLine, commit: String(leak.Commit || '').slice(0, 10), rule: 'secrets.history', confidence: 'suspected',
      title: `Looks like a secret in git history: ${leak.RuleID}`, ...leaked,
    })),
  }
}
