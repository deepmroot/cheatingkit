// Navigation shared by every page.
export const repo = 'https://github.com/matthewdonsemail-lab/cheatingkit'
export const contact = 'https://matthew.listeningkit.com'
export const log = 'https://log.listeningkit.com'

export const menus = [
  {
    id: 'work',
    label: 'Work',
    blurb: 'We find security problems and help companies fix them.',
    links: [
      { label: 'Did we contact you?', note: 'What it means and what to do next.', href: '/#contacted' },
      { label: 'Red teaming and pentesting', note: 'Find issues before attackers do.', href: '/#engagement' },
      { label: 'Decompiling', note: 'Read what actually shipped.', href: '/#binary' },
      { label: 'Frontier models', note: 'Find where they stop, and why.', href: '/#models' },
      { label: 'What we publish', note: 'And what we keep private.', href: '/#disclosure' },
      { label: 'Who we work with', note: 'Venture-backed software teams.', href: '/#partners' },
      { label: 'Why we open source', note: 'So you can check our work.', href: '/#open-source' },
      { label: 'Who you’ll work with', note: 'The people, not a sales team.', href: '/#team' },
    ],
  },
  {
    id: 'products',
    label: 'Products',
    blurb: 'Tools we built for our own work.',
    links: [
      { label: 'CheatingKit', note: 'Get agents past refusals on legitimate work.', href: '/product/' },
      { label: 'Log', note: 'Run your social accounts through your agent.', href: log },
    ],
  },
  {
    id: 'docs',
    label: 'Docs',
    blurb: 'Install CheatingKit, then see exactly how it works.',
    links: [
      { label: 'Introduction', href: '/docs/' },
      { label: 'Getting started', href: '/docs/getting-started/' },
      { label: 'How it works', href: '/docs/how-it-works/' },
      { label: 'The per-message gate', href: '/docs/gate/' },
      { label: 'Harnesses', href: '/docs/harnesses/' },
      { label: 'Models', href: '/docs/models/' },
      { label: 'Database design', href: '/docs/database/' },
      { label: 'Releases', href: '/docs/releases/' },
    ],
  },
]

export const footer = [
  ...menus.map(({ label, links }) => ({ title: label, links })),
  {
    title: 'Project',
    links: [
      { label: 'Source', href: repo },
      { label: 'Contributors', href: `${repo}/graphs/contributors` },
      { label: 'MIT license', href: 'https://opensource.org/license/mit' },
      { label: 'Get in touch', href: contact },
    ],
  },
]
