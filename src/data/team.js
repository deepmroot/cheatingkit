// All copy for the main landing page. Plain and serious: say what we do.
import { contact, log, repo } from './links.js'

export const hero = {
  title: ['We find the issues.', 'You fix them first.'],
  body: 'We’re an open-source cybersecurity team. We look for ==security problems== in software people use, **tell the company privately** and help them fix it.',
}

// For companies we've written to. Says "if", because anyone can read this page.
export const contacted = {
  title: 'Did we contact you?',
  body: 'Then we believe we **found a security problem** in your software. ==Don’t worry, this isn’t an attack.== We’re telling you so it can be fixed, and **we can help you fix it**.',
  steps: [
    { name: 'We found something', text: 'We look through software that people already use, from its screens and code to the servers it talks to. ==Something in yours didn’t look safe.==' },
    { name: 'We told you privately', text: 'We contact the company so its team can act. We **don’t post details** that could put you or your customers at risk.' },
    { name: 'We show you the problem', text: 'You get a plain explanation and evidence, so your engineers can **check it for themselves**.' },
    { name: 'We can help you fix it', text: 'We work with your team on the fix, then ==test again== to make sure it holds.' },
    { name: 'Other people learn from it', text: 'We teach cybersecurity in the open, through our code and on social media. We share the lesson, **not your private details**.' },
  ],
  note: 'Not sure the message came from us? Ask us here before you reply to it.',
  cta: 'Check with us',
  href: contact,
}

// Funds whose portfolio companies we found leaking live credentials (from our
// own review). A real list, not a claim that these funds work with us.
export const funds = {
  label: 'Backers of companies we’ve found leaking live credentials',
  items: [
    { id: 'yc', name: 'Y Combinator' },
    { id: 'hummingbird', name: 'Hummingbird' },
    { id: 'transpose', name: 'Transpose' },
    { id: 'founders', name: 'Founders Inc' },
  ],
}

export const features = [
  {
    id: 'red-team',
    tag: 'Red team and pentest',
    title: 'Find the weak spot first.',
    body: 'We look for security problems **before an attacker finds them**. When we find one, we ==tell the company privately==, show its engineers the cause and help them fix it.',
    steps: [
      { name: 'We check every part', text: 'Each block is a part of a product, like ==sign-in, payments or files==.' },
      { name: 'We find an issue', text: 'In this example it’s the sign-in page. We **confirm it’s real**.', note: { at: 'weak', text: 'Sign-in page' } },
      { name: 'Your team fixes it', text: 'We contact you, explain the cause and help with the change.', note: { at: 'weak', text: 'Being fixed' } },
      { name: 'We check again', text: 'We repeat the test to make sure the fix works.' },
    ],
    cta: 'Follow one issue',
    href: '#engagement',
  },
  {
    id: 'decompile',
    tag: 'Decompile',
    title: 'See what you really shipped.',
    body: 'Apps can go out with **things nobody meant to include**. We take the finished file apart, read what’s inside and compare it with what your team planned.',
    steps: [
      { name: 'This is the finished app', text: 'It’s the file your customers install, **all closed up**.' },
      { name: 'We take it apart', text: 'It separates into the pieces it was built from.' },
      { name: 'We read each piece', text: 'Green pieces have been read and checked against the plan.' },
      { name: 'One piece shouldn’t be there', text: 'In this example, a ==test setting was left in==. Now your team can remove it.', note: { at: 'extra', text: 'Test setting' } },
    ],
    cta: 'Look inside a file',
    href: '#binary',
  },
  {
    id: 'frontier',
    tag: 'Frontier models',
    title: 'Learn why AI says no.',
    body: 'AI models sometimes turn down ==ordinary security work==. We record which details change the answer, so models can be **safer** and still help the people who protect software.',
    steps: [
      { name: 'We ask a security question', text: 'The kind a team would ask about its own product.', note: { at: 'question', text: 'Question' } },
      { name: 'The model turns it down', text: 'It can’t tell that the work is meant to help.' },
      { name: 'We add what was missing', text: 'Who’s asking, what the work is for and who it protects.', note: { at: 'question', text: 'Context' } },
      { name: 'The model can help', text: 'We write down **which details made the difference**.', note: { at: 'answer', text: 'Answer' } },
    ],
    cta: 'See how context helps',
    href: '#models',
  },
]

