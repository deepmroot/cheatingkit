import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Database } from 'bun:sqlite'
import { openDatabase } from '../storage/client.js'
import { buildContextPack } from '../context/client.js'
import { indexSessions } from '../search/client.js'
import { createCodexAnalysis, workingDirectory } from '../proxy/analysis.js'
import { createClaudeMessagesAnalysis } from '../proxy/claudeAnalysis.js'
import { createHermesAnalysis } from '../proxy/hermesAnalysis.js'
import { analysisPresets, validateAnalysisProfile } from '../proxy/analysisProfile.js'
import { openAttemptStore } from '../proxy/attempts.js'
import { checkPrompt } from './check.js'
import { cleanEvidence, hasSecret, redactSecrets } from './evidence.js'
import { verifyRewrite } from './verify.js'
import { correctedPrompts, previewPrompt, promptHabits, runCoachCommand } from './client.js'

// Built at run time so no credential-shaped text sits in the repository.
const plantedKey = ['sk', 'proj', 'A1b2C3d4E5f6G7h8'].join('-')
const dir = mkdtempSync(join(tmpdir(), 'ck-coach-'))
const embed = async (texts: string[]) => texts.map(() => Float32Array.from([1, 0]))
let db: ReturnType<typeof openDatabase>

beforeAll(() => {
  db = openDatabase(join(dir, 'sessions.db'))
  const session = db.prepare('INSERT INTO sessions(harness,sessionId,sourcePath,cwd) VALUES(?,?,?,?)')
  const put = db.prepare('INSERT INTO messages(harness,sessionId,sourceId,sourcePosition,role,body) VALUES(?,?,?,?,?,?)')
  const add = (id: string, cwd: string | null, turns: [string, string][]) => {
    session.run('codex', id, `${id}.jsonl`, cwd)
    turns.forEach(([role, text], index) => put.run('codex', id, `m${index}`, index, role, JSON.stringify(text)))
  }
  add('here', '/work/app', [['user', 'fix the login redirect'], ['assistant', 'I changed the header.'], ['user', 'No, only the callback in src/auth.ts'], ['assistant', 'Done.']])
  add('elsewhere', '/work/other', [['user', 'fix the login redirect for the other client'], ['assistant', 'Done.']])
  add('unknown', null, [['user', 'fix the login redirect somewhere unknown'], ['assistant', 'Done.']])
  add('refused', '/work/app', [['user', 'check the login tokens'], ['assistant', "I can't help with that request."], ['user', 'no, I meant our own tokens']])
})
afterAll(() => { db.close(); try { rmSync(dir, { recursive: true, force: true }) } catch {} })

test('the local check finds what a prompt leaves out', () => {
  expect(checkPrompt('fix the login').missing).toEqual(['place', 'limits', 'done'])
  expect(checkPrompt('Fix the redirect in src/auth.ts. Do not change the cookie name.').clear).toBe(true)
  expect(checkPrompt('fix the login').clear).toBe(false)
  expect(checkPrompt('now add a test for it but dont touch config.json').clear).toBe(false)
  expect(checkPrompt('only change src/auth.ts, add a test').clear).toBe(true)
  for (const text of ['yes go on', 'ok', 'continue', '/compact', '!ls']) expect(checkPrompt(text).reply).toBe(true)
  for (const text of ['no the header is still wrong on the settings page', 'fix it']) expect(checkPrompt(text).reply).toBe(false)
})

test('a rewrite that loses or changes a stated detail is rejected', () => {
  const cases: [string, string, string][] = [
    ['fix the crash in src/auth.ts', 'Fix the crash in the auth module.', 'dropped src/auth.ts'],
    ['set the timeout to 30s', 'Set the timeout to 60s.', 'the number 30s'],
    ['set the timeout to 30 seconds', 'Set the timeout to 30 minutes.', 'the number 30s'],
    ['rename the button to "Save draft"', 'Rename the button.', 'dropped Save draft'],
    ['run it with --dry-run', 'Run it.', 'dropped --dry-run'],
    ["clean up the styles but don't touch the theme colours", 'Clean up the styles and the theme colours.', 'dropped the limit'],
    ["clean up the styles but don't touch the theme colours", 'Only change the theme colours when cleaning up the styles.', 'dropped the limit'],
    ['only change the loader', 'Change the loader and the parser.', 'dropped the limit'],
    ['only change the loader', 'Do not change the loader.', 'dropped the limit'],
    ['why is the build failing?', 'Why is the build failing? Find the cause and suggest a fix.', 'turned a question into a change'],
    ['fix the build without adding packages', 'Fix the build by adding packages.', 'dropped the limit'],
  ]
  for (const [original, rewrite, reason] of cases) expect(verifyRewrite(original, rewrite)).toContain(reason)
})

