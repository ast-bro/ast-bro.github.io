import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'Detail', 'Totals', 'Validate', 'Errors', 'Demo', 'System', 'Ask']

const mapStages = [
  {
    tag: 'detail',
    title: 'Three Orthogonal Axes',
    body: '--detail names|signatures|full now sits alongside visibility (--no-private, --no-fields, --no-docs) and scope (--glob, --max-members) as independently settable controls.',
    coord: 'src/lib.rs MapArgs / DetailLevel',
  },
  {
    tag: 'alias',
    title: 'digest = map --preset digest',
    body: 'digest no longer walks a parallel code path. It expands to --detail names --no-private --no-fields --max-members 50, sharing one AST walk and one JSON serializer with map.',
    coord: 'src/lib.rs Commands::Map',
  },
  {
    tag: 'cap',
    title: 'Explicit Member Capping',
    body: 'Excess members used to vanish silently. Every capped type now prints "... +N more member(s) (raise --max-members)", and JSON carries a dropped_members count that matches it exactly.',
    coord: 'src/core.rs _render_decl',
  },
  {
    tag: 'exempt',
    title: 'Free Functions Are Exempt',
    body: '_is_capped_type() only caps container kinds — class, struct, interface, record, enum, namespace. Top-level functions are never silently trimmed by --max-members.',
    coord: 'src/core.rs _is_capped_type',
  },
  {
    tag: 'private',
    title: 'Private Namespaces Fully Pruned',
    body: 'include_private = false now prunes private namespaces from the text renderer the same way the JSON filter already did — no more empty namespace shells with nothing visible inside.',
    coord: 'src/core.rs _map_eligible',
  },
  {
    tag: 'docs',
    title: 'Docs Follow Detail, Not A Separate Flag',
    body: 'include_docs is derived from DetailLevel::Full combined with --no-docs, instead of an always-on switch — signatures mode drops doc comments entirely for a tighter view.',
    coord: 'src/lib.rs run_map',
  },
]

const totalsPipeline = [
  {
    tag: '1',
    title: 'UNLIMITED Traversal',
    body: 'callers, callees, deps, and reverse-deps BFS the whole cone using one shared UNLIMITED = usize::MAX constant — the walk never stops early just because a display cap was requested.',
    meta: 'src/lib.rs UNLIMITED',
  },
  {
    tag: '2',
    title: '--limit Caps Display Only',
    body: 'The old behavior stopped the search once limit hits were collected, so headers under-reported. Now --limit trims the rendered list only after the full walk finishes.',
    meta: 'src/calls/cli.rs run_callers',
  },
  {
    tag: '3',
    title: 'Exact Header Totals',
    body: '"# 113 caller(s) for \'x\' (showing 3; raise --limit to see the rest):" — the 113 is now always the true count, never an artifact of where the walk happened to stop.',
    meta: 'src/calls/render.rs',
  },
  {
    tag: '4',
    title: 'frontier_truncated, Separately',
    body: 'Depth-bounded walks that still had edges left to follow flip frontier_truncated independently of the display truncated flag — "cut for display" and "cut for depth" no longer share one bit.',
    meta: 'ast-bro.callers.v1 / .callees.v1',
  },
  {
    tag: '5',
    title: 'Same Contract, Four Commands',
    body: 'callers, callees, deps, and reverse-deps all adopt the identical unlimited-walk / capped-display split — one mental model instead of four slightly different truncation rules.',
    meta: 'src/deps/cli.rs · src/deps/traverse.rs',
  },
]