export const openSource = {
  title: 'Why we work in the open.',
  body: 'You’re trusting us with your product, so you should be able to see how we work. CheatingKit’s code is ==public for anyone to read==',
  reasons: [
    { shape: 'model', name: 'You can check it', text: 'Read the code yourself **before you run it** or rely on it.' },
    { shape: 'network', name: 'Others can use it', text: 'Smaller teams get the ==same tools==, without paying for them.' },
    { shape: 'stack', name: 'It keeps improving', text: '**Anyone** can report a problem or suggest a better way.' },
  ],
  cta: 'View the source',
  href: repo,
}

export const compare = {
  title: 'A report your team can use.',
  body: 'The same review can arrive as noise or as a plan. We write ours so your engineers can start on it ==the same day==',
  messy: {
    title: 'A typical report',
    notes: ['A long list, in no order', 'Is this one real?', 'Marked urgent. So is everything else.', 'Who owns this?', 'No steps to repeat it', 'Seen this one before?'],
  },
  clear: {
    title: 'A report from us',
    notes: ['Confirmed on your product', 'Most serious first', 'Steps to fix each one', 'Checked again afterwards'],
  },
}

export const partners = {
  title: 'We’re looking for teams to work with.',
  body: 'Usually we find a problem first, then contact the company. If you run a venture-backed company, **you don’t have to wait for our message**.',
  notes: [['Your team', 'builds the product'], ['Our team', 'reviews it and helps fix it']],
  points: [
    ['You’re building software', 'An app, a service or a desktop product, whether it’s **live or about to launch**.'],
    ['You’re venture-backed', 'You’re growing quickly, and ==security needs to keep up==.'],
    ['You want issues fixed', 'Your engineers work with us **until each one is closed**.'],
  ],
  cta: 'Talk to us',
  href: contact,
}

// Who runs CheatingKit. photo: set to '/team/<file>' once real photos are added
// to public/team/; until then a dithered placeholder portrait shows. Edit tags.
export const founders = {
  title: 'Who you’ll be working with.',
  body: 'Two open-source developers. You work with us directly, not a sales team.',
  people: [
    {
      name: 'Matthew Don', role: 'Open-source software developer', initials: 'MD', photo: '/team/matthew.jpg',
      bio: 'Builds go-to-market tools in the open and ships them free — across social, content, websites and engineering.',
      tags: ['Open source', 'Security research', 'Builds in public'],
      socials: [
        { kind: 'x', handle: '@matthewsoldit', href: 'https://x.com/matthewsoldit' },
        { kind: 'instagram', handle: '@mattinferencesaver', href: 'https://instagram.com/mattinferencesaver' },
        { kind: 'github', handle: 'matthewdonsemail-lab', href: 'https://github.com/matthewdonsemail-lab' },
        { kind: 'site', handle: 'matthew.listeningkit.com', href: 'https://matthew.listeningkit.com' },
      ],
    },
    {
      name: 'Mandeep Singh', role: 'Open-source software developer', initials: 'MS', photo: '/team/mandeep.jpg',
      bio: 'Full-stack developer shipping AI products: browser IDEs, SaaS platforms and real-time web apps.',
      tags: ['Open source', 'Reverse engineering', 'Infrastructure'],
      socials: [
        { kind: 'x', handle: '@deepman_1', href: 'https://x.com/deepman_1' },
        { kind: 'instagram', handle: '@mand6ep', href: 'https://instagram.com/mand6ep' },
        { kind: 'site', handle: 'mandeep.listeningkit.com', href: 'https://mandeep.listeningkit.com' },
      ],
    },
  ],
}

