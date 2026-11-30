import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const elixirGraphFeatures = [
  {
    tag: 'deps',
    title: 'Full Elixir Dependency Graph',
    body: 'deps, reverse-deps, cycles, and graph now parse .ex and .exs files. Imports, aliases, and module references resolve to physical files across the project.',
    coord: 'src/deps/resolver/elixir.rs',
  },
  {
    tag: 'calls',
    title: 'Elixir Call Graph and Arity',
    body: 'callers, callees, trace, impact, and context fully support Elixir. Calls resolve by target module, import (only/except), alias, and function arity.',
    coord: 'src/calls/elixir.rs resolve_call',
  },
  {
    tag: 'cycles',
    title: 'Clean Cycle Detection',
    body: 'sb cycles tracks compile-time module dependencies while excluding runtime references by default, unless --include-refs is explicitly supplied.',
    coord: 'src/deps/cycles.rs',
  },
  {
    tag: 'trace',
    title: 'Static Call Path Tracing',
    body: 'sb trace ModuleA.start ModuleB.finish maps the shortest execution path through Elixir functions, inlining OTP handler bodies along the way.',
    coord: 'src/calls/trace.rs',
  },
]

const exUnitPipeline = [
  {
    step: '1',
    title: 'ExUnit Blocks as Declarations',
    body: 'ExUnit test, setup, setup_all, and describe macros are recognized as first-class declarations in sb map and the AST index.',
    meta: 'src/adapters/elixir.rs extract_exunit',
  },
  {
    step: '2',
    title: 'Tests Register as Callers',
    body: 'Any function invoked inside an ExUnit test block is registered with a test caller edge, creating bidirectional links between tests and code.',
    meta: 'src/calls/extract.rs link_test_callers',
  },
  {
    step: '3',
    title: 'callers --tests Filtering',
    body: 'Running sb callers Function.name --tests surfaces only the test cases exercising that function, perfect for test impact analysis.',
    meta: 'src/calls/cli.rs run_callers',
  },
  {
    step: '4',
    title: 'impact --mode tests',
    body: 'sb impact Module.action --mode tests predicts every ExUnit test file and individual test case that could break when editing that module.',
    meta: 'src/impact.rs compute_test_impact',
  },
  {
    step: '5',
    title: 'Isolated Test Scope',
    body: 'Test fixtures and test helpers do not pollute production public surface reports emitted by sb surface.',
    meta: 'src/surface/filter.rs',
  },
]

const isolationSignals = [
  {
    tag: 'families',
    title: 'Strict Language Families',
    body: 'Bare calls are locked to candidates in the caller language family: TypeScript and JavaScript form one family; Java, Kotlin, and Scala form another.',
    coord: 'src/calls/resolve.rs check_language_family',
  },
  {
    tag: 'zero-leak',
    title: 'Zero Cross-Language Leakage',
    body: 'Eliminates cases where a JavaScript dispatch call could falsely resolve to a Python dispatch function in polyglot codebases.',
    coord: 'src/calls/resolve.rs filter_candidates',
  },
  {
    tag: 'dotted',
    title: 'Expanded Dotted Queries',
    body: 'Queries with dots (e.g. Module.func or namespace.class) search hierarchical symbol tables with prefix-aware indexing.',
    coord: 'src/core.rs SymbolTable::lookup_dotted',
  },
  {
    tag: 'target-pi',
    title: 'sb install --target pi',
    body: 'Introduced native installer target for the Pi coding agent, configuring permissions, tool bindings, and agent workflow guidelines.',
    coord: 'src/install/pi.rs',
  },
]

const elixirCallersScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb impact App.Accounts.create_user --mode tests\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: "\x1b[38;5;250m# impact analysis for 'App.Accounts.create_user' (mode: tests):\x1b[0m\r\n",
  },
  {
    delay: 140,
    text: '  test/app/accounts_test.exs:24  \x1b[38;5;110mtest "create_user/1 with valid data creates a user"\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  test/app/accounts_test.exs:48  \x1b[38;5;110mtest "create_user/1 with invalid data returns changeset"\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  test/app_web/controllers/user_controller_test.exs:16  \x1b[38;5;110mtest "creates user and redirects"\x1b[0m\r\n',
  },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;179m# 3 ExUnit test cases identified across 2 test files\x1b[0m\r\n',
  },
  {
    delay: 180,
    text: '\x1b[38;5;250m# language family: elixir | cross-language leaks: 0\x1b[0m\r\n',
  },
]

