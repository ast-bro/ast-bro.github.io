import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'Show', 'Deduplication', 'Repair', 'Coverage', 'Demo', 'System', 'Ask']

const showFeatures = [
  {
    tag: 'multi',
    title: 'Multi-Target & Directory Show',
    body: 'sb show now accepts directories, multiple files, and globs in one command. Passing multiple targets queries them in parallel and stitches results cleanly.',
    coord: 'src/lib.rs Commands::Show',
  },
  {
    tag: 'glob',
    title: 'Graceful Shell-Expanded Globs',
    body: 'Unquoted globs expanded by bash/zsh (e.g. sb show src/*.rs symbol) used to crash or misinterpret args. The parser now detects trailing symbol queries across expanded paths.',
    coord: 'src/lib.rs parse_show_args',
  },
  {
    tag: 'schema',
    title: 'Updated JSON Schema (v2)',
    body: 'ast-bro.show.v2 structures outputs by queried target and file path, providing deterministic symbol lookup results for LLM tools and automated refactoring pipelines.',
    coord: 'src/core.rs ShowReport',
  },
  {
    tag: 'shebang',
    title: 'Extensionless File Fallback',
    body: 'Explicit extensionless paths fall back to shebang detection (#!/usr/bin/env node -> TS/JS, python3 -> Python) without slowing down recursive directory walks.',
    coord: 'src/file_filter.rs detect_language',
  },
]

const deduplicationSteps = [
  {
    tag: '1',
    title: 'Collect File Paths',
    body: 'walk_paths() gathers all target files from CLI arguments, expanded globs, and directory trees, which may contain redundant or overlapping references.',
    meta: 'src/lib.rs walk_paths',
  },
  {
    tag: '2',
    title: 'Canonical Identity Resolution',
    body: 'Each candidate path is mapped to its physical filesystem device and inode via file_filter::file_identity(), preventing alias confusion.',
    meta: 'src/file_filter.rs file_identity',
  },
  {
    tag: '3',
    title: 'Group & Disambiguate',
    body: 'Paths sharing the same canonical file identity are grouped together, ensuring each underlying file is processed exactly once.',
    meta: 'src/lib.rs deduplicate_walk_roots',
  },
  {
    tag: '4',
    title: 'Shortest Representation Retained',
    body: 'ast-bro preserves the shortest, cleanest path string (e.g. "src/a.rs" over "./src/a.rs" or absolute prefixes) for legible diagnostics and reports.',
    meta: 'src/lib.rs select_canonical_repr',
  },
  {
    tag: '5',
    title: 'Safe Structural Rewrites',
    body: 'Zero file corruption during sb run -p ... -r ... --write. Eliminates the duplicate rewrite passes that previously corrupted source files.',
    meta: 'src/run.rs execute_rewrites',
  },
]

const repairSignals = [
  {
    tag: 'spaces',
    title: 'Unquoted Space Rejoining',
    body: 'When a user or agent passes an unquoted path with spaces (e.g. "my folder/sub" as "my" and "folder/sub"), ast-bro detects consecutive arguments that form a real file.',
    coord: 'src/path_repair.rs rejoin_spaces',
  },
  {
    tag: 'did-you-mean',
    title: 'Contextual Did-You-Mean Hints',
    body: 'Typo\'d directory and file names are checked against real siblings using Levenshtein distance, printing actionable "did you mean: ..." hints on stderr.',
    coord: 'src/path_repair.rs suggest_path',
  },
  {
    tag: 'frontmatter',
    title: 'Markdown YAML Frontmatter',
    body: 'Files containing only YAML frontmatter (metadata headers) are now parsed as valid Markdown documents instead of being mapped as completely empty.',
    coord: 'src/adapters/markdown.rs parse_frontmatter',
  },
  {
    tag: 'exit',
    title: 'Clean Diagnostic Exit Codes',
    body: 'Path repair diagnostics write to stderr with exit code 2, preserving stdout purity for machine parsers and MCP tool callers.',
    coord: 'src/cli_error.rs handle_error',
  },
]

const coverageSignals = [
  {
    tag: 'audit',
    title: 'Scanned File Counter',
    body: 'sb run reports the exact count of scanned files even when 0 pattern matches occur, confirming whether the search scope was actually evaluated.',
    coord: 'src/run.rs run_pattern_search',
  },
  {
    tag: 'distinguish',
    title: 'Pattern Absent vs Scope Empty',
    body: 'Distinguishes between "no instances found in 420 files" and "no files matched the path filter", ending ambiguity in CI check pipelines.',
    coord: 'src/run.rs format_summary',
  },
  {
    tag: 'ast-grep',
    title: 'Metavariable Safety',
    body: 'Metavariables ($VAR, $$$SPLATS) are validated before running AST traversal, rejecting invalid query syntax before touching filesystem caches.',
    coord: 'src/run.rs compile_matcher',
  },
  {
    tag: 'metrics',
    title: 'Deterministic JSON Counts',
    body: 'JSON reports output {"files_scanned": N, "matches": M}, providing clear programmatic gates for automated agent scripts.',
    coord: 'ast-bro.run.v1',
  },
]

