import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const elixirFeatures = [
  {
    tag: 'lang15',
    title: 'Elixir Joins as 15th Language',
    body: 'sb map, digest, show, and implements now parse Elixir source files (.ex and .exs) using tree-sitter-elixir, giving OTP applications first-class structural navigation.',
    coord: 'src/adapters/elixir.rs',
  },
  {
    tag: 'protocols',
    title: 'Protocols & Implementations',
    body: 'defprotocol and defimpl declarations are mapped cleanly. Running sb implements String.Chars instantly uncovers every implementation across the application.',
    coord: 'src/implements.rs',
  },
  {
    tag: 'decls',
    title: 'def, defp, defmacro and @doc',
    body: 'Public functions (def), private functions (defp), macros (defmacro), and @doc annotations are cleanly captured without dumping function bodies.',
    coord: 'src/adapters/elixir.rs extract_decls',
  },
  {
    tag: 'aliases',
    title: 'Module Aliases & Imports',
    body: 'Tracks alias, import, and use statements to establish local lexical module context before resolving function references.',
    coord: 'src/adapters/elixir.rs extract_imports',
  },
]

const goDocsPipeline = [
  {
    step: '1',
    title: 'Grouped Block Comments',
    body: 'A comment preceding a const, var, or type block is correctly attached to the declaration group rather than its first member.',
    meta: 'src/adapters/go.rs parse_group_doc',
  },
  {
    step: '2',
    title: 'Struct Field Documentation',
    body: 'Doc comments and inline annotations on individual struct fields and interface methods are faithfully preserved in detail signatures and full modes.',
    meta: 'src/adapters/go.rs parse_field_doc',
  },
  {
    step: '3',
    title: '143,636 Declarations Audited',
    body: 'Tested directly against the standard library go/parser on 143,636 declarations across 1,405 real Go files: every doc and group matches 100%.',
    meta: 'tests/go_parser_audit.rs',
  },
  {
    step: '4',
    title: 'Unified JSON Documentation',
    body: 'JSON reports output doc and group_doc aligning with Go standard compiler conventions for automated doc generators.',
    meta: 'ast-bro.map.v1',
  },
  {
    step: '5',
    title: 'Zero Doc Leakage',
    body: 'Doc comments are strictly isolated to their owning declarations, preventing comment bleeding across adjacent const values.',
    meta: 'src/core.rs _render_decl',
  },
]

const fieldsSignals = [
  {
    tag: 'predicate',
    title: 'One member_visible Predicate',
    body: '--no-fields is evaluated consistently across text, digest, and JSON renderers through one shared predicate in src/core.rs.',
    coord: 'src/core.rs _member_visible',
  },
  {
    tag: 'csharp',
    title: 'C# Properties & Events Hidden',
    body: 'Under --no-fields, C# properties, events, and indexers are hidden consistently alongside fields in both map and digest.',
    coord: 'src/core.rs Kind::Property',
  },
  {
    tag: 'python',
    title: 'Python @property Accessors',
    body: 'Python @property methods are classified as property members, hiding under --no-fields while calls inside getters remain in the call graph.',
    coord: 'src/adapters/python.rs',
  },
  {
    tag: 'mcp19',
    title: '19 MCP Tools Fully Described',
    body: 'Every single argument across all 19 MCP tools now carries an explicit schema description, ensuring LLMs generate valid parameter payloads.',
    coord: 'src/mcp/tools.rs describe_tools',
  },
]

const elixirScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb map lib/app/accounts.ex --detail signatures\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;110mdefmodule App.Accounts do\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  @moduledoc "The Accounts context."\r\n',
  },
  {
    delay: 140,
    text: '  \x1b[38;5;250m# lib/app/accounts.ex:12-18\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  def list_users() :: [User.t()]\r\n',
  },
  {
    delay: 140,
    text: '  \x1b[38;5;250m# lib/app/accounts.ex:22-30\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  def get_user!(id :: binary()) :: User.t()\r\n',
  },
  {
    delay: 140,
    text: '  \x1b[38;5;250m# lib/app/accounts.ex:35-46\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  def create_user(attrs :: map()) :: {:ok, User.t()} | {:error, Changeset.t()}\r\n',
  },
  { delay: 140, text: 'end\r\n' },
  { delay: 360, text: '\r\n' },
  {
    delay: 260,
    text: '\x1b[38;5;179m# ast-bro.map.v1 / mapped 1 module, 3 functions in 1.4ms\x1b[0m\r\n',
  },
]

