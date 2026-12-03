import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const scopingFeatures = [
  {
    tag: 'cpp-linkage',
    title: 'C++ Internal Linkage',
    body: 'In C++ translation units (.cpp, .cc, .cu), static free functions and unnamed namespaces accept callers only from their own file. Prototypes inherit linkage; external files are strictly barred.',
    coord: 'src/calls/resolve.rs check_cpp_linkage',
  },
  {
    tag: 'go-pkg',
    title: 'Go Package Scoping',
    body: 'Go calls without a receiver search strictly in their own package directory and dot-imports. They never search foreign packages or methods, and builtins (min, copy) stay unresolved.',
    coord: 'src/calls/resolve.rs check_go_package',
  },
  {
    tag: 'python-roots',
    title: 'Python Import Roots & Builtins',
    body: 'Absolute imports match strictly from import roots; relative bindings (from . import helper as h) resolve Exact; builtins like open() never collide with project functions.',
    coord: 'src/deps/resolver/python.rs',
  },
  {
    tag: 'test-segregation',
    title: 'Test Helper Isolation',
    body: 'Production calls no longer bind by name to functions defined only in test files. Tests still access their helpers without leaking test definitions into production call graphs.',
    coord: 'src/calls/resolve.rs filter_test_candidates',
  },
]

const multiDefPipeline = [
  {
    step: '1',
    title: 'Shared Name Detection',
    body: 'When multiple symbols share the same terminal identifier across modules, ast-bro identifies each distinct declaration.',
    meta: 'src/calls/cli.rs resolve_multidef',
  },
  {
    step: '2',
    title: 'Partitioned Section Reporting',
    body: 'sb callers and sb callees print dedicated, clearly partitioned sections for each matching definition instead of blending them.',
    meta: 'src/calls/render.rs render_multidef_sections',
  },
  {
    step: '3',
    title: 'context --kind callable|type',
    body: 'When a function and a type share a name, context --kind callable or --kind type disambiguates the target directly.',
    meta: 'src/context.rs ContextKind',
  },
  {
    step: '4',
    title: 'No Receiver, No Method',
    body: 'In Python, TS/JS, and Rust, a call without an explicit receiver (self, this, Self::) never resolves to a method.',
    meta: 'src/calls/resolve.rs filter_bare_methods',
  },
  {
    step: '5',
    title: 'Worktree De-duplication',
    body: 'Linked git worktrees are recognized by their common gitdir pointer, ensuring code in worktrees is never indexed or counted twice.',
    meta: 'src/file_filter.rs deduplicate_worktrees',
  },
]

const outlineSignals = [
  {
    tag: 'cpp-bases',
    title: 'C++ Bases & Conditionals',
    body: 'C++ outlines capture base classes, preprocessor conditionals (#ifdef / #endif blocks), member shapes, and export macro annotations.',
    coord: 'src/adapters/cpp.rs',
  },
  {
    tag: 'kotlin-props',
    title: 'Kotlin Properties & Enums',
    body: 'Kotlin extraction captures top-level properties, constructor val/var parameters, enum entries, and type aliases with full signatures.',
    coord: 'src/adapters/kotlin.rs',
  },
  {
    tag: 'macro-args',
    title: 'Calls Inside Rust Macros',
    body: 'Calls nested inside arguments of standard Rust macros (format!, vec!, println!) and closure bodies are extracted into the call graph.',
    coord: 'src/adapters/rust.rs extract_macro_calls',
  },
  {
    tag: 'bounded-search',
    title: 'Bounded Search Excerpts',
    body: 'sb search delivers focused, bounded code excerpts around matched declarations rather than dumping multi-megabyte source chunks.',
    coord: 'src/search/format.rs clamp_excerpt',
  },
]

const scopedScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb callers open\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: "\x1b[38;5;250m# callers for 'src/index.py::open' (1):\x1b[0m\r\n",
  },
  {
    delay: 140,
    text: '  fn init_index  src/index.py:42  \x1b[38;5;110m(Exact via: self-module open)\x1b[0m\r\n',
  },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: "\x1b[38;5;250m# isolated 14 callers to Python builtin open() across 6 files\x1b[0m\r\n",
  },
  {
    delay: 140,
    text: '  [unresolved builtin] open(...) in src/config.py, src/storage.py, ...\r\n',
  },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;179m# 0 false links to builtin open(); C++ internal static linkage enforced\x1b[0m\r\n',
  },
  {
    delay: 180,
    text: '\x1b[38;5;250m# ast-bro.callers.v1 / clean language-scoped resolution\x1b[0m\r\n',
  },
]

