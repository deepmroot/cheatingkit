import { conversationTurns, createPromptAnalysis } from './analysis.js'

export function createHermesAnalysis(options = {}) {
  return createPromptAnalysis(options, (body) => Array.isArray(body.messages)
    ? { seed: ['hermes', body.messages.find((message) => message?.role === 'system')?.content ?? null], turns: conversationTurns(body.messages) }
    : null)
}
