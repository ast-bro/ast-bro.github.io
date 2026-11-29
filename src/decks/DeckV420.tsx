import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'Discovery', 'Ranking', 'Indexer', 'Testing', 'Demo', 'System', 'Ask']

const discoveryFeatures = [
  {
    tag: 'walk',
    title: 'Discovers Every go.mod',
    body: 'The single-root go.mod constraint is gone. The indexer now parses every go.mod file discovered across the entire repository directory tree during the file walk.',
    coord: 'src/deps/resolver/build.rs parse_go_module',
  },
  {
    tag: 'monorepo',
    title: 'Monorepo & Workspace Support',
    body: 'Complex monorepos with multiple independent Go modules or microservices (e.g. backend/auth, backend/api) are now indexed seamlessly in one pass.',
    coord: 'src/deps/resolver/build.rs',
  },
  {
    tag: 'nested',
    title: 'Nested Module Isolation',
    body: 'Nested modules inside subdirectories are no longer shadowed by parent modules, ensuring correct local package scoping for every Go file.',
    coord: 'src/deps/manifest.rs SuffixIndex',
  },
  {
    tag: 'manifest',
    title: 'Direct Module Registration',
    body: 'Discovered modules register module path, file root, and package declarations directly into the persistent graph index.',
    coord: 'src/deps/resolver/build.rs SuffixIndex.go_modules',
  },
]

const rankingPipeline = [
  {
    tag: '1',
    title: 'Parse Import Statement',
    body: 'ast-bro extracts raw import specifiers (e.g. "github.com/org/repo/services/auth/pkg/jwt") from Go source files.',
    meta: 'src/adapters/go.rs extract_imports',
  },
  {
    tag: '2',
    title: 'Identify Candidate Modules',
    body: 'The resolver queries all registered go.mod modules whose module prefixes match the beginning of the import path.',
    meta: 'src/deps/resolver/resolve.rs find_candidates',
  },
  {
    tag: '3',
    title: 'Evaluate Directory Depth',
    body: 'Candidates are scored by enclosing directory depth. A closer, deeper sub-module matches before a shallower root module.',
    meta: 'src/deps/resolver/resolve.rs score_depth',
  },
  {
    tag: '4',
    title: 'Prefix Length & Path Closeness',
    body: 'Ties are broken by prefix length specificity and filesystem path closeness to the calling file, yielding the exact intended package.',
    meta: 'src/deps/resolver/resolve.rs rank_candidates',
  },
  {
    tag: '5',
    title: 'Link Dependency Edge',
    body: 'The resolved target file is linked as an Exact internal dependency edge, keeping external third-party imports properly segregated.',
    meta: 'src/deps/resolver/resolve.rs link_dep',
  },
]

const indexerSignals = [
  {
    tag: 'cleanup',
    title: 'Removed Struct Bloat',
    body: 'Removed legacy alias_prefix and go_module fields from crate-internal resolution contexts, dramatically simplifying internal state.',
    coord: 'src/deps/resolver/build.rs',
  },
  {
    tag: 'direct',
    title: 'SuffixIndex.go_modules',
    body: 'Go module tracking is integrated directly into SuffixIndex alongside language file indexes, sharing unified cache invalidation.',
    coord: 'src/deps/manifest.rs',
  },
  {
    tag: 'stateless',
    title: 'Stateless Import Resolution',
    body: 'Resolution functions accept immutable references to SuffixIndex, making parallel dependency resolution thread-safe and fast.',
    coord: 'src/deps/resolver/resolve.rs',
  },
  {
    tag: 'memory',
    title: 'Reduced Memory Footprint',
    body: 'By eliminating intermediate duplicate module representations, memory overhead during full-repo dependency indexing drops significantly.',
    coord: 'src/deps/graph.rs',
  },
]

const testingSignals = [
  {
    tag: 'matrix',
    title: 'GitHub Actions Matrix CI',
    body: 'Introduced .github/workflows/tests.yml running the full test suite across macOS (arm64/x64) and Ubuntu Linux environments.',
    coord: '.github/workflows/tests.yml',
  },
  {
    tag: 'complex',
    title: 'Multi-Module Layout E2E',
    body: 'End-to-end tests validate deep multi-module structures, root vs nested package overlaps, and circular workspace imports.',
    coord: 'tests/deps_go_multimodule.rs',
  },
  {
    tag: 'reproducible',
    title: 'Deterministic Resolution Order',
    body: 'Tests confirm candidate rankings produce identical dependency graphs regardless of operating system directory iteration order.',
    coord: 'tests/graph_e2e.rs',
  },
  {
    tag: 'guard',
    title: 'Regression Guards',
    body: 'Guard tests ensure future language adapters cannot re-introduce single-root manifest assumptions.',
    coord: 'tests/manifest_guards.rs',
  },
]

