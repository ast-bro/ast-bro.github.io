import { useEffect, useState } from 'react'
import { Terminal, useTerminal } from '@wterm/react'
import '@wterm/react/css'
import type { Frame } from './terminalScript'

type TerminalDemoProps = {
  active?: boolean
  runId?: number
  script: Frame[]
  meta: { title: string; subtitle: string }
}

export function TerminalDemo({
  active = true,
  runId = 0,
  script,
  meta,
}: TerminalDemoProps) {
  const { ref, write } = useTerminal()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!active || !ready) {
      return
    }

    write('\x1bc\x1b[2J\x1b[3J\x1b[H')

    let elapsed = 120
    const timers = script.map((frame) => {
      elapsed += frame.delay
      return window.setTimeout(() => {
        write(frame.text)
      }, elapsed)
    })

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [active, ready, runId, script, write])

  return (
    <div className="terminal-shell" inert={!active}>
      <div className="terminal-shell__meta">
        <span>{meta.title}</span>
        <span>{meta.subtitle}</span>
      </div>
      <Terminal
        key={runId}
        ref={ref}
        className="demo-terminal"
        rows={18}
        cols={76}
        autoResize
        cursorBlink
        onData={() => {}}
        onReady={() => setReady(true)}
      />
    </div>
  )
}
