import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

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
    body: 'The 64MB embedding model is verified once on first load and remembered via manifest stamps (size and mtime), completely eliminating repetitive hashing passes.',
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
    step: '1',
    title: 'Preserve Declared Module Name',
    body: 'Import statements track the declared source symbol: use a::real as alias, import { real as alias }, and Python from a import real as alias record "real".',
    meta: 'src/calls/resolve.rs ImportBinding::imported',
  },
  {
    step: '2',
    title: 'Direct Module Declaration Check',
    body: 'When the imported module file directly declares that name as a function or type, the call is immediately bound as Exact.',
    meta: 'src/calls/resolve.rs bind_declared_symbol',
  },
  {
    step: '3',
    title: 'Follow Re-exports & Barrels',
    body: 'If the target file does not declare the symbol (a barrel re-export like export { real } from "./a"), the lookup traverses through the export chain.',
    meta: 'src/surface/barrel.rs',
  },
  {
    step: '4',
    title: 'sb callers Resolves Aliased Calls',
    body: 'Running sb callers real finds every call site across the repo, even when callers imported the function under an alias or through a barrel re-export.',
    meta: 'src/calls/cli.rs run_callers',
  },
  {
    step: '5',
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
    tag: 'sync',
    title: 'Incremental Cache Parity (Schema v12)',
    body: 'Incremental graph cache updates yield the exact same edges as a cold rebuild, eliminating edge demotion to Ambiguous on file additions.',
    coord: 'src/graph_cache/delta.rs',
  },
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

