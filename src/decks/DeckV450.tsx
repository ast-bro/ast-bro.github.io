import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const scopeFeatures = [
  {
    tag: 'constant',
    title: 'Constant-Scoped Method Calls',
    body: 'Ruby calls on a CamelCase constant (e.g. File.join, Shop::Pricing.price) skip blind global name matching and resolve strictly within the named lexical or absolute scope.',
    coord: 'src/calls/resolve.rs resolve_ruby_scoped',
  },
  {
    tag: 'accuracy',
    title: '1,744 Calls Promoted to Exact',
    body: 'Audited across 10,524 calls in Lobsters, Jekyll, Mastodon, and Ruby 2.6 stdlib: 1,744 previously unresolved calls resolved as Exact, and 381 false name-matches were purged.',
    coord: 'tests/ruby_callgraph_audit.rs',
  },
  {
    tag: 'absolute',
    title: 'Root Scope Resolution (::Foo)',
    body: 'Calls prefixed with :: (e.g. ::Pricing.calc) anchor directly at the top-level namespace, ignoring identically named classes in the caller enclosing module.',
    coord: 'src/adapters/ruby.rs extract_scope',
  },
  {
    tag: 'lexical',
    title: 'Outward Scope Walking',
    body: 'Unanchored constants search from the caller lexical scope outward toward the root, mirroring Ruby actual constant resolution algorithm.',
    coord: 'src/calls/scope_walker.rs',
  },
]

const externalPipeline = [
  {
    step: '1',
    title: 'Inspect Target Constant',
    body: 'When a Ruby call targets a constant (e.g. JSON.generate or Time.now), the resolver checks if the constant is declared within the project source files.',
    meta: 'src/calls/resolve.rs check_project_scope',
  },
  {
    step: '2',
    title: 'Identify Undeclared Scopes',
    body: 'Standard library modules (File, Time, SecureRandom) and third-party gem constants that have no definition in the repository are segregated.',
    meta: 'src/calls/resolve.rs filter_undeclared',
  },
  {
    step: '3',
    title: 'Emit Real [external] Row',
    body: 'Rather than emitting confusing unresolved stubs, ast-bro outputs explicit external identifiers: "[external] File.join" or "[external] JSON.parse".',
    meta: 'src/calls/render.rs format_external_call',
  },
  {
    step: '4',
    title: 'Filter via --hide-external',
    body: 'Passing --hide-external cleanses CLI output and MCP responses, keeping agent attention focused exclusively on repository-owned code.',
    meta: 'src/calls/cli.rs',
  },
  {
    step: '5',
    title: 'Zero False Positive Linkages',
    body: 'A project helper method named join or parse is never falsely linked as a callee of File.join or JSON.parse.',
    meta: 'src/calls/graph.rs',
  },
]

const schemaSignals = [
  {
    tag: 'json',
    title: 'receiver_scope in map --json',
    body: 'Call sites in map --json output now carry a receiver_scope property set to either lexical or absolute, exposing constant scoping to agent tools.',
    coord: 'ast-bro.map.v1 receiver_scope',
  },
  {
    tag: 'target',
    title: 'Explicit Scope Receivers',
    body: 'Symbol tables store the full canonical scope path (e.g. Shop::Pricing::Service) for every declared Ruby class and module.',
    coord: 'src/core.rs SymbolTable',
  },
  {
    tag: 'parity',
    title: 'Cross-Language Consistency',
    body: 'Brings Ruby constant scoping to parity with C++ namespace lookups and Java/C# static member resolution.',
    coord: 'src/calls/resolve.rs',
  },
  {
    tag: 'rebuild',
    title: 'Automatic Cache Rebuild on Upgrade',
    body: 'The call-graph cache schema is stamped with an explicit version ID. Upgrading to v4.5.0 triggers an automatic one-time rebuild on the first invocation.',
    coord: 'src/graph_cache/shared.rs',
  },
]

const rubyScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb callers price\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: "\x1b[38;5;250m# 2 caller(s) for 'Shop::Pricing.price' (showing 2):\x1b[0m\r\n",
  },
  {
    delay: 140,
    text: '  def checkout  app/controllers/checkout_controller.rb:18  \x1b[38;5;110m(Exact)\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  def invoice   app/services/billing_service.rb:42         \x1b[38;5;110m(Exact)\x1b[0m\r\n',
  },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: "\x1b[38;5;250m# filtered 5 external constant calls: [external] File.join, Time.now\x1b[0m\r\n",
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 260,
    text: '\x1b[38;5;179m# resolved via constant scope: Shop::Pricing (0 ambiguous name collisions)\x1b[0m\r\n',
  },
]

