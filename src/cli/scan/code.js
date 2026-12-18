import { ts } from 'ts-morph'
import { pythonFindings } from './python.js'

const processFunctions = new Set(['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork'])
const processLike = /^(spawn|spawnSync|exec|execSync|execFile|execFileSync|execa|execaSync|fork|run|runCommand)$/
const shellPrograms = /^(sh|bash|zsh|dash|cmd|cmd\.exe|powershell|powershell\.exe|pwsh|pwsh\.exe)$/i
const shellFlags = /^(-[a-z]*c|\/c|\/k|-command|-encodedcommand)$/i
const authName = /^(auth|authHeaders?|getAuth\w*|bearer\w*)$/i
const authHeader = /^(authorization|x-api-key|api-?key)$/i
const urlName = /^(url|uri|href|link|file|location|next|download\w*|\w+Ur[li])$/i
const instructionName = /(prompt|instructions?|brief|systemMessage)$/i

function walk(node, visit) {
  if (visit(node) === false) return
  ts.forEachChild(node, (child) => walk(child, visit))
}

function some(node, test) {
  let found = false
  walk(node, (child) => { if (found) return false; if (test(child)) found = true })
  return found
}

const isFunction = (node) => ts.isFunctionLike(node)
const propertyName = (name) => (name && (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) ? name.text : '')

function unwrap(node) {
  while (node && (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node) || ts.isAwaitExpression(node))) node = node.expression
  return node
}

function bindsName(name, wanted) {
  if (ts.isIdentifier(name)) return name.text === wanted
  return name.elements.some((element) => element.name && bindsName(element.name, wanted))
}

function findDeclaration(from, wanted) {
  for (let scope = from.parent; scope; scope = scope.parent) {
    if (isFunction(scope)) {
      const parameter = scope.parameters.find((item) => bindsName(item.name, wanted))
      if (parameter) return parameter
    }
    if ((ts.isForStatement(scope) || ts.isForOfStatement(scope)) && scope.initializer && ts.isVariableDeclarationList(scope.initializer)) {
      const found = scope.initializer.declarations.find((item) => bindsName(item.name, wanted))
      if (found) return found
    }
    if (!scope.statements) continue
    for (const statement of scope.statements) {
      if (ts.isFunctionDeclaration(statement) && statement.name?.text === wanted) return statement
      if (!ts.isVariableStatement(statement)) continue
      const found = statement.declarationList.declarations.find((item) => bindsName(item.name, wanted))
      if (found) return found
    }
  }
  return null
}

function constantValue(identifier) {
  const declaration = findDeclaration(identifier, identifier.text)
  if (!declaration || !ts.isVariableDeclaration(declaration) || !ts.isIdentifier(declaration.name)) return null
  return declaration.parent.flags & ts.NodeFlags.Const ? declaration.initializer || null : null
}

function isFixed(node, depth = 0) {
  node = unwrap(node)
  if (!node || depth > 8) return false
  if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) return true
  if ([ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(node.kind)) return true
  if (ts.isTemplateExpression(node)) return node.templateSpans.every((span) => isFixed(span.expression, depth + 1))
  if (ts.isBinaryExpression(node)) return isFixed(node.left, depth + 1) && isFixed(node.right, depth + 1)
  if (ts.isConditionalExpression(node)) return isFixed(node.whenTrue, depth + 1) && isFixed(node.whenFalse, depth + 1)
  if (ts.isArrayLiteralExpression(node)) return node.elements.every((item) => isFixed(ts.isSpreadElement(item) ? item.expression : item, depth + 1))
  if (ts.isPropertyAccessExpression(node)) return ['process.execPath', 'process.platform'].includes(node.getText())
  if (ts.isIdentifier(node)) { const value = constantValue(node); return value ? isFixed(value, depth + 1) : false }
  return false
}

