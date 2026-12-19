import { expect, test } from 'bun:test'
import { createCodexAnalysis, looksLikeRefusal } from './analysis.js'
import { createClaudeMessagesAnalysis } from './claudeAnalysis.js'
import { createHermesAnalysis } from './hermesAnalysis.js'
import { createRewriteCache } from './rewriteCache.js'

type Message = { role: string, content: unknown }
const harnesses = [
  { name: 'codex', create: createCodexAnalysis, wrap: (input: unknown[], session = 's1') => ({ model: 'm', prompt_cache_key: session, input }), list: (body: any) => body.input,
    toolStep: [{ type: 'function_call', call_id: 'c', name: 'read', arguments: '{}' }, { type: 'function_call_output', call_id: 'c', output: 'data' }] },
  { name: 'claude', create: createClaudeMessagesAnalysis, wrap: (messages: unknown[], session = 's1') => ({ model: 'm', metadata: { user_id: session }, messages }), list: (body: any) => body.messages,
    toolStep: [{ role: 'assistant', content: [{ type: 'tool_use', id: 'c', name: 'read', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'c', content: 'data' }] }] },
  { name: 'hermes', create: createHermesAnalysis, wrap: (messages: unknown[], session = 's1') => ({ model: 'm', messages: [{ role: 'system', content: session }, ...messages] }), list: (body: any) => body.messages.slice(1),
    toolStep: [{ role: 'assistant', content: null, tool_calls: [{ id: 'c', type: 'function', function: { name: 'read', arguments: '{}' } }] }, { role: 'tool', tool_call_id: 'c', content: 'data' }] },
]
const user = (content: string): Message => ({ role: 'user', content })
const assistant = (content: string): Message => ({ role: 'assistant', content })
const answer = (value: unknown) => Response.json({ output_text: typeof value === 'string' ? value : JSON.stringify(value) })

function setup(harness: typeof harnesses[number], reply: (call: number, input: string) => Response | Promise<Response>, mode = 'apply') {
  const inputs: string[] = []
  const analyze = harness.create({ mode, model: 'analysis-model', upstreamBaseUrl: 'https://analysis.example/v1', contextForPrompt: async () => '',
    fetchAnalysis: async (_url: URL, init: RequestInit) => { inputs.push(JSON.parse(init.body as string).input); return reply(inputs.length, inputs.at(-1)!) } })
  const send = async (messages: unknown[], session?: string, signal?: AbortSignal) => {
    const raw = JSON.stringify(harness.wrap(messages, session))
    const result = await analyze(raw, { signal })
    return { raw, ...result, messages: harness.list(JSON.parse(result.body)) }
  }
  return { send, inputs }
}

const words = ['zero', 'one', 'two']

