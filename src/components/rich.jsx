// Renders **bold** and ==highlight== inside a line of copy, for emphasis in body text.
export function rich(text) {
  if (typeof text !== 'string') return text
  return text.split(/(\*\*[^*]+\*\*|==[^=]+==)/g).map((part, i) => {
    if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>
    if (part.startsWith('==')) return <mark key={i}>{part.slice(2, -2)}</mark>
    return part
  })
}
