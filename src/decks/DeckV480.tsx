import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo } from '../components/TerminalDemo'
import { toScript } from '../components/terminalScript'
import { VersionPicker } from '../components/VersionPicker'

const diffFeatures = [
  {
    tag: 'diff',
    title: 'AST Declaration Diffing',
    body: 'diff reports each declaration added, removed, modified, moved, or renamed. It separates signature, visibility, docs, attrs, and body changes from whitespace-only formatting.',
    coord: 'src/changes/mod.rs',
  },
  {
    tag: 'review',
    title: 'Call-Graph Code Review',
    body: 'review evaluates diffs against the call graph at HEAD: identifying callers of changed signatures, removed symbols still called, member constructions, and reaching tests.',
    coord: 'src/review.rs brief',
  },
  {
    tag: 'history',
    title: 'Declaration log and blame',
    body: 'Tracks a single declaration commit-by-commit past renames and moves. blame credits the newest commit that made substantive changes, bypassing formatting sweeps.',
    coord: 'src/history.rs',
  },
  {
    tag: '--rev',
    title: 'Zero-Checkout History Inspection',
    body: '--rev on map, digest, and show queries the codebase at any commit directly from git object storage without touching your working tree or index.',
    coord: 'src/rev.rs RevTree',
  },
]

const reviewPipeline = [
  {
    step: '1',
    title: 'Range Blob Ingestion',
    body: 'Reads changed files across commits using git cat-file without checking out trees or touching the working directory.',
    meta: 'src/git.rs read_blobs',
  },
  {
    step: '2',
    title: 'Level-by-Level Declaration Matching',
    body: 'Pairs declarations by name, kind, and overloads, tracking renames and moves by token streams with comments stripped.',
    meta: 'src/changes/compare.rs match_file',
  },
  {
    step: '3',
    title: 'Fine-Grained Change Classification',
    body: 'Flags exact modified properties: signature, visibility, documentation, attributes, base types, body logic, or values.',
    meta: 'src/changes/compare.rs compare',
  },
  {
    step: '4',
    title: 'Head Call Graph Cross-Referencing',
    body: 'Cross-checks modified signatures against the HEAD call graph to find every caller and verify whether the change updated it.',
    meta: 'src/review.rs ApiChange',
  },
  {
    step: '5',
    title: 'Static Test Reachability Walk',
    body: 'Walks the callers of each changed function to the tests that reach it, and says when --depth stopped the walk.',
    meta: 'src/review.rs Reach',
  },
]

const precisionSignals = [
  {
    tag: 'object-calls',
    title: 'Receiver Object Isolation',
    body: 'Calls on an object never falsely bind to free functions: seen.add on a Set no longer creates an inferred call to a project add function.',
    coord: 'src/calls/resolve.rs drop_free_functions',
  },
  {
    tag: 'paths',
    title: 'TypeScript paths Root Resolution',
    body: 'tsconfig paths aliases resolve from the repository root rather than fuzzy package subdirectories, fixing client import resolution.',
    coord: 'src/deps/resolver/resolve.rs probe_path',
  },
  {
    tag: 'rust-decls',
    title: 'Rust Constants and Statics in map',
    body: 'Module-level const, static, and type items appear in map and diff, aligning Rust declarations with Go, Kotlin, and TypeScript.',
    coord: 'src/adapters/rust.rs _const_or_static_to_field',
  },
  {
    tag: 'schema-v13',
    title: 'Cache Schema v13 Upgrade',
    body: 'Each stored call remembers whether it was made on an object. The graph cache rebuilds once after upgrading.',
    coord: 'src/calls/graph.rs CallEdge',
  },
]

const reviewScript = toScript(`
$ sb review 4.7.1..4.7.2 --limit 1
# review 4.7.1..4.7.2 (578264ae..1bc6eb1e): 29 file(s), 96 declaration(s) changed; call graph of 1bc6eb1e (built for this review)
## signature and visibility changes: 4 (showing 1; raise --limit to see the rest)
~ function resolve_via_imports  src/calls/resolve.rs:748  sig,vis,docs,body
    - fn resolve_via_imports( spec: &str, bare_name: &str, from_file: &Path, lang: Option<Lang>, aliases: &crate::deps::manifest::ProjectAliases, idx: &crate::deps::resolver::SuffixIndex, root: &Path, symbol_table: &HashMap<String, Vec<Qn>>, ) -> Option<Qn>
    + pub(crate) fn resolve_via_imports( binding: &ImportBinding, from_file: &Path, lang: Option<Lang>, aliases: &crate::deps::manifest::ProjectAliases, idx: &crate::deps::resolver::SuffixIndex, root: &Path, symbol_table: &HashMap<String, Vec<Qn>>, type_by_name: &HashMap<String, Vec<Qn>>, callable_meta: &HashMap<Qn, CallableMeta>, ) -> Imported
    callers at the head: 2 (all in declarations this change touched)
      src/calls/resolve.rs:381  run_with_table
      … 1 more (raise --limit to see them)
## types whose members changed: 5 (showing 1; raise --limit to see the rest)
~ struct CallEdge  src/calls/graph.rs:104  +import
    constructions at the head: 4 (all in declarations this change touched)
      src/calls/pass.rs:84  raw_to_edge
      … 3 more (raise --limit to see them)
## calls added or dropped: 9 (showing 1; raise --limit to see the rest)
~ function resolve_via_imports  src/calls/resolve.rs:748  + Lang::from_path, crate::calls::graph::type_key, resolve_from_import  - Qn::new
## tests
reached statically within depth 2: 7 of 34 changed function(s) (the walk stopped at the depth with more callers beyond it; raise --depth)
  ElixirAdapter.parse  src/adapters/elixir.rs:65  <- src/adapters/elixir.rs::tests::a_deep_stack_of_blocks_does_not_exhaust_the_stack, src/adapters/elixir.rs::tests::a_keyword_bodied_implementation_is_signed_without_its_body, src/adapters/elixir.rs::tests::a_keyword_bodied_module_defines_its_functions +17 more
no static test path within depth 2: 27
  _handle_import_statement (src/adapters/python.rs:437)
tests this change touched: src/calls/resolve.rs (1 added), src/calls/trace.rs (1 changed), src/deps/manifest.rs (1 added), tests/calls_e2e.rs (14 added), tests/deps_e2e.rs (21 added)
## also changed: 14 in the body, 4 in a value, 4 file(s) no adapter reads; \`ast-bro diff 4.7.1..4.7.2\` lists them
`)

