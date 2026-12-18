import YAML from 'yaml'

const untrusted = /github\.head_ref|github\.event\.(?:issue|pull_request|comment|review|review_comment|discussion|head_commit|commits|pages|workflow_run)\b[\w.*[\]'"-]*(?:title|body|message|name|email|ref|label|head_branch|default_branch)\b/
const workflowPath = /^\.github\/workflows\/[^/]+\.ya?ml$/
const actionPath = /(^|\/)action\.ya?ml$/

export function workflowFindings(files) {
  const findings = []
  const unread = []
  for (const { path, text } of files) {
    const isWorkflow = workflowPath.test(path)
    if (!isWorkflow && !actionPath.test(path)) continue
    const counter = new YAML.LineCounter()
    const document = text === null ? null : YAML.parseDocument(text, { lineCounter: counter })
    if (!document || document.errors.length || !YAML.isMap(document.contents)) { unread.push(path); continue }
    const line = (node) => (node?.range ? counter.linePos(node.range[0]).line : 1)
    const add = (node, finding) => findings.push({ path, line: line(node), ...finding })
    const root = document.contents
    const triggers = root.get('on', true)
    const outsideTrigger = Boolean(triggers && /\bpull_request_target\b|\bworkflow_run\b/.test(JSON.stringify(triggers)))

    const permissions = (node, top) => {
      if (!node) return
      if (YAML.isScalar(node) && node.value === 'write-all') add(node, {
        rule: 'actions.permissions', severity: 'high', confidence: 'confirmed', title: 'Workflow token can write everything',
        why: 'A compromised step could change code, releases and packages.', fix: 'List only the permissions this job needs.',
      })
      if (top && YAML.isMap(node)) for (const item of node.items) if (item.value?.value === 'write') add(item.key, {
        rule: 'actions.permissions', severity: 'low', confidence: 'confirmed', title: `Every job gets write access to ${item.key.value}`,
        why: 'Jobs that do not need the permission still hold it.', fix: 'Move the permission to the one job that needs it.',
      })
    }

    const step = (node, pushOnly = false) => {
      if (!YAML.isMap(node)) return
      const uses = node.get('uses', true)
      const name = String(uses?.value || '')
      const local = name.startsWith('./') || /^docker:\/\/.+@sha256:[0-9a-f]{64}$/.test(name)
      if (name && !local && !/@[0-9a-f]{40}$/.test(name)) add(uses, {
        rule: 'actions.unpinned', severity: /^(actions|github)\//.test(name) ? 'low' : 'medium', confidence: 'confirmed', title: `Action is not pinned to a commit: ${name}`,
        why: 'Its owner, or someone who takes over their account, can change what this tag runs.', fix: 'Use the full 40-character commit, with the version in a comment.',
      })
      const withMap = node.get('with', true)
      const scripts = [node.get('run', true)]
      if (/^actions\/github-script@/.test(name) && YAML.isMap(withMap)) scripts.push(withMap.get('script', true))
      for (const script of scripts) {
        const found = [...String(script?.value || '').matchAll(/\$\{\{([\s\S]*?)\}\}/g)].some((match) => untrusted.test(match[1]))
        if (found) add(script, {
          rule: 'actions.untrustedInput', severity: 'high', confidence: 'confirmed', title: 'Text anyone can write is pasted into a script',
          why: 'A title, comment or branch name can contain commands, which then run in your workflow.', fix: 'Put the value in env: and read it as a quoted variable.',
        })
      }
      const ref = /^actions\/checkout@/.test(name) && YAML.isMap(withMap) ? withMap.get('ref', true) : null
      if (outsideTrigger && !pushOnly && /head/.test(String(ref?.value || ''))) add(ref, {
        rule: 'actions.outsideCheckout', severity: 'high', confidence: 'suspected', title: 'Code from an outside pull request may run with your secrets',
        why: 'This trigger has access to secrets, and the job checks out code a stranger wrote.', fix: 'Use pull_request, or never run the checked-out code in this workflow.',
      })
    }

    if (!isWorkflow) {
      const steps = root.getIn(['runs', 'steps'], true)
      if (YAML.isSeq(steps)) steps.items.forEach((item) => step(item))
      continue
    }
    const top = root.get('permissions', true)
    permissions(top, true)
    const jobs = root.get('jobs', true)
    const all = YAML.isMap(jobs) ? jobs.items.map((item) => item.value).filter((job) => YAML.isMap(job)) : []
    if (!top && all.some((job) => !job.has('permissions'))) add(root, {
      rule: 'actions.noPermissions', severity: 'low', confidence: 'suspected', title: 'Workflow does not limit its token',
      why: 'Without permissions:, the token gets the repository default, which may allow writing.', fix: 'Add permissions: contents: read at the top.',
    })
    for (const job of all) {
      permissions(job.get('permissions', true), false)
      if (job.has('uses')) step(job)
      const steps = job.get('steps', true)
      const guard = String(job.get('if') || '')
      const pushOnly = /github\.event\.workflow_run\.event\s*==\s*'push'/.test(guard) && !guard.includes('||')
      if (YAML.isSeq(steps)) steps.items.forEach((item) => step(item, pushOnly))
    }
  }
  return { findings, unread }
}
