export type Frame = {
  delay: number
  text: string
}

/** `session` is real output: lines that start with `$` are commands. */
export function toScript(session: string): Frame[] {
  return session
    .trim()
    .split('\n')
    .map((line) => {
      const command = line.startsWith('$')
      const color = command ? '179' : line.startsWith('#') ? '250' : null
      return {
        delay: command ? 420 : 140,
        text: (color ? `\x1b[38;5;${color}m${line}\x1b[0m` : line) + '\r\n',
      }
    })
}