const markdownPreview = `## Ruby Constant Scope Resolution

v4.5.0 drastically improves Ruby call graph precision by evaluating calls on
constants (like \`File.join\` or \`Shop::Pricing.price\`) against their real scopes.

- Resolves constant-scoped calls directly, eliminating fuzzy global matching
- 1,744 calls promoted from unresolved to \`Exact\` across Mastodon & Jekyll
- 381 false name-based links eliminated
- Real \`[external]\` rows for non-project scopes (e.g. \`[external] File.join\`)
- \`map --json\` gains \`receiver_scope\` ("lexical" vs "absolute")
- Automatic one-time graph cache rebuild on upgrade

\`\`\`bash
# Trace callers of a scoped Ruby method
sb callers Shop::Pricing.price

# Hide standard library and gem callees
sb callees process_order --hide-external
\`\`\`
`

export function DeckV450() {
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
              <div className="brand-subtitle">v4.5.0 Archive</div>
            </div>
          </a>

          <nav className="site-nav" aria-label="Main navigation">
            <a href="#features" className="site-nav__link">
              Constant Scopes
            </a>
            <a href="#pipeline" className="site-nav__link">
              External Calls
            </a>
            <a href="#demo" className="site-nav__link">
              Live Demo
            </a>
            <a href="#architecture" className="site-nav__link">
              Schema
            </a>
            <a href="#install" className="site-nav__link">
              Install
            </a>
          </nav>

          <div className="header-actions">
            <VersionPicker currentVersion="v4.5.0" />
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
                <h1>Ruby constant scopes and external call tracking</h1>
                <p className="lede">
                  Resolves Ruby constants to exact lexical scopes without global name collisions.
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
                    <span className="metric-value">1,744</span>
                    <span className="metric-label">calls promoted to Exact</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">[external]</span>
                    <span className="metric-label">stdlib and gem tracking</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">0</span>
                    <span className="metric-label">false positive linkages</span>
                  </article>
                </div>
              </div>

              <div className="hero-map" aria-label="ast-bro Ruby cartography visual">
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
                <div className="map-chip map-chip--a">Lexical scope walk</div>
                <div className="map-chip map-chip--b">[external] stdlib</div>
                <div className="map-chip map-chip--c">Exact call match</div>
                <div className="legend-box">
                  <span className="legend-box__label">v4.5.0 Scope Resolver</span>
                  <p>True Ruby constant scoping and external method classification</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Scope Features */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Lexical constant scoping and audited resolution</h2>
              <p className="lead">
                Skip blind global name searches: bind directly to the declaring module or class.
              </p>
            </div>
            <div className="signal-grid">
              {scopeFeatures.map((feat) => (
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

        {/* Section 2: External Call Pipeline */}
        <section id="pipeline" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Standard library and third-party gem segregation</h2>
              <p className="lead">
                Differentiate project-internal functions from external stdlib invocations.
              </p>
            </div>
            <div className="pipeline-grid">
              {externalPipeline.map((item) => (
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
              <h2>Constant-scoped callers in live terminal</h2>
              <p className="lead">
                Trace callers with exact module precision and filter external standard library calls.
              </p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Terminal emulator</span>
                    <span>sb callers price</span>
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
                  script={rubyScript}
                  meta={{
                    title: 'ast-bro callers',
                    subtitle: 'Ruby constant scope resolution',
                  }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release 4.5.0 capabilities</span>
                    <span>docs: ruby scopes and external calls</span>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Architecture & Schema */}
        <section id="architecture" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Schema metadata and automatic cache upgrade</h2>
              <p className="lead">
                Cross-language receiver scope parity and automatic atomic cache updates.
              </p>
            </div>
            <div className="proof-grid">
              {schemaSignals.map((item) => (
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
              <span>ruby constant scopes</span>
              <span>[external] calls</span>
              <span>receiver_scope</span>
              <span>atomic cache</span>
              <span>v4.5.0</span>
            </div>
          </div>
        </section>

        {/* Section 5: Install & Upgrade */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Install ast-bro v4.5.0</h2>
              <p className="lead">
                Install through your preferred package manager or upgrade to latest.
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
                Ruby constant scopes resolved to exact declarations. Zero false positive linkages.
              </p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">Release versions:</span>
                <div className="closing-panel__links">
                  <a className="chrome-coords--link" href="#">
                    v4.8.0 (latest)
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

export default DeckV450