function shellState(node, depth = 0) {
  node = unwrap(node)
  if (!node || depth > 8) return 'unknown'
  if ([ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(node.kind) || (ts.isIdentifier(node) && node.text === 'undefined')) return 'off'
  if (node.kind === ts.SyntaxKind.TrueKeyword || ts.isStringLiteralLike(node)) return 'on'
  if (ts.isIdentifier(node)) { const value = constantValue(node); return value ? shellState(value, depth + 1) : 'unknown' }
  if (node.getText().includes('platform')) return 'platform'
  return 'unknown'
}

function objectOf(node) {
  node = unwrap(node)
  if (node && ts.isIdentifier(node)) node = unwrap(constantValue(node))
  return node && ts.isObjectLiteralExpression(node) ? node : null
}

function shellOption(args) {
  for (const arg of args) {
    const option = objectOf(arg)?.properties.find((property) => propertyName(property.name) === 'shell')
    if (option) return ts.isShorthandPropertyAssignment(option) ? option.name : option.initializer || null
  }
  return null
}

function processImports(source) {
  const names = new Map()
  const namespaces = new Set()
  const isModule = (node) => node && ts.isStringLiteralLike(node) && /^(node:)?child_process$/.test(node.text)
  walk(source, (node) => {
    if (ts.isImportDeclaration(node) && isModule(node.moduleSpecifier)) {
      const clause = node.importClause
      if (clause?.name) namespaces.add(clause.name.text)
      const bindings = clause?.namedBindings
      if (bindings && ts.isNamespaceImport(bindings)) namespaces.add(bindings.name.text)
      if (bindings && ts.isNamedImports(bindings)) for (const item of bindings.elements) names.set(item.name.text, (item.propertyName || item.name).text)
    }
    if (ts.isVariableDeclaration(node) && node.initializer) {
      const call = unwrap(node.initializer)
      if (ts.isCallExpression(call) && (call.expression.kind === ts.SyntaxKind.ImportKeyword || call.expression.getText() === 'require') && isModule(call.arguments[0])) {
        if (ts.isIdentifier(node.name)) namespaces.add(node.name.text)
        else for (const item of node.name.elements) names.set(item.name.getText(), propertyName(item.propertyName || item.name))
      }
    }
  })
  return { names, namespaces }
}

function calledProcess(call, imports) {
  const callee = unwrap(call.expression)
  if (ts.isIdentifier(callee)) {
    if (imports.names.has(callee.text)) return imports.names.get(callee.text)
    return processLike.test(callee.text) && shellOption(call.arguments) ? 'other' : null
  }
  if (ts.isPropertyAccessExpression(callee)) {
    const owner = callee.expression.getText()
    if (imports.namespaces.has(owner) && processFunctions.has(callee.name.text)) return callee.name.text
    if (owner === 'Bun' && /^spawn(Sync)?$/.test(callee.name.text)) return 'bun'
  }
  return null
}

function enclosingFunction(node) {
  for (let parent = node.parent; parent; parent = parent.parent) if (isFunction(parent) || ts.isSourceFile(parent)) return parent
  return node.getSourceFile()
}

const calls = (node, pattern) => some(node, (child) => ts.isCallExpression(child) && pattern.test(child.expression.getText()))

function usesRelative(node) {
  node = unwrap(node)
  if (node && ts.isIdentifier(node)) node = unwrap(constantValue(node))
  return Boolean(node && ts.isCallExpression(node) && /^((path|nodePath)\.)?relative$/.test(node.expression.getText()))
}

function startsWithParent(node) {
  if (!node) return false
  if (ts.isStringLiteralLike(node)) return node.text.startsWith('..')
  if (ts.isTemplateExpression(node)) return node.head.text.startsWith('..')
  return ts.isBinaryExpression(node) && startsWithParent(node.left)
}

function carriesKey(node) {
  let found = false
  walk(node, (child) => {
    if (found || ts.isConditionalExpression(child) || (isFunction(child) && child !== node)) return false
    if (ts.isCallExpression(child) && ts.isIdentifier(child.expression) && authName.test(child.expression.text)) found = true
    if (ts.isPropertyAssignment(child) && authHeader.test(propertyName(child.name)) && !ts.isConditionalExpression(unwrap(child.initializer))) found = true
  })
  return found
}

function fromResponse(node) {
  node = unwrap(node)
  if (!node || !ts.isPropertyAccessExpression(node) || !urlName.test(node.name.text)) return false
  let owner = node.expression
  while (ts.isPropertyAccessExpression(owner) || ts.isElementAccessExpression(owner)) owner = owner.expression
  if (!ts.isIdentifier(owner)) return false
  const declaration = findDeclaration(owner, owner.text)
  return Boolean(declaration?.initializer && ts.isVariableDeclaration(declaration) && ts.isAwaitExpression(declaration.initializer))
}

function responseUrl(arg) {
  if (fromResponse(arg)) return true
  const object = objectOf(arg)
  return Boolean(object?.properties.some((property) => ts.isPropertyAssignment(property) && urlName.test(propertyName(property.name)) && fromResponse(property.initializer)))
}

function readsOutside(node) {
  return some(node, (child) => (ts.isCallExpression(child) && /^(fetch|globalThis\.fetch)$/.test(child.expression.getText()))
    || (ts.isPropertyAccessExpression(child) && child.name.text === 'stdout' && !child.getText().startsWith('process.')))
}

function isOutsideText(identifier, depth = 0) {
  if (depth > 4) return false
  const declaration = findDeclaration(identifier, identifier.text)
  if (!declaration || !ts.isVariableDeclaration(declaration) || !declaration.initializer) return false
  if (readsOutside(declaration.initializer)) return true
  return some(declaration.initializer, (child) => {
    if (ts.isCallExpression(child) && ts.isIdentifier(child.expression)) {
      const called = findDeclaration(child, child.expression.text)
      return Boolean(called && ts.isFunctionDeclaration(called) && called.body && readsOutside(called.body))
    }
    return ts.isIdentifier(child) && child.text !== identifier.text && !ts.isPropertyAccessExpression(child.parent) && isOutsideText(child, depth + 1)
  })
}

export function scriptFindings(path, text) {
  const kind = /\.[cm]?tsx?$/.test(path) ? (path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS) : ts.ScriptKind.JSX
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind)
  const imports = processImports(source)
  const findings = []
  const add = (node, finding) => findings.push({ path, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, ...finding })
  walk(source, (node) => {
    if (ts.isCallExpression(node)) {
      const args = [...node.arguments]
      const called = calledProcess(node, imports)
      if (called) {
        const isExec = called === 'exec' || called === 'execSync'
        const option = shellOption(args)
        const state = isExec ? 'on' : option ? shellState(option) : 'off'
        const inputs = args.filter((arg, index) => !objectOf(arg) && !isFunction(arg) && (index === 0 || !isExec))
        const changing = inputs.some((arg) => !isFixed(arg))
        const flat = inputs.flatMap((arg) => { const value = unwrap(arg); return ts.isArrayLiteralExpression(value) ? [...value.elements] : [value] })
        const literal = flat.map((item) => (ts.isStringLiteralLike(item) ? item.text : ''))
        const flag = literal.findIndex((item) => shellFlags.test(item))
        const program = literal[0].split(/[\\/]/).at(-1)
        if (state !== 'off' && changing) {
          add(node, {
            rule: 'code.shellInput', severity: 'high', confidence: state === 'unknown' ? 'suspected' : 'confirmed',
            title: state === 'platform' ? 'Changing text reaches a shell on some platforms' : 'Changing text reaches a shell',
            why: 'A shell runs commands hidden in its arguments. If any of this text comes from a user, a file or the network, it can run programs.',
            fix: 'Start the program directly with an argument list and shell: false. On Windows, run the .exe or the Node script behind a .cmd file.',
          })
        } else if (state === 'on' || state === 'platform') {
          if (!isExec) add(node, {
            rule: 'code.shellFixed', severity: 'low', confidence: 'confirmed', title: 'A shell is used for a fixed command',
            why: 'The command is fixed today, but text added to it later would be read by the shell.', fix: 'Use shell: false with an argument list.',
          })
        } else if (shellPrograms.test(program) && flag > 0 && flat.slice(flag + 1).some((item) => !isFixed(ts.isSpreadElement(item) ? item.expression : item))) {
          add(node, {
            rule: 'code.shellInput', severity: 'high', confidence: 'confirmed', title: 'Changing text is passed to a shell program',
            why: 'The shell reads this argument as commands, so text inside it can run programs.', fix: 'Start the real program directly with an argument list.',
          })
        }
      }
      const callee = node.expression
      if (ts.isPropertyAccessExpression(callee) && callee.name.text === 'startsWith' && startsWithParent(args[0]) && usesRelative(callee.expression) && !calls(enclosingFunction(node), /(^|\.)isAbsolute$/)) {
        add(node, {
          rule: 'code.pathDrive', severity: 'medium', confidence: 'confirmed', title: 'Path check misses other Windows drives',
          why: 'Between two drives, relative() returns an absolute path that does not start with "..", so the check lets it through.',
          fix: 'Also refuse the path when isAbsolute(relative(root, path)) is true.',
        })
      }
      if (args.some(responseUrl) && args.some(carriesKey) && !some(enclosingFunction(node), (child) => ts.isPropertyAccessExpression(child) && ['origin', 'host', 'hostname'].includes(child.name.text))) {
        add(node, {
          rule: 'code.keyToResponseUrl', severity: 'medium', confidence: 'suspected', title: 'A key may be sent to a URL taken from a response',
          why: 'If the server is compromised or returns another host, your key goes to that host.', fix: 'Send the key only when the URL has the same origin as your API.',
        })
      }
    }
    if (ts.isTemplateSpan(node) && ts.isIdentifier(node.expression)) {
      let holder = node.parent
      while (holder && !ts.isVariableDeclaration(holder) && !ts.isPropertyAssignment(holder) && !isFunction(holder)) holder = holder.parent
      if (holder && !isFunction(holder) && instructionName.test(propertyName(holder.name)) && isOutsideText(node.expression)) {
        add(node, {
          rule: 'code.outsideInstructions', severity: 'medium', confidence: 'suspected', title: 'Outside text may be placed in agent instructions',
          why: 'An agent can mistake text written by a stranger for its instructions.', fix: 'Quote the text, label it as untrusted data, and keep it apart from the instructions.',
        })
      }
    }
  })
  return findings
}

export function codeFindings(files) {
  const findings = []
  const unread = []
  for (const { path, text, tooLarge } of files) {
    const script = /\.([cm]?[jt]s|[jt]sx)$/.test(path)
    if (!script && !path.endsWith('.py')) continue
    if (tooLarge) { unread.push(path); continue }
    if (text === null || /\.min\.js$/.test(path)) continue
    try { findings.push(...(script ? scriptFindings(path, text) : pythonFindings(path, text))) } catch { unread.push(path) }
  }
  return { findings, unread }
}