export const ticker = ['We tell you first', 'Every issue confirmed', 'Help with each fix', 'Retested afterwards', 'Private details stay private', 'Tools you can read yourself']

export const outcomes = {
  title: ['What your', 'team gets.'],
  items: [
    { icon: 'find', name: 'Findings', line: 'A clear list of ==confirmed issues==, each with evidence.', points: [['Evidence', 'Each issue is shown on your own product.'], ['Priority', 'The most serious issue comes first.'], ['Confirmed only', 'If we can’t prove it, we don’t report it.']] },
    { icon: 'fix', name: 'Fixes', line: 'Support for your team **until each issue is closed**.', points: [['Plain steps', 'What to change, and why it works.'], ['Retest', 'We check again after the fix.'], ['Your team involved', 'No surprises at the end.']] },
    { icon: 'teach', name: 'Write-up', line: 'A record your team can learn from, with **private details kept private**.', points: [['Plain language', 'So your team can spot the next one.'], ['Open tools', 'What we build along the way is shared.'], ['Nothing risky', 'Details that could cause harm stay with you.']] },
  ],
}

export const tools = {
  eyebrow: 'Free and made by us',
  title: ['Open tools', 'for your agent.'],
  body: 'We built these for our own work. Both connect to the ==agent you already use==.',
  agents: ['Claude Code', 'Codex', 'Hermes', 'Any MCP client'],
}

export const products = [
  {
    name: 'CheatingKit',
    job: ['Gives agents the', 'context they missed'],
    line: 'The context your agent was missing.',
    body: 'Finds relevant past work and supplies it with each new prompt. Built on published research.',
    cta: 'Explore CheatingKit',
    href: '/product/',
  },
  {
    name: 'Log',
    job: ['Runs your social', 'accounts for you'],
    line: 'Your social accounts, run by your agent.',
    body: 'Connect it over MCP. Your agent can read, reply and post for you.',
    cta: 'Visit Log',
    href: log,
  },
]

export const faq = [
  { q: 'Who are you?', a: 'An open-source cybersecurity team. We **find security problems**, help companies fix them and teach people what we learn. We also study AI models to help make them ==safer==.' },
  { q: 'Why did you contact me?', a: 'Because we believe we **found a security problem** in your company’s software. We want your team to know about it so it can be fixed, and we can help with that.' },
  { q: 'Should I be worried?', a: 'You should look into it, but ==you don’t need to panic==. We’re not attacking you or threatening you. We look for problems like this so they can be fixed **before someone uses them to cause harm**.' },
  { q: 'How do I know the message is really from you?', a: 'Contact us through the link on this page and ask. **Don’t send passwords or private details** to anyone, including us, to prove who you are.' },
  { q: 'Who do you work with?', a: 'Mostly venture-backed companies. We often **find a problem first**, then contact the team and offer to help fix it. Companies can also come to us.' },
  { q: 'Do you publish every issue you find?', a: 'No. We talk about our work on social media so people can learn from it, but we ==don’t disclose issues that could cause harm==. Those details go to the team that can fix them.' },
  { q: 'Why get models to do things they refuse?', a: 'Because a lot of what they refuse is **ordinary security work**. Explaining how to fix a weakness shouldn’t end the session. Knowing where models stop also shows defenders what attackers will run into.' },
  { q: 'Can I use your tools?', a: 'Yes. ==CheatingKit’s source is on GitHub== and Log is free to use. Start with the CheatingKit page or the docs.' },
]

export const closing = {
  title: ['Work', 'with us.'],
  body: 'Whether we contacted you or you found us, tell us about your product. Please don’t send vulnerability details in the first message.',
  cta: 'Get in touch',
  href: contact,
}
