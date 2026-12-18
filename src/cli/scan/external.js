import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { findNpm, findTool, runTool } from './tools.js'

const levels = { critical: 'high', high: 'high', error: 'high', moderate: 'medium', medium: 'medium', warning: 'medium', low: 'low', info: 'low' }
const level = (value) => levels[String(value || '').toLowerCase()] || 'medium'
const offline = { status: 'skipped', detail: 'needs the internet: run again with --online' }
const lastLine = (text) => text.trim().split('\n').at(-1)?.slice(0, 200) || 'no output'

function parse(text) {
  try { return JSON.parse(text.slice(Math.max(0, text.search(/[[{]/)))) } catch { return null }
}

function finish(results) {
  const findings = results.flatMap((result) => result.findings || [])
  const problems = results.filter((result) => result.problem).map((result) => result.problem)
  if (!problems.length) return { status: 'ran', findings }
  return { status: results.some((result) => result.findings) ? 'partial' : 'failed', detail: [...new Set(problems)].join('; '), findings }
}

async function eachLimited(items, limit, work) {
  const results = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const at = next; next += 1; results[at] = await work(items[at], at) }
  }))
  return results
}

export async function banditFindings(root, files, temp) {
  const paths = files.filter(({ path, text }) => path.endsWith('.py') && text !== null).map(({ path }) => path)
  if (!paths.length) return { status: 'notNeeded', detail: 'no Python files' }
  const bandit = findTool('bandit', root)
  if (!bandit) return { status: 'skipped', detail: 'bandit is not installed' }
  const batches = []
  for (let at = 0; at < paths.length; at += 80) batches.push(paths.slice(at, at + 80))
  const cwd = join(temp, 'bandit')
  mkdirSync(cwd)
  return finish(await eachLimited(batches, 3, async (batch) => {
    const result = await runTool(bandit, ['-f', 'json', '-q', '--ignore-nosec', ...batch.map((path) => join(root, path))], { cwd, env: { PYTHONUTF8: '1' } })
    const report = parse(result.stdout)
    if (!report?.results) return { problem: `bandit: ${lastLine(result.stderr)}` }
    return {
      problem: report.errors?.length ? `bandit could not read ${report.errors.length} file(s)` : null,
      findings: report.results.map((item) => ({
        path: item.filename, line: item.line_number, rule: `bandit.${item.test_id}`, severity: level(item.issue_severity), confidence: 'suspected',
        title: item.test_name, why: item.issue_text, fix: item.more_info,
      })),
    }
  }))
}

export async function semgrepFindings(root, online, temp) {
  if (!online) return offline
  const semgrep = findTool('semgrep', root)
  if (!semgrep) return { status: 'skipped', detail: 'semgrep is not installed' }
  const cwd = join(temp, 'semgrep')
  mkdirSync(cwd)
  const packs = ['p/javascript', 'p/typescript', 'p/python', 'p/github-actions'].flatMap((pack) => ['--config', pack])
  const result = await runTool(semgrep, ['scan', ...packs, '--json', '--quiet', '--metrics=off', '--disable-version-check', '--disable-nosem', root], { cwd, env: { PYTHONUTF8: '1' } })
  const report = parse(result.stdout)
  if (!report?.results) return { status: 'failed', detail: `semgrep: ${lastLine(result.stderr)}` }
  const errors = (report.errors || []).length
  return {
    status: errors ? 'partial' : 'ran', detail: errors ? `semgrep could not fully read ${errors} place(s)` : undefined,
    findings: report.results.map((item) => ({
      path: item.path, line: item.start?.line, rule: `semgrep.${item.check_id}`, severity: level(item.extra?.severity), confidence: 'suspected',
      title: String(item.check_id).split('.').at(-1), why: item.extra?.message, fix: item.extra?.metadata?.references?.[0] || 'Read the rule and change the code if the text can come from outside.',
    })),
  }
}

const vulnerable = (path, rule, name, severity, title, fixed) => ({
  path, line: null, rule, severity, confidence: 'confirmed', title: `Known hole in ${name}: ${title}`,
  why: 'The installed version has a published hole. Whether your code reaches it is not checked.', fix: fixed || 'Update to a fixed version.',
})