const markdownPreview = `## Language-Scoped Precision: v4.10.0

ast-bro v4.10.0 closes 54 issues across 57 PRs, enforcing strict language
scoping boundaries and eliminating ambiguous call-graph false positives.

- C++ internal linkage: \`static\` functions & unnamed namespaces isolated to TU
- Go package scoping: bare calls never search outside their package or link methods
- Python import roots & builtins: \`open()\` never binds to project functions
- Test helpers isolated from production callers
- Multi-definition resolution: partitioned reporting for shared names
- \`sb context --kind callable|type\` picks between functions and types
- C++ bases, \`#ifdef\` blocks, and Kotlin constructor \`val\` properties in \`map\`
- Bounded search excerpts, concurrent build locking & auto-repair

\`\`\`bash
# Trace callers with strict language scoping
sb callers open

# Extract token-budgeted context specifying callable vs type
sb context Service --kind callable --budget 4000
\`\`\`
`

export function DeckV4100() {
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
            <a href="#scoping" className="site-nav__link">
              Language Scoping
            </a>
            <a href="#multidef" className="site-nav__link">
              Multi-Definition
            </a>
            <a href="#demo" className="site-nav__link">
              Live Demo
            </a>
            <a href="#outlines" className="site-nav__link">
              Outlines & Search
            </a>
            <a href="#install" className="site-nav__link">
              Install
            </a>
          </nav>

          <div className="header-actions">
            <VersionPicker currentVersion="v4.10.0" />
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
                <h1>Language-scoped precision, zero ambiguous leakage</h1>
                <p className="lede">
                  57 PRs closing 54 issues. Call resolution enforces exact language boundaries:
                  C++ internal linkage, Go package scoping, Python import roots, and test helper isolation.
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
                    <span className="metric-value">54 Issues</span>
                    <span className="metric-label">closed across 57 PRs</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">True Scope</span>
                    <span className="metric-label">C++, Go & Python isolation</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">Multi-Def</span>
                    <span className="metric-label">context --kind support</span>
                  </article>
                </div>
              </div>

              <div className="hero-map" aria-label="ast-bro language scoping visual">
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
                <div className="map-chip map-chip--a">C++ internal linkage</div>
                <div className="map-chip map-chip--b">Go package scope</div>
                <div className="map-chip map-chip--c">context --kind</div>
                <div className="legend-box">
                  <span className="legend-box__label">v4.10.0 Cartography Engine</span>
                  <p>Language-scoped call resolution and multi-definition partitioning</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Scoping Features */}
        <section id="scoping" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Precise language-level call resolution</h2>
              <p className="lead">
                C++ internal linkage, Go package boundaries, Python roots, and test helper isolation.
              </p>
            </div>
            <div className="signal-grid">
              {scopingFeatures.map((feat) => (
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

        {/* Section 2: Multi-Definition Pipeline */}
        <section id="multidef" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Multi-definition disambiguation pipeline</h2>
              <p className="lead">
                Shared symbol names partitioned cleanly; context --kind callable|type disambiguation.
              </p>
            </div>
            <div className="pipeline-grid">
              {multiDefPipeline.map((item) => (
                <article key={item.step} className="pipeline-card">
                  <h3 className="pipeline-card__title">{item.title}</h3>
                  <p className="pipeline-card__body">{item.body}</p>
                  <div className="pipeline-card__footer">
                    <span className="pipeline-card__tag">Step {item.step}</span>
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
              <h2>Language-scoped callers in live terminal</h2>
              <p className="lead">
                Builtins never bind to project functions, and internal functions stay unpolluted.
              </p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Terminal emulator</span>
                    <span>sb callers open</span>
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
                  script={scopedScript}
                  meta={{
                    title: 'ast-bro callers',
                    subtitle: 'Language-scoped resolution',
                  }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release 4.10.0 capabilities</span>
                    <span>docs: language scoping & multi-def</span>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Outlines & Search */}
        <section id="outlines" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>C++, Kotlin outlines and bounded search</h2>
              <p className="lead">
                Base classes, preprocessor blocks, Kotlin constructor vals, and bounded search excerpts.
              </p>
            </div>
            <div className="proof-grid">
              {outlineSignals.map((item) => (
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
              <span>C++ linkage</span>
              <span>Go package scope</span>
              <span>Python roots</span>
              <span>context --kind</span>
              <span>bounded excerpts</span>
              <span>v4.10.0 latest</span>
            </div>
          </div>
        </section>

        {/* Section 5: Install & Upgrade */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Upgrade to v4.10.0 today</h2>
              <p className="lead">
                Install ast-bro and experience pristine language scoping and multi-definition cartography.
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
                Respect language linkage. Keep test helpers out of production. Answer shared names without ambiguity.
              </p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">Release versions:</span>
                <div className="closing-panel__links">
                  <a className="chrome-coords--link" href="#v4.9.0">
                    v4.9.0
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

export default DeckV4100
