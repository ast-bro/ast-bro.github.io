import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'FastSearch', 'ImportBinding', 'TsBaseUrl', 'CacheSync', 'Demo', 'System', 'Ask']

const fastSearchFeatures = [
  {
    tag: '3.5x-4.6x',
    title: 'Blazing Warm CLI Search',
    body: 'Warm semantic search latency drops dramatically: pgjdbc drops from 151ms to 33ms; ILSpy drops from 175ms to 50ms. Model rankings and scores remain identical.',
    coord: 'src/search/engine.rs',
  },
  {
    tag: 'manifest',
    title: 'Manifest Stamp Verification',
    body: 'The 64MB embedding model is verified once on first load and remembered via manifest stamps (size + mtime), completely eliminating the repetitive 64MB SHA hashing pass on every command.',
    coord: 'src/search/model_stamp.rs',
  },
  {
    tag: 'wordpiece',
    title: 'Native WordPiece Tokenizer',
    body: 'A lightweight native WordPiece tokenizer replaces the heavyweight tokenizers crate at runtime, shrinking the standalone release binary from 53.0 MB to 50.8 MB.',
    coord: 'src/search/wordpiece.rs',
  },
  {
    tag: 'pinned',
    title: 'Pinned Upstream Commit SHA',
    body: 'Model weights are pinned to a specific upstream git commit with SHA-256 verification of each file before any download is allowed into the cache.',
    coord: 'src/search/download.rs',
  },
]

const importBindingPipeline = [
  {
    tag: '1',
    title: 'Preserve Declared Module Name',
    body: 'Import statements now track the declared source symbol: use a::real as alias, import { real as alias }, and Python from a import real as alias record "real".',
    meta: 'src/calls/resolve.rs ImportBinding::imported',
  },
  {
    tag: '2',
    title: 'Direct Module Declaration Check',
    body: 'When the imported module file directly declares that name as a function or type, the call is immediately bound as Exact.',
    meta: 'src/calls/resolve.rs bind_declared_symbol',
  },
  {
    tag: '3',
    title: 'Follow Re-exports & Barrels',
    body: 'If the target file does not declare the symbol (a barrel re-export like export { real } from "./a"), the lookup traverses through the export chain.',
    meta: 'src/surface/barrel.rs',
  },
  {
    tag: '4',
    title: 'sb callers Resolves Aliased Calls',
    body: 'Running sb callers real now finds every call site across the repo, even when callers imported the function under an alias or through a barrel re-export.',
    meta: 'src/calls/cli.rs run_callers',
  },
  {
    tag: '5',
    title: 'Eliminate Invented Targets',
    body: 'Default imports and whole-module imports without declared export names stay unresolved rather than inventing fictitious target identifiers.',
    meta: 'src/calls/resolve.rs',
  },
]

const tsBaseUrlSignals = [
  {
    tag: 'baseurl',
    title: 'tsconfig.json baseUrl Resolution',
    body: 'Bare TS/JS specifiers (e.g. components/Button) now resolve through compilerOptions.baseUrl in tsconfig.json or jsconfig.json, following standard TypeScript rules.',
    coord: 'src/deps/resolver/resolve.rs',
  },
  {
    tag: 'extends',
    title: 'Recursive Config extends Chains',
    body: 'Supports configs that extend parent configs via relative paths (including arrays and comments), merging baseUrl and paths correctly across project workspaces.',
    coord: 'src/deps/manifest.rs parse_tsconfig',
  },
  {
    tag: 'external',
    title: 'True External Package Classification',
    body: 'Bare imports matching node_modules (e.g. "react") that do not map to baseUrl are classified as [external], ending false links to scripts like scripts/react.py.',
    coord: 'src/deps/resolver/resolve.rs',
  },
  {
    tag: 'python',
    title: 'Python from ... import Files',
    body: 'Python from a import real links deps accurately to a.py, and absolute Python imports are strictly restricted from binding to non-Python files.',
    coord: 'src/deps/resolver/python.rs',
  },
]

