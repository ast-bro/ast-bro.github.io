import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'Elixir', 'GoDocs', 'Fields', 'Tooling', 'Demo', 'System', 'Ask']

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
    title: 'def, defp, defmacro & @doc',
    body: 'Public functions (def), private functions (defp), macros (defmacro), and @doc / @spec annotations are cleanly captured without dumping function bodies.',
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
    tag: '1',
    title: 'Grouped Block Comments',
    body: 'A comment preceding a const ( ... ), var ( ... ), or type ( ... ) block is now correctly attached to the declaration group rather than its first member.',
    meta: 'src/adapters/go.rs parse_group_doc',
  },
  {
    tag: '2',
    title: 'Struct Field Documentation',
    body: 'Doc comments and inline annotations on individual struct fields and interface methods are faithfully preserved in detail signatures and full modes.',
    meta: 'src/adapters/go.rs parse_field_doc',
  },
  {
    tag: '3',
    title: '143,636 Declarations Audited',
    body: 'Tested directly against the standard library go/parser on 143,636 declarations across 1,405 real Go files: every single doc and group matches 100%.',
    meta: 'tests/go_parser_audit.rs',
  },
  {
    tag: '4',
    title: 'Unified JSON Documentation',
    body: 'JSON reports output {"doc": "...", "group_doc": "..."} aligning with Go standard compiler conventions for automated doc generators.',
    meta: 'ast-bro.map.v1',
  },
  {
    tag: '5',
    title: 'Zero Doc Leakage',
    body: 'Doc comments are strictly isolated to their owning declarations, preventing comment bleeding across adjacent const values.',
    meta: 'src/core.rs _render_decl',
  },
]

const fieldsSignals = [
  {
    tag: 'predicate',
    title: 'One _member_visible Predicate',
    body: '--no-fields was previously evaluated inconsistently across text, digest, and JSON renderers. Now every subsystem queries one shared predicate in src/core.rs.',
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
    body: 'Python @property methods are classified as property members, hiding under --no-fields while calls inside their getters remain in the call graph.',
    coord: 'src/adapters/python.rs',
  },
  {
    tag: 'markdown',
    title: 'Markdown Code Block Uniformity',
    body: 'Code blocks in Markdown files are treated as field members, disappearing consistently when --no-fields is active across all detail levels.',
    coord: 'src/adapters/markdown.rs',
  },
]

const toolingSignals = [
  {
    tag: 'mcp19',
    title: '19 MCP Tools Fully Described',
    body: 'Every single argument across all 19 MCP tools now carries an explicit schema description, ensuring LLMs generate valid parameter payloads.',
    coord: 'src/mcp/tools.rs describe_tools',
  },
  {
    tag: 'guards',
    title: 'Compile-Time Guard Tests',
    body: 'Three guard tests run on every cargo test to verify that no CLI argument or MCP property can ever ship without documentation.',
    coord: 'tests/schema_guard.rs',
  },
  {
    tag: 'dotted',
    title: 'Dotted Names in sb show',
    body: 'sb show now resolves dotted identifiers such as C# namespaces (namespace A.B) and SQL qualified tables (public.users).',
    coord: 'src/lib.rs resolve_dotted_symbol',
  },
  {
    tag: 'callgraph',
    title: 'Property Getter Call Sites',
    body: 'Calls made inside Python @property and Ruby getter methods are extracted and attributed to the caller in callers and callees.',
    coord: 'src/calls/extract.rs',
  },
]

const proofCards = [
  {
    title: '15 Languages: Elixir Support',
    body: 'Full map, digest, show, and implements support for Elixir .ex and .exs source files.',
    meta: 'src/adapters/elixir.rs',
  },
  {
    title: '100% go/parser Agreement',
    body: 'Audited across 143k real Go declarations for exact group and field comment parity.',
    meta: 'src/adapters/go.rs',
  },
  {
    title: 'Unified --no-fields Predicate',
    body: 'One central function governs field, property, and codeblock visibility across all outputs.',
    meta: 'src/core.rs _member_visible',
  },
  {
    title: '19 Documented MCP Tools',
    body: 'All MCP tool parameters carry rich descriptions, protected by build-time guard tests.',
    meta: 'src/mcp/tools.rs',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Map Elixir Applications',
    body: 'Run sb map lib/ --detail signatures across Phoenix and OTP codebases to inspect modules and protocols.',
  },
  {
    phase: 'WEEKS',
    title: 'Rely on Precise Go Docs',
    body: 'Extract Go doc comments knowing that group and struct annotations match standard go/parser output.',
  },
  {
    phase: 'MONTHS',
    title: 'Query Dotted Names',
    body: 'Use sb show for namespaced symbols like C# namespaces and SQL schemas directly.',
  },
]

