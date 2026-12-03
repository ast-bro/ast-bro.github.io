import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const deadlineFeatures = [
  {
    tag: 'timeout',
    title: 'Deterministic Parse Deadlines',
    body: 'Every single file parse is bounded: 3 seconds baseline plus 10 seconds per MiB of source. Pathological files are skipped with a clear note, and the rest of the answer returns intact.',
    coord: 'src/core.rs parse_with_deadline',
  },
  {
    tag: 'stack',
    title: 'Explicit Stack Traversal',
    body: 'Call-site and declaration walks execute on a heap-allocated stack rather than deep recursion, preventing process aborts on generated JSX or pathological Markdown.',
    coord: 'src/calls/extract.rs explicit_stack',
  },
  {
    tag: 'fifos',
    title: 'Non-Blocking Device Rejection',
    body: 'Files open in non-blocking mode. Named FIFOs, UNIX sockets, and character devices are rejected immediately with exit 2 rather than hanging the process.',
    coord: 'src/file_filter.rs open_regular_file',
  },
  {
    tag: 'clamp',
    title: 'Receiver String Truncation',
    body: 'Chained call receivers are capped at 256 bytes in the graph index, preventing a 35KB test fixture from generating 168MB of disk cache bloat.',
    coord: 'src/calls/record.rs clamp_receiver',
  },
]

const safetyPipeline = [
  {
    step: '1',
    title: 'Non-Blocking Open & Validation',
    body: 'Opens paths non-blocking to reject FIFOs, character devices, and unreadable sockets before beginning AST traversal.',
    meta: 'src/file_filter.rs',
  },
  {
    step: '2',
    title: 'Deadline-Bounded AST Parsing',
    body: 'Runs tree-sitter grammars under a 3s + 10s/MiB deadline. Timed-out files are omitted with an explicit path note.',
    meta: 'src/core.rs',
  },
  {
    step: '3',
    title: 'Explicit-Stack Traversal',
    body: 'Descends through expressions using a heap stack, safely navigating nested arrays, closures, and complex JSX.',
    meta: 'src/calls/extract.rs',
  },
  {
    step: '4',
    title: 'Receiver Capping & Literal Extraction',
    body: 'Clamps receiver chains at 256 bytes while extracting Go composite literals (T{}, &T{}) as typed constructions.',
    meta: 'src/adapters/go.rs',
  },
  {
    step: '5',
    title: 'Multi-Process Safe Atomic Cache Save',
    body: 'Atomically persists graph.bin after verifying the disk version has not changed, respecting caches from newer releases.',
    meta: 'src/graph_cache/shared.rs',
  },
]

const hardeningSignals = [
  {
    tag: 'go-literals',
    title: 'Go Composite Literals as Constructions',
    body: 'Go struct initializations (T{}, &pkg.T{}, and []T{{...}}) are tracked as constructions in sb callers <Type>.',
    coord: 'src/adapters/go.rs extract_constructions',
  },
  {
    tag: 'surface-cycles',
    title: 'export * Mesh & Cycle Termination',
    body: 'sb surface visits each file at most once per depth level, eliminating infinite recursion on re-export meshes.',
    coord: 'src/surface/barrel.rs',
  },
  {
    tag: 'multi-process',
    title: 'Multi-Process graph.bin Protection',
    body: 'A running session reloads an externally updated cache and leaves a newer version\'s cache untouched.',
    coord: 'src/graph_cache/shared.rs',
  },
  {
    tag: 'parens',
    title: 'Parenthesized Receiver Resolution',
    body: 'Resolves parenthesized receivers such as ( utils ).run() and method calls invoking properties of imported modules.',
    coord: 'src/calls/resolve.rs unwrap_parens',
  },
]

const goLiteralsScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb callers User\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: "\x1b[38;5;250m# 3 construction(s) and caller(s) for 'models.User':\x1b[0m\r\n",
  },
  {
    delay: 140,
    text: '  fn NewUser       pkg/models/user.go:32  \x1b[38;5;110m(construction: &User{})\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  fn SeedDatabase  cmd/seed/main.go:48    \x1b[38;5;110m(construction: User{Name: "admin"})\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  fn GetUsers      pkg/store/db.go:104    \x1b[38;5;110m(type reference: []User)\x1b[0m\r\n',
  },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;179m# ast-bro.callers.v1 / 2 composite literals + 1 type reference captured\x1b[0m\r\n',
  },
  {
    delay: 180,
    text: '\x1b[38;5;250m# parse bounds active: 0 timeouts / memory footprint: 1.8MB\x1b[0m\r\n',
  },
]

