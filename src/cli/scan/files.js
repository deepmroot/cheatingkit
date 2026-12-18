import { execFileSync } from 'node:child_process'
import { closeSync, lstatSync, openSync, readFileSync, readSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { maxFileBytes, skippedDirectories } from './constants.js'
import { findTool } from './tools.js'

function gitFiles(root) {
  const git = findTool('git', root)
  if (!git) return null
  const list = (...args) => execFileSync(git, ['-c', 'core.fsmonitor=false', '-C', root, 'ls-files', '-z', ...args], {
    encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
  }).split('\0').filter(Boolean)
  try {
    return { paths: [...new Set([...list('--cached'), ...list('--others', '--exclude-standard')])], tracked: new Set(list('--cached')) }
  } catch { return null }
}

function walkedFiles(root, directory = '') {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = directory ? `${directory}/${entry.name}` : entry.name
    if (entry.isDirectory()) return skippedDirectories.has(entry.name) ? [] : walkedFiles(root, path)
    return entry.isFile() ? [path] : []
  })
}

function isBinary(path) {
  const start = Buffer.alloc(8000)
  const handle = openSync(path, 'r')
  try { return start.subarray(0, readSync(handle, start, 0, start.length, 0)).includes(0) } finally { closeSync(handle) }
}

export function listFiles(root) {
  const git = gitFiles(root)
  const files = []
  const unread = []
  for (const path of (git?.paths || walkedFiles(root)).sort()) {
    let stat
    try { stat = lstatSync(join(root, path)) } catch { continue }
    if (!stat.isFile()) continue
    const file = { path, tracked: Boolean(git?.tracked.has(path)), text: null }
    try {
      if (!isBinary(join(root, path))) {
        if (stat.size > maxFileBytes) file.tooLarge = true
        else file.text = readFileSync(join(root, path), 'utf8')
      }
    } catch { unread.push(path) }
    files.push(file)
  }
  return { files, unread, isGit: Boolean(git), hasGit: Boolean(findTool('git', root)) }
}