const markdownPreview = `## Elixir Joins ast-bro & Uniform Filtering

v4.4.0 adds Elixir as the 15th supported language, guarantees 100% doc comment
parity with Go's standard \`go/parser\`, and unifies visibility filtering.

- Full AST mapping for Elixir: \`defmodule\`, \`defprotocol\`, \`defimpl\`, \`def\`, \`defp\`
- Go doc comments for \`const ()\`, \`var ()\`, and \`type ()\` blocks match \`go/parser\`
- One unified \`_member_visible\` predicate for \`--no-fields\` across text & JSON
- All 19 MCP tools and CLI arguments documented and guard-tested
- Support for dotted symbol names in \`sb show\` (C# namespaces, SQL tables)

\`\`\`bash
# Map an Elixir context module with signatures
sb map lib/app/accounts.ex --detail signatures

# Inspect implementations of an Elixir protocol
sb implements String.Chars lib/
\`\`\`
`

export function DeckV440() {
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
              <div className="brand-subtitle">v4.4.0 Archive</div>
            </div>
          </a>

          <nav className="site-nav" aria-label="Main navigation">
            <a href="#features" className="site-nav__link">
              Elixir AST
            </a>
            <a href="#pipeline" className="site-nav__link">
              Go Docs Parity
            </a>
            <a href="#demo" className="site-nav__link">
              Live Demo
            </a>
            <a href="#architecture" className="site-nav__link">
              Tooling
            </a>
            <a href="#install" className="site-nav__link">
              Install
            </a>
          </nav>

          <div className="header-actions">
            <VersionPicker currentVersion="v4.4.0" />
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
                <h1>Elixir language support and Go doc parity</h1>
                <p className="lede">
                  Elixir joins as fifteenth language alongside audited Go doc comments parity.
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
                    <span className="metric-value">143k</span>
                    <span className="metric-label">Go declarations audited</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">19</span>
                    <span className="metric-label">described MCP tools</span>
                  </article>
                </div>
              </div>

              <div className="hero-map" aria-label="ast-bro Elixir and Go cartography visual">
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
                <div className="map-chip map-chip--a">Elixir parser</div>
                <div className="map-chip map-chip--b">go/parser parity</div>
                <div className="map-chip map-chip--c">19 MCP tools</div>
                <div className="legend-box">
                  <span className="legend-box__label">v4.4.0 Engine</span>
                  <p>Polyglot AST outlining and Go standard library doc parser parity</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Elixir Features */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-head">
              <h2>First-class Elixir structural AST navigation</h2>
              <p className="lead">
                Maps defmodule, protocols, macros, and spec annotations with zero line bloat.
              </p>
            </div>
            <div className="signal-grid">
              {elixirFeatures.map((feat) => (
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

        {/* Section 2: Go Docs Pipeline */}
        <section id="pipeline" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Audited doc comment parity with go/parser</h2>
              <p className="lead">
                Group block comments and struct field annotations verified against 143k decls.
              </p>
            </div>
            <div className="pipeline-grid">
              {goDocsPipeline.map((item) => (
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
              <h2>Elixir module mapping in live terminal</h2>
              <p className="lead">
                Inspect signatures and documentation of Elixir context modules in 1.4ms.
              </p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Terminal emulator</span>
                    <span>sb map lib/app/accounts.ex</span>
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
                  script={elixirScript}
                  meta={{
                    title: 'ast-bro map',
                    subtitle: 'Elixir module outline extraction',
                  }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release 4.4.0 capabilities</span>
                    <span>docs: elixir and go doc parity</span>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Architecture & Tooling */}
        <section id="architecture" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Shared visibility predicate and 19 MCP tools</h2>
              <p className="lead">
                Reliable member filtering across C#, Python, and Markdown files.
              </p>
            </div>
            <div className="proof-grid">
              {fieldsSignals.map((item) => (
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
              <span>elixir support</span>
              <span>go/parser parity</span>
              <span>19 mcp tools</span>
              <span>dotted show</span>
              <span>v4.4.0</span>
            </div>
          </div>
        </section>

        {/* Section 5: Install & Upgrade */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Install ast-bro v4.4.0</h2>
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
                15 languages supported. Complete Go doc comment parity with zero doc leakage.
              </p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">Release versions:</span>
                <div className="closing-panel__links">
                  <a className="chrome-coords--link" href="#">
                    v4.7.2 (latest)
                  </a>
                  <a className="chrome-coords--link" href="#v4.6.0">
                    v4.6.0
                  </a>
                  <a className="chrome-coords--link" href="#v4.5.0">
                    v4.5.0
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

export default DeckV440