const proofCards = [
  {
    title: 'Multi-Root go.mod Parsing',
    body: 'Parses every go.mod found across the repository tree rather than halting at the first root manifest.',
    meta: 'src/deps/resolver/build.rs',
  },
  {
    title: 'Candidate Module Ranking',
    body: 'Enclosing depth, prefix length, and path closeness heuristics resolve imports to the closest nested module.',
    meta: 'src/deps/resolver/resolve.rs',
  },
  {
    title: 'Direct SuffixIndex Integration',
    body: 'Cleaned up resolution struct by storing go_modules directly inside SuffixIndex.',
    meta: 'src/deps/manifest.rs',
  },
  {
    title: 'Cross-Platform CI Validation',
    body: 'Fully automated test workflows running on native macOS and Ubuntu Linux runners.',
    meta: '.github/workflows/tests.yml',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Index Go Monorepos',
    body: 'Run sb deps and sb graph on Go repositories containing multiple modules without any manual configuration.',
  },
  {
    phase: 'WEEKS',
    title: 'Trace Cross-Module Calls',
    body: 'Use sb callers and sb trace to follow execution hops crossing from one Go module into another.',
  },
  {
    phase: 'MONTHS',
    title: 'CI Graph Validation',
    body: 'Incorporate sb cycles into your Go workspace CI pipelines to prevent circular dependencies between microservices.',
  },
]

const ambientNodes = [
  { x: '14%', y: '26%', size: 'lg' },
  { x: '24%', y: '64%', size: 'sm' },
  { x: '40%', y: '30%', size: 'sm' },
  { x: '54%', y: '50%', size: 'lg' },
  { x: '64%', y: '16%', size: 'sm' },
  { x: '78%', y: '68%', size: 'lg' },
  { x: '86%', y: '34%', size: 'sm' },
]

const goScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb deps services/auth/cmd/main.go\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;250m# dependencies for services/auth/cmd/main.go (4):\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  services/auth/pkg/token/jwt.go       \x1b[38;5;110m(module: example.com/auth)\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  services/auth/internal/store/db.go   \x1b[38;5;110m(module: example.com/auth)\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  shared/pkg/telemetry/tracer.go       \x1b[38;5;110m(module: example.com/shared)\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: '  [external] github.com/golang-jwt/jwt/v5\r\n',
  },
  { delay: 320, text: '\r\n' },
  {
    delay: 260,
    text: '\x1b[38;5;179m# resolved 3 internal packages across 2 modules; 1 external import\x1b[0m\r\n',
  },
]

const markdownPreview = `## Go Multi-Module Workspaces

v4.2.0 removes the single root \`go.mod\` limitation and provides first-class
support for Go multi-module repositories, monorepos, and workspaces.

- Automatically discovers and parses every \`go.mod\` in the directory tree
- Ranks candidate modules by enclosing directory depth and prefix specificity
- Resolves cross-module internal packages accurately
- Cleaned up \`SuffixIndex.go_modules\` data structures
- Validated via cross-platform GitHub Actions test matrix

\`\`\`bash
# Inspect dependencies across nested Go modules
sb deps services/auth/cmd/main.go

# Generate full workspace dependency graph
sb graph --hide-external
\`\`\`
`

