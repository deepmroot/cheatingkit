import { spawn } from 'node:child_process'
import { existsSync, realpathSync, statSync } from 'node:fs'
import { delimiter, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { toolTimeoutMs } from './constants.js'

export function isInside(root, path) {
  const real = (value) => { try { return realpathSync(value) } catch { return resolve(value) } }
  const within = relative(real(root), real(path))
  return within === '' || (!/^\.\.([\\/]|$)/.test(within) && !isAbsolute(within))
}

export function findTool(name, root) {
  const path = Object.entries(process.env).find(([key]) => key.toLowerCase() === 'path')?.[1] || ''
  const file = process.platform === 'win32' ? `${name}.exe` : name
  for (const directory of path.split(delimiter)) {
    if (!isAbsolute(directory)) continue
    const candidate = join(directory, file)
    if (existsSync(candidate) && statSync(candidate).isFile() && !isInside(root, candidate)) return candidate
  }
  return null
}

export function findNpm(root) {
  const node = findTool('node', root)
  if (!node) return null
  const directory = dirname(realpathSync(node))
  const script = [join(directory, 'node_modules/npm/bin/npm-cli.js'), join(directory, '../lib/node_modules/npm/bin/npm-cli.js')].find((path) => existsSync(path))
  return script ? [node, script] : null
}

export function runTool(command, args, options = {}) {
  return new Promise((done) => {
    const child = spawn(command, args, {
      cwd: options.cwd, env: { ...process.env, ...options.env }, shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], timeout: toolTimeoutMs,
    })
    const stdout = []
    const stderr = []
    child.stdout.on('data', (chunk) => stdout.push(chunk))
    child.stderr.on('data', (chunk) => stderr.push(chunk))
    child.on('error', (error) => done({ code: null, stdout: '', stderr: error.message }))
    child.on('close', (code) => done({ code, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8') }))
  })
}
