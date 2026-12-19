import { contentText, conversationTurns, createPromptAnalysis, isReminder, workingDirectory } from './analysis.js'

// Depending on the request, Claude Code states its directory in the system field,
// a system message, or a reminder block. Typed user text is never trusted for it.
function setupTexts(body) {
  return [contentText(body.system), ...body.messages.flatMap((message) => message?.role === 'system' ? [contentText(message.content)]
    : message?.role === 'user' && Array.isArray(message.content) ? message.content.filter(isReminder).map((part) => part.text) : [])]
}

// Reuse the same corpus retrieval, separate analysis-model call, saved rewrites, and
// local decision audit as Codex. This adapter only reads the Claude message list.
export function createClaudeMessagesAnalysis(options = {}) {
  return createPromptAnalysis(options, (body) => Array.isArray(body.messages)
    ? { seed: ['claude', body.metadata?.user_id ?? body.system ?? null], turns: conversationTurns(body.messages, 'text'), cwd: workingDirectory(setupTexts(body)) }
    : null)
}
