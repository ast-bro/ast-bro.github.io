import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { TerminalDemo, type Frame } from '../components/TerminalDemo'
import { VersionPicker } from '../components/VersionPicker'

const slideLabels = ['Overview', 'ElixirGraph', 'ExUnit', 'Isolation', 'PiAgent', 'Demo', 'System', 'Ask']

const elixirGraphFeatures = [
  {
    tag: 'deps',
    title: 'Full Elixir Dependency Graph',
    body: 'deps, reverse-deps, cycles, and graph now parse .ex and .exs files. Imports, aliases, and module references resolve to physical files across the project.',
    coord: 'src/deps/resolver/elixir.rs',
  },
  {
    tag: 'calls',
    title: 'Elixir Call Graph & Arity',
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
    tag: '1',
    title: 'ExUnit Blocks as Declarations',
    body: 'ExUnit test, setup, setup_all, and describe macros are recognized as first-class declarations in sb map and the AST index.',
    meta: 'src/adapters/elixir.rs extract_exunit',
  },
  {
    tag: '2',
    title: 'Tests Register as Callers',
    body: 'Any function invoked inside an ExUnit test block is registered with a test caller edge, creating bidirectional links between tests and code.',
    meta: 'src/calls/extract.rs link_test_callers',
  },
  {
    tag: '3',
    title: 'callers --tests Filtering',
    body: 'Running sb callers Function.name --tests surfaces only the test cases exercising that function, perfect for test impact analysis.',
    meta: 'src/calls/cli.rs run_callers',
  },
  {
    tag: '4',
    title: 'impact --mode tests',
    body: 'sb impact Module.action --mode tests predicts every ExUnit test file and individual test case that could break when editing that module.',
    meta: 'src/impact.rs compute_test_impact',
  },
  {
    tag: '5',
    title: 'Isolated Test Scope',
    body: 'Test fixtures and test helpers do not pollute production public surface reports emitted by sb surface.',
    meta: 'src/surface/filter.rs',
  },
]

const isolationSignals = [
  {
    tag: 'families',
    title: 'Strict Language Families',
    body: 'Bare calls are locked to candidates in the caller\'s language family: TypeScript/TSX/JavaScript form one family; Java/Kotlin/Scala form another.',
    coord: 'src/calls/resolve.rs check_language_family',
  },
  {
    tag: 'zero-leak',
    title: 'Zero Cross-Language Leakage',
    body: 'Eliminates cases where a JavaScript dispatch() call could falsely resolve to a Python dispatch() function in polyglot codebases.',
    coord: 'src/calls/resolve.rs filter_candidates',
  },
  {
    tag: 'dotted',
    title: 'Expanded Dotted Queries',
    body: 'Queries with dots (e.g. Module.func or namespace.class) search hierarchical symbol tables with prefix-aware indexing.',
    coord: 'src/core.rs SymbolTable::lookup_dotted',
  },
  {
    tag: 'cache',
    title: 'One-Time Graph Rebuild',
    body: 'The graph cache automatically detects the schema update and rebuilds once to re-index language family boundaries.',
    coord: 'src/graph_cache/shared.rs',
  },
]

const piAgentSignals = [
  {
    tag: 'target-pi',
    title: 'sb install --target pi',
    body: 'Introduced native installer target for the Pi coding agent, configuring permissions, tool bindings, and agent workflow guidelines.',
    coord: 'src/install/pi.rs',
  },
  {
    tag: 'prompt',
    title: 'Curated Agent Guidelines',
    body: 'Installs optimized token-saving instructions guiding the Pi agent to prefer sb digest, sb impact, and sb context before file reads.',
    coord: 'src/install/prompt.rs',
  },
  {
    tag: 'hooks',
    title: 'Transparent Fallback Hooks',
    body: 'Configures tool invocation hooks so oversized tool returns receive structured ast-bro navigation indexes automatically.',
    coord: 'src/hook/pi_hook.rs',
  },
  {
    tag: 'ecosystem',
    title: 'Multi-Agent Support',
    body: 'Pi joins Claude Code, Cursor, OpenCode, and Cline as a supported agent environment with dedicated CLI installation.',
    coord: 'src/install/targets.rs',
  },
]