const markdownPreview = `## Code Review Across Commits: diff, review, log & blame

ast-bro v4.8.0 reads code across commits without checking anything out:
diff changes at the AST level, review impact against the call graph, and trace history.

- \`diff\`: declaration additions, removals, renames, and moves (8.6 KB vs 117 KB git diff)
- \`review\`: checks callers of changed signatures and tests that reach the change
- \`log <symbol>\` and \`blame <file>\`: follows declarations past formatting sweeps
- \`--rev <REV>\`: inspect \`map\`, \`digest\`, and \`show\` as of any commit
- Object calls never resolve to free functions (\`seen.add\` on \`Set\`)
- 23 MCP tools total (4 new: \`diff\`, \`review\`, \`log\`, \`blame\`)

\`\`\`bash
# Review declarations modified in your branch
sb review main..HEAD

# Inspect declaration changes without whitespace noise
sb diff 4.7.1..4.7.2

# Follow a function through renames and refactors
sb log load_ts_config
\`\`\`
`

export function DeckV480() {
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
              <div className="brand-subtitle">v4.8.0 Archive</div>
            </div>
          </a>

          <nav className="site-nav" aria-label="Main navigation">
            <a href="#features" className="site-nav__link">
              AST Diff
            </a>
            <a href="#pipeline" className="site-nav__link">
              Review Pipeline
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
            <VersionPicker currentVersion="v4.8.0" />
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
                <h1>AST code review and declaration diffing</h1>
                <p className="lede">
                  Review code changes across commits with call-graph-aware diffs and zero checkouts.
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
                    <span className="metric-value">8.6 KB</span>
                    <span className="metric-label">AST diff vs 117 KB git diff</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">0.53s</span>
                    <span className="metric-label">cold review with call graph</span>
                  </article>
                  <article className="metric-card">
                    <span className="metric-value">23</span>
                    <span className="metric-label">MCP tools (4 new)</span>
                  </article>
                </div>
              </div>

              <div className="hero-map" aria-label="ast-bro git review cartography visual">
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
                <div className="map-chip map-chip--a">AST declaration diff</div>
                <div className="map-chip map-chip--b">Call graph review</div>
                <div className="map-chip map-chip--c">Zero checkout rev</div>
                <div className="legend-box">
                  <span className="legend-box__label">v4.8.0 Review Engine</span>
                  <p>Declaration-level git diffing, blame, and call-graph impact</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Features & AST Diffing */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Declaration-aware diffing and commit history</h2>
              <p className="lead">
                Track additions, renames, and signature evolutions without noisy formatting churn.
              </p>
            </div>
            <div className="signal-grid">
              {diffFeatures.map((feat) => (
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

        {/* Section 2: Review Pipeline */}
        <section id="pipeline" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Five-stage call graph review pipeline</h2>
              <p className="lead">
                Compare commit ranges against HEAD call graph to predict downstream risks.
              </p>
            </div>
            <div className="pipeline-grid">
              {reviewPipeline.map((item) => (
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
              <h2>Call-graph code review in live terminal</h2>
              <p className="lead">
                Inspect modified signatures, updated callers, and reaching tests across commits.
              </p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Terminal emulator</span>
                    <span>sb review 4.7.1..4.7.2 --limit 1</span>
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
                  script={reviewScript}
                  meta={{
                    title: 'ast-bro review',
                    subtitle: 'recorded with 4.8.0',
                  }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release 4.8.0 capabilities</span>
                    <span>docs: diff, review, log and blame</span>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Architecture & Resolution Precision */}
        <section id="architecture" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>Precision call resolution and cache schema v13</h2>
              <p className="lead">
                Object receiver isolation, exact paths probing, and Rust constant mapping.
              </p>
            </div>
            <div className="proof-grid">
              {precisionSignals.map((item) => (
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
              <span>sb diff</span>
              <span>sb review</span>
              <span>sb log & blame</span>
              <span>--rev zero-checkout</span>
              <span>schema v13</span>
              <span>23 mcp tools</span>
            </div>
          </div>
        </section>

        {/* Section 5: Install & Upgrade */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Upgrade to v4.8.0 today</h2>
              <p className="lead">
                Install through your preferred package manager and review changes at the AST level.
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
                Read code across commits. Review what a change touched, what it left behind, and how declarations evolved.
              </p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">Release versions:</span>
                <div className="closing-panel__links">
                  <a className="chrome-coords--link" href="#">
                    v4.10.0
                  </a>
                  <a className="chrome-coords--link" href="#v4.9.0">
                    v4.9.0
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

export default DeckV480