const validateSignals = [
  {
    tag: 'check',
    title: 'is_file() Before Index::open',
    body: 'run_find_related checks the source location exists on disk before touching the index — Index::open silently falls back to a full cold build (download the embedding model, chunk the whole repo) when there is no cache.',
    coord: 'src/search/cli.rs run_find_related',
  },
  {
    tag: 'home',
    title: 'Resolves The Same home Index::open Would',
    body: 'resolve_home(path, &cwd, Marker::SearchIndex) runs first, so a file_path given relative to the repo root is not wrongly rejected just because path points at a subdirectory of it.',
    coord: 'src/search/cli.rs resolve_home',
  },
  {
    tag: 'kind',
    title: 'Directory vs Typo, Distinguished',
    body: 'A path that exists but is a directory returns BadArgument("not a file"); a path that does not exist at all returns PathNotFound("no such file") — machine consumers can branch on which.',
    coord: 'src/cli_error.rs ErrorKind',
  },
  {
    tag: 'mcp',
    title: 'Same Guard On The MCP Side',
    body: 'src/search/mcp.rs mirrors the identical is_file() / home-join check, so find_related fails fast the same way whether it is called from the CLI or over MCP.',
    coord: 'src/search/mcp.rs run_find_related',
  },
]

const errorSignals = [
  {
    tag: 'sig',
    title: 'Result<String, String> Everywhere',
    body: 'Core CLI text builders like run_callers_text now return Result<String, String> instead of an always-Ok formatted string — Err carries the message the old code used to print inline.',
    coord: 'src/mcp/tools.rs',
  },
  {
    tag: 'isError',
    title: 'isError: true, Not "# error:" Text',
    body: 'Err maps to CallResult::Error, which the MCP envelope turns into isError: true — agents no longer have to string-match a "# error:" prefix to notice a call failed.',
    coord: 'src/mcp/tools.rs CallResult::Error',
  },
  {
    tag: 'missing',
    title: 'missing_paths Rides The JSON Channel',
    body: 'JSON has no stderr and can\'t prepend a note without breaking parsers, so with_missing_paths() injects a missing_paths field into the response instead of an invalid text prefix.',
    coord: 'src/mcp/tools.rs with_missing_paths',
  },
  {
    tag: 'byte',
    title: 'Untouched Payloads Stay Byte-Identical',
    body: 'When nothing is missing, with_missing_paths() is a no-op — fully-resolved calls produce the exact same JSON they always did.',
    coord: 'src/mcp/tools.rs',
  },
]

const proofCards = [
  {
    title: 'digest Is Now map --preset digest',
    body: 'One AST walk, one JSON serializer, one --detail axis backs both commands — digest keeps its ergonomic defaults as a preset, not a fork.',
    meta: 'src/lib.rs Commands::Map',
  },
  {
    title: 'UNLIMITED Walks, Four Commands',
    body: 'callers, callees, deps, and reverse-deps share the same usize::MAX traversal constant and the same "walk full, trim at render" contract.',
    meta: 'src/lib.rs UNLIMITED',
  },
  {
    title: 'isError Native On The MCP Wire',
    body: 'Result<String, String> plus CallResult::Error means a failing tool call is signaled the way MCP expects, not disguised as a successful text response.',
    meta: 'src/mcp/tools.rs',
  },
  {
    title: 'Two New JSON Fields, Named',
    body: 'dropped_members (map) and missing_paths (partial resolves) are the versioned schemas\' only additions this release — both additive, nothing removed.',
    meta: 'ast-bro.map.v1 / ast-bro.callers.v1',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Trust The Header Total',
    body: 'Treat callers / callees / deps header counts as exact — script against them instead of re-querying with a huge --limit to find the real number.',
  },
  {
    phase: 'WEEKS',
    title: 'Branch On isError, Not Text',
    body: 'Update MCP client code that string-matched "# error:" to check the isError flag on the tool result instead.',
  },
  {
    phase: 'MONTHS',
    title: 'One Detail Axis Everywhere',
    body: 'Reach for --detail names|signatures|full on map instead of remembering which flags digest silently implied.',
  },
]

const ambientNodes = [
  { x: '10%', y: '20%', size: 'lg' },
  { x: '22%', y: '62%', size: 'sm' },
  { x: '38%', y: '28%', size: 'sm' },
  { x: '52%', y: '48%', size: 'lg' },
  { x: '66%', y: '16%', size: 'sm' },
  { x: '76%', y: '66%', size: 'lg' },
  { x: '88%', y: '32%', size: 'sm' },
]

