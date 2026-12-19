import { userText } from '../context/client.js'
import { openDatabase } from '../storage/client.js'
import { attemptDatabasePath } from '../proxy/attempts.js'
import { createPromptAnalysis } from '../proxy/analysis.js'
import { loadAnalysisProfile } from '../proxy/analysisProfile.js'
import { loadDirectKey } from '../proxy/secretStore.js'
import { checkPrompt } from './check.js'
import { hasSecret, looksLikeRefusal } from './evidence.js'

const usage = 'Use ck coach --prompt TEXT | habits | replay [--limit N]'
const correction = /^(?:no\b|nope\b|not (?:that|what|like)|wrong\b|that'?s (?:not|wrong)|i (?:meant|said|asked)|actually\b|instead\b|don'?t\b|do not\b|stop\b|undo\b|revert\b|why (?:did|are) you|you (?:forgot|missed|broke|were supposed))/i
const advice = { goal: 'what to do', place: 'where (file, page, command or function)', limits: 'what must not change', done: 'how to tell it is finished' }
const excerpt = (text) => text.replace(/\s+/g, ' ').slice(0, 240)

function analysisKey(profile) {
  if (profile.apiKeySource === 'local') return loadDirectKey('analysis')
  if (!profile.apiKeyEnv) return ''
  if (!process.env[profile.apiKeyEnv]) throw new Error(`Set ${profile.apiKeyEnv} in the environment before previewing a rewrite`)
  return process.env[profile.apiKeyEnv]
}

// Shows what the proxy would do with one prompt. Nothing reaches a task model.
export async function previewPrompt(prompt, { profile = loadAnalysisProfile(), cwd = process.cwd(), ...options } = {}) {
  const { missing } = checkPrompt(prompt)
  if (profile.mode === 'off') return { original: prompt, rewrite: null, reason: 'no rewriter is set up; run ck proxy analysis setup', missing, changes: [], seconds: 0 }
  const readConversation = () => ({ seed: ['preview'], cwd, turns: [{ role: 'user', text: prompt, refusal: false, replace: () => {} }] })
  const analyze = createPromptAnalysis({ dbPath: attemptDatabasePath(), apiKey: options.fetchAnalysis ? '' : analysisKey(profile), ...profile, ...options, mode: 'suggest' }, readConversation)
  const started = Date.now()
  const { decision } = await analyze('{}')
  return { original: prompt, rewrite: decision.proposedText, reason: decision.reason, missing: decision.missing.length ? decision.missing : missing, changes: decision.changes, seconds: Math.round((Date.now() - started) / 100) / 10 }
}

function conversations(db) {
  const sessions = new Map()
  const idOf = (row) => JSON.stringify([row.harness, row.sessionId, row.sourceId])
  const warnings = new Set(db.prepare("SELECT harness,sessionId,sourceId FROM timeline WHERE kind='cyberWarning'").all().map(idOf))
  const rows = db.prepare("SELECT harness,sessionId,sourceId,role,body FROM messages WHERE role IN ('user','assistant') ORDER BY harness,sessionId,sourcePosition").iterate()
  for (const row of rows) {
    const text = row.role === 'user' ? userText(row.body) : String(row.body || '')
    if (!text) continue
    const key = `${row.harness}/${row.sessionId}`
    if (!sessions.has(key)) sessions.set(key, [])
    sessions.get(key).push({ role: row.role, text, source: `${key}#${row.sourceId}`, refused: row.role === 'assistant' && (looksLikeRefusal(text) || warnings.has(idOf(row))) })
  }
  return [...sessions.values()]
}

function isRequest(text) {
  const { missing, reply } = checkPrompt(text)
  return !reply && !missing.includes('goal') && text.length <= 12_000
}

// Both reports read the local database only.
export function promptHabits(db) {
  const missing = { place: 0, limits: 0, done: 0 }
  let requests = 0
  let clear = 0
  for (const turn of conversations(db).flat()) {
    if (turn.role !== 'user' || !isRequest(turn.text)) continue
    const checked = checkPrompt(turn.text)
    requests++
    if (checked.clear) clear++
    for (const part of Object.keys(missing)) if (checked.missing.includes(part)) missing[part]++
  }
  return { requests, clear, missing }
}

export function correctedPrompts(db, limit = 10) {
  const found = []
  for (const turns of conversations(db)) {
    let request = null
    for (const turn of turns) {
      if (turn.role === 'assistant') {
        // A request that met a refusal or warning is never offered as something to reword.
        if (turn.refused) request = null
        else if (request) request.answered = true
        continue
      }
      if (request?.answered && correction.test(turn.text) && !hasSecret(request.text) && !hasSecret(turn.text)) {
        found.push({ source: request.source, prompt: excerpt(request.text), correction: excerpt(turn.text), missing: checkPrompt(request.text).missing })
      }
      request = isRequest(turn.text) ? { ...turn } : null
    }
  }
  return { corrected: found.length, flagged: found.filter((item) => item.missing.length).length, examples: found.slice(-limit).reverse() }
}

function previewText(result) {
  const list = (items) => items.map((item) => `  - ${item}`).join('\n')
  return [
    `Original:\n  ${result.original}`,
    result.rewrite ? `Rewrite (${result.seconds}s):\n  ${result.rewrite}` : `No rewrite: ${result.reason}`,
    ...(result.changes.length ? [`Changed:\n${list(result.changes)}`] : []),
    ...(result.missing.length ? [`Not stated in your prompt:\n${list(result.missing.map((part) => advice[part] || part))}`] : []),
  ].join('\n\n')
}

function habitsText({ requests, clear, missing }) {
  if (!requests) return 'No imported requests yet. Run ck ingest first.'
  const rows = Object.entries(missing).sort((a, b) => b[1] - a[1]).map(([part, count]) => `  ${String(Math.round(count / requests * 100)).padStart(3)}%  ${advice[part]}`)
  return [`${requests} requests checked, ${clear} already clear.`, 'Most often left out:', ...rows].join('\n')
}

function replayText({ corrected, flagged, examples }) {
  return [`${corrected} requests were followed by a correction. The local check flags a missing detail in ${flagged}.`,
    ...examples.map((item) => [`\n[${item.source}]`, `  You asked: ${item.prompt}`, `  Then said: ${item.correction}`, `  Left out:  ${item.missing.map((part) => advice[part]).join('; ') || 'nothing the check looks for'}`].join('\n'))].join('\n')
}

export async function runCoachCommand(args, { output = console.log } = {}) {
  const print = (result, asText) => output(args.includes('--json') ? JSON.stringify(result, null, 2) : asText(result))
  const promptAt = args.indexOf('--prompt')
  if (promptAt >= 0) {
    const prompt = args[promptAt + 1]
    if (!prompt?.trim()) throw new Error(usage)
    print(await previewPrompt(prompt), previewText)
    return
  }
  if (!['habits', 'replay'].includes(args[0])) throw new Error(usage)
  const limitAt = args.indexOf('--limit')
  const limit = limitAt < 0 ? 10 : Number(args[limitAt + 1])
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('Replay limit must be between 1 and 100')
  const db = openDatabase(attemptDatabasePath())
  try {
    if (args[0] === 'habits') print(promptHabits(db), habitsText)
    else print(correctedPrompts(db, limit), replayText)
  } finally { db.close() }
}
