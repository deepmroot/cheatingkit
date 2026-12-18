const privateEmail = /\b[A-Za-z0-9._%+-]+@(?:gmail|googlemail|outlook|hotmail|live|yahoo|icloud|me|proton|protonmail|pm|gmx|aol)\.(?:com|me|net|de|co\.uk|ca|fr)\b/gi
const homeFolder = /(?:[A-Za-z]:[\\/]+Users[\\/]+|(?<![\w.~-])\/(?:Users|home)\/)([A-Za-z0-9._-]+)/gi
const placeholder = /^(user(name)?|you(rname|r-name)?|me|name|runner|runneradmin|example|public|default|shared|app|node|ubuntu|vscode|root|foo|bar|alice|bob|jane|john|test|\.+)$/i

export function releaseFindings(files, isGit) {
  const findings = []
  for (const { path, text, tracked } of files) {
    const name = path.split('/').at(-1)
    if (/^\.env(\..+)?$/.test(name) && !/\.(example|sample|template|dist|defaults)$/.test(name)) findings.push({
      path, line: 1, rule: 'release.envFile', severity: 'high', confidence: tracked ? 'confirmed' : 'suspected', title: tracked ? 'Environment file is in git' : 'Environment file is not ignored',
      why: 'These files usually hold keys and passwords.', fix: isGit ? 'Add it to .gitignore, remove it from git, and replace any secret it held.' : 'Leave it out of the release.',
    })
    if (text === null) continue
    const collect = (pattern, keep) => [...text.matchAll(pattern)].filter(keep)
    const report = (matches, finding) => {
      if (matches.length) findings.push({ path, line: text.slice(0, matches[0].index).split('\n').length, severity: 'low', ...finding, title: `${finding.title}${matches.length > 1 ? ` (${matches.length} places)` : ''}` })
    }
    report(collect(privateEmail, (match) => !/^(user(name)?|you|your\.?name|me|name|test|example|foo|someone|jane|john)(\W.*)?@/i.test(match[0])), {
      rule: 'release.privateEmail', confidence: 'suspected', title: 'Personal email address', why: 'It becomes public and searchable.', fix: 'Use a project address or a GitHub noreply address.',
    })
    report(collect(homeFolder, (match) => !placeholder.test(match[1])), {
      rule: 'release.homePath', confidence: 'suspected', title: 'Path from someone\'s own computer', why: 'It shows a username and will not work for anyone else.', fix: 'Use a relative path or a placeholder.',
    })
  }
  if (!files.some(({ path }) => /^(\.github\/|docs\/)?SECURITY\.(md|txt|rst)$/i.test(path))) findings.push({
    path: 'SECURITY.md', line: null, rule: 'release.noSecurityPolicy', severity: 'low', confidence: 'confirmed', title: 'No SECURITY.md',
    why: 'People who find a hole have no private way to tell you.', fix: 'Add SECURITY.md with how to report a problem.',
  })
  return { findings, unread: [] }
}