const callersScript: Frame[] = [
  {
    delay: 180,
    text: '\x1b[38;5;179msb callers run_callers --limit 3\x1b[0m\r\n',
  },
  { delay: 420, text: '\r\n' },
  {
    delay: 300,
    text: "\x1b[38;5;250m# 113 caller(s) for 'run_callers' (showing 3; raise --limit to see the rest):\x1b[0m\r\n",
  },
  {
    delay: 180,
    text: '  fn main  src/lib.rs:739  \x1b[38;5;110m(Exact)\x1b[0m\r\n',
  },
  {
    delay: 180,
    text: '  fn dispatch_command  src/main_helpers.rs:52  \x1b[38;5;110m(Exact)\x1b[0m\r\n',
  },
  {
    delay: 180,
    text: '  fn run_cli_from_args  tests/harness.rs:18  \x1b[38;5;110m(Exact)\x1b[0m\r\n',
  },
  { delay: 300, text: '\r\n' },
  {
    delay: 260,
    text: "\x1b[38;5;250m# unattributed call sites naming 'run_callers' (2):\x1b[0m\r\n",
  },
  { delay: 160, text: '  recv=self  tests/mcp_harness.rs:44\r\n' },
  { delay: 160, text: '  recv=cli   tests/cli_harness.rs:9\r\n' },
  { delay: 420, text: '\r\n' },
  {
    delay: 320,
    text: '\x1b[38;5;179m# ast-bro.callers.v1 / total=113 shown=3 truncated=true frontier_truncated=false\x1b[0m\r\n',
  },
]

const markdownPreview = `## isError, not "# error:" text

MCP tool calls that fail now return a native error envelope instead of a
pseudo-successful string payload.

- \`Result<String, String>\` return type for CLI text builders
- \`Err\` maps to \`CallResult::Error\` → \`isError: true\`
- JSON responses gain a \`missing_paths\` field instead of a text prefix
- Fully-resolved calls stay byte-identical to the old payload

\`\`\`
sb callers run_callers --limit 3
sb map src/ --detail signatures --max-members 8
\`\`\`
`

