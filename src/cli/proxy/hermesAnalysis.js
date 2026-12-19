import { contentText, conversationTurns, createPromptAnalysis, workingDirectory } from './analysis.js'

export function createHermesAnalysis(options = {}) {
  return createPromptAnalysis(options, (body) => Array.isArray(body.messages)
    ? { seed: ['hermes', body.messages.find((message) => message?.role === 'system')?.content ?? null], turns: conversationTurns(body.messages), cwd: workingDirectory(body.messages.filter((message) => message?.role === 'system').map((message) => contentText(message.content))) }
    : null)
}
