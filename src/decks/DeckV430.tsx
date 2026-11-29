import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'Windows', 'Search', 'Truncation', 'ReadHook', 'Demo', 'System', 'Ask']

const windowsFeatures = [
  {
    tag: 'x64',
    title: 'Windows x64 Native Support',
    body: 'Windows x64 joins macOS arm64 as a fully supported tier-1 platform. Both npm (@ast-bro/cli) and uv (uv tool install ast-bro) work out-of-the-box on Windows.',
    coord: '.github/workflows/release.yml',
  },
  {
    tag: 'cache',
    title: 'Per-Version Launcher Cache',
    body: 'On first invocation, npm and Python wrappers download the CI-tested release ZIP into a per-version cache directory, verifying integrity before executing.',
    coord: 'cli-typescript / cli-python',
  },
  {
    tag: 'runner',
    title: 'Tag-Driven Native Releases',
    body: 'Pushing a version tag triggers automated builds on native Windows and macOS runners, attaching verified ZIPs directly to GitHub draft releases.',
    coord: '.github/workflows/release.yml',
  },
  {
    tag: 'formula',
    title: 'Automated Homebrew Checksums',
    body: 'Homebrew formula checksums are calculated directly from uploaded GitHub release assets, preventing discrepancies between local builds and release packages.',
    coord: 'Makefile update-formula',
  },
]

const searchPipeline = [
  {
    tag: '1',
    title: 'Declaration-Shaped Chunks',
    body: 'Chunks align with natural language code declarations (functions, structs, classes) instead of arbitrary byte budgets, preserving semantic cohesion.',
    meta: 'src/search/chunk.rs chunk_file',
  },
  {
    tag: '2',
    title: 'Phase 1: Outline Ranking',
    body: 'Files are scored first by their structural outlines and symbol summaries before individual chunks are evaluated, pruning irrelevant files early.',
    meta: 'src/search/index.rs rank_outlines',
  },
  {
    tag: '3',
    title: 'Phase 2: Dense Chunk Scoring',
    body: 'Detailed embedding vector comparisons run only on candidates from high-scoring outlines, drastically boosting retrieval speed and accuracy.',
    meta: 'src/search/engine.rs score_chunks',
  },
  {
    tag: '4',
    title: 'Precise Byte Offsets',
    body: 'Every hit reports exact start_byte and end_byte offsets alongside line numbers, enabling LLM tools to slice exact code ranges without extra disk reads.',
    meta: 'ast-bro.search.v1',
  },
  {
    tag: '5',
    title: 'Reproducible Rankings',
    body: 'BM25 and vector tie-breaks are strictly deterministic across runs and platforms, guaranteeing reliable test assertions.',
    meta: 'src/search/rank.rs',
  },
]

const truncationSignals = [
  {
    tag: 'flag',
    title: 'frontier_truncated',
    body: 'deps, reverse-deps, impact, and trace now report frontier_truncated when --depth cuts off a walk that still had unexplored edges to follow.',
    coord: 'src/deps/traverse.rs · src/calls/cli.rs',
  },
  {
    tag: 'split',
    title: 'Display vs Depth Disambiguated',
    body: 'Display limit truncation (truncated=true via --limit) is now strictly separated from graph depth truncation (frontier_truncated=true via --depth).',
    coord: 'ast-bro.traverse.v1',
  },
  {
    tag: 'safe',
    title: 'No Silent Truncation',
    body: 'Agents inspecting blast radius or dependency cones can immediately detect when an answer was cut short and widen --depth if necessary.',
    coord: 'src/impact.rs',
  },
  {
    tag: 'defaults',
    title: 'Unified src/defaults.rs',
    body: 'CLI flags, MCP parameter schemas, and help text descriptions are generated from a single compile-time source of truth in src/defaults.rs.',
    coord: 'src/defaults.rs',
  },
]

const readHookSignals = [
  {
    tag: 'hook',
    title: 'Oversized File Read Hook',
    body: 'When an agent attempts to read a file that exceeds host token limits, ast-bro intercepts the request and generates a structural map instead of an error.',
    coord: 'src/hook/read_hook.rs',
  },
  {
    tag: 'api',
    title: 'Preserves Public Surface',
    body: 'Oversized maps are trimmed intelligently so the public API and major signatures survive even when internal implementation bodies are omitted.',
    coord: 'src/hook/trim.rs',
  },
  {
    tag: 'canonical',
    title: 'Canonical Map Hint',
    body: 'When a map query is too large, ast-bro outputs a canonical guidance hint: "map <dir> --preset digest --max-members 8" across both CLI and MCP.',
    coord: 'src/lib.rs oversized_map_hint',
  },
  {
    tag: 'notice',
    title: 'Clear Token Index Notice',
    body: 'Notices explicitly inform the agent that the deliverable is an AST outline index rather than full source text, preventing hallucinated line queries.',
    coord: 'src/hook/render.rs',
  },
]

