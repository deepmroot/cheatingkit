import { createHash } from 'node:crypto'

// Harnesses resend the whole conversation on every tool call. One saved outcome
// per message keeps the forwarded text identical across those resends.
export function createRewriteCache(limit = 1000) {
  const entries = new Map()
  return {
    get(key) {
      const value = entries.get(key)
      if (value) { entries.delete(key); entries.set(key, value) }
      return value
    },
    // The first outcome wins, so two simultaneous requests still agree.
    save(key, value) {
      const existing = entries.get(key)
      if (existing) return existing
      entries.set(key, value)
      if (entries.size > limit) entries.delete(entries.keys().next().value)
      return value
    },
  }
}

// Each key covers the conversation seed and every turn up to that message. The
// same words in another conversation, or later in this one, get a new key.
export function messageKeys(seed, turns) {
  const hash = createHash('sha256').update(JSON.stringify(seed))
  return turns.map((turn) => hash.update(JSON.stringify([turn.role, turn.text])).copy().digest('hex'))
}