const proofCards = [
  {
    title: 'Multi-Target sb show',
    body: 'Accepts directories, multiple files, and globs in one command without crashing on shell expansions.',
    meta: 'src/lib.rs Commands::Show',
  },
  {
    title: 'Walk Deduplication',
    body: 'Canonical filesystem identity deduplication guarantees sb run --write never visits or mutates a file twice.',
    meta: 'src/lib.rs deduplicate_walk_roots',
  },
  {
    title: 'Smart Path Repair',
    body: 'Detects unquoted spaces and suggests close directory typos automatically on stderr.',
    meta: 'src/path_repair.rs',
  },
  {
    title: 'Markdown Frontmatter',
    body: 'YAML metadata headers in Markdown files are recognized and parsed as legitimate document blocks.',
    meta: 'src/adapters/markdown.rs',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Pass Globs to sb show',
    body: 'Query symbols across full directories: sb show "src/**/*.rs" handle_request instead of one file at a time.',
  },
  {
    phase: 'WEEKS',
    title: 'Confidently Run Rewrites',
    body: 'Execute in-place AST rewrites with sb run -p "..." -r "..." --write without fear of overlapping walk corruption.',
  },
  {
    phase: 'MONTHS',
    title: 'Automate Pattern Verification',
    body: 'Use run scanned file metrics in CI to verify that code hygiene patterns remain absent across your codebase.',
  },
]

const ambientNodes = [
  { x: '12%', y: '24%', size: 'lg' },
  { x: '26%', y: '58%', size: 'sm' },
  { x: '42%', y: '22%', size: 'sm' },
  { x: '58%', y: '52%', size: 'lg' },
  { x: '68%', y: '18%', size: 'sm' },
  { x: '82%', y: '62%', size: 'lg' },
  { x: '92%', y: '28%', size: 'sm' },
]

const showScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb show "src/adapters/*.rs" parse_file_for_hook\x1b[0m\r\n',
  },
  { delay: 360, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;110m# src/adapters/typescript.rs:42-78\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: 'pub fn parse_file_for_hook(source: &str) -> Vec<HookDeclaration> {\r\n',
  },
  {
    delay: 140,
    text: '    let mut parser = ts_parser();\r\n',
  },
  {
    delay: 140,
    text: '    let tree = parser.parse(source, None).unwrap();\r\n',
  },
  {
    delay: 140,
    text: '    extract_hooks(&tree.root_node(), source)\r\n',
  },
  { delay: 140, text: '}\r\n' },
  { delay: 300, text: '\r\n' },
  {
    delay: 240,
    text: '\x1b[38;5;110m# src/adapters/python.rs:18-46\x1b[0m\r\n',
  },
  {
    delay: 140,
    text: 'pub fn parse_file_for_hook(source: &str) -> Vec<HookDeclaration> {\r\n',
  },
  {
    delay: 140,
    text: '    let tree = py_parser().parse(source, None).unwrap();\r\n',
  },
  {
    delay: 140,
    text: '    walk_python_decls(&tree.root_node(), source)\r\n',
  },
  { delay: 140, text: '}\r\n' },
  { delay: 360, text: '\r\n' },
  {
    delay: 280,
    text: '\x1b[38;5;250m# scanned 2 target files, found 2 matching definitions\x1b[0m\r\n',
  },
]

const markdownPreview = `## Multi-Target Show & Safe Rewrites

v4.1.0 expands \`sb show\` beyond single-file restrictions while making AST
rewrites bulletproof against filesystem traversal duplication.

- \`sb show <glob> <symbol>\`: inspect implementations across multiple files
- Canonical path identity deduplication for zero-corruption \`run --write\`
- Path repair hints automatically detect unquoted spaces
- Markdown YAML frontmatter parsed as proper document blocks
- Scanned file coverage metrics on zero-match searches

\`\`\`bash
# Inspect all adapter hook implementations
sb show "src/adapters/*.rs" parse_file_for_hook

# Run structural rewrites safely without overlapping duplicate writes
sb run -p 'println!($$$ARGS)' -r 'tracing::info!($$$ARGS)' --write
\`\`\`
`