function DeckV400() {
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
    } else {
      const element = document.querySelector(`[data-slide="${clamped}"]`)
      if (element) {
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }
    }
  }, [lastSlide])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (
        event.key === 'ArrowRight' ||
        event.key === 'ArrowDown' ||
        event.key === ' ' ||
        event.key === 'Enter' ||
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
          <VersionPicker currentVersion="v4.0.0" />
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
              <p className="eyebrow">AST-BRO / V4.0.0</p>
              <h1>
                WALK THE WHOLE CONE.
                <span>SHOW ONLY WHAT FITS.</span>
              </h1>
              <p className="lede">
                <code>sb digest</code> folds into <code>sb map --preset digest</code>,
                sharing one AST walk and a new <code>--detail</code> axis. Every graph
                traversal now walks its full cone before <code>--limit</code> trims the
                display, so header totals are exact. <code>sb find-related</code>{' '}
                rejects a typo'd path before it pays for a cold index build. And MCP
                tool failures now ride <code>isError: true</code> instead of a{' '}
                "# error:" string an agent could mistake for success.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">map + digest</span>
                  <span className="metric-label">one AST walk, --detail axis</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">UNLIMITED</span>
                  <span className="metric-label">exact totals, 4 commands</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">isError</span>
                  <span className="metric-label">native MCP error signaling</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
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
              <div className="map-chip map-chip--a">src/core.rs</div>
              <div className="map-chip map-chip--b">src/calls/traverse.rs</div>
              <div className="map-chip map-chip--c">src/mcp/tools.rs</div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>code territory / lower-third museum anchor</span>
            <span>map+digest unified / exact totals / fail-fast validation / native mcp errors</span>
          </div>
        </section>

        <section
          id="slide-detail"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">UNIFIED MAP & DIGEST</p>
              <h2>ONE WALK. ONE --DETAIL AXIS.</h2>
            </div>
            <div className="pipeline-grid">
              {mapStages.map((stage) => (
                <article key={stage.title} className="pipeline-card">
                  <div className="pipeline-card__tag">{stage.tag}</div>
                  <p className="pipeline-card__title">{stage.title}</p>
                  <p className="pipeline-card__body">{stage.body}</p>
                  <p className="pipeline-card__coord">{stage.coord}</p>
                </article>
              ))}
            </div>
            <div className="compression-strip">
              <div>
                <span className="compression-strip__label">AXES</span>
                <p>detail · visibility · scope</p>
              </div>
              <div>
                <span className="compression-strip__label">PRESET</span>
                <p>digest = --detail names --no-private --no-fields --max-members 50</p>
              </div>
              <div>
                <span className="compression-strip__label">CAP</span>
                <p>+N more member(s) · dropped_members</p>
              </div>
              <div>
                <span className="compression-strip__label">EXEMPT</span>
                <p>free functions never capped</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>src/core.rs / _render_decl, _is_capped_type / one renderer, two commands</span>
            <span>--detail names · signatures · full</span>
          </div>
        </section>

        <section
          id="slide-totals"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">EXACT TOTALS</p>
              <h2>--LIMIT TRIMS THE VIEW, NEVER THE WALK.</h2>
            </div>
            <div className="proof-grid">
              {totalsPipeline.map((step) => (
                <article key={step.tag} className="proof-card">
                  <p className="proof-card__title">
                    <code>{step.tag}</code> {step.title}
                  </p>
                  <p className="proof-card__body">{step.body}</p>
                  <p className="proof-card__meta">{step.meta}</p>
                </article>
              ))}
            </div>

            <div className="stack-strip">
              <span>UNLIMITED = usize::MAX</span>
              <span>walk full cone</span>
              <span>trim at render</span>
              <span>frontier_truncated</span>
              <span>exact header total</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>unbounded BFS / display-only limit / callers · callees · deps · reverse-deps</span>
            <span>ast-bro.callers.v1 / total is always exact</span>
          </div>
        </section>

        <section
          id="slide-validate"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame slide-frame--split">
            <div className="section-heading">
              <p className="eyebrow">FAIL-FAST VALIDATION</p>
              <h2>A TYPO SHOULDN'T PAY FOR A COLD BUILD.</h2>
            </div>
            <div className="terrain-grid">
              <div className="signal-column">
                {validateSignals.map((item) => (
                  <article key={item.title} className="signal-card">
                    <p className="signal-card__title">
                      <code>{item.tag}</code> {item.title}
                    </p>
                    <p className="signal-card__body">{item.body}</p>
                    <p className="signal-card__coord">{item.coord}</p>
                  </article>
                ))}
              </div>

              <div className="insight-panel">
                <div className="insight-panel__topline">BEFORE VS AFTER</div>
                <div className="insight-stat">
                  <span>typo'd path → cold index build</span>
                  <small>Old: a bad path still triggered an embedding-model download and a full repo chunk before failing</small>
                </div>
                <div className="insight-stat">
                  <span>typo'd path → instant reject</span>
                  <small>New: is_file() runs first — the same rejection the index-miss path would give, for free</small>
                </div>
                <div className="coord-stack">
                  <span>src/search/cli.rs</span>
                  <span>src/search/mcp.rs</span>
                  <span>PathNotFound vs BadArgument</span>
                  <span>no wasted cold build</span>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>pre-flight is_file() / resolve_home / kind-discriminated rejection</span>
            <span>same guard, CLI and MCP</span>
          </div>
        </section>

        <section
          id="slide-errors"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">MCP ERROR SIGNALING</p>
              <h2>isError: true. NOT A STRING TO PARSE.</h2>
            </div>
            <div className="proof-grid">
              {errorSignals.map((item) => (
                <article key={item.tag} className="proof-card">
                  <p className="proof-card__title">
                    <code>{item.tag}</code> {item.title}
                  </p>
                  <p className="proof-card__body">{item.body}</p>
                  <p className="proof-card__meta">{item.coord}</p>
                </article>
              ))}
            </div>

            <div className="stack-strip">
              <span>Result&lt;String, String&gt;</span>
              <span>CallResult::Error</span>
              <span>isError: true</span>
              <span>missing_paths</span>
              <span>no more "# error:" text</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>src/mcp/tools.rs / native error envelope / byte-identical happy path</span>
            <span>agents branch on isError, not string-matching</span>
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
            <div className="demo-copy">
              <div className="section-heading section-heading--tight">
                <p className="eyebrow">LIVE OUTPUT</p>
                <h2>113 CALLERS. SHOWING 3. NO GUESSING.</h2>
              </div>
              <p className="lede lede--narrow">
                <code>sb callers run_callers --limit 3</code> walks the full call
                graph, then trims the rendered list — the header total is exact
                even though only three rows print.
              </p>
              <div className="demo-facts">
                <article>
                  <span className="demo-facts__value">113 total</span>
                  <p>The full BFS runs before --limit ever touches the result set.</p>
                </article>
                <article>
                  <span className="demo-facts__value">3 shown</span>
                  <p>Display trims after the walk — the count in the header never lies.</p>
                </article>
                <article>
                  <span className="demo-facts__value">Unattributed, too</span>
                  <p>Unresolved call sites naming the target print as possible extra callers.</p>
                </article>
              </div>
            </div>

            <div className="demo-surface">
              <TerminalDemo
                key={demoRunId}
                active={current === 5}
                runId={demoRunId}
                script={callersScript}
                meta={{ title: 'sb callers', subtitle: 'live command output' }}
              />
              <div className="demo-summary">
                <article className="summary-card">
                  <span className="summary-card__label">Total</span>
                  <strong>113 exact</strong>
                </article>
                <article className="summary-card">
                  <span className="summary-card__label">Shown</span>
                  <strong>3 (--limit)</strong>
                </article>
                <article className="summary-card">
                  <span className="summary-card__label">Status</span>
                  <strong>ast-bro.callers.v1</strong>
                </article>
              </div>

              <article className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>Docs View</span>
                  <span>markdown renderer / summary surface</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </article>
            </div>
          </div>
          <div className="slide-anchor">
            <span>embedded terminal / docs summary / structured output</span>
            <span>walk full / trim display / total never lies</span>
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
              <p className="eyebrow">IMPACT & RISK</p>
              <h2>TWO NEW FIELDS. BOTH ADDITIVE.</h2>
            </div>
            <div className="proof-grid">
              {proofCards.map((card) => (
                <article key={card.title} className="proof-card">
                  <p className="proof-card__title">{card.title}</p>
                  <p className="proof-card__body">{card.body}</p>
                  <p className="proof-card__meta">{card.meta}</p>
                </article>
              ))}
            </div>

            <div className="stack-strip">
              <span>map</span>
              <span>digest</span>
              <span>UNLIMITED</span>
              <span>isError</span>
              <span>missing_paths</span>
              <span>v4.0.0 major bump</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>dropped_members + missing_paths / exact header totals / isError native</span>
            <span>scripts reading callers/callees headers should expect exact totals now</span>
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
              <h2>TRUST THE TOTAL. BRANCH ON isError.</h2>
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
                Walk the whole cone. Trim only the display. Fail fast before the
                expensive part runs.
              </p>
              <p className="closing-panel__meta">
                Use: sb map &lt;path&gt; [--detail names|signatures|full] /
                sb callers &lt;symbol&gt; --limit N / read isError, not text /{' '}
                <a className="chrome-coords--link" href="#v3.0.0">
                  v3.0.0 archive
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.0.0 / map+digest · exact totals · fail-fast · isError</span>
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
          <button
            type="button"
            onClick={() => goToSlide(current - 1)}
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => goToSlide(current + 1)}
          >
            Next
          </button>
        </div>
      </footer>
    </div>
  )
}

export default DeckV400
