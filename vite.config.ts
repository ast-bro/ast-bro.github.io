import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import mermaid from 'mermaid'
import hostGrotesk from './src/diagrams/host-grotesk.json' with { type: 'json' }

function resolveBase() {
  const explicitBase = process.env.VITE_BASE_PATH

  if (explicitBase) {
    return explicitBase
  }

  return '/'
}

// Imports a `.mmd` file as an SVG drawn at build time, so visitors download no
// Mermaid and a diagram that does not parse fails the build. The font table
// (`npx mermaid font-table`) is how it knows the width of the site's font.
function diagrams(): Plugin {
  return {
    name: 'diagrams',
    async load(id) {
      if (!id.endsWith('.mmd')) return
      const svgId = basename(id, '.mmd').replaceAll('.', '-')
      const { svg } = await mermaid.render(svgId, await readFile(id, 'utf8'), {
        config: {
          theme: 'base',
          fontFamily: 'Host Grotesk',
          fontTables: [hostGrotesk],
          themeVariables: { fontSize: '14px' },
          flowchart: { rankSpacing: 24, nodeSpacing: 24, padding: 10 },
        },
      })
      return `export default ${JSON.stringify(svg)}`
    },
  }
}

export default defineConfig({
  base: resolveBase(),
  plugins: [react(), diagrams()],
})
