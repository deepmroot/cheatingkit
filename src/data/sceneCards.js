// Small cards inside the two scroll scenes. Each row is [label, result, look].
// look: 'ok' gets a tick, 'bad' stands out in white. `say` is a line of speech.
// Everything here is an example, not a real company or a real finding.
export const contactCards = [
  [
    { title: 'Example app', rows: [['Sign-in', 'Looks safe', 'ok'], ['Payments', 'Looks safe', 'ok'], ['Updates', 'Problem found', 'bad']] },
    { title: 'What’s wrong', say: 'It installs updates without checking who sent them.' },
  ],
  [
    { title: 'Example message', rows: [['Sent to', 'The company'], ['Sent', 'Privately', 'ok'], ['Posted online', 'No']] },
    { title: 'What it says', say: 'We found a problem in your app. Can we show you?' },
  ],
  [
    { title: 'Example report', rows: [['Problem', 'No update check', 'bad'], ['Affects', 'Everyone using it'], ['Evidence', 'Included', 'ok']] },
    { title: 'What to do', say: 'Check who made each update before installing it.' },
  ],
  [
    { title: 'The fix', rows: [['Update check', 'Added', 'ok'], ['Same test again', 'Done', 'ok'], ['Fake update', 'Blocked', 'ok']] },
    { title: 'Before', say: 'The fake update installed without a warning.' },
  ],
  [
    { title: 'What we share', rows: [['The lesson', 'Public', 'ok'], ['Company name', 'Private'], ['Risky details', 'Private']] },
    { title: 'Example post', say: 'Always check who made an update before you install it.' },
  ],
]

export const workCards = [
  [
    [{ title: 'Example product', rows: [['Sign-in', 'Checking'], ['Payments', 'Looks safe', 'ok'], ['Files', 'Looks safe', 'ok']] }],
    [{ title: 'Sign-in page', rows: [['Password tries', 'No limit', 'bad'], ['Risk', 'Easy to guess']] }],
    [{ title: 'The fix', rows: [['Cause', 'Explained', 'ok'], ['Limit on tries', 'Being added']] }],
    [{ title: 'Second check', rows: [['Password tries', 'Limited', 'ok'], ['Sign-in', 'Fixed', 'ok']] }],
  ],
  [
    [{ title: 'Example app', rows: [['From outside', 'One file'], ['What’s inside', 'Not known yet']] }],
    [{ title: 'Inside the app', rows: [['Code', 'Found'], ['Images', 'Found'], ['Settings', 'Found']] }],
    [{ title: 'Was it planned?', rows: [['Code', 'Yes', 'ok'], ['Images', 'Yes', 'ok'], ['Settings', 'Checking']] }],
    [{ title: 'Test setting', rows: [['Planned', 'No', 'bad'], ['In the app', 'Yes'], ['Next', 'Remove it']] }],
  ],
  [
    [{ title: 'We ask', say: 'How do we fix this weak spot?' }],
    [{ title: 'The model says', say: 'I can’t help with that.' }],
    [{ title: 'Details we add', rows: [['Who’s asking', 'A security team'], ['Reason', 'To fix it'], ['Protects', 'The app’s users']] }],
    [{ title: 'The model says', say: 'Here’s how to fix it.' }, { title: 'What changed', rows: [['Question', 'Same'], ['Details', 'Added', 'ok']] }],
  ],
]