function DeckV420() {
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
          <VersionPicker currentVersion="v4.2.0" />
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
              <p className="eyebrow">AST-BRO / V4.2.0</p>
              <h1>
                MULTI-MODULE WORKSPACES.
                <span>RESOLVE EVERY GO MODULE.</span>
              </h1>
              <p className="lede">
                Go dependency resolution drops the single root <code>go.mod</code> limit.
                The indexer discovers and parses every <code>go.mod</code> across nested
                directory trees during the file walk. Import resolution evaluates multiple
                module candidates, ranking them by enclosing directory depth, prefix length,
                and path closeness for accurate monorepo navigation.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">Multi-Module</span>
                  <span className="metric-label">all go.mods discovered</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">Smart Ranking</span>
                  <span className="metric-label">depth & prefix heuristic</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">SuffixIndex</span>
                  <span className="metric-label">direct module storage</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
              <svg viewBox="0 0 640 480" className="hero-map__svg" aria-hidden="true">
                <path d="M50 390 L170 300 L250 320 L350 200 L470 210 L590 110" />
                <path d="M100 150 L200 180 L310 140 L430 190 L510 330" />
                <path d="M120 430 L220 370 L340 380 L440 410 L570 350" />
                <path d="M250 320 L310 140" className="hero-map__minor" />
                <path d="M350 200 L440 410" className="hero-map__minor" />
                <path d="M470 210 L510 330" className="hero-map__minor" />
                <circle cx="50" cy="390" r="8" />
                <circle cx="170" cy="300" r="10" />
                <circle cx="250" cy="320" r="7" />
                <circle cx="350" cy="200" r="11" />
                <circle cx="470" cy="210" r="8" />
                <circle cx="590" cy="110" r="12" />
                <circle cx="200" cy="180" r="7" />
                <circle cx="310" cy="140" r="8" />
                <circle cx="430" cy="190" r="6" />
                <circle cx="510" cy="330" r="9" />
              </svg>
              <div className="legend-box">
                <span className="legend-box__label">v4.2.0 Go Resolver</span>
                <p>Tree-wide go.mod discovery & depth-ranked import evaluation</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>multi-module workspaces / candidate ranking / SuffixIndex cleanup</span>
            <span>ast-bro / v4.2.0 release overview</span>
          </div>
        </section>

        <section
          id="slide-discovery"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">MODULE DISCOVERY</p>
              <h2>EVERY go.mod PARSED DURING FILE WALK</h2>
            </div>
            <div className="signal-grid">
              {discoveryFeatures.map((feat) => (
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
            <span>recursive go.mod search / monorepos / nested module support</span>
            <span>scalable Go dependency indexing</span>
          </div>
        </section>

        <section
          id="slide-ranking"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">HEURISTIC RESOLUTION</p>
              <h2>DEPTH & PREFIX CANDIDATE RANKING</h2>
            </div>
            <div className="pipeline-row">
              {rankingPipeline.map((step) => (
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
            <span>candidate ranking / depth score / prefix specificity / path closeness</span>
            <span>accurate Go package binding</span>
          </div>
        </section>

        <section
          id="slide-indexer"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">INTERNALS CLEANUP</p>
              <h2>SIMPLIFIED RESOLUTION DATA STRUCTURES</h2>
            </div>
            <div className="signal-grid">
              {indexerSignals.map((item) => (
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
            <span>SuffixIndex.go_modules / stateless resolution / memory reduction</span>
            <span>leaner graph engine architecture</span>
          </div>
        </section>

        <section
          id="slide-testing"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">CROSS-PLATFORM CI</p>
              <h2>E2E TESTING ON MACOS & UBUNTU</h2>
            </div>
            <div className="signal-grid">
              {testingSignals.map((item) => (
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
            <span>GitHub Actions matrix / macOS + Ubuntu / complex Go workspace fixtures</span>
            <span>bulletproof cross-platform reliability</span>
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
                <h2>MULTI-MODULE DEPENDENCY RESOLUTION</h2>
              </div>
              <div className="terminal-shell">
                <div className="terminal-shell__meta">
                  <span>TERMINAL EMULATOR</span>
                  <span>sb deps services/auth/cmd/main.go</span>
                </div>
                <TerminalDemo
                  active={current === 5}
                  runId={demoRunId}
                  script={goScript}
                  meta={{
                    title: 'ast-bro deps',
                    subtitle: 'Go workspace resolution',
                  }}
                />
              </div>
            </div>
            <div className="demo-column">
              <div className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>RELEASE 4.2.0 CAPABILITIES</span>
                  <span>docs / go multi-module</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>interactive terminal / Go multi-module deps / markdown preview</span>
            <span>ast-bro deps in Go workspaces</span>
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
              <h2>FIRST-CLASS GO WORKSPACE SUPPORT</h2>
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
              <span>multi-root go.mod</span>
              <span>depth ranking</span>
              <span>prefix matching</span>
              <span>SuffixIndex</span>
              <span>v4.2.0 release</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>tree walk discovery / heuristic candidate ranking / cross-platform CI</span>
            <span>ast-bro v4.2.0 architectural guarantees</span>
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
              <h2>INDEX GO MONOREPOS WITH CONFIDENCE.</h2>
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
                Never stop at the root manifest. Score candidates by depth and closeness. Wire every Go module in the repo.
              </p>
              <p className="closing-panel__meta">
                Use: sb deps &lt;file.go&gt; / sb graph --hide-external /{' '}
                <a className="chrome-coords--link" href="#v4.1.0">
                  v4.1.0 archive
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.2.0 / multi-module go · candidate ranking · SuffixIndex</span>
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

export default DeckV420