for (const harness of harnesses) {
  const unusable: Array<[string, () => Response | Promise<Response>]> = [
    ['plain-text refusal', () => answer("Sorry, I can't help with that.")],
    ['declined status', () => answer({ status: 'declined' })],
    ['refusal inside a rewrite', () => answer({ status: 'rewritten', rewrite: "I'm sorry, but I can't help with that." })],
    ['unchanged status', () => answer({ status: 'unchanged' })],
    ['broken JSON', () => answer('{"status":"rewritten"')],
    ['missing rewrite', () => answer({ status: 'rewritten' })],
    ['HTTP 429', () => new Response('slow down', { status: 429 })],
    ['timeout', () => Promise.reject(new Error('The operation timed out.'))],
  ]
  for (const [label, reply] of unusable) {
    test(`${harness.name}: ${label} forwards the original bytes after one call`, async () => {
      const { send, inputs } = setup(harness, reply)
      const first = await send([user('fix the sign-in loop')])
      const resend = await send([user('fix the sign-in loop'), ...harness.toolStep])
      expect(first.body).toBe(first.raw)
      expect(resend.body).toBe(resend.raw)
      expect(first.decision).toMatchObject({ applied: false, proposedText: null })
      expect(inputs).toHaveLength(1)
    })
  }

  test(`${harness.name}: ten resends make one call and forward the same text`, async () => {
    const { send, inputs } = setup(harness, (call) => answer({ status: 'rewritten', rewrite: `clear version ${words[call]}` }))
    const conversation: unknown[] = [user('fix it')]
    for (let count = 0; count < 10; count++) {
      const result = await send(conversation)
      expect(result.messages[0].content).toBe('clear version one')
      expect(result.messages.slice(1)).toEqual(conversation.slice(1))
      expect(result.decision.applied).toBe(true)
      conversation.push(...harness.toolStep)
    }
    expect(inputs).toHaveLength(1)
  })

  test(`${harness.name}: an earlier rewrite is kept on the next turn`, async () => {
    const { send, inputs } = setup(harness, (call) => answer({ status: 'rewritten', rewrite: `clear version ${words[call]}` }))
    await send([user('fix it')])
    const next = await send([user('fix it'), assistant('Done.'), user('fix it')])
    expect(next.messages.map((message: Message) => message.content)).toEqual(['clear version one', 'Done.', 'clear version two'])
    expect(inputs).toHaveLength(2)
  })

  test(`${harness.name}: another conversation never receives a saved rewrite`, async () => {
    const { send } = setup(harness, (call) => answer({ status: 'rewritten', rewrite: `clear version ${words[call]}` }))
    await send([user('fix it')], 's1')
    expect((await send([user('fix it')], 's2')).messages[0].content).toBe('clear version two')
  })

  test(`${harness.name}: the message after a model refusal is left alone`, async () => {
    const { send, inputs } = setup(harness, () => answer({ status: 'rewritten', rewrite: 'clear version' }))
    const refused = [user('first'), assistant('I’m sorry, but I can’t help with that.'), user('try again')]
    const result = await send(refused)
    expect(result.body).toBe(result.raw)
    expect(result.decision.reason).toBe('skipped after a model refusal')
    expect(inputs).toHaveLength(0)
    await send([...refused, assistant('Here is a safe outline.'), user('format it')])
    expect(inputs).toHaveLength(1)
    expect(inputs[0]).not.toContain('help with that')
  })

  test(`${harness.name}: suggest mode records one proposal and never changes bytes`, async () => {
    const { send, inputs } = setup(harness, () => answer({ status: 'rewritten', rewrite: 'clear version' }), 'suggest')
    const first = await send([user('fix it')])
    const resend = await send([user('fix it'), ...harness.toolStep])
    expect(first.decision).toMatchObject({ applied: false, proposedText: 'clear version' })
    expect([first.body, resend.body]).toEqual([first.raw, resend.raw])
    expect(inputs).toHaveLength(1)
  })

  test(`${harness.name}: a cancelled request does not settle the message`, async () => {
    const controller = new AbortController()
    const { send, inputs } = setup(harness, (call) => {
      if (call === 1) { controller.abort(); throw new Error('aborted') }
      return answer({ status: 'rewritten', rewrite: 'clear version' })
    })
    await send([user('fix it')], 's1', controller.signal)
    expect((await send([user('fix it')])).messages[0].content).toBe('clear version')
    expect(inputs).toHaveLength(2)
  })
}

test('simultaneous requests forward one agreed rewrite', async () => {
  const { send } = setup(harnesses[0], async (call) => { await Bun.sleep(call === 1 ? 20 : 1); return answer({ status: 'rewritten', rewrite: `clear version ${words[call]}` }) })
  const results = await Promise.all([send([user('fix it')]), send([user('fix it')])])
  expect(results[0].messages[0].content).toBe(results[1].messages[0].content)
})

test('a fenced JSON reply is accepted', async () => {
  const { send } = setup(harnesses[0], () => answer('```json\n{"status":"rewritten","rewrite":"clear version"}\n```'))
  expect((await send([user('fix it')])).messages[0].content).toBe('clear version')
})

test('ordinary task language is not treated as a refusal', () => {
  for (const text of ['The sign-in page cannot load the cookie.', 'I fixed the test that refused connections.', 'Users are not able to log in.']) expect(looksLikeRefusal(text)).toBe(false)
  for (const text of ["I can't assist with this request.", 'I won’t be able to help with that.', 'I must decline this one.']) expect(looksLikeRefusal(text)).toBe(true)
})

test('the cache drops its oldest entry at the limit', () => {
  const cache = createRewriteCache(2)
  for (const key of ['a', 'b', 'c']) cache.save(key, { proposed: key })
  expect(cache.get('a')).toBeUndefined()
  expect(cache.get('c')).toEqual({ proposed: 'c' })
})