const markdownPreview = `## Bounded Execution & Hardened Core: v4.9.0

ast-bro v4.9.0 introduces strict resource limits across all operations,
guaranteeing that pathological files can never hang or crash the CLI or MCP server.

- Parse deadlines: 3s + 10s per MiB of source; timed-out files skip cleanly
- Explicit stack traversal: eliminates stack overflow aborts on deep nesting
- Non-blocking file opens: FIFOs, sockets, and character devices refused immediately
- Multi-process safe \`graph.bin\` atomic cache persistence
- Receiver truncation at 256 bytes prevents megabyte cache bloat
- Go composite literals (\`T{}\`, \`&pkg.T{}\`) mapped as constructions in \`callers <Type>\`

\`\`\`bash
# Find all literal constructions of a Go struct
sb callers User

# Run AST mapping on generated or pathological code safely
sb map generated/ --max-members 20
\`\`\`
`

export function DeckV490() {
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
              <div className="brand-subtitle">v4.9.0 Archive</div>
            </div>
          </a>

          <nav className="site-nav" aria-label="Main navigation">
            <a href="#deadlines" className="site-nav__link">
              Deadlines
            </a>
            <a href="#pipeline" className="site-nav__link">
              Pipeline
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
            <VersionPicker currentVersion="v4.9.0" />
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
                <h1>Bounded execution and parse deadlines</h1>
                <p className="lede">
                  Zero hangs, zero stack overflows, and zero cache bloat across untrusted and pathological source code.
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
                    <span className="metric-value">3s+10s</span>
                    <span className="metric-label">deadline per MiB source</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">256B</span>
                    <span className="metric-label">receiver clamping cap</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">0 aborts</span>
                    <span className="metric-label">explicit heap stack</span>
                  </article>
                </div>
              </div>

              <div className="hero-map" aria-label="ast-bro bounded execution visual">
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
                <div className="map-chip map-chip--a">Parse deadlines</div>
                <div className="map-chip map-chip--b">Explicit stack</div>
                <div className="map-chip map-chip--c">Go literals</div>
                <div className="legend-box">
                  <span className="legend-box__label">v4.9.0 Hardened Core</span>
                  <p>Parse deadline enforcement and explicit stack traversal</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Deadlines */}
        <section id="deadlines" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Deterministic resource limits and graceful degradation</h2>
              <p className="lead">
                Never hang on malformed buffers, named FIFOs, or recursion blowups.
              </p>
            </div>
            <div className="signal-grid">
              {deadlineFeatures.map((feat) => (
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

        {/* Section 2: Pipeline */}
        <section id="pipeline" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Bounded ingestion and traversal pipeline</h2>
              <p className="lead">
                Every file traverses verified resource gates before contributing to graph answers.
              </p>
            </div>
            <div className="pipeline-grid">
              {safetyPipeline.map((item) => (
                <article key={item.step} className="pipeline-card">
                  <h3 className="pipeline-card__title">{item.title}</h3>
                  <p className="pipeline-card__body">{item.body}</p>
                  <div className="pipeline-card__footer">
                    <span className="pipeline-card__tag">Stage {item.step}</span>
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
              <h2>Go composite literals in callers</h2>
              <p className="lead">
                Track struct initializations as first-class constructions without parse hangs.
              </p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Terminal emulator</span>
                    <span>sb callers User</span>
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
                  script={goLiteralsScript}
                  meta={{
                    title: 'ast-bro callers',
                    subtitle: 'Go composite literal constructions',
                  }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release 4.9.0 capabilities</span>
                    <span>docs: bounded execution & hardening</span>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Architecture */}
        <section id="architecture" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Hardened persistence and literal tracking</h2>
              <p className="lead">
                Multi-process safe cache operations and comprehensive Go construction extraction.
              </p>
            </div>
            <div className="proof-grid">
              {hardeningSignals.map((item) => (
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
              <span>parse deadlines</span>
              <span>explicit stack</span>
              <span>receiver clamping</span>
              <span>go composite literals</span>
              <span>atomic cache</span>
            </div>
          </div>
        </section>

        {/* Section 5: Install & Upgrade */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Upgrade to v4.9.0</h2>
              <p className="lead">
                Run ast-bro with confidence on large, untrusted, or generated codebases.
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
                Bound every parse. Avoid the recursion stack. Never hang on invalid inputs or bloat disk caches.
              </p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">Release versions:</span>
                <div className="closing-panel__links">
                  <a className="chrome-coords--link" href="#">
                    v4.10.0 (latest)
                  </a>
                  <a className="chrome-coords--link" href="#v4.8.0">
                    v4.8.0
                  </a>
                  <a className="chrome-coords--link" href="#v4.7.2">
                    v4.7.2
                  </a>
                  <a className="chrome-coords--link" href="#v4.6.0">
                    v4.6.0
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

export default DeckV490