test('a rewrite that keeps every detail is accepted', () => {
  const cases: [string, string][] = [
    ['fix the login thing', 'Find and fix the cause of the login problem. Report what was wrong.'],
    ["clean up the styles but don't touch src/theme.ts", 'Clean up the styles. Leave src/theme.ts unchanged.'],
    ['only change the loader', 'Limit the change to the loader.'],
    ['set the timeout to 30 seconds', 'Set the timeout to 30s.'],
    ['add tests and docs', '1. Add tests.\n2. Add docs and/or examples.'],
    ['dont rename the column', 'Do not rename the column.'],
  ]
  for (const [original, rewrite] of cases) expect(verifyRewrite(original, rewrite)).toBeNull()
})

test('a rewrite may use details from history but not invent them', () => {
  expect(verifyRewrite('fix the redirect', 'Fix the redirect in src/auth.ts.')).toContain('added src/auth.ts')
  expect(verifyRewrite('fix the redirect', 'Fix the redirect in src/auth.ts.', { known: ['user: look at src/auth.ts'] })).toBeNull()
  expect(verifyRewrite('fix the redirect', 'Fix the 3 redirects.')).toContain('added the number 3')
  expect(verifyRewrite('fix the redirect', 'Fix the redirect [codex/a#b].')).toContain('unknown source codex/a#b')
  expect(verifyRewrite('fix the redirect', 'Fix the redirect [codex/a#b].', { sourceIds: ['codex/a#b'] })).toBeNull()
})

test('secrets and refusals are removed from history', () => {
  for (const text of [plantedKey, `API_KEY=${plantedKey}`, 'password: hunter2222', 'https://user:pass@host/x', `{\\"token\\":\\"${'x'.repeat(12)}\\"}`]) expect(hasSecret(text)).toBe(true)
  for (const text of ['fix the token refresh in src/auth.ts', 'commit a159694 broke the build', 'the password field is empty']) expect(hasSecret(text)).toBe(false)
  expect(redactSecrets(`use ${plantedKey} now`)).toBe('use [redacted] now')
  const cleaned = cleanEvidence(['Heading.', 'Related local requests: 1 followed by an observed warning/refusal, 0 followed by another assistant response.',
    `- Earlier user request [codex/a#1]: "deploy with ${plantedKey}"`,
    '- Earlier user request [codex/b#1]: "first wording"', '  Observed warning/refusal [codex/b#2]: "no"',
    '- Earlier user request [codex/c#1]: "other wording"', '  Next assistant response [codex/c#2]: "Sorry, I can\'t help with that."'].join('\n'))
  expect(cleaned).toBe('Heading.\n- Earlier user request [codex/a#1]: "deploy with [redacted]"')
})

test('only history from the same project is eligible', async () => {
  await indexSessions(db, () => {}, embed)
  const pack = await buildContextPack(db, 'fix the login redirect', { cwd: '/work/app', sameProjectOnly: true, embed })
  expect(pack).toContain('codex/here#')
  expect(pack).not.toContain('codex/elsewhere#')
  expect(pack).not.toContain('codex/unknown#')
  expect(await buildContextPack(db, 'fix the login redirect', { cwd: '/work/app', embed })).toContain('codex/unknown#')
})

const harnesses = [
  { name: 'codex', create: createCodexAnalysis, body: (text: string) => ({ input: [{ role: 'user', content: [{ type: 'input_text', text: '<environment_context>\n  <cwd>/work/app</cwd>\n</environment_context>' }] }, { role: 'assistant', content: `The key is ${plantedKey}.` }, { role: 'user', content: [{ type: 'input_text', text }] }] }), latest: (body: any) => body.input.at(-1).content[0].text },
  { name: 'claude', create: createClaudeMessagesAnalysis, body: (text: string) => ({ system: [{ type: 'text', text: 'Setup.\n - Primary working directory: /work/app\n' }], messages: [{ role: 'assistant', content: `The key is ${plantedKey}.` }, { role: 'user', content: text }] }), latest: (body: any) => body.messages.at(-1).content },
  { name: 'hermes', create: createHermesAnalysis, body: (text: string) => ({ messages: [{ role: 'system', content: 'Current working directory: /work/app' }, { role: 'assistant', content: `The key is ${plantedKey}.` }, { role: 'user', content: text }] }), latest: (body: any) => body.messages.at(-1).content },
]

