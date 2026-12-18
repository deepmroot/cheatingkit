import { useEffect, useState } from 'react'
import { install } from '../data/product.js'
import Button from './Button.jsx'
import Closing from './Closing.jsx'

export default function Install() {
  const [active, setActive] = useState(install.commands[0].id)
  const [status, setStatus] = useState('Copy')
  const { command } = install.commands.find((item) => item.id === active)

  useEffect(() => {
    if (/Win/.test(navigator.platform)) setActive('windows')
  }, [])

  useEffect(() => {
    if (status === 'Copy') return undefined
    const timer = setTimeout(() => setStatus('Copy'), 1800)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setStatus('Copied')
    } catch {
      setStatus('Select it')
    }
  }

  return (
    <Closing id="install" title={install.title} body={install.body}>
      <div className="install-tabs" role="group" aria-label="Choose your system">
        {install.commands.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={id === active} onClick={() => setActive(id)}>{label}</button>
        ))}
      </div>
      <div className="install-command">
        <code tabIndex={0}>{command}</code>
        <button type="button" onClick={copy} aria-live="polite">{status}</button>
      </div>
      <div className="button-row">
        <Button href="/docs/getting-started/" tone="dark" arrow>Getting started</Button>
        <Button href="https://bun.sh/docs/installation" tone="light" arrow>Install Bun</Button>
      </div>
    </Closing>
  )
}
