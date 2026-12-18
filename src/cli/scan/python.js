export function maskPython(text) {
  return text.replace(/#[^\n]*|("""|''')(?:\\[\s\S]|(?!\1)[\s\S])*\1|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, (match) => {
    if (match.startsWith('#')) return match.replace(/[^\n]/g, ' ')
    const quote = /^("""|''')/.test(match) ? 3 : 1
    return match.slice(0, quote) + match.slice(quote, -quote).replace(/[^\n]/g, '_') + match.slice(-quote)
  })
}

function callBody(masked, open) {
  let depth = 0
  for (let at = open; at < masked.length; at += 1) {
    if ('([{'.includes(masked[at])) depth += 1
    if (')]}'.includes(masked[at])) { depth -= 1; if (!depth) return masked.slice(open + 1, at) }
  }
  return masked.slice(open + 1)
}

export function pythonFindings(path, text) {
  const masked = maskPython(text)
  const findings = []
  for (const match of masked.matchAll(/\b(subprocess\s*\.\s*(?:run|call|check_call|check_output|Popen)|os\s*\.\s*(?:system|popen))\s*\(/g)) {
    const body = callBody(masked, match.index + match[0].length - 1)
    const always = match[1].startsWith('os')
    const shell = /\bshell\s*=\s*([^,)\s]+)/.exec(body)
    if (!always && (!shell || ['False', 'None'].includes(shell[1]))) continue
    const fixed = /^\s*[rbu]?("""_*"""|'''_*'''|"_*"|'_*')\s*(,|$)/i.test(body)
    const certain = always || shell[1] === 'True'
    findings.push({
      path, line: masked.slice(0, match.index).split('\n').length,
      rule: fixed ? 'code.shellFixed' : 'code.shellInput', severity: fixed ? 'low' : 'high', confidence: certain ? 'confirmed' : 'suspected',
      title: fixed ? 'A shell is used for a fixed command' : 'Changing text reaches a shell',
      why: fixed ? 'The command is fixed today, but text added to it later would be read by the shell.' : 'A shell runs commands hidden in its arguments. If any of this text comes from a user, a file or the network, it can run programs.',
      fix: 'Pass an argument list to subprocess.run without shell=True.',
    })
  }
  return findings
}