export async function jsDependencyFindings(root, files, online, temp) {
  const locks = files.filter(({ path, text }) => /(^|\/)(bun\.lock|package-lock\.json)$/.test(path) && text !== null)
  const other = files.filter(({ path, text }) => /(^|\/)(yarn\.lock|pnpm-lock\.yaml|bun\.lockb)$/.test(path) || (text === null && /(^|\/)(bun\.lock|package-lock\.json)$/.test(path)))
  if (!locks.length && !other.length) return { status: 'notNeeded', detail: 'no JavaScript lockfile' }
  if (!locks.length) return { status: 'skipped', detail: 'only yarn, pnpm, binary Bun or very large lockfiles, which are not supported yet' }
  if (!online) return offline
  const results = await eachLimited(locks, 3, async ({ path, text }, at) => {
    const isBun = path.endsWith('bun.lock')
    const command = isBun ? [process.execPath] : findNpm(root)
    if (!command) return { problem: 'npm is not installed' }
    const manifest = files.find((file) => file.path === path.replace(/[^/]+$/, 'package.json'))?.text
    if (!manifest) return { problem: `${path} has no package.json beside it` }
    const cwd = join(temp, `js${at}`)
    mkdirSync(cwd)
    writeFileSync(join(cwd, path.split('/').at(-1)), text)
    writeFileSync(join(cwd, 'package.json'), manifest)
    const args = isBun ? ['audit', '--json'] : ['audit', '--json', '--package-lock-only', '--ignore-scripts']
    const result = await runTool(command[0], [...command.slice(1), ...args], { cwd })
    const report = parse(result.stdout)
    if (!report || report.error || (!isBun && !report.vulnerabilities)) return { problem: `${path}: ${lastLine(result.stderr)}` }
    const advisories = isBun
      ? Object.entries(report).flatMap(([name, items]) => (Array.isArray(items) ? items.map((item) => [name, item]) : []))
      : Object.entries(report.vulnerabilities).flatMap(([name, item]) => item.via.filter((via) => typeof via === 'object').map((via) => [name, via]))
    return { findings: advisories.map(([name, item]) => vulnerable(path, 'dependencies.js', name, level(item.severity), item.title, `Update ${name} out of ${item.vulnerable_versions || item.range}. ${item.url || ''}`.trim())) }
  })
  if (other.length) results.push({ problem: `${other.length} unsupported lockfile(s) not checked` })
  return finish(results)
}

export async function pythonDependencyFindings(root, files, online, temp) {
  const lists = files.filter(({ path, text }) => /(^|\/)requirements[^/]*\.txt$/.test(path) && text !== null)
  const other = files.filter(({ path }) => /(^|\/)(uv\.lock|poetry\.lock|Pipfile\.lock|pyproject\.toml)$/.test(path))
  if (!lists.length) return other.length ? { status: 'skipped', detail: 'only requirements.txt files are supported yet' } : { status: 'notNeeded', detail: 'no Python requirements' }
  if (!online) return offline
  const audit = findTool('pip-audit', root)
  if (!audit) return { status: 'skipped', detail: 'pip-audit is not installed' }
  const results = await eachLimited(lists, 2, async ({ path, text }, at) => {
    const entries = text.replace(/\\\r?\n/g, ' ').split(/\r?\n/).map((entry) => entry.replace(/(^|\s)#.*/, '').trim()).filter(Boolean)
    const pinned = entries.map((entry) => /^([A-Za-z0-9._-]+)(?:\[[^\]]*\])?\s*==\s*([A-Za-z0-9.!+_-]+)(?=\s|;|$)/.exec(entry)).filter(Boolean)
    const loose = entries.length - pinned.length
    const problem = loose ? `${path}: ${loose} line(s) without an exact version not checked` : null
    if (!pinned.length) return problem ? { problem } : { findings: [] }
    const cwd = join(temp, `python${at}`)
    mkdirSync(cwd)
    const list = join(cwd, 'requirements.txt')
    writeFileSync(list, `${[...new Set(pinned.map((match) => `${match[1]}==${match[2]}`))].join('\n')}\n`)
    const result = await runTool(audit, ['-r', list, '--no-deps', '--disable-pip', '-f', 'json', '--progress-spinner', 'off'], { cwd, env: { PYTHONUTF8: '1' } })
    const report = parse(result.stdout)
    if (!report?.dependencies) return { problem: `${path}: pip-audit: ${lastLine(result.stderr)}` }
    const unknown = report.dependencies.filter((item) => item.skip_reason).length
    return {
      problem: [problem, unknown ? `${path}: ${unknown} package(s) not found on PyPI` : null].filter(Boolean).join('; ') || null,
      findings: report.dependencies.flatMap((item) => (item.vulns || []).map((hole) => vulnerable(path, 'dependencies.python', item.name, 'medium', hole.id, hole.fix_versions?.length ? `Update ${item.name} to ${hole.fix_versions.join(' or ')}.` : null))),
    }
  })
  if (other.length) results.push({ problem: `${other.length} other Python project file(s) not checked` })
  return finish(results)
}

export async function rustDependencyFindings(root, files, online, temp) {
  const locks = files.filter(({ path }) => /(^|\/)Cargo\.lock$/.test(path))
  if (!locks.length) return { status: 'notNeeded', detail: 'no Cargo.lock' }
  if (!online) return offline
  const audit = findTool('cargo-audit', root)
  if (!audit) return { status: 'skipped', detail: 'cargo-audit is not installed' }
  const cwd = join(temp, 'rust')
  mkdirSync(cwd)
  return finish(await eachLimited(locks, 1, async ({ path }) => {
    const result = await runTool(audit, ['audit', '--json', '--file', join(root, path)], { cwd })
    const report = parse(result.stdout)
    if (!report?.vulnerabilities) return { problem: `${path}: cargo-audit: ${lastLine(result.stderr)}` }
    return { findings: report.vulnerabilities.list.map((item) => vulnerable(path, 'dependencies.rust', item.package.name, 'medium', item.advisory.id, item.versions?.patched?.length ? `Update to ${item.versions.patched.join(' or ')}.` : null)) }
  }))
}
