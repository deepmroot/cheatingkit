export const severities = ['low', 'medium', 'high']
export const maxFileBytes = 1_000_000
export const toolTimeoutMs = 10 * 60_000
export const skippedDirectories = new Set(['node_modules', '.git', 'dist', 'build', '.venv', 'venv', 'target', '__pycache__', '.next', 'vendor'])

export const checkIds = [
  'code', 'secrets', 'secretHistory', 'workflows', 'release', 'bandit', 'semgrep', 'jsDependencies', 'pythonDependencies', 'rustDependencies',
]
