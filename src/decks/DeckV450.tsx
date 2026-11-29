import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'Scope', 'External', 'Schema', 'Cache', 'Demo', 'System', 'Ask']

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
    body: 'Calls prefixed with :: (e.g. ::Pricing.calc) anchor directly at the top-level namespace, ignoring identically named classes in the caller\'s enclosing module.',
    coord: 'src/adapters/ruby.rs extract_scope',
  },
  {
    tag: 'lexical',
    title: 'Outward Scope Walking',
    body: 'Unanchored constants search from the caller\'s lexical scope outward toward the root, mirroring Ruby\'s actual constant resolution algorithm.',
    coord: 'src/calls/scope_walker.rs',
  },
]

const externalPipeline = [
  {
    tag: '1',
    title: 'Inspect Target Constant',
    body: 'When a Ruby call targets a constant (e.g. JSON.generate or Time.now), the resolver checks if the constant is declared within the project\'s source files.',
    meta: 'src/calls/resolve.rs check_project_scope',
  },
  {
    tag: '2',
    title: 'Identify Undeclared Scopes',
    body: 'Standard library modules (File, Time, SecureRandom) and third-party gem constants that have no definition in the repository are segregated.',
    meta: 'src/calls/resolve.rs filter_undeclared',
  },
  {
    tag: '3',
    title: 'Emit Real [external] Row',
    body: 'Rather than emitting confusing unresolved stubs, ast-bro outputs explicit external identifiers: "[external] File.join" or "[external] JSON.parse".',
    meta: 'src/calls/render.rs format_external_call',
  },
  {
    tag: '4',
    title: 'Filter via --hide-external',
    body: 'Passing --hide-external cleanses CLI output and MCP responses, keeping agent attention focused exclusively on repository-owned code.',
    meta: 'src/calls/cli.rs',
  },
  {
    tag: '5',
    title: 'Zero False Positive Linkages',
    body: 'A project helper method named `join` or `parse` is never falsely linked as a callee of `File.join(...)` or `JSON.parse(...)`.',
    meta: 'src/calls/graph.rs',
  },
]

const schemaSignals = [
  {
    tag: 'json',
    title: 'receiver_scope in map --json',
    body: 'Call sites in map --json output now carry a receiver_scope property set to either "lexical" or "absolute", exposing constant scoping to agent tools.',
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
    tag: 'metrics',
    title: 'Call Classification Metadata',
    body: 'Edges are classified into Exact, Inferred, and External with accompanying receiver attribution for downstream tooling.',
    coord: 'ast-bro.callers.v1',
  },
]

const cacheSignals = [
  {
    tag: 'rebuild',
    title: 'Automatic Cache Rebuild on Upgrade',
    body: 'The call-graph cache schema is stamped with an explicit version ID. Upgrading to v4.5.0 triggers a seamless one-time rebuild on the first invocation.',
    coord: 'src/graph_cache/shared.rs',
  },
  {
    tag: 'zero-stale',
    title: 'Zero Stale Graph Data',
    body: 'Eliminates edge-cases where stale symbol resolutions from older engine versions could linger in .ast-bro/deps/graph.bin.',
    coord: 'src/graph_cache/delta.rs',
  },
  {
    tag: 'fast',
    title: 'Sub-Second Re-indexing',
    body: 'The graph cache rebuild uses parallel AST parsing and incremental deltas, finishing in milliseconds for typical codebases.',
    coord: 'src/graph_cache/cache.rs',
  },
  {
    tag: 'atomic',
    title: 'Atomic Cache Swapping',
    body: 'Cache updates write to a temporary file before atomically renaming to graph.bin, preventing corruption during abrupt terminations.',
    coord: 'src/graph_cache/storage.rs',
  },
]

const proofCards = [
  {
    title: 'Ruby Constant Scope Resolution',
    body: 'Method calls on constants resolve directly within their declared scope instead of fuzzy global name matching.',
    meta: 'src/calls/resolve.rs',
  },
  {
    title: '1,744 New Exact Calls',
    body: 'Measured on Mastodon and Jekyll: 1,744 calls promoted to Exact; 381 false name matches eliminated.',
    meta: 'tests/ruby_callgraph_audit.rs',
  },
  {
    title: 'Real [external] Scoped Calls',
    body: 'Calls on File, Time, and SecureRandom are classified as [external] and filtered via --hide-external.',
    meta: 'src/calls/render.rs',
  },
  {
    title: 'receiver_scope JSON Metadata',
    body: 'map --json exposes whether receiver constant resolution was lexical or absolute.',
    meta: 'ast-bro.map.v1',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Audit Ruby Call Graphs',
    body: 'Run sb callers <method> on your Ruby applications to see exact call sites scoped to their owning modules.',
  },
  {
    phase: 'WEEKS',
    title: 'Drop External Clutter',
    body: 'Use --hide-external to filter out stdlib constant calls like File.join and JSON.parse.',
  },
  {
    phase: 'MONTHS',
    title: 'Inspect Scoped JSON',
    body: 'Parse receiver_scope in automation scripts to verify architectural namespace boundaries in Ruby projects.',
  },
]