const cacheSyncSignals = [
  {
    tag: 'sync',
    title: 'Incremental Updates Match Rebuilds',
    body: 'Incremental graph cache updates (schema v12) now yield the exact same edges as a cold rebuild, eliminating edge demotion to Ambiguous on file additions.',
    coord: 'src/graph_cache/delta.rs',
  },
  {
    tag: 'tracked',
    title: 'Fingerprint Every Accessed File',
    body: 'The cache monitors every file read by the dependency graph: root manifests, go.mod, tsconfig.json, hidden files, and deleted files.',
    coord: 'src/graph_cache/cache.rs',
  },
  {
    tag: 'constructions',
    title: 'Typed Constructions Preserved',
    body: 'Rust struct literals and TS/JS new expressions retain their resolved types after unrelated edits, preventing drops in callers Exact construction counts.',
    coord: 'src/calls/resolve.rs',
  },
  {
    tag: 'version',
    title: 'Version-Aware Cache Serialization',
    body: 'Caches store the exact ast-bro engine version that produced them; installing a new release cleanly rebuilds the cache without stale artifacts.',
    coord: 'src/graph_cache/shared.rs',
  },
]

const proofCards = [
  {
    title: '3.5x–4.6x Faster Warm Search',
    body: 'Manifest stamp validation eliminates 64MB hash overhead; native WordPiece tokenizer drops binary to 50.8MB.',
    meta: 'src/search/engine.rs',
  },
  {
    title: 'Declared Import Binding',
    body: 'use real as alias, import { real as alias }, and Python from-imports resolve callers directly to the declared function.',
    meta: 'src/calls/resolve.rs',
  },
  {
    title: 'TypeScript baseUrl & extends',
    body: 'Reads tsconfig.json / jsconfig.json extends chains; bare npm imports accurately marked as [external].',
    meta: 'src/deps/resolver/resolve.rs',
  },
  {
    title: 'Incremental Cache Parity',
    body: 'Incremental file edits produce identical call and dependency edges to cold rebuilds under schema v12.',
    meta: 'src/graph_cache/delta.rs',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Upgrade to ast-bro v4.7.2',
    body: 'Run npm i -g @ast-bro/cli or brew install aeroxy/tap/ast-bro to get blazing warm search and exact import binding.',
  },
  {
    phase: 'WEEKS',
    title: 'Rely on Import-Aware Callers',
    body: 'Query sb callers on functions re-exported through barrel files or aliased imports with complete confidence.',
  },
  {
    phase: 'MONTHS',
    title: 'Instant Sub-50ms Searches',
    body: 'Integrate sb search and sb find-related into editor workflows and automated coding agent loops without latency penalties.',
  },
]

const ambientNodes = [
  { x: '10%', y: '20%', size: 'lg' },
  { x: '22%', y: '62%', size: 'sm' },
  { x: '38%', y: '28%', size: 'sm' },
  { x: '52%', y: '48%', size: 'lg' },
  { x: '66%', y: '16%', size: 'sm' },
  { x: '76%', y: '66%', size: 'lg' },
  { x: '88%', y: '32%', size: 'sm' },
]

const importScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb callers real\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: "\x1b[38;5;250m# 3 caller(s) for 'src/a.ts::real' (showing 3):\x1b[0m\r\n",
  },
  {
    delay: 140,
    text: '  fn consumer   src/consumer.ts:14  \x1b[38;5;110m(Exact via: import { real as alias } from "./a")\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  fn reexport   src/index.ts:5      \x1b[38;5;110m(Exact via: export { real } from "./a")\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  fn py_worker  scripts/task.py:28  \x1b[38;5;110m(Exact via: from a import real as alias)\x1b[0m\r\n',
  },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;179m# resolved across TypeScript barrels and Python imports; 0 stale edges\x1b[0m\r\n',
  },
  {
    delay: 180,
    text: '\x1b[38;5;250m# warm search cache ready: 33ms search latency\x1b[0m\r\n',
  },
]

const markdownPreview = `## Blazing Warm Search & Exact Import Resolution

ast-bro v4.7.2 brings lightning-fast warm CLI search alongside comprehensive
import binding for aliased imports, barrels, and TypeScript baseUrl resolution.

- Warm CLI semantic search 3.5x–4.6x faster (pgjdbc: 151ms → 33ms)
- Pinned model SHA-256 validation + native WordPiece tokenizer (50.8 MB binary)
- Imports bind to declared module names: \`use a::real as alias\`, \`import { real as alias }\`
- Barrel re-exports (\`export { real } from "./a"\`) resolve to the declaring file
- \`tsconfig.json\` \`baseUrl\` and recursive \`extends\` chains supported
- Incremental graph cache updates match cold rebuilds byte-for-byte

\`\`\`bash
# Trace callers through aliases and barrels
sb callers real

# Instant warm semantic search
sb search "token-budgeted context" --limit 3
\`\`\`
`

