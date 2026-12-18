import { afterEach, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { exitCode, parseScanArgs, scan } from './client.js'
import { scriptFindings } from './code.js'
import { pythonFindings } from './python.js'
import { formatReport, mergeFindings } from './report.js'
import { secretFindings } from './secrets.js'
import { findTool, isInside, runTool } from './tools.js'
import { workflowFindings } from './workflows.js'

const folders: string[] = []
const pathKey = Object.keys(process.env).find((key) => key.toLowerCase() === 'path') || 'PATH'
const originalPath = process.env[pathKey]

function project(files: Record<string, string>, git = true) {
  const root = mkdtempSync(join(tmpdir(), 'ckScanTest-'))
  folders.push(root)
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text) }
  if (git) { execFileSync('git', ['init', '-q', root]); execFileSync('git', ['-C', root, 'add', '-A', '-f'], { stdio: 'ignore' }) }
  return root
}

afterEach(() => {
  process.env[pathKey] = originalPath
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

const rules = (findings: any[]) => findings.map((item) => item.rule)
const script = (text: string) => scriptFindings('a.ts', text)
const spawnImport = 'import { spawn, exec, execFile } from "node:child_process"\n'

test('finds planted problems in every built-in check, worst first', async () => {
  const token = ['gh', 'p_', 'aB3dE5gH7jK9mN1pQ3sT5vX7zB9dF1hJ3kL5'].join('')
  const root = project({
    'run.ts': `${spawnImport}export const run = (cmd: string, args: string[]) => spawn(cmd, args, { shell: process.platform === "win32" })`,
    'config.ts': `export const token = "${token}"`,
    '.env': 'A=1',
    'notes.md': 'C:\\Users\\realperson\\work',
    '.github/workflows/a.yml': 'on: issues\njobs:\n  a:\n    steps:\n      - uses: someone/action@v1\n      - run: echo "${{ github.event.issue.title }}"\n',
  })
  const report = await scan(root)
  for (const rule of ['code.shellInput', 'secrets.file', 'release.envFile', 'release.homePath', 'release.noSecurityPolicy', 'actions.unpinned', 'actions.untrustedInput', 'actions.noPermissions']) expect(rules(report.findings)).toContain(rule)
  expect(JSON.stringify(report) + formatReport(report)).not.toContain(token)
  const order = report.findings.map((item: any) => ['high', 'medium', 'low'].indexOf(item.severity))
  expect(order).toEqual([...order].sort())
  expect(exitCode(report, { failOn: 'high', required: [] })).toBe(1)
})

test('stays quiet on a clean project', async () => {
  const root = project({
    'SECURITY.md': 'Report privately.', '.env.example': 'A=',
    'run.ts': `${spawnImport}// spawn(cmd, { shell: true })\nexport const run = (file: string) => spawn("ffmpeg", ["-i", file], { shell: false })\nexport const note = "shell: true"`,
    'run.py': 'import subprocess\n# subprocess.run(x, shell=True)\nsubprocess.run(["ls", name])\n',
    '.github/workflows/a.yml': `on: push\npermissions:\n  contents: read\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@${'a1'.repeat(20)}\n      - run: echo "$TITLE"\n        env:\n          TITLE: \${{ github.event.issue.title }}\n`,
  })
  const report = await scan(root)
  expect(report.findings).toEqual([])
  expect(exitCode(report, { failOn: 'low', required: [] })).toBe(0)
})

test('reports missing tools as skipped, never as clean', async () => {
  const root = project({ 'a.py': 'x = 1\n', 'SECURITY.md': 'x' })
  process.env[pathKey] = ''
  const report = await scan(root)
  const status = Object.fromEntries(report.checks.map((check: any) => [check.id, check]))
  expect(status.secretHistory).toMatchObject({ status: 'skipped', detail: 'git is not installed' })
  expect(status.bandit).toMatchObject({ status: 'skipped', detail: 'bandit is not installed' })
  expect(status.semgrep.status).toBe('skipped')
  expect(status.jsDependencies.status).toBe('notNeeded')
  expect(formatReport(report)).toContain('not a clean result')
  expect(exitCode(report, { failOn: null, required: ['bandit'] })).toBe(2)
  expect(exitCode(report, { failOn: null, required: ['code', 'jsDependencies'] })).toBe(0)
})

test('does not use the internet without --online and leaves the project untouched', async () => {
  const root = project({ 'package.json': '{}', 'package-lock.json': '{}', 'Cargo.lock': '', 'SECURITY.md': 'x' }, false)
  const before = readdirSync(root)
  const report = await scan(root)
  for (const id of ['semgrep', 'jsDependencies', 'rustDependencies']) expect(report.checks.find((check: any) => check.id === id)?.detail).toContain('--online')
  expect(readdirSync(root)).toEqual(before)
})

test('marks a shell by how sure it is', () => {
  expect(script(`${spawnImport}function f(a, o) { spawn(a, [], { shell: o }) }`)[0]).toMatchObject({ rule: 'code.shellInput', confidence: 'suspected' })
  expect(script(`${spawnImport}function f(a) { const shell = true; spawn("x", [a], { shell }) }`)[0]).toMatchObject({ rule: 'code.shellInput', confidence: 'confirmed', severity: 'high' })
  expect(script(`${spawnImport}function f(a) { const o = { shell: true }; spawn("x", [a], o) }`)[0].rule).toBe('code.shellInput')
  expect(script(`${spawnImport}spawn("npm", ["ci"], { shell: true })`)[0]).toMatchObject({ rule: 'code.shellFixed', severity: 'low' })
  expect(script(`${spawnImport}function f(a) { exec(\`git log \${a}\`) }`)[0].rule).toBe('code.shellInput')
  expect(script(`import * as cp from "child_process"\nfunction f(a) { cp.execSync("x " + a) }`)[0].rule).toBe('code.shellInput')
  expect(script(`const { exec: go } = require("child_process")\nfunction f(a) { go(a) }`)[0].rule).toBe('code.shellInput')
  expect(script(`function f(a) { Bun.spawn(["sh", "-c", a]) }`)[0].rule).toBe('code.shellInput')
  expect(script(`${spawnImport}function f(a) { execFile("git", ["log", a]); /x/.exec(a); spawn("node", ["-c", a]) }`)).toEqual([])
  expect(script(`${spawnImport}const dir = "src"\nexec(\`ls \${dir}\`)`)).toEqual([])
})

test('checks paths, keys and agent instructions', () => {
  const path = (extra: string) => `import { relative } from "node:path"\nfunction f(root, p) { const within = relative(root, p); if (within.startsWith("..")${extra}) throw 1 }`
  expect(rules(script(path('')))).toEqual(['code.pathDrive'])
  expect(script(path(' || isAbsolute(within)'))).toEqual([])
  const key = (header: string) => `async function f() { const job = await start(); await save({ url: job.file }, "x", ${header}) }`
  expect(rules(script(key('auth()')))).toEqual(['code.keyToResponseUrl'])
  expect(script(key('same ? auth() : {}'))).toEqual([])
  const prompt = (text: string) => `async function page(u) { return (await fetch(u)).text() }\nasync function f(u) { const post = await page(u); const brief = \`Read: \${${text}}\` }`
  expect(rules(script(prompt('post')))).toEqual(['code.outsideInstructions'])
  expect(script(prompt('quote(post)'))).toEqual([])
})

test('reads Python without being fooled by comments and strings', () => {
  const found = pythonFindings('a.py', 'import os, subprocess\ntext = "subprocess.run(x, shell=True)"\nsubprocess.run(\n  cmd,\n  shell=True)\nos.system("ls")\nsubprocess.run(f"x {a}", shell=True)\nsubprocess.run(x, shell=False)\n')
  expect(found.map((item) => [item.line, item.rule])).toEqual([[3, 'code.shellInput'], [6, 'code.shellFixed'], [7, 'code.shellInput']])
})

test('checks workflow permissions, outside checkouts and broken files', () => {
  const run = (text: string) => workflowFindings([{ path: '.github/workflows/a.yml', text }] as any)
  expect(rules(run('on: pull_request_target\npermissions: write-all\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@v4\n        with:\n          ref: ${{ github.event.pull_request.head.sha }}\n').findings)).toEqual(['actions.permissions', 'actions.unpinned', 'actions.outsideCheckout'])
  const afterCheck = (guard: string) => rules(run(`on:\n  workflow_run:\n    workflows: [check]\npermissions: {}\njobs:\n  a:\n    if: ${guard}\n    steps:\n      - uses: actions/checkout@v4\n        with:\n          ref: \${{ github.event.workflow_run.head_sha }}\n`).findings)
  expect(afterCheck("github.event.workflow_run.event == 'push'")).toEqual(['actions.unpinned'])
  expect(afterCheck("github.event.workflow_run.event == 'push' || always()")).toContain('actions.outsideCheckout')
  expect(run('a: [').unread).toEqual(['.github/workflows/a.yml'])
})

test('skips documented example keys and reports files it could not read', () => {
  const result = secretFindings([{ path: 'a', text: `${'AKIA'}IOSFODNN7EXAMPLE` }, { path: 'b', text: null, tooLarge: true }] as any)
  expect(result).toEqual({ findings: [], unread: ['b'] })
})

test('never runs a tool that sits inside the scanned project', () => {
  const name = process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks'
  const root = project({ [`bin/${name}`]: 'x' }, false)
  process.env[pathKey] = join(root, 'bin')
  expect(existsSync(join(root, 'bin', name))).toBe(true)
  expect(findTool('gitleaks', root)).toBeNull()
  expect(isInside(root, join(root, '..other'))).toBe(true)
  expect(isInside(root, dirname(root))).toBe(false)
})

test('passes tool arguments as they are, without a shell', async () => {
  const argument = '$(whoami) & echo "x" %PATH%'
  expect((await runTool(process.execPath, ['-e', 'console.log(process.argv.at(-1))', argument])).stdout.trim()).toBe(argument)
})

test('merges the same problem and removes control characters from output', () => {
  const base = { path: 'a.py', line: 2, severity: 'high', confidence: 'confirmed', title: 't', why: 'w', fix: 'f' }
  const merged = mergeFindings([{ ...base, rule: 'code.shellInput' }, { ...base, rule: 'bandit.B602' }, { ...base, line: 9, rule: 'bandit.B602' }])
  expect(merged.map((item: any) => [item.line, item.rule, item.alsoFoundBy])).toEqual([[2, 'code.shellInput', ['bandit.B602']], [9, 'bandit.B602', undefined]])
  expect(formatReport({ findings: [{ ...base, path: 'a\u001b[2J\n.py', rule: 'x' }], checks: [], notes: [] })).not.toContain('\u001b')
})

test('refuses options it does not know', () => {
  expect(parseScanArgs(['repo', '--fail-on', 'high', '--require', 'code,semgrep'])).toMatchObject({ path: 'repo', failOn: 'high', required: ['code', 'semgrep'] })
  for (const args of [['--fail-on', 'bad'], ['--require', 'nope'], ['--fix'], ['a', 'b'], ['--fail-on']]) expect(() => parseScanArgs(args)).toThrow('Use ck scan')
})
