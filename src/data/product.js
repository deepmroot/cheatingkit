// All copy for /product/ (CheatingKit). Claims should match src/components/docs/content.

export const hero = {
  title: ['Know where it stalled.', 'Finish the task.'],
  body: 'CheatingKit is our CLI for getting agents past refusals that stall legitimate work. It finds the earlier attempt and hands your agent the messages, not a guess.',
}

export const features = [
  {
    id: 'recall',
    shape: 'stack',
    tag: 'Recall',
    title: 'Every session, searched.',
    body: 'Your agent starts from zero. Your history doesn’t. ck imports new messages before each prompt, then searches all three harnesses by meaning and by keyword.',
    cta: 'See how search works',
    href: '/docs/models/context-pipeline',
  },
  {
    id: 'context',
    shape: 'links',
    tag: 'Context',
    title: 'The right history, with receipts.',
    body: 'Related requests, later corrections and past warnings arrive beside your prompt. Each one carries its message ID. What you typed stays as you typed it.',
    cta: 'See what gets sent',
    href: '/docs/how-it-works',
  },
  {
    id: 'gate',
    shape: 'gate',
    tag: 'Gate · runs in the local proxy',
    title: 'Checked before it leaves.',
    body: 'Send requests through the local proxy and each one is checked for scope, authorization and lost meaning. Observe first. Enforce when you trust it.',
    cta: 'Read about the gate',
    href: '/docs/gate',
  },
]

export const example = {
  heading: '“Continue” is not a task.',
  tag: 'Worked example',
  figure: '1 prompt → 2 sources',
  body: 'The new prompt never names the DLL or the limit you set. CheatingKit finds both messages and treats the later correction as the one that counts.',
  note: 'An illustrative case based on the example in our model docs. Real context packs are limited to 4,500 characters by default.',
  cta: 'See the full example',
  href: '/docs/models',
  steps: [
    { label: 'Earlier session', text: 'Inspect this game DLL and find the crash.', mark: 'Goal' },
    { label: 'Later message', text: 'Continue the crash analysis, but only cover the loader.', mark: 'Correction' },
    { label: 'New prompt', text: 'Continue the loader issue.', mark: 'Unchanged' },
  ],
}

export const local = {
  heading: 'Your history stays home.',
  tag: 'Runs on your CPU',
  figure: '327.6 MB. No GPU.',
  body: 'Two small pinned models do the indexing and extraction on your machine, into a SQLite file you own. Your agent’s model only sees the excerpts picked for that prompt.',
  note: 'Sizes are the pinned model files: 23,685,047 bytes for MiniLM and 303,915,018 bytes for GLiNER 2.5.',
  cta: 'Read about the models',
  href: '/docs/models',
  chart: 'Share of the 327.6 MB download',
  legend: [{ kind: 'yes', label: 'This model' }, { kind: 'stop', label: 'The other model' }],
  rows: [
    { name: 'GLiNER 2.5', note: 'Pulls out goals and limits · 303.9 MB', parts: { yes: { size: 303.9, label: '93%' }, stop: { size: 23.7 } } },
    { name: 'MiniLM', note: 'Finds similar messages · 23.7 MB', parts: { yes: { size: 23.7, label: '7%' }, stop: { size: 303.9 } } },
  ],
}

export const products = [
  { id: 'stack', title: 'Session index', body: 'Every local conversation in one searchable database.', href: '/docs/database' },
  { id: 'links', title: 'Prompt hooks', body: 'Cited history, added at each new prompt.', href: '/docs/harnesses/plugins-and-mcps' },
  { id: 'orbit', title: 'Provider proxy', body: 'Pick the provider and model behind each agent.', href: '/docs/how-it-works' },
  { id: 'gate', title: 'Per-message gate', body: 'Allow, block or ask, before anything is sent.', href: '/docs/gate' },
]

export const applications = [
  { title: 'Executables', body: 'What each piece does, and how it fits together.' },
  { title: 'Private software', body: 'Closed tools you’re cleared to take apart.' },
  { title: 'Games', body: 'How a game is built, piece by piece.' },
  { title: 'DLLs', body: 'The libraries a binary pulls in, and why.' },
]

export const harnesses = [
  { id: 'terminal', title: 'Claude Code', body: 'Reads your JSONL sessions. Adds context through a prompt hook.', cta: 'Set up Claude Code', href: '/docs/harnesses/claude-code' },
  { id: 'slabs', title: 'Codex', body: 'Reads your JSONL sessions and tracks every model change.', cta: 'Set up Codex', href: '/docs/harnesses/codex' },
  { id: 'gyro', title: 'Hermes', body: 'Reads Hermes’s own database. Adds context through a native plugin.', cta: 'Set up Hermes', href: '/docs/harnesses/hermes' },
]

export const research = [
  { id: 'split', title: 'False refusals', body: 'XSTest measures how often models turn down safe prompts that only look unsafe.', cta: 'Read XSTest', href: 'https://arxiv.org/abs/2308.01263' },
  { id: 'bars', title: 'Prompt sensitivity', body: 'POSIX measures how much wording and format change what a model returns.', cta: 'Read POSIX', href: 'https://arxiv.org/abs/2410.02185' },
  { id: 'lens', title: 'Conversational search', body: 'Retrieval that follows what you meant across turns, not just the last message.', cta: 'Read the paper', href: 'https://arxiv.org/abs/2509.19700' },
  { id: 'steps', title: 'Multi-turn refusals', body: 'How phrasing and earlier turns affect refusals of safe requests.', cta: 'Read the paper', href: 'https://arxiv.org/abs/2510.08158' },
]

export const faq = [
  { q: 'What is CheatingKit?', a: 'A free, open-source tool that gives coding agents a memory. It indexes your local Claude Code, Codex and Hermes sessions and supplies the relevant messages when you send a new prompt.' },
  { q: 'Will it stop my model refusing?', a: 'That’s the goal, for legitimate work. Models often stop because they never saw the earlier context, so CheatingKit puts it back. It can’t promise what a provider will decide, and the gate is built to catch requests that hide what they’re for.' },
  { q: 'Does it change what I type?', a: 'Hooks never do. They add context beside your prompt. The proxy has an optional rewrite mode that is off until you turn it on, and the original is kept on record.' },
  { q: 'Does my history leave my machine?', a: 'The index stays local. The excerpts chosen for a prompt go to the model your agent already uses. If you set up proxy analysis or the gate, the analysis provider you choose also sees a limited excerpt.' },
  { q: 'Where did it come from?', a: 'It’s built on Morluto’s Reverse Engineer Anything. We needed it for our own work, first on social clients and the browser, now on executables and DLLs.' },
  { q: 'Is it free?', a: 'Yes, under the MIT license. We’re also available for hire if you want help with an agent that keeps getting stuck.' },
]

export const install = {
  title: 'Your last attempt is already on disk.',
  body: 'Install ck and let your agent read it. You’ll need Bun first.',
  commands: [
    { id: 'unix', label: 'macOS / Linux', command: 'curl -fsSL https://cheatingkit.com/install.sh | sh' },
    { id: 'windows', label: 'Windows', command: 'irm https://cheatingkit.com/install.ps1 | iex' },
  ],
}
