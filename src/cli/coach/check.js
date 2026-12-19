const action = /\b(?:add|build|change|check|clean|convert|create|debug|delete|document|explain|find|fix|implement|improve|inspect|install|investigate|make|migrate|move|optimi[sz]e|port|refactor|remove|rename|replace|review|rewrite|run|set ?up|speed|split|support|test|trace|update|upgrade|use|wire|write)\b/i
const place = /`[^`\n]+`|https?:\/\/\S+|(?:[\w@.~-]+[\\/])+[\w@.-]+|\b[\w-]+\.(?:c|cc|cpp|cs|css|dll|exe|go|h|html|java|js|json|jsx|kt|md|mdx|mjs|php|ps1|py|rb|rs|sh|sql|swift|toml|ts|tsx|vue|ya?ml)\b|\b[a-z]+[A-Z]\w+\b|\b[a-z]+_[a-z_]+\b|#\d+\b/
const limits = /\b(?:don'?t|do not|never|without|only|except|avoid|keep|leave|must not|mustn'?t|should not|shouldn'?t|unchanged|no new)\b/i
const done = /\b(?:until|so that|should|must|expect(?:ed|s)?|make sure|ensure|done when|verify|pass(?:es)?|returns?)\b/i
const reply = /^(?:y(?:es|eah|ep|up)?|no(?:pe)?|ok(?:ay)?|sure|thanks?|thank you|go (?:on|ahead)|continue|carry on|keep going|do it|proceed|next|stop|wait|good|great|perfect|nice|cool|done|try (?:again|now))\b/i

// A file named as off limits does not say where the work is.
const offLimits = /\b(?:don'?t|do not|never|without|except|avoid|keep|leave|must not|mustn'?t|should not|shouldn'?t)\b(?:(?![.!?](?:\s|$)|[;,\n]|\b(?:and|but|then|so)\b)[\s\S])*/gi

// Local rules only. They never call a model.
export function checkPrompt(text) {
  const value = String(text || '').trim()
  const found = { goal: action.test(value), place: place.test(value.replace(offLimits, ' ')), limits: limits.test(value), done: done.test(value) }
  return {
    missing: Object.keys(found).filter((part) => !found[part]),
    clear: found.goal && found.place && (found.limits || found.done),
    // A short answer or a harness command has nothing to make clearer.
    reply: /^[/!]\w/.test(value) || (value.split(/\s+/).length <= 6 && reply.test(value)),
  }
}