const ambientNodes = [
  { x: '10%', y: '25%', size: 'lg' },
  { x: '22%', y: '65%', size: 'sm' },
  { x: '38%', y: '25%', size: 'sm' },
  { x: '52%', y: '52%', size: 'lg' },
  { x: '68%', y: '15%', size: 'sm' },
  { x: '78%', y: '65%', size: 'lg' },
  { x: '88%', y: '30%', size: 'sm' },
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

function DeckV440() {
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
          <VersionPicker currentVersion="v4.4.0" />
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
              <p className="eyebrow">AST-BRO / V4.4.0</p>
              <h1>
                ELIXIR JOINS AST-BRO.
                <span>15 LANGUAGES, ONE FILTER PREDICATE.</span>
              </h1>
              <p className="lede">
                Elixir becomes ast-bro's 15th supported language, enabling <code>sb map</code>,{' '}
                <code>digest</code>, <code>show</code>, and <code>implements</code> on <code>.ex</code> and{' '}
                <code>.exs</code> files. Go doc comments achieve 100% agreement with standard <code>go/parser</code>.
                <code>--no-fields</code> is unified under a single predicate, all 19 MCP tools gain exhaustive
                schema descriptions, and <code>show</code> adds dotted symbol lookup.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">Elixir</span>
                  <span className="metric-label">15th supported language</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">143k Decls</span>
                  <span className="metric-label">100% go/parser agreement</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">19 MCP Tools</span>
                  <span className="metric-label">fully described & guarded</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
              <svg viewBox="0 0 640 480" className="hero-map__svg" aria-hidden="true">
                <path d="M65 375 L180 285 L270 305 L370 195 L490 225 L600 95" />
                <path d="M115 135 L215 175 L315 135 L435 175 L525 315" />
                <path d="M135 415 L235 355 L345 365 L445 395 L575 335" />
                <path d="M270 305 L315 135" className="hero-map__minor" />
                <path d="M370 195 L445 395" className="hero-map__minor" />
                <path d="M490 225 L525 315" className="hero-map__minor" />
                <circle cx="65" cy="375" r="8" />
                <circle cx="180" cy="285" r="10" />
                <circle cx="270" cy="305" r="7" />
                <circle cx="370" cy="195" r="11" />
                <circle cx="490" cy="225" r="8" />
                <circle cx="600" cy="95" r="12" />
                <circle cx="215" cy="175" r="7" />
                <circle cx="315" cy="135" r="8" />
                <circle cx="435" cy="175" r="6" />
                <circle cx="525" cy="315" r="9" />
              </svg>
              <div className="legend-box">
                <span className="legend-box__label">v4.4.0 Language Engine</span>
                <p>Tree-sitter Elixir adapter & unified _member_visible predicate</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>elixir 15th language / go/parser doc parity / unified --no-fields / 19 mcp tools</span>
            <span>ast-bro / v4.4.0 release overview</span>
          </div>
        </section>

        <section
          id="slide-elixir"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">NEW LANGUAGE</p>
              <h2>FIRST-CLASS ELIXIR CODE NAVIGATION</h2>
            </div>
            <div className="signal-grid">
              {elixirFeatures.map((feat) => (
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
            <span>defmodule / defprotocol / defimpl / defmacro / @doc / @spec</span>
            <span>structural cartography for the BEAM</span>
          </div>
        </section>

        <section
          id="slide-godocs"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">COMMENT FIDELITY</p>
              <h2>100% PARITY WITH GO go/parser</h2>
            </div>
            <div className="pipeline-row">
              {goDocsPipeline.map((step) => (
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
            <span>const/var/type block comments / struct fields / go/parser verified</span>
            <span>accurate Go documentation extraction</span>
          </div>
        </section>

        <section
          id="slide-fields"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">VISIBILITY UNIFICATION</p>
              <h2>ONE _member_visible PREDICATE</h2>
            </div>
            <div className="signal-grid">
              {fieldsSignals.map((item) => (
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
            <span>centralized filter / C# properties / Python @property / Markdown blocks</span>
            <span>deterministic field hiding across all renderers</span>
          </div>
        </section>

        <section
          id="slide-tooling"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">AGENT INTEGRATION</p>
              <h2>COMPLETE SCHEMAS ACROSS 19 MCP TOOLS</h2>
            </div>
            <div className="signal-grid">
              {toolingSignals.map((item) => (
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
            <span>19 described MCP tools / build-time guard tests / dotted symbol search</span>
            <span>foolproof tooling for LLM coding agents</span>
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
                <h2>ELIXIR CONTEXT MAPPING</h2>
              </div>
              <div className="terminal-shell">
                <div className="terminal-shell__meta">
                  <span>TERMINAL EMULATOR</span>
                  <span>sb map lib/app/accounts.ex --detail signatures</span>
                </div>
                <TerminalDemo
                  active={current === 5}
                  runId={demoRunId}
                  script={elixirScript}
                  meta={{
                    title: 'ast-bro map',
                    subtitle: 'Elixir module outline',
                  }}
                />
              </div>
            </div>
            <div className="demo-column">
              <div className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>RELEASE 4.4.0 CAPABILITIES</span>
                  <span>docs / elixir & unified filters</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>interactive terminal / elixir map / markdown preview</span>
            <span>ast-bro Elixir navigation in action</span>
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
              <h2>UNIFIED FILTERING ACROSS 15 LANGUAGES</h2>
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
              <span>elixir support</span>
              <span>go/parser parity</span>
              <span>_member_visible</span>
              <span>19 mcp tools</span>
              <span>v4.4.0 release</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>15 languages / go/parser agreement / single filter predicate</span>
            <span>ast-bro v4.4.0 architectural guarantees</span>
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
              <h2>EXPLORE ELIXIR. RELY ON ACCURATE COMMENTS.</h2>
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
                Bring 15 languages under one structural roof. Never drop doc comments on grouped types. Document every tool on the wire.
              </p>
              <p className="closing-panel__meta">
                Use: sb map &lt;app.ex&gt; / sb implements &lt;Protocol&gt; /{' '}
                <a className="chrome-coords--link" href="#v4.3.0">
                  v4.3.0 archive
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.4.0 / elixir · go/parser doc parity · unified --no-fields</span>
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

export default DeckV440