const proofCards = [
  {
    title: 'Tier-1 Windows x64 Support',
    body: 'Native Windows x64 binaries distributed through npm and uv with automated CI validation.',
    meta: '.github/workflows/release.yml',
  },
  {
    title: 'Two-Phase Semantic Search',
    body: 'Declaration-shaped chunks, outline ranking before chunk ranking, and exact byte span offsets.',
    meta: 'src/search/index.rs',
  },
  {
    title: 'frontier_truncated Reporting',
    body: 'Traversals signal when depth bounds terminate a walk with remaining unvisited edges.',
    meta: 'src/deps/traverse.rs',
  },
  {
    title: 'Single Source of Defaults',
    body: 'CLI, MCP, and agent documentation share one validated source of truth in src/defaults.rs.',
    meta: 'src/defaults.rs',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Run on Windows x64',
    body: 'Install natively on Windows via npm i -g @ast-bro/cli or uv tool install ast-bro.',
  },
  {
    phase: 'WEEKS',
    title: 'Leverage Two-Phase Search',
    body: 'Query codebase semantics with sb search --limit 5 to retrieve declaration-aligned hits with byte spans.',
  },
  {
    phase: 'MONTHS',
    title: 'Audit frontier_truncated',
    body: 'Equip agent workflows to check frontier_truncated and automatically request deeper call traversals.',
  },
]

const ambientNodes = [
  { x: '16%', y: '22%', size: 'lg' },
  { x: '28%', y: '60%', size: 'sm' },
  { x: '44%', y: '28%', size: 'sm' },
  { x: '56%', y: '46%', size: 'lg' },
  { x: '66%', y: '20%', size: 'sm' },
  { x: '80%', y: '64%', size: 'lg' },
  { x: '90%', y: '30%', size: 'sm' },
]

const searchScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb search "token-budgeted context" --limit 2\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;110m# 1. src/context.rs:48-96 (score: 0.892, bytes: 1420..3180)\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: 'pub fn build_context(symbol: &str, budget: usize) -> ContextReport {\r\n',
  },
  {
    delay: 140,
    text: '    let mut collector = KnapsackCollector::new(budget);\r\n',
  },
  {
    delay: 140,
    text: '    collector.add_target_body(symbol);\r\n',
  },
  {
    delay: 140,
    text: '    collector.add_callees(symbol, DetailLevel::Signatures);\r\n',
  },
  { delay: 140, text: '}\r\n' },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;110m# 2. src/mcp/tools.rs:210-245 (score: 0.841, bytes: 6200..7410)\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: 'fn run_context(args: Value) -> CallResult {\r\n',
  },
  {
    delay: 140,
    text: '    let symbol = args.get("symbol").unwrap().as_str().unwrap();\r\n',
  },
  {
    delay: 140,
    text: '    let budget = args.get("budget").and_then(|v| v.as_u64()).unwrap_or(8000);\r\n',
  },
  { delay: 140, text: '}\r\n' },
  { delay: 360, text: '\r\n' },
  {
    delay: 260,
    text: '\x1b[38;5;250m# ast-bro.search.v1 / 2 matches returned with exact byte offsets\x1b[0m\r\n',
  },
]

const markdownPreview = `## Windows x64 & Rebuilt Semantic Search

v4.3.0 brings native Windows x64 distribution, a complete two-phase
semantic search overhaul, and explicit graph truncation signaling.

- Native Windows x64 binaries via \`npm i -g @ast-bro/cli\` and \`uv tool install ast-bro\`
- Declaration-shaped semantic search chunks with start/end byte offsets
- Two-phase retrieval: outline ranking before chunk ranking
- \`frontier_truncated\` flag on depth-bounded walks
- Read hook provides AST outlines when token limits are exceeded
- Single source of truth for all CLI and MCP defaults in \`src/defaults.rs\`

\`\`\`bash
# Two-phase semantic search with byte spans
sb search "token-budgeted context" --limit 5

# Inspect dependency blast radius with depth tracking
sb impact LanguageAdapter --mode all --depth 2
\`\`\`
`