const markdownPreview = `## Full Elixir Graph & Language Isolation

v4.6.0 upgrades Elixir from AST outlines to full graph intelligence:
dependency graphs, call graphs, and ExUnit test blast radius analysis.

- Elixir \`deps\`, \`reverse-deps\`, \`cycles\`, and \`graph\` resolution
- Call graph tracking with module alias and function arity matching
- ExUnit \`test\` and \`describe\` blocks map as callable test declarations
- \`sb impact --mode tests\` pinpoints affected test cases
- Strict language family boundaries prevent cross-language false positives
- \`sb install --target pi\` brings ast-bro to the Pi agent

\`\`\`bash
# Trace callers of an Elixir function strictly from tests
sb callers App.Accounts.create_user --tests

# Find affected ExUnit tests before refactoring
sb impact App.Accounts.create_user --mode tests

# Install ast-bro for the Pi coding agent
sb install --target pi
\`\`\`
`

export function DeckV460() {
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
              <div className="brand-subtitle">v4.6.0 Archive</div>
            </div>
          </a>

          <nav className="site-nav" aria-label="Main navigation">
            <a href="#features" className="site-nav__link">
              Elixir Graph
            </a>
            <a href="#pipeline" className="site-nav__link">
              ExUnit
            </a>
            <a href="#demo" className="site-nav__link">
              Live Demo
            </a>
            <a href="#architecture" className="site-nav__link">
              Isolation
            </a>
            <a href="#install" className="site-nav__link">
              Install
            </a>
          </nav>

          <div className="header-actions">
            <VersionPicker currentVersion="v4.6.0" />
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
                <h1>Elixir graph navigation and ExUnit test callers</h1>
                <p className="lede">
                  Full Elixir dependency and call graphs with zero cross-language leakages.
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
                    <span className="metric-value">15</span>
                    <span className="metric-label">languages supported</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">ExUnit</span>
                    <span className="metric-label">test caller integration</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">0</span>
                    <span className="metric-label">cross-language leakages</span>
                  </article>
                </div>
              </div>

              <div className="hero-map" aria-label="ast-bro Elixir cartography visual">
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
                <div className="map-chip map-chip--a">Elixir deps graph</div>
                <div className="map-chip map-chip--b">ExUnit test caller</div>
                <div className="map-chip map-chip--c">Language isolation</div>
                <div className="legend-box">
                  <span className="legend-box__label">v4.6.0 Elixir Engine</span>
                  <p>Full OTP dependency mapping and test blast radius prediction</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Features & Elixir Graph */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Full Elixir graph cartography and execution paths</h2>
              <p className="lead">
                Parse .ex and .exs files into unified AST call graphs with arity tracking.
              </p>
            </div>
            <div className="signal-grid">
              {elixirGraphFeatures.map((feat) => (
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

        {/* Section 2: ExUnit Pipeline */}
        <section id="pipeline" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>ExUnit test caller integration and impact</h2>
              <p className="lead">
                Bidirectional caller mapping between production functions and ExUnit test cases.
              </p>
            </div>
            <div className="pipeline-grid">
              {exUnitPipeline.map((item) => (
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
              <h2>ExUnit caller impact in live terminal</h2>
              <p className="lead">
                Analyze test blast radius before refactoring Elixir business logic.
              </p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Terminal emulator</span>
                    <span>sb impact App.Accounts.create_user</span>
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
                  script={elixirCallersScript}
                  meta={{
                    title: 'ast-bro impact',
                    subtitle: 'ExUnit test caller analysis',
                  }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release 4.6.0 capabilities</span>
                    <span>docs: elixir graph and isolation</span>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Architecture & Isolation */}
        <section id="architecture" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Strict language families and agent integrations</h2>
              <p className="lead">
                Polyglot boundary enforcement and Pi coding agent installation.
              </p>
            </div>
            <div className="proof-grid">
              {isolationSignals.map((item) => (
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
              <span>elixir graph</span>
              <span>exunit test callers</span>
              <span>language families</span>
              <span>pi agent target</span>
              <span>v4.6.0</span>
            </div>
          </div>
        </section>

        {/* Section 5: Install & Upgrade */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Install ast-bro v4.6.0</h2>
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
                Elixir becomes ast-bro 15th language. Full dependency and call graph fidelity.
              </p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">Release versions:</span>
                <div className="closing-panel__links">
                  <a className="chrome-coords--link" href="#">
                    v4.7.2 (latest)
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

export default DeckV460