const ambientNodes = [
  { x: '12%', y: '22%', size: 'lg' },
  { x: '24%', y: '62%', size: 'sm' },
  { x: '42%', y: '26%', size: 'sm' },
  { x: '54%', y: '50%', size: 'lg' },
  { x: '66%', y: '18%', size: 'sm' },
  { x: '80%', y: '66%', size: 'lg' },
  { x: '88%', y: '32%', size: 'sm' },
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

# Hide standard library and gem constant calls
sb callees process_order --hide-external
\`\`\`
`

function DeckV450() {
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
          <VersionPicker currentVersion="v4.5.0" />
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
              <p className="eyebrow">AST-BRO / V4.5.0</p>
              <h1>
                RUBY CONSTANT SCOPES.
                <span>TRUE SCOPE RESOLUTION ACROSS FILES.</span>
              </h1>
              <p className="lede">
                Ruby call graph extraction makes a massive leap in accuracy. Method calls on
                constants like <code>File.join</code> or <code>Shop::Pricing.price</code> now
                resolve within the exact named scope across files. Unresolved stdlib and gem
                calls are classified as real <code>[external]</code> entries, <code>map --json</code>{' '}
                gains <code>receiver_scope</code> attributes, and the graph cache rebuilds automatically.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">1,744 Exact</span>
                  <span className="metric-label">newly resolved Ruby calls</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">381 Purged</span>
                  <span className="metric-label">false name-matches removed</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">[external]</span>
                  <span className="metric-label">real stdlib & gem tracking</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
              <svg viewBox="0 0 640 480" className="hero-map__svg" aria-hidden="true">
                <path d="M50 380 L175 290 L265 310 L355 200 L475 220 L585 100" />
                <path d="M100 140 L200 180 L300 140 L420 180 L510 320" />
                <path d="M120 420 L220 360 L330 370 L430 400 L560 340" />
                <path d="M265 310 L300 140" className="hero-map__minor" />
                <path d="M355 200 L430 400" className="hero-map__minor" />
                <path d="M475 220 L510 320" className="hero-map__minor" />
                <circle cx="50" cy="380" r="8" />
                <circle cx="175" cy="290" r="10" />
                <circle cx="265" cy="310" r="7" />
                <circle cx="355" cy="200" r="11" />
                <circle cx="475" cy="220" r="8" />
                <circle cx="585" cy="100" r="12" />
                <circle cx="200" cy="180" r="7" />
                <circle cx="300" cy="140" r="8" />
                <circle cx="420" cy="180" r="6" />
                <circle cx="510" cy="320" r="9" />
              </svg>
              <div className="legend-box">
                <span className="legend-box__label">v4.5.0 Resolver</span>
                <p>Ruby constant scope lookup & external symbol segregation</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>ruby constant scopes / real external calls / receiver_scope json / cache rebuild</span>
            <span>ast-bro / v4.5.0 release overview</span>
          </div>
        </section>

        <section
          id="slide-scope"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">PRECISION RESOLUTION</p>
              <h2>CONSTANT-SCOPED RUBY METHOD CALLS</h2>
            </div>
            <div className="signal-grid">
              {scopeFeatures.map((feat) => (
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
            <span>constant scopes / lexical outward search / root ::Foo resolution</span>
            <span>eliminating ambiguous call graph matches</span>
          </div>
        </section>

        <section
          id="slide-external"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">STDLIB & GEMS</p>
              <h2>REAL [external] CALL ATTEMPTS</h2>
            </div>
            <div className="pipeline-row">
              {externalPipeline.map((step) => (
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
            <span>external detection / File.join / JSON.parse / --hide-external</span>
            <span>clean separation between stdlib and project code</span>
          </div>
        </section>

        <section
          id="slide-schema"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">SCHEMA METADATA</p>
              <h2>receiver_scope IN map --json</h2>
            </div>
            <div className="signal-grid">
              {schemaSignals.map((item) => (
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
            <span>receiver_scope / lexical vs absolute / symbol table canonical paths</span>
            <span>rich AST attributes for coding agents</span>
          </div>
        </section>

        <section
          id="slide-cache"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">CACHE EVOLUTION</p>
              <h2>AUTOMATIC SCHEMA UPGRADES & REBUILDS</h2>
            </div>
            <div className="signal-grid">
              {cacheSignals.map((item) => (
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
            <span>version-stamped cache / atomic file swapping / zero stale graph data</span>
            <span>frictionless upgrades for developers</span>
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
                <h2>RUBY SCOPED CALL RESOLUTION</h2>
              </div>
              <div className="terminal-shell">
                <div className="terminal-shell__meta">
                  <span>TERMINAL EMULATOR</span>
                  <span>sb callers price --hide-external</span>
                </div>
                <TerminalDemo
                  active={current === 5}
                  runId={demoRunId}
                  script={rubyScript}
                  meta={{
                    title: 'ast-bro callers',
                    subtitle: 'Ruby constant scope resolution',
                  }}
                />
              </div>
            </div>
            <div className="demo-column">
              <div className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>RELEASE 4.5.0 CAPABILITIES</span>
                  <span>docs / ruby constant scopes</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>interactive terminal / ruby callers / markdown preview</span>
            <span>ast-bro constant scope resolution</span>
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
              <h2>HIGH-PRECISION RUBY CALL GRAPH</h2>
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
              <span>constant scopes</span>
              <span>1,744 exact</span>
              <span>[external] rows</span>
              <span>receiver_scope</span>
              <span>v4.5.0 release</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>ruby lexical search / external call segregation / auto cache rebuild</span>
            <span>ast-bro v4.5.0 architectural guarantees</span>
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
              <h2>NAVIGATE RUBY BY TRUE CONSTANT SCOPES.</h2>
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
                Stop guessing method names across files. Resolve constants by scope hierarchy. Keep external calls explicitly tagged.
              </p>
              <p className="closing-panel__meta">
                Use: sb callers &lt;Class.method&gt; / sb callees &lt;symbol&gt; --hide-external /{' '}
                <a className="chrome-coords--link" href="#v4.4.0">
                  v4.4.0 archive
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.5.0 / ruby scopes · [external] calls · receiver_scope</span>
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

export default DeckV450