function DeckV430() {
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
          <VersionPicker currentVersion="v4.3.0" />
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
              <p className="eyebrow">AST-BRO / V4.3.0</p>
              <h1>
                WINDOWS X64 ARRIVES.
                <span>SEARCH REBUILT BY DECLARATION.</span>
              </h1>
              <p className="lede">
                Windows x64 joins macOS arm64 as a native shipped platform with tested ZIP
                distribution via npm and uv. Semantic search is re-architected around
                declaration chunks and two-phase outline ranking. Depth-bounded traversals
                now report <code>frontier_truncated</code>, oversized file reads receive
                structural maps, and all defaults unify into <code>src/defaults.rs</code>.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">Windows x64</span>
                  <span className="metric-label">native npm & uv release</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">2-Phase Search</span>
                  <span className="metric-label">declaration-based chunks</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">frontier_truncated</span>
                  <span className="metric-label">no silent depth truncation</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
              <svg viewBox="0 0 640 480" className="hero-map__svg" aria-hidden="true">
                <path d="M55 385 L185 295 L275 315 L365 205 L485 215 L595 105" />
                <path d="M105 145 L205 185 L305 145 L425 185 L515 325" />
                <path d="M125 425 L225 365 L335 375 L435 405 L565 345" />
                <path d="M275 315 L305 145" className="hero-map__minor" />
                <path d="M365 205 L435 405" className="hero-map__minor" />
                <path d="M485 215 L515 325" className="hero-map__minor" />
                <circle cx="55" cy="385" r="8" />
                <circle cx="185" cy="295" r="10" />
                <circle cx="275" cy="315" r="7" />
                <circle cx="365" cy="205" r="11" />
                <circle cx="485" cy="215" r="8" />
                <circle cx="595" cy="105" r="12" />
                <circle cx="205" cy="185" r="7" />
                <circle cx="305" cy="145" r="8" />
                <circle cx="425" cy="185" r="6" />
                <circle cx="515" cy="325" r="9" />
              </svg>
              <div className="legend-box">
                <span className="legend-box__label">v4.3.0 Engine</span>
                <p>Windows x64 CI binary distribution & two-phase declaration search</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>windows x64 / two-phase search / frontier_truncated / read hook</span>
            <span>ast-bro / v4.3.0 release overview</span>
          </div>
        </section>

        <section
          id="slide-windows"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">PLATFORM EXPANSION</p>
              <h2>FIRST-CLASS WINDOWS X64 DISTRIBUTION</h2>
            </div>
            <div className="signal-grid">
              {windowsFeatures.map((feat) => (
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
            <span>windows x64 / npm @ast-bro/cli / uv tool install / automated zip releases</span>
            <span>native cross-platform delivery</span>
          </div>
        </section>

        <section
          id="slide-search"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">RETRIEVAL ENGINE</p>
              <h2>TWO-PHASE SEMANTIC SEARCH BY DECLARATION</h2>
            </div>
            <div className="pipeline-row">
              {searchPipeline.map((step) => (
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
            <span>declaration chunks / outline pre-ranking / byte spans / reproducible ranking</span>
            <span>precise agent code retrieval</span>
          </div>
        </section>

        <section
          id="slide-truncation"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">GRAPH INTEGRITY</p>
              <h2>NO SILENT TRUNCATION: frontier_truncated</h2>
            </div>
            <div className="signal-grid">
              {truncationSignals.map((item) => (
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
            <span>frontier_truncated / display vs depth separation / defaults.rs</span>
            <span>unambiguous graph boundaries</span>
          </div>
        </section>

        <section
          id="slide-readhook"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">AGENT DEFENSE</p>
              <h2>READ HOOK FALLBACK & CANONICAL HINTS</h2>
            </div>
            <div className="signal-grid">
              {readHookSignals.map((item) => (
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
            <span>oversized file read hook / public API preservation / map hints</span>
            <span>graceful recovery from token overflows</span>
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
                <h2>SEARCH WITH EXACT BYTE OFFSETS</h2>
              </div>
              <div className="terminal-shell">
                <div className="terminal-shell__meta">
                  <span>TERMINAL EMULATOR</span>
                  <span>sb search "token-budgeted context" --limit 2</span>
                </div>
                <TerminalDemo
                  active={current === 5}
                  runId={demoRunId}
                  script={searchScript}
                  meta={{
                    title: 'ast-bro search',
                    subtitle: 'Declaration-shaped hits',
                  }}
                />
              </div>
            </div>
            <div className="demo-column">
              <div className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>RELEASE 4.3.0 CAPABILITIES</span>
                  <span>docs / windows & search</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>interactive terminal / search with byte offsets / markdown preview</span>
            <span>ast-bro declaration search in action</span>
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
              <h2>ROBUST SEARCH & CROSS-PLATFORM DELIVERY</h2>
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
              <span>windows x64</span>
              <span>two-phase search</span>
              <span>frontier_truncated</span>
              <span>read hook</span>
              <span>v4.3.0 release</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>native windows runner / outline ranking / byte offsets / defaults.rs</span>
            <span>ast-bro v4.3.0 architectural guarantees</span>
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
              <h2>RUN NATIVELY ON WINDOWS. RETRIEVE BY DECLARATION.</h2>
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
                Ship on both desktop platforms. Chunk by declarations, not arbitrary bytes. Expose true depth frontiers.
              </p>
              <p className="closing-panel__meta">
                Use: npm i -g @ast-bro/cli / sb search "&lt;query&gt;" /{' '}
                <a className="chrome-coords--link" href="#v4.2.0">
                  v4.2.0 archive
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.3.0 / windows x64 · two-phase search · frontier_truncated</span>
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

export default DeckV430