export function DeckV470() {
  const [demoRunId, setDemoRunId] = useState(0)

  return (
    <div className="landing-shell">
      <header className="site-header">
        <div className="container site-header__inner">
          <a href="#" className="brand-lockup">
            <img
              className="brand-mark"
              src="/sb-192.png"
              alt="ast-bro logo"
              width="40"
              height="40"
            />
            <div>
              <div className="brand-name">ast-bro</div>
              <div className="brand-subtitle">Technical Cartography</div>
            </div>
          </a>

          <nav className="site-nav" aria-label="Main navigation">
            <a href="#features" className="site-nav__link">
              Features
            </a>
            <a href="#pipeline" className="site-nav__link">
              Import Binding
            </a>
            <a href="#demo" className="site-nav__link">
              Live Demo
            </a>
            <a href="#architecture" className="site-nav__link">
              Architecture
            </a>
            <a href="#install" className="site-nav__link">
              Install
            </a>
          </nav>

          <div className="header-actions">
            <VersionPicker currentVersion="v4.7.2" />
            <a
              className="btn btn--secondary btn--sm"
              href="https://github.com/aeroxy/ast-bro"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      <main className="landing-content">
        {/* Hero Section */}
        <section className="section section--hero">
          <div className="container">
            <div className="hero-grid">
              <div className="hero-copy">
                <h1>Warm CLI search with exact import binding</h1>
                <p className="lede">
                  Warm search drops to 33ms; imported calls bind directly to declared symbols.
                </p>
                <div className="hero-actions">
                  <a className="btn btn--primary" href="#install">
                    Install ast-bro
                  </a>
                  <a className="btn btn--secondary" href="#demo">
                    Explore live demo
                  </a>
                </div>
                <div className="metric-row">
                  <article className="metric-card">
                    <span className="metric-value">3.5x-4.6x</span>
                    <span className="metric-label">faster warm CLI search</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">Import Binding</span>
                    <span className="metric-label">aliases, re-exports and barrels</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">Cache Parity</span>
                    <span className="metric-label">incremental matches cold rebuild</span>
                  </article>
                </div>
              </div>

              <div className="hero-map" aria-label="ast-bro call cartography visual">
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
                <div className="map-chip map-chip--a">Exact call edge</div>
                <div className="map-chip map-chip--b">Resolved barrel</div>
                <div className="map-chip map-chip--c">33ms search cache</div>
                <div className="legend-box">
                  <span className="legend-box__label">v4.7.2 Cartography Engine</span>
                  <p>Manifest-cached search model and import-aware call graph resolver</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Features & Fast Search */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Sub-50ms warm CLI semantic search</h2>
              <p className="lead">
                Manifest stamps verify model weights without repeated hashing overhead.
              </p>
            </div>
            <div className="signal-grid">
              {fastSearchFeatures.map((feat) => (
                <article key={feat.tag} className="signal-card">
                  <h3 className="signal-card__title">{feat.title}</h3>
                  <p className="signal-card__body">{feat.body}</p>
                  <div className="signal-card__footer">
                    <span className="signal-card__tag">{feat.tag}</span>
                    <span className="signal-card__coord">{feat.coord}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Import Binding Pipeline */}
        <section id="pipeline" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Imports bind to declared target names</h2>
              <p className="lead">
                Five-phase resolver follows alias chains and barrel exports to the source file.
              </p>
            </div>
            <div className="pipeline-grid">
              {importBindingPipeline.map((item) => (
                <article key={item.step} className="pipeline-card">
                  <h3 className="pipeline-card__title">{item.title}</h3>
                  <p className="pipeline-card__body">{item.body}</p>
                  <div className="pipeline-card__footer">
                    <span className="pipeline-card__tag">Phase {item.step}</span>
                    <span className="pipeline-card__coord">{item.meta}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: Live Terminal Demo */}
        <section id="demo" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Aliased import and barrel callers in live terminal</h2>
              <p className="lead">
                Query sb callers and inspect exact bindings resolved through modern re-exports.
              </p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Terminal emulator</span>
                    <span>sb callers real</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setDemoRunId((id) => id + 1)}
                  >
                    Replay
                  </button>
                </div>
                <TerminalDemo
                  key={demoRunId}
                  active
                  runId={demoRunId}
                  script={importScript}
                  meta={{
                    title: 'ast-bro callers',
                    subtitle: 'Import binding through aliases and barrels',
                  }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release 4.7.2 capabilities</span>
                    <span>docs: warm search and import binding</span>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Architecture & Workspace Resolution */}
        <section id="architecture" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Definitive ast-bro engine architecture</h2>
              <p className="lead">
                Standard-compliant tsconfig extends chains and incremental graph cache parity.
              </p>
            </div>
            <div className="proof-grid">
              {tsBaseUrlSignals.map((item) => (
                <article key={item.tag} className="proof-card">
                  <h3 className="proof-card__title">{item.title}</h3>
                  <p className="proof-card__body">{item.body}</p>
                  <div className="signal-card__footer">
                    <span className="signal-card__tag">{item.tag}</span>
                    <span className="proof-card__meta">{item.coord}</span>
                  </div>
                </article>
              ))}
            </div>
            <div className="summary-strip">
              <span>warm search 33ms</span>
              <span>import binding</span>
              <span>tsconfig baseUrl</span>
              <span>cache schema v12</span>
              <span>15 languages supported</span>
            </div>
          </div>
        </section>

        {/* Section 5: Install & Upgrade */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Upgrade to v4.7.2 today</h2>
              <p className="lead">
                Install through your preferred package manager and accelerate your coding agent.
              </p>
            </div>
            <div className="install-grid">
              <article className="install-card">
                <span className="install-card__label">npm</span>
                <code>npm i -g @ast-bro/cli</code>
              </article>
              <article className="install-card">
                <span className="install-card__label">Homebrew</span>
                <code>brew install aeroxy/tap/ast-bro</code>
              </article>
              <article className="install-card">
                <span className="install-card__label">uv</span>
                <code>uv tool install ast-bro</code>
              </article>
            </div>

            <div className="closing-panel">
              <p className="closing-panel__quote">
                Never re-hash a verified model. Follow every alias to its real definition. Keep incremental caches perfectly faithful.
              </p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">Archived releases:</span>
                <div className="closing-panel__links">
                  <a className="chrome-coords--link" href="#v4.6.0">
                    v4.6.0
                  </a>
                  <a className="chrome-coords--link" href="#v4.5.0">
                    v4.5.0
                  </a>
                  <a className="chrome-coords--link" href="#v4.4.0">
                    v4.4.0
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div className="footer-colophon">
            <div className="brand-name">ast-bro</div>
            <p className="footer-colophon__text">
              Fast AST-based code-navigation toolkit for LLM coding agents and developers.
            </p>
          </div>
          <div className="footer-links">
            <a
              href="https://github.com/aeroxy/ast-bro"
              target="_blank"
              rel="noreferrer"
              className="footer-link"
            >
              GitHub Repository
            </a>
            <a
              href="https://crates.io/crates/ast-bro"
              target="_blank"
              rel="noreferrer"
              className="footer-link"
            >
              Crates.io
            </a>
            <a
              href="https://www.npmjs.com/package/@ast-bro/cli"
              target="_blank"
              rel="noreferrer"
              className="footer-link"
            >
              npm package
            </a>
            <a
              href="https://pypi.org/project/ast-bro/"
              target="_blank"
              rel="noreferrer"
              className="footer-link"
            >
              PyPI package
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default DeckV470