function DeckV470() {
  const [current, setCurrent] = useState(0)
  const sectionRefs = useRef<Array<HTMLElement | null>>([])

  const lastSlide = slideLabels.length - 1
  const demoRunId = current === 5 ? 1 : 0

  const goToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(lastSlide, index))
    setCurrent(clamped)

    const sectionElement = sectionRefs.current[clamped]
    if (sectionElement) {
      sectionElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }, [lastSlide])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (
        event.key === 'ArrowRight' ||
        event.key === 'ArrowDown' ||
        event.key === ' ' ||
        event.key === 'PageDown'
      ) {
        event.preventDefault()
        goToSlide(current + 1)
      }

      if (
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowUp' ||
        event.key === 'Backspace' ||
        event.key === 'PageUp'
      ) {
        event.preventDefault()
        goToSlide(current - 1)
      }

      if (event.key === 'Home') {
        event.preventDefault()
        goToSlide(0)
      }

      if (event.key === 'End') {
        event.preventDefault()
        goToSlide(lastSlide)
      }

      if (/^[1-8]$/.test(event.key)) {
        event.preventDefault()
        goToSlide(Number(event.key) - 1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [current, lastSlide, goToSlide])

  useEffect(() => {
    const sections = sectionRefs.current.filter(
      (section): section is HTMLElement => section !== null,
    )

    if (!sections.length) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]

        if (!visible) {
          return
        }

        const index = Number(visible.target.getAttribute('data-slide'))
        if (!Number.isNaN(index)) {
          setCurrent(index)
        }
      },
      {
        threshold: [0.1, 0.25, 0.4, 0.6, 0.8],
        rootMargin: '-10% 0px -20% 0px',
      },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="deck-shell">
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-grid" />
        <div className="ambient-radial ambient-radial--left" />
        <div className="ambient-radial ambient-radial--right" />
        <div className="ambient-roads">
          <span />
          <span />
          <span />
        </div>
        {ambientNodes.map((node) => (
          <span
            key={`${node.x}-${node.y}`}
            className={`ambient-node ambient-node--${node.size}`}
            style={{ left: node.x, top: node.y }}
          />
        ))}
      </div>

      <header className="deck-chrome deck-chrome--top">
        <div className="brand-lockup">
          <img
            className="brand-mark"
            src="/sb-192.png"
            alt="ast-bro sb logo"
            width="56"
            height="56"
          />
          <div>
            <div className="brand-name">ast-bro</div>
            <div className="brand-subtitle">Technical Cartography</div>
          </div>
        </div>
        <div className="header-actions">
          <VersionPicker currentVersion="v4.7.2" />
          <a
            className="chrome-coords chrome-coords--link"
            href="https://github.com/aeroxy/ast-bro"
            target="_blank"
            rel="noreferrer"
          >
            https://github.com/aeroxy/ast-bro
          </a>
        </div>
      </header>

      <main className="deck">
        <section
          id="slide-overview"
          ref={(element) => {
            sectionRefs.current[0] = element
          }}
          data-slide="0"
          className={`slide ${current === 0 ? 'is-active' : ''}`}
        >
          <div className="slide-frame slide-frame--hero">
            <div className="hero-copy">
              <p className="eyebrow">AST-BRO / V4.7.2 LATEST</p>
              <h1>
                BLAZING WARM SEARCH.
                <span>IMPORTS BIND TO REAL TARGETS.</span>
              </h1>
              <p className="lede">
                Warm CLI semantic search is 3.5x to 4.6x faster with manifest-stamped model loading
                and a native WordPiece tokenizer. Imported calls bind directly to the declared module
                symbol—handling <code>real as alias</code>, barrel re-exports, and Python from-imports.
                Bare TypeScript imports resolve through <code>tsconfig.json baseUrl</code> chains, and
                incremental cache updates match cold rebuilds byte-for-byte.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">3.5x-4.6x</span>
                  <span className="metric-label">faster warm CLI search</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">Import Binding</span>
                  <span className="metric-label">aliases, re-exports & barrels</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">Cache Parity</span>
                  <span className="metric-label">incremental = cold rebuild</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
              <svg viewBox="0 0 640 480" className="hero-map__svg" aria-hidden="true">
                <path d="M52 400 L180 290 L260 300 L340 220 L490 180 L590 100" />
                <path d="M90 140 L180 190 L260 160 L400 200 L520 340" />
                <path d="M130 430 L230 360 L290 370 L420 400 L550 360" />
                <path d="M260 300 L258 160" className="hero-map__minor" />
                <path d="M340 220 L420 400" className="hero-map__minor" />
                <path d="M490 180 L520 340" className="hero-map__minor" />
                <circle cx="52" cy="400" r="8" />
                <circle cx="180" cy="290" r="11" />
                <circle cx="260" cy="300" r="7" />
                <circle cx="340" cy="220" r="10" />
                <circle cx="490" cy="180" r="8" />
                <circle cx="590" cy="100" r="12" />
                <circle cx="180" cy="190" r="7" />
                <circle cx="260" cy="160" r="8" />
                <circle cx="400" cy="200" r="6" />
                <circle cx="520" cy="340" r="9" />
              </svg>
              <div className="legend-box">
                <span className="legend-box__label">v4.7.2 Cartography Engine</span>
                <p>Manifest-cached search model & import-aware call graph resolver</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>blazing warm search / import binding / baseUrl resolution / cache parity</span>
            <span>ast-bro / v4.7.2 latest release overview</span>
          </div>
        </section>

        <section
          id="slide-fastsearch"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">LATENCY BREAKTHROUGH</p>
              <h2>SUB-50MS WARM CLI SEMANTIC SEARCH</h2>
            </div>
            <div className="signal-grid">
              {fastSearchFeatures.map((feat) => (
                <article key={feat.tag} className="signal-card">
                  <span className="signal-card__tag">{feat.tag}</span>
                  <p className="signal-card__title">{feat.title}</p>
                  <p className="signal-card__body">{feat.body}</p>
                  <span className="signal-card__coord">{feat.coord}</span>
                </article>
              ))}
            </div>
          </div>
          <div className="slide-anchor">
            <span>manifest stamp / native wordpiece tokenizer / 50.8mb binary / pinned sha-256</span>
            <span>instant search across large codebases</span>
          </div>
        </section>

        <section
          id="slide-importbinding"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">GRAPH FIDELITY</p>
              <h2>IMPORTS BIND TO DECLARED TARGET NAMES</h2>
            </div>
            <div className="pipeline-row">
              {importBindingPipeline.map((step) => (
                <article key={step.tag} className="pipeline-card">
                  <span className="pipeline-card__tag">Step {step.tag}</span>
                  <p className="pipeline-card__title">{step.title}</p>
                  <p className="pipeline-card__body">{step.body}</p>
                  <span className="pipeline-card__coord">{step.meta}</span>
                </article>
              ))}
            </div>
          </div>
          <div className="slide-anchor">
            <span>aliased imports / barrel re-exports / declared symbol lookup / exact binding</span>
            <span>unbroken call graphs through modern module patterns</span>
          </div>
        </section>

        <section
          id="slide-tsbaseurl"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">WORKSPACE RESOLUTION</p>
              <h2>TSCONFIG baseUrl & RECURSIVE EXTENDS</h2>
            </div>
            <div className="signal-grid">
              {tsBaseUrlSignals.map((item) => (
                <article key={item.tag} className="signal-card">
                  <span className="signal-card__tag">{item.tag}</span>
                  <p className="signal-card__title">{item.title}</p>
                  <p className="signal-card__body">{item.body}</p>
                  <span className="signal-card__coord">{item.coord}</span>
                </article>
              ))}
            </div>
          </div>
          <div className="slide-anchor">
            <span>tsconfig baseUrl / extends chains / true external node_modules / python files</span>
            <span>standard-compliant dependency navigation</span>
          </div>
        </section>

        <section
          id="slide-cachesync"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">STATE INTEGRITY</p>
              <h2>INCREMENTAL UPDATES MATCH COLD BUILDS</h2>
            </div>
            <div className="signal-grid">
              {cacheSyncSignals.map((item) => (
                <article key={item.tag} className="signal-card">
                  <span className="signal-card__tag">{item.tag}</span>
                  <p className="signal-card__title">{item.title}</p>
                  <p className="signal-card__body">{item.body}</p>
                  <span className="signal-card__coord">{item.coord}</span>
                </article>
              ))}
            </div>
          </div>
          <div className="slide-anchor">
            <span>cache schema v12 / manifest fingerprinting / typed constructions / version stamps</span>
            <span>rock-solid long-running MCP graph cache</span>
          </div>
        </section>

        <section
          id="slide-demo"
          ref={(element) => {
            sectionRefs.current[5] = element
          }}
          data-slide="5"
          className={`slide ${current === 5 ? 'is-active' : ''}`}
        >
          <div className="slide-frame slide-frame--demo">
            <div className="demo-column">
              <div className="section-heading">
                <p className="eyebrow">LIVE INTERACTION</p>
                <h2>ALIASED IMPORT & BARREL CALLERS</h2>
              </div>
              <div className="terminal-shell">
                <div className="terminal-shell__meta">
                  <span>TERMINAL EMULATOR</span>
                  <span>sb callers real</span>
                </div>
                <TerminalDemo
                  active={current === 5}
                  runId={demoRunId}
                  script={importScript}
                  meta={{
                    title: 'ast-bro callers',
                    subtitle: 'Import binding through aliases and barrels',
                  }}
                />
              </div>
            </div>
            <div className="demo-column">
              <div className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>RELEASE 4.7.2 CAPABILITIES</span>
                  <span>docs / warm search & import binding</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>interactive terminal / aliased callers / markdown preview</span>
            <span>ast-bro v4.7.2 in action</span>
          </div>
        </section>

        <section
          id="slide-system"
          ref={(element) => {
            sectionRefs.current[6] = element
          }}
          data-slide="6"
          className={`slide ${current === 6 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">SYSTEM ARCHITECTURE</p>
              <h2>THE DEFINITIVE AST-BRO ENGINE</h2>
            </div>
            <div className="proof-grid">
              {proofCards.map((card) => (
                <article key={card.title} className="proof-card">
                  <p className="proof-card__title">{card.title}</p>
                  <p className="proof-card__body">{card.body}</p>
                  <span className="proof-card__meta">{card.meta}</span>
                </article>
              ))}
            </div>
            <div className="summary-strip">
              <span>warm search 33ms</span>
              <span>import binding</span>
              <span>tsconfig baseUrl</span>
              <span>cache schema v12</span>
              <span>v4.7.2 latest</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>native wordpiece / declared import binding / baseUrl / cache schema v12</span>
            <span>ast-bro v4.7.2 architectural guarantees</span>
          </div>
        </section>

        <section
          id="slide-ask"
          ref={(element) => {
            sectionRefs.current[7] = element
          }}
          data-slide="7"
          className={`slide ${current === 7 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">THE ASK</p>
              <h2>UPGRADE TO v4.7.2 TODAY.</h2>
            </div>
            <div className="roadmap-grid">
              {roadmap.map((item) => (
                <article key={item.phase} className="roadmap-card">
                  <span className="roadmap-card__phase">{item.phase}</span>
                  <p className="roadmap-card__title">{item.title}</p>
                  <p className="roadmap-card__body">{item.body}</p>
                </article>
              ))}
            </div>
            <div className="closing-panel">
              <p className="closing-panel__quote">
                Never re-hash a verified model. Follow every alias to its real definition. Keep incremental caches perfectly faithful.
              </p>
              <p className="closing-panel__meta">
                Install: npm i -g @ast-bro/cli / brew install aeroxy/tap/ast-bro / uv tool install ast-bro /{' '}
                <a className="chrome-coords--link" href="#v4.6.0">
                  v4.6.0
                </a>
                {' · '}
                <a className="chrome-coords--link" href="#v4.0.0">
                  v4.0.0
                </a>
                {' · '}
                <a className="chrome-coords--link" href="#v3.0.0">
                  v3.0.0
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.7.2 / warm search · import binding · tsconfig baseUrl · cache v12</span>
          </div>
        </section>
      </main>

      <footer className="deck-chrome deck-chrome--bottom">
        <div className="slide-dots" aria-label="Slide navigation">
          {slideLabels.map((label, index) => (
            <button
              key={label}
              type="button"
              className={index === current ? 'is-active' : ''}
              onClick={() => goToSlide(index)}
              aria-label={`Go to ${label}`}
            />
          ))}
        </div>

        <div className="nav-hint">
          <span>1-8 jump</span>
          <span>arrows move</span>
          <span>{current + 1} / {slideLabels.length}</span>
        </div>

        <div className="step-controls">
          <button type="button" onClick={() => goToSlide(current - 1)}>
            Prev
          </button>
          <button type="button" onClick={() => goToSlide(current + 1)}>
            Next
          </button>
        </div>
      </footer>
    </div>
  )
}

export default DeckV470