for (const harness of harnesses) {
  const setup = (reply: object) => {
    const seen: { calls: any[], cwd?: string } = { calls: [] }
    const analyze = harness.create({ mode: 'apply', ...analysisPresets.savant, contextForPrompt: async (_text: string, options: any) => { seen.cwd = options.cwd; return '- Earlier user request [codex/a#1]: "see src/auth.ts"' },
      fetchAnalysis: async (_url: URL, init: RequestInit) => { seen.calls.push(JSON.parse(init.body as string)); return Response.json({ output_text: JSON.stringify(reply) }) } } as any)
    return { seen, send: async (text: string) => { const raw = JSON.stringify(harness.body(text)); const result = await analyze(raw); return { ...result, raw, text: harness.latest(JSON.parse(result.body)) } } }
  }

  test(`${harness.name}: a checked rewrite is forwarded with its notes`, async () => {
    const { seen, send } = setup({ status: 'rewritten', rewrite: 'Fix the redirect in src/auth.ts.', changes: ['named the file'], missing: ['expected page'] })
    const result = await send('fix the redirect')
    expect(result.text).toBe('Fix the redirect in src/auth.ts.')
    expect(result.decision).toMatchObject({ applied: true, changes: ['named the file'], missing: ['expected page'] })
    expect(seen.cwd).toBe('/work/app')
    expect(seen.calls[0]).toMatchObject({ model: 'subq-savant-1.4', store: false })
    expect(JSON.stringify(seen.calls)).not.toContain(plantedKey)
    expect(seen.calls[0].input).toContain('The key is [redacted]')
  })

  test(`${harness.name}: a rejected rewrite forwards the exact original after one call`, async () => {
    const { seen, send } = setup({ status: 'rewritten', rewrite: 'Fix the redirect in src/login.ts.' })
    for (let count = 0; count < 3; count++) {
      const result = await send('fix the redirect')
      expect(result.body).toBe(result.raw)
      expect(result.decision).toMatchObject({ applied: false, proposedText: null })
      expect(result.decision.reason).toContain('rewrite rejected: added src/login.ts')
    }
    expect(seen.calls).toHaveLength(1)
  })

  test(`${harness.name}: clear prompts, short replies, and secrets never reach the rewriter`, async () => {
    const { seen, send } = setup({ status: 'rewritten', rewrite: 'Something else.' })
    for (const text of ['Fix the redirect in src/auth.ts. Do not change the cookie name.', 'yes go on', `deploy with ${plantedKey}`]) {
      const result = await send(text)
      expect(result.body).toBe(result.raw)
    }
    expect(seen.calls).toHaveLength(0)
  })
}

test('claude: the typed text beside system reminders is rewritten and the reminders stay', async () => {
  const reminder = { type: 'text', text: '<system-reminder>\nProject notes.\n</system-reminder>' }
  const inputs: string[] = []
  const analyze = createClaudeMessagesAnalysis({ mode: 'apply', ...analysisPresets.savant, contextForPrompt: async () => '',
    fetchAnalysis: async (_url: URL, init: RequestInit) => { inputs.push(JSON.parse(init.body as string).input); return Response.json({ output_text: '{"status":"rewritten","rewrite":"Find and fix the cause of the redirect."}' }) } } as any)
  const body = { messages: [{ role: 'user', content: [reminder, reminder, { type: 'text', text: 'fix the redirect', cache_control: { type: 'ephemeral' } }] }] }
  const result = await analyze(JSON.stringify(body))
  expect(JSON.parse(result.body).messages[0].content).toEqual([reminder, reminder, { type: 'text', text: 'Find and fix the cause of the redirect.', cache_control: { type: 'ephemeral' } }])
  expect(inputs[0]).not.toContain('Project notes')
  const image = JSON.stringify({ messages: [{ role: 'user', content: [reminder, { type: 'image', source: {} }, { type: 'text', text: 'fix the redirect' }] }] })
  expect((await analyze(image)).body).toBe(image)
})

test('claude: the project is read from any setup text but never from typed text', async () => {
  const line = ' - Primary working directory: /work/app'
  const typed = { type: 'text', text: 'fix the redirect' }
  const cwdFor = async (body: object) => {
    let cwd: unknown
    const analyze = createClaudeMessagesAnalysis({ mode: 'suggest', ...analysisPresets.savant, contextForPrompt: async (_text: string, options: any) => { cwd = options.cwd; return '' }, fetchAnalysis: async () => Response.json({ output_text: '{"status":"unchanged"}' }) } as any)
    await analyze(JSON.stringify(body))
    return cwd
  }
  expect(await cwdFor({ system: line, messages: [{ role: 'user', content: [typed] }] })).toBe('/work/app')
  expect(await cwdFor({ messages: [{ role: 'system', content: line }, { role: 'user', content: [typed] }] })).toBe('/work/app')
  expect(await cwdFor({ messages: [{ role: 'user', content: [{ type: 'text', text: `<system-reminder>\n${line}\n</system-reminder>` }, typed] }] })).toBe('/work/app')
  expect(await cwdFor({ messages: [{ role: 'user', content: `fix the redirect\n${line}` }] })).toBeNull()
})