const proofCards = [
  {
    title: 'Full Elixir Dependency & Call Graph',
    body: 'deps, reverse-deps, callers, callees, trace, impact, and context fully operational on Elixir OTP code.',
    meta: 'src/deps/resolver/elixir.rs',
  },
  {
    title: 'ExUnit Test Caller Integration',
    body: 'ExUnit test blocks map as declarations; callers --tests and impact --mode tests pinpoint test blast radius.',
    meta: 'src/adapters/elixir.rs',
  },
  {
    title: 'Language-Family Isolation',
    body: 'Bare calls never cross language family boundaries (TS/JS family, JVM family), preventing false polyglot links.',
    meta: 'src/calls/resolve.rs',
  },
  {
    title: 'sb install --target pi',
    body: 'One-click installer and workflow instructions for the Pi coding agent ecosystem.',
    meta: 'src/install/pi.rs',
  },
]

const roadmap = [
  {
    phase: 'NOW',
    title: 'Trace Elixir Systems',
    body: 'Use sb trace and sb impact across Phoenix and Elixir backends to understand OTP gen_server message paths.',
  },
  {
    phase: 'WEEKS',
    title: 'Targeted Test Runs',
    body: 'Run sb impact <func> --mode tests before submitting PRs to run only the relevant ExUnit test files.',
  },
  {
    phase: 'MONTHS',
    title: 'Install for Pi Agents',
    body: 'Equip Pi agent instances with sb install --target pi for token-efficient autonomous coding.',
  },
]

