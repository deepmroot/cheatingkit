import { existsSync, mkdtempSync, realpathSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { codeFindings } from './code.js'
import { checkIds, severities } from './constants.js'
import { banditFindings, jsDependencyFindings, pythonDependencyFindings, rustDependencyFindings, semgrepFindings } from './external.js'
import { listFiles } from './files.js'
import { releaseFindings } from './release.js'
import { formatReport, mergeFindings, sortFindings } from './report.js'
import { historyFindings, secretFindings } from './secrets.js'
import { workflowFindings } from './workflows.js'

const usage = `Use ck scan [path] [--online] [--json] [--fail-on low|medium|high] [--require check,check]
Checks: ${checkIds.join(', ')}`

export function parseScanArgs(args) {
  const options = { path: null, online: false, json: false, failOn: null, required: [], help: false }
  for (let at = 0; at < args.length; at += 1) {
    const arg = args[at]
    if (arg === '--online') options.online = true
    else if (arg === '--json') options.json = true
    else if (arg === '--help') options.help = true
    else if (arg === '--fail-on') { options.failOn = args[at += 1]; if (!severities.includes(options.failOn)) throw new Error(usage) }
    else if (arg === '--require') {
      options.required = (args[at += 1] || '').split(',')
      if (options.required.some((id) => !checkIds.includes(id))) throw new Error(usage)
    } else if (arg.startsWith('-') || options.path) throw new Error(usage)
    else options.path = arg
  }
  return { ...options, path: options.path || '.' }
}

function builtIn({ findings, unread }, missed = []) {
  const count = new Set([...unread, ...missed]).size
  return { status: count ? 'partial' : 'ran', detail: count ? `${count} file(s) too large or unreadable` : undefined, findings }
}

export async function scan(path, { online = false } = {}) {
  if (!existsSync(path) || !statSync(path).isDirectory()) throw new Error(`Not a folder: ${path}`)
  const root = realpathSync(resolve(path))
  const { files, unread, isGit, hasGit } = listFiles(root)
  const temp = mkdtempSync(join(tmpdir(), 'ckScan-'))
  const work = {
    code: () => builtIn(codeFindings(files), unread),
    secrets: () => builtIn(secretFindings(files), unread),
    secretHistory: () => historyFindings(root, { isGit, hasGit }, temp),
    workflows: () => builtIn(workflowFindings(files)),
    release: () => builtIn(releaseFindings(files, isGit), [...unread, ...files.filter((file) => file.tooLarge).map((file) => file.path)]),
    bandit: () => banditFindings(root, files, temp),
    semgrep: () => semgrepFindings(root, online, temp),
    jsDependencies: () => jsDependencyFindings(root, files, online, temp),
    pythonDependencies: () => pythonDependencyFindings(root, files, online, temp),
    rustDependencies: () => rustDependencyFindings(root, files, online, temp),
  }
  try {
    const results = await Promise.all(checkIds.map(async (id) => {
      try { return { id, ...(await work[id]()) } } catch (error) { return { id, status: 'failed', detail: error.message } }
    }))
    const findings = results.flatMap((result) => (result.findings || []).map((finding) => {
      const inside = isAbsolute(finding.path) ? relative(root, finding.path) : finding.path
      return { ...finding, path: inside.replaceAll('\\', '/'), line: finding.line ?? null }
    }))
    const notes = []
    const configs = files.filter(({ path: name }) => /(^|\/)(\.gitleaks\.toml|\.gitleaksignore|\.semgrep\.ya?ml|\.bandit)$/.test(name)).map(({ path: name }) => name)
    if (configs.length) notes.push(`The repository's own scanner settings were ignored: ${configs.join(', ')}`)
    if (files.some(({ path: name }) => /(^|\/)\.semgrepignore$/.test(name))) notes.push('This repository has a .semgrepignore, so semgrep may have left files out')
    return { root, files: files.length, findings: sortFindings(mergeFindings(findings)), checks: results.map(({ id, status, detail }) => ({ id, status, detail: detail || null })), notes }
  } finally { rmSync(temp, { recursive: true, force: true }) }
}

export function exitCode(report, { failOn, required }) {
  const complete = new Set(report.checks.filter((check) => ['ran', 'notNeeded'].includes(check.status)).map((check) => check.id))
  if (required.some((id) => !complete.has(id))) return 2
  return failOn && report.findings.some((finding) => severities.indexOf(finding.severity) >= severities.indexOf(failOn)) ? 1 : 0
}

export async function runScanCommand(args) {
  try {
    const options = parseScanArgs(args)
    if (options.help) { console.log(usage); return }
    const report = await scan(options.path, options)
    console.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report))
    process.exitCode = exitCode(report, options)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
