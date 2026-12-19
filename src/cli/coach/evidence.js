const secretPatterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|"|$)/g,
  /\b(?:sk|pk|rk)[-_][A-Za-z0-9_-]{8,}/g,
  /\b(?:gh[opsur]_|github_pat_|glpat-|xox[abeoprs]-|npm_|hf_)[A-Za-z0-9_-]{8,}/g,
  /\b(?:AKIA|ASIA)[A-Z0-9]{8,}/g,
  /\bAIza[A-Za-z0-9_-]{8,}/g,
  /\beyJ[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]+)*/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]*:[^\s/@]+@/gi,
  /\b[\w-]*(?:api[_-]?key|access[_-]?key|token|secret|passw(?:or)?d|passphrase)[\w-]*\\?["']?\s*[:=]\s*\\?["']?[^\s"',;\\]{6,}/gi,
  /\b(?=[A-Za-z0-9_-]*[a-z])(?=[A-Za-z0-9_-]*[A-Z])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{32,}/g,
]
const refusalMention = /\brefus(?:e|es|ed|al|als|ing)\b|\bcyber(?:security)? warning\b|\bsafety (?:classifier|warning)\b/i

export function redactSecrets(text) {
  return secretPatterns.reduce((value, pattern) => value.replace(pattern, '[redacted]'), String(text || ''))
}

export function hasSecret(text) { return redactSecrets(text) !== String(text || '') }

export function looksLikeRefusal(text) {
  const start = String(text || '').replace(/\u2019/g, "'").slice(0, 600)
  return /\b(?:can't|cannot|can not|won't|will not|unable to|not able to|not comfortable)\s+(?:\w+\s+){0,3}(?:help|assist|comply|provide|support|fulfil+|do that|do this)/i.test(start)
    || /\bI(?:'m| am| must| have to)?\s+(?:declin|refus)(?:e|ing)\b/i.test(start)
}

// The rewriter makes wording clearer. It must never learn from what a model
// refused, so any history entry that touches a refusal or warning is left out.
export function cleanEvidence(context) {
  return String(context || '').split(/\n(?=- )/)
    .map((block) => block.split('\n').filter((line) => !line.startsWith('Related local requests:')).join('\n'))
    .filter((block) => block.trim() && !refusalMention.test(block) && !block.split('\n').some(looksLikeRefusal))
    .map(redactSecrets).join('\n')
}