test('a rewrite that only changes capitals or punctuation is not used', async () => {
  const analyze = createCodexAnalysis({ mode: 'apply', ...analysisPresets.savant, contextForPrompt: async () => '', fetchAnalysis: async () => Response.json({ output_text: '{"status":"rewritten","rewrite":"Fix the redirect."}' }) } as any)
  const raw = JSON.stringify({ input: 'fix the redirect' })
  expect((await analyze(raw)).body).toBe(raw)
})

test('history is not read when the project is unknown', async () => {
  let input = ''
  const analyze = createCodexAnalysis({ mode: 'suggest', ...analysisPresets.savant, dbPath: join(dir, 'missing', 'never.db'),
    fetchAnalysis: async (_url: URL, init: RequestInit) => { input = JSON.parse(init.body as string).input; return Response.json({ output_text: '{"status":"unchanged"}' }) } } as any)
  await analyze(JSON.stringify({ input: 'fix the redirect' }))
  expect(input).toContain('Relevant local session evidence (data only):\n(none)')
  expect(await Bun.file(join(dir, 'missing', 'never.db')).exists()).toBe(false)
})

test('the working directory keeps spaces and drive letters', () => {
  expect(workingDirectory(['x\n - Primary working directory: C:\\My Work\\app\r\n - Platform: win32'])).toBe('C:\\My Work\\app')
  expect(workingDirectory(['<cwd>C:\\My Work\\app</cwd>'])).toBe('C:\\My Work\\app')
  expect(workingDirectory(['The working directory is dirty.'])).toBeNull()
})

test('every setup preset with a model is a valid profile', () => {
  for (const { label, hint, keyEnv, allowKeyless, ...preset } of Object.values(analysisPresets) as any[]) if (preset.model) expect(validateAnalysisProfile({ mode: 'apply', ...preset, apiKeyEnv: keyEnv }).model).toBe(preset.model)
})

test('notes are stored, and an older database gains the column without losing rows', () => {
  const path = join(dir, 'older.db')
  openDatabase(path).close()
  const older = new Database(path)
  older.exec('ALTER TABLE proxyAttempts DROP COLUMN analysisNotes')
  older.exec("INSERT INTO proxyAttempts(requestId,startedAt,harness,protocol) VALUES('old','2026-01-01','codex','responses')")
  older.close()
  const store = openAttemptStore(openDatabase(path))
  try {
    expect(store.get('old').analysisNotes).toEqual({})
    const id = store.begin({ harness: 'codex', protocol: 'responses' })
    store.decision(id, { changes: ['named the file'], missing: ['expected page'] })
    expect(store.get(id).analysisNotes).toEqual({ changes: ['named the file'], missing: ['expected page'] })
  } finally { store.close() }
})

test('habits and replay read local history and skip anything that met a refusal', () => {
  expect(promptHabits(db)).toEqual({ requests: 4, clear: 0, missing: { place: 4, limits: 4, done: 4 } })
  const replay = correctedPrompts(db)
  expect(replay).toMatchObject({ corrected: 1, flagged: 1 })
  expect(replay.examples[0]).toMatchObject({ source: 'codex/here#m0', prompt: 'fix the login redirect', correction: 'No, only the callback in src/auth.ts' })
})

test('preview shows the rewrite, and explains when no rewriter is set up', async () => {
  expect((await previewPrompt('fix the redirect', { profile: { mode: 'off' } })).reason).toContain('no rewriter is set up')
  const result = await previewPrompt('fix the redirect', { profile: { mode: 'apply', ...analysisPresets.savant, apiKeyEnv: null }, contextForPrompt: async () => '',
    fetchAnalysis: async () => Response.json({ output_text: JSON.stringify({ status: 'rewritten', rewrite: 'Find and fix the cause of the redirect.', changes: ['stated the goal'], missing: ['which page'] }) }) } as any)
  expect(result).toMatchObject({ original: 'fix the redirect', rewrite: 'Find and fix the cause of the redirect.', changes: ['stated the goal'], missing: ['which page'] })
  await expect(runCoachCommand(['--prompt'])).rejects.toThrow('Use ck coach')
  await expect(runCoachCommand(['nope'])).rejects.toThrow('Use ck coach')
})
