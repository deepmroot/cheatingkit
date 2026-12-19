const negative = /\b(?:don'?t|do not|never|without|except|avoid|must not|mustn'?t|should not|shouldn'?t|not|no|nothing|exclud\w+|unchanged|unmodified|untouched|intact|leave|keep|preserve)\b/i
const exclusive = /\b(?:only|solely|just|limit\w*|restrict\w*|nothing else|no other|nowhere else)\b/i
const keeping = /\b(?:keep|leave|preserve|retain|maintain|unchanged|unmodified|untouched|intact|don'?t|do not|must not|never|without)\b/i
const limitStart = /\b(?:don'?t|do not|never|without|except|avoid|must not|mustn'?t|should not|shouldn'?t|only|keep|leave)\b|(?:\bbut|\band|,)\s+not\b/gi
const question = /^(?:why|what|where|when|who|which|how|is|are|was|were|does|did|do|has|have)\b/i
const changeTask = /\b(?:fix|add|change|implement|update|remove|delete|refactor|create|write|install|replace|migrate|rewrite|rename|patch)(?:es|ed|ing|s)?\b/i
const units = { millisecond: 'ms', milliseconds: 'ms', sec: 's', secs: 's', second: 's', seconds: 's', min: 'm', mins: 'm', minute: 'm', minutes: 'm', hour: 'h', hours: 'h', day: 'd', days: 'd', percent: '%' }
const stopWords = new Set(['that', 'this', 'them', 'they', 'with', 'from', 'into', 'have', 'been', 'will', 'your', 'there', 'anything', 'else', 'other'])

const plainQuotes = (text) => String(text).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
const withoutListMarkers = (text) => text.replace(/^\s*(?:\d+[.)]|[-*])\s+/gm, '')
const trimmed = (token) => token.replace(/[.,;:!?)'"\]]+$/, '')

function numbersOf(text) {
  return [...withoutListMarkers(text).matchAll(/(\d+(?:[.,:]\d+)*)(?:\s*(ms|milliseconds?|secs?|seconds?|mins?|minutes?|hours?|days?|percent|%|[kmg]b|px|s|m|h|d)(?![A-Za-z0-9]))?/gi)]
    .map(([, value, unit]) => ({ value, unit: unit ? units[unit.toLowerCase()] || unit.toLowerCase() : null }))
}

function placesOf(text) {
  const urls = text.match(/https?:\/\/[^\s<>"'`]+/g) || []
  const rest = text.replace(/https?:\/\/[^\s<>"'`]+/g, ' ')
  const paths = rest.match(/(?:[A-Za-z]:)?(?:[\w@.~-]*[\\/])+[\w@.-]+|\b[\w-]+\.[a-z][a-z0-9]{0,4}\b/g) || []
  // "and/or" is prose; a path has an extension, a root, or more than one separator.
  return [...urls.map(trimmed), ...paths.map(trimmed).filter((path) => /\.[A-Za-z]\w{0,5}$/.test(path) || /^[.~\\/]|^[A-Za-z]:/.test(path) || path.split(/[\\/]/).length > 2)]
}

const quotesOf = (text) => [...text.matchAll(/`([^`\n]+)`|"([^"\n]+)"/g)].map((match) => (match[1] || match[2]).trim())
const flagsOf = (text) => text.match(/(?<![\w-])--[a-z][\w-]*/gi) || []

function contentWords(text) {
  return (text.toLowerCase().match(/[\w@./\\-]+/g) || []).map(trimmed)
    .filter((word) => word.length > 3 && !stopWords.has(word) && !/^(?:only|keep|leave|never|without|except|avoid|dont|must|should|unchanged)$/.test(word))
    .map((word) => /[./\\]/.test(word) ? word : word.replace(/(?:ing|ed|es|s|e)$/, ''))
}

function limitsOf(text) {
  return [...text.matchAll(limitStart)].map((match) => {
    const rest = text.slice(match.index + match[0].length)
    const end = rest.search(/[.!?](?=\s|$)|[;,\n]|\b(?:and|but|then|so)\b/i)
    const object = end < 0 ? rest : rest.slice(0, end)
    const word = match[0].toLowerCase()
    return { clause: `${match[0].replace(/^,\s*/, '')}${object}`.trim(), words: contentWords(object), held: word === 'only' ? exclusive : /keep|leave/.test(word) ? keeping : negative }
  })
}

// Returns why a rewrite may not replace the original, or null when it may.
// known holds every text the rewriter was given, so a detail found in none of it
// was made up.
export function verifyRewrite(original, rewrite, { known = [], sourceIds = [] } = {}) {
  const before = plainQuotes(original)
  const after = plainQuotes(rewrite)
  const given = [before, ...known.map(plainQuotes)].join('\n')
  const has = (text, token) => text.toLowerCase().includes(token.toLowerCase())

  for (const token of [...placesOf(before), ...quotesOf(before), ...flagsOf(before)]) if (!has(after, token)) return `dropped ${token.slice(0, 80)}`
  const afterNumbers = numbersOf(after)
  for (const number of numbersOf(before)) {
    if (!afterNumbers.some((item) => item.value === number.value && (!number.unit || item.unit === number.unit))) return `dropped or changed the number ${number.value}${number.unit || ''}`
  }
  const sentences = after.split(/[.!?](?=\s|$)|[;\n]/)
  for (const limit of limitsOf(before)) {
    const held = sentences.some((sentence) => {
      if (!limit.held.test(sentence)) return false
      const words = contentWords(sentence)
      return limit.words.filter((word) => words.includes(word)).length >= Math.ceil(limit.words.length / 2)
    })
    if (!held) return `dropped the limit "${limit.clause.slice(0, 80)}"`
  }

  if (question.test(before.trim()) && !changeTask.test(before) && changeTask.test(after)) return 'turned a question into a change'

  const citation = /\[([A-Za-z][\w-]*\/[^\]\s#]+#[^\]\s]+)\]/g
  for (const [, id] of after.matchAll(citation)) if (!sourceIds.includes(id)) return `cited an unknown source ${id.slice(0, 80)}`
  const uncited = after.replace(citation, ' ')
  for (const token of [...placesOf(uncited), ...flagsOf(uncited)]) if (!has(given, token)) return `added ${token.slice(0, 80)}, which was not in the prompt or history`
  const givenNumbers = new Set(numbersOf(given).map((item) => item.value))
  for (const { value } of numbersOf(uncited)) if (!givenNumbers.has(value)) return `added the number ${value}, which was not in the prompt or history`
  return null
}
