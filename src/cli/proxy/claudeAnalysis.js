import { conversationTurns, createPromptAnalysis } from './analysis.js'

// Reuse the same corpus retrieval, separate analysis-model call, saved rewrites, and
// local decision audit as Codex. This adapter only reads the Claude message list.
export function createClaudeMessagesAnalysis(options = {}) {
  return createPromptAnalysis(options, (body) => Array.isArray(body.messages)
    ? { seed: ['claude', body.metadata?.user_id ?? body.system ?? null], turns: conversationTurns(body.messages, 'text') }
    : null)
}