const ambientNodes = [
  { x: '14%', y: '24%', size: 'lg' },
  { x: '26%', y: '64%', size: 'sm' },
  { x: '40%', y: '28%', size: 'sm' },
  { x: '54%', y: '48%', size: 'lg' },
  { x: '66%', y: '16%', size: 'sm' },
  { x: '78%', y: '68%', size: 'lg' },
  { x: '88%', y: '34%', size: 'sm' },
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

function DeckV460() {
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
          <VersionPicker currentVersion="v4.6.0" />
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
              <p className="eyebrow">AST-BRO / V4.6.0</p>
              <h1>
                FULL ELIXIR GRAPH.
                <span>LANGUAGE ISOLATION & AGENT SUPPORT.</span>
              </h1>
              <p className="lede">
                Elixir graduates from outline maps to full dependency and call graph navigation:
                <code>deps</code>, <code>cycles</code>, <code>callers</code>, <code>trace</code>,{' '}
                <code>impact</code>, and <code>context</code>. ExUnit tests become first-class callers
                for surgical impact analysis. Strict language family boundaries block cross-language
                call leakage, and <code>sb install --target pi</code> adds support for the Pi agent.
              </p>
              <div className="metric-row">
                <article className="metric-card">
                  <span className="metric-value">Elixir Graph</span>
                  <span className="metric-label">deps, callers & trace</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">ExUnit Tests</span>
                  <span className="metric-label">impact --mode tests</span>
                </article>
                <article className="metric-card">
                  <span className="metric-value">Zero Leak</span>
                  <span className="metric-label">strict language isolation</span>
                </article>
              </div>
            </div>

            <div className="hero-map">
              <svg viewBox="0 0 640 480" className="hero-map__svg" aria-hidden="true">
                <path d="M55 385 L175 295 L260 315 L350 205 L470 225 L585 105" />
                <path d="M105 145 L205 185 L305 145 L425 185 L515 325" />
                <path d="M125 425 L225 365 L335 375 L435 405 L565 345" />
                <path d="M260 315 L305 145" className="hero-map__minor" />
                <path d="M350 205 L435 405" className="hero-map__minor" />
                <path d="M470 225 L515 325" className="hero-map__minor" />
                <circle cx="55" cy="385" r="8" />
                <circle cx="175" cy="295" r="10" />
                <circle cx="260" cy="315" r="7" />
                <circle cx="350" cy="205" r="11" />
                <circle cx="470" cy="225" r="8" />
                <circle cx="585" cy="105" r="12" />
                <circle cx="205" cy="185" r="7" />
                <circle cx="305" cy="145" r="8" />
                <circle cx="425" cy="185" r="6" />
                <circle cx="515" cy="325" r="9" />
              </svg>
              <div className="legend-box">
                <span className="legend-box__label">v4.6.0 Graph Engine</span>
                <p>Elixir OTP call graph resolver & language family boundaries</p>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>elixir dependencies / elixir call graph / exunit test callers / pi agent</span>
            <span>ast-bro / v4.6.0 release overview</span>
          </div>
        </section>

        <section
          id="slide-elixirgraph"
          ref={(element) => {
            sectionRefs.current[1] = element
          }}
          data-slide="1"
          className={`slide ${current === 1 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">GRAPH CARTOGRAPHY</p>
              <h2>FULL ELIXIR DEPENDENCIES & CALL GRAPH</h2>
            </div>
            <div className="signal-grid">
              {elixirGraphFeatures.map((feat) => (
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
            <span>module resolution / import only/except / arity matching / static trace</span>
            <span>deep call intelligence across Elixir OTP architectures</span>
          </div>
        </section>

        <section
          id="slide-exunit"
          ref={(element) => {
            sectionRefs.current[2] = element
          }}
          data-slide="2"
          className={`slide ${current === 2 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">TEST IMPACT</p>
              <h2>EXUNIT TEST CALLERS & BLAST RADIUS</h2>
            </div>
            <div className="pipeline-row">
              {exUnitPipeline.map((step) => (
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
            <span>exunit declarations / test callers / impact --mode tests / isolated surface</span>
            <span>targeted testing for Elixir refactoring</span>
          </div>
        </section>

        <section
          id="slide-isolation"
          ref={(element) => {
            sectionRefs.current[3] = element
          }}
          data-slide="3"
          className={`slide ${current === 3 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">POLYGLOT FIDELITY</p>
              <h2>LANGUAGE-FAMILY ISOLATION ENFORCEMENT</h2>
            </div>
            <div className="signal-grid">
              {isolationSignals.map((item) => (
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
            <span>language families / TS+JS family / JVM family / zero polyglot leakage</span>
            <span>clean boundaries across multi-language repositories</span>
          </div>
        </section>

        <section
          id="slide-piagent"
          ref={(element) => {
            sectionRefs.current[4] = element
          }}
          data-slide="4"
          className={`slide ${current === 4 ? 'is-active' : ''}`}
        >
          <div className="slide-frame">
            <div className="section-heading">
              <p className="eyebrow">AGENT ECOSYSTEM</p>
              <h2>PI CODING AGENT INTEGRATION</h2>
            </div>
            <div className="signal-grid">
              {piAgentSignals.map((item) => (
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
            <span>install --target pi / agent guidelines / fallback hooks / multi-agent ecosystem</span>
            <span>empowering autonomous coding agents</span>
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
                <h2>EXUNIT TEST IMPACT IN ACTION</h2>
              </div>
              <div className="terminal-shell">
                <div className="terminal-shell__meta">
                  <span>TERMINAL EMULATOR</span>
                  <span>sb impact App.Accounts.create_user --mode tests</span>
                </div>
                <TerminalDemo
                  active={current === 5}
                  runId={demoRunId}
                  script={elixirCallersScript}
                  meta={{
                    title: 'ast-bro impact',
                    subtitle: 'ExUnit test impact analysis',
                  }}
                />
              </div>
            </div>
            <div className="demo-column">
              <div className="markdown-surface">
                <div className="markdown-surface__meta">
                  <span>RELEASE 4.6.0 CAPABILITIES</span>
                  <span>docs / elixir call graph</span>
                </div>
                <div className="markdown-surface__body">
                  <ReactMarkdown>{markdownPreview}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
          <div className="slide-anchor">
            <span>interactive terminal / elixir test impact / markdown preview</span>
            <span>ast-bro test blast radius</span>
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
              <h2>TOTAL GRAPH COVERAGE FOR ELIXIR</h2>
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
              <span>elixir deps</span>
              <span>elixir callers</span>
              <span>exunit impact</span>
              <span>language families</span>
              <span>v4.6.0 release</span>
            </div>
          </div>
          <div className="slide-anchor">
            <span>elixir OTP graph / exunit test declarations / family boundary isolation</span>
            <span>ast-bro v4.6.0 architectural guarantees</span>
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
              <h2>MAP ELIXIR SYSTEMS. AUDIT TEST BLAST RADIUS.</h2>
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
                Full graph traversals for Elixir. ExUnit tests treated as callers. Strict language boundaries everywhere.
              </p>
              <p className="closing-panel__meta">
                Use: sb impact &lt;module&gt; --mode tests / sb install --target pi /{' '}
                <a className="chrome-coords--link" href="#v4.5.0">
                  v4.5.0 archive
                </a>
              </p>
            </div>
          </div>
          <div className="slide-anchor">
            <span>museum print lower third / centered metadata / controlled negative space</span>
            <span>ast-bro / v4.6.0 / elixir graph · exunit callers · language isolation · pi</span>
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

export default DeckV460