function DeckV410() {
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
          <VersionPicker currentVersion="v4.1.0" />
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
              <p className="eyebrow">AST-BRO / V4.1.0</p>
              <h1>
                MULTI-TARGET SHOW.
                <span>SAFE REWRITES, NO CORRUPTION.</span>
              </h1>
              <p className="lede">
                <code>sb show</code> now accepts directories, globs, and multiple files
                in a single query. Overlapping walk roots are deduplicated by canonical
                file identity, permanently fixing rewrite corruption in <code>sb run --write</code>.
                Smart path repair catches unquoted spaces, Markdown YAML frontmatter is
                parsed natively, and <code>run</code> reports total scanned files when no
                matches occur.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">Multi-Show</span>
                  <span className="metric-label">globs, dirs & files</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">0-Corruption</span>
                  <span className="metric-label">deduplicated rewrites</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">Path Repair</span>
                  <span className="metric-label">unquoted space heuristics</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
              <svg viewBox="0 0 640 480" className="hero-map__svg" aria-hidden="true">
                <path d="M60 380 L190 280 L290 310 L380 210 L480 230 L580 120" />
                <path d="M110 160 L210 200 L290 150 L410 180 L530 320" />
                <path d="M140 420 L240 350 L320 370 L430 390 L560 340" />
                <path d="M290 310 L290 150" className="hero-map__minor" />
                <path d="M380 210 L430 390" className="hero-map__minor" />
                <path d="M480 230 L530 320" className="hero-map__minor" />
                <circle cx="60" cy="380" r="8" />
                <circle cx="190" cy="280" r="10" />
                <circle cx="290" cy="310" r="7" />
                <circle cx="380" cy="210" r="11" />
                <circle cx="480" cy="230" r="8" />
                <circle cx="580" cy="120" r="12" />
                <circle cx="210" cy="200" r="7" />
                <circle cx="290" cy="150" r="8" />
                <circle cx="410" cy="180" r="6" />
                <circle cx="530" cy="320" r="9" />
              </svg>
              <div className="legend-box">
                <span className="legend-box__label">v4.1.0 Core Engine</span>
                <p>Canonical identity walk deduplication & multi-target AST show</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>multi-target show / walk deduplication / path repair / frontmatter</span>
            <span>ast-bro / v4.1.0 release overview</span>
          </div>
        </section>

        <section
          id="slide-show"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">SHOW CAPABILITIES</p>
              <h2>MULTI-TARGET AND GLOB SYMBOL EXTRACTION</h2>
            </div>
            <div className="signal-grid">
              {showFeatures.map((feat) => (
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
            <span>multi-target show / globs and directories / shebang detection</span>
            <span>parallel symbol inspection across repositories</span>
          </div>
        </section>

        <section
          id="slide-dedup"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">SAFETY BY DESIGN</p>
              <h2>WALK DEDUPLICATION PREVENTS REWRITE CORRUPTION</h2>
            </div>
            <div className="pipeline-row">
              {deduplicationSteps.map((step) => (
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
            <span>canonical file identity / device + inode / shortest representation</span>
            <span>bulletproof AST rewrites with sb run --write</span>
          </div>
        </section>

        <section
          id="slide-repair"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">AGENT RESILIENCE</p>
              <h2>PATH REPAIR HEURISTICS & YAML FRONTMATTER</h2>
            </div>
            <div className="signal-grid">
              {repairSignals.map((item) => (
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
            <span>unquoted spaces / Levenshtein path hints / Markdown frontmatter</span>
            <span>robust CLI error recovery for AI agents</span>
          </div>
        </section>

        <section
          id="slide-coverage"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">VERIFIABLE EXECUTION</p>
              <h2>ZERO-MATCH RUN COVERAGE & METRICS</h2>
            </div>
            <div className="signal-grid">
              {coverageSignals.map((item) => (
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
            <span>scanned file counts / pattern absent vs empty scope / metavariable check</span>
            <span>auditable code transformation pipelines</span>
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
                <h2>MULTI-FILE SHOW IN ACTION</h2>
              </div>
              <div className="terminal-shell">
                <div className="terminal-shell__meta">
                  <span>TERMINAL EMULATOR</span>
                  <span>sb show "src/adapters/*.rs" parse_file_for_hook</span>
                </div>
                <TerminalDemo
                  active={current === 5}
                  runId={demoRunId}
                  script={showScript}
                  meta={{
                    title: 'ast-bro show',
                    subtitle: 'Multi-target glob matching',
                  }}
                />
              </div>
            </div>
            <div className="demo-column">
              <div className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>RELEASE 4.1.0 CAPABILITIES</span>
                  <span>docs / show & run</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>interactive terminal / multi-target glob / markdown preview</span>
            <span>ast-bro show across multiple files</span>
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
              <h2>SAFEGUARDED CODE EXTRACTION & REWRITES</h2>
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
              <span>multi-target show</span>
              <span>walk deduplication</span>
              <span>path repair</span>
              <span>frontmatter</span>
              <span>v4.1.0 release</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>deduplication / path repair / frontmatter / run coverage</span>
            <span>ast-bro v4.1.0 architectural guarantees</span>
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
              <h2>PASS GLOBS DIRECTLY. REWRITE SAFELY.</h2>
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
                Deduplicate walks at the filesystem boundary. Allow multiple targets everywhere. Never corrupt a file during rewrites.
              </p>
              <p className="closing-panel__meta">
                Use: sb show &lt;glob&gt; &lt;symbol&gt; / sb run -p '...' -r '...' --write /{' '}
                <a className="chrome-coords--link" href="#v4.0.0">
                  v4.0.0 archive
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.1.0 / multi-show · deduplication · path repair · frontmatter</span>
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

export default DeckV410
