import { useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import '../App.css'
import { LATEST, VERSIONS } from '../versions'
import { TerminalDemo, type Frame } from './TerminalDemo'
import { VersionPicker } from './VersionPicker'

const REPO = 'https://github.com/aeroxy/ast-bro'

export type Release = {
  version: string
  title: string
  lede: string
  metrics: { value: string; label: string }[]
  chips: [string, string, string]
  /** The release's diagram, imported from `src/diagrams/*.mmd`. */
  diagram: {
    title: string
    lead: string
    svg: string
    notes: { term: string; body: string }[]
  }
  changes: {
    title: string
    lead: string
    items: { title: string; body: string; tag: string; issues: number[] }[]
  }
  table: {
    title: string
    lead: string
    head: string[]
    rows: string[][]
    note: string
  }
  /** `session` is real output: lines that start with `$` are commands. */
  demo: {
    title: string
    lead: string
    command: string
    session: string
    summary: string
  }
  closing: string
}

function toScript(session: string): Frame[] {
  return session
    .trim()
    .split('\n')
    .map((line) => {
      const command = line.startsWith('$')
      const color = command ? '179' : line.startsWith('#') ? '250' : null
      return {
        delay: command ? 420 : 140,
        text: (color ? `\x1b[38;5;${color}m${line}\x1b[0m` : line) + '\r\n',
      }
    })
}

// A phone shows part of a diagram: start where the diagram starts, at the top
// of its middle.
function scrollToMiddle(el: HTMLElement | null) {
  if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
}

export function ReleaseDeck({ release }: { release: Release }) {
  const { version, diagram, changes, table, demo } = release
  const [demoRunId, setDemoRunId] = useState(0)
  const script = useMemo(() => toScript(demo.session), [demo.session])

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
              <div className="brand-subtitle">Technical Cartography</div>
            </div>
          </a>

          <nav className="site-nav" aria-label="Main navigation">
            <a href="#how" className="site-nav__link">
              How it works
            </a>
            <a href="#changes" className="site-nav__link">
              What changed
            </a>
            <a href="#compare" className="site-nav__link">
              Before and after
            </a>
            <a href="#demo" className="site-nav__link">
              Demo
            </a>
            <a href="#install" className="site-nav__link">
              Install
            </a>
          </nav>

          <div className="header-actions">
            <VersionPicker currentVersion={version} />
            <a
              className="btn btn--secondary btn--sm"
              href={REPO}
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      <main className="landing-content">
        <section className="section section--hero">
          <div className="container">
            <div className="hero-grid">
              <div className="hero-copy">
                <h1>{release.title}</h1>
                <p className="lede">{release.lede}</p>
                <div className="hero-actions">
                  <a className="btn btn--primary" href="#install">
                    Install ast-bro
                  </a>
                  <a className="btn btn--secondary" href="#how">
                    See how it works
                  </a>
                </div>
                <div className="metric-row">
                  {release.metrics.map((metric) => (
                    <article key={metric.label} className="metric-card">
                      <span className="metric-value">{metric.value}</span>
                      <span className="metric-label">{metric.label}</span>
                    </article>
                  ))}
                </div>
              </div>

              <div className="hero-map" aria-hidden="true">
                <svg viewBox="0 0 640 480" className="hero-map__svg">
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
                <div className="map-chip map-chip--a">{release.chips[0]}</div>
                <div className="map-chip map-chip--b">{release.chips[1]}</div>
                <div className="map-chip map-chip--c">{release.chips[2]}</div>
                <div className="legend-box">
                  <span className="legend-box__label">ast-bro {version}</span>
                  <p>{diagram.title}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="section section--paper-2">
          <div className="container diagram-split">
            <div className="diagram-copy">
              <div className="section-head">
                <h2>{diagram.title}</h2>
                <p className="lead">{diagram.lead}</p>
              </div>
              <dl className="diagram-notes">
                {diagram.notes.map((note) => (
                  <div key={note.term}>
                    <dt>{note.term}</dt>
                    <dd>{note.body}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div
              className="diagram"
              tabIndex={0}
              ref={scrollToMiddle}
              dangerouslySetInnerHTML={{ __html: diagram.svg }}
            />
          </div>
        </section>

        <section id="changes" className="section">
          <div className="container">
            <div className="section-head">
              <h2>{changes.title}</h2>
              <p className="lead">{changes.lead}</p>
            </div>
            <div className="signal-grid">
              {changes.items.map((item) => (
                <article key={item.title} className="signal-card">
                  <h3 className="signal-card__title">{item.title}</h3>
                  <p className="signal-card__body">{item.body}</p>
                  <div className="signal-card__footer">
                    <span className="signal-card__tag">{item.tag}</span>
                    <span className="signal-card__coord">
                      {item.issues.map((issue) => (
                        <a
                          key={issue}
                          className="issue-link"
                          href={`${REPO}/issues/${issue}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          #{issue}
                        </a>
                      ))}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="compare" className="section section--paper-2">
          <div className="container">
            <div className="section-head">
              <h2>{table.title}</h2>
              <p className="lead">{table.lead}</p>
            </div>
            <div className="data-table" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {table.head.map((cell) => (
                      <th key={cell} scope="col">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map(([name, ...cells]) => (
                    <tr key={[name, ...cells].join()}>
                      <th scope="row">{name}</th>
                      {cells.map((cell, i) => (
                        <td key={table.head[i + 1]}>
                          {cell.replace(/ s$/, '\u00a0s')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="data-table__note">{table.note}</p>
          </div>
        </section>

        <section id="demo" className="section">
          <div className="container">
            <div className="section-head">
              <h2>{demo.title}</h2>
              <p className="lead">{demo.lead}</p>
            </div>
            <div className="demo-split">
              <div className="demo-pane">
                <div className="terminal-header">
                  <div className="terminal-meta">
                    <span>Recorded output</span>
                    <span>{demo.command}</span>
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
                  script={script}
                  meta={{ title: 'ast-bro', subtitle: version }}
                />
              </div>

              <div className="demo-pane">
                <div className="markdown-surface">
                  <div className="markdown-surface__meta">
                    <span>Release summary</span>
                    <a
                      href={`${REPO}/releases/tag/${version.slice(1)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Full release notes
                    </a>
                  </div>
                  <div className="markdown-surface__body">
                    <ReactMarkdown>{demo.summary}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="install" className="section">
          <div className="container">
            <div className="section-head section-head--center">
              <h2>Install ast-bro</h2>
              <p className="lead">
                Then run <code>ast-bro install --all</code> to add it to every
                coding agent on your machine.
              </p>
            </div>
            <div className="install-grid">
              <article className="install-card">
                <span className="install-card__label">Homebrew</span>
                <code>brew install ast-bro</code>
              </article>
              <article className="install-card">
                <span className="install-card__label">npm</span>
                <code>npm i -g @ast-bro/cli</code>
              </article>
              <article className="install-card">
                <span className="install-card__label">uv</span>
                <code>uv tool install ast-bro</code>
              </article>
            </div>

            <div className="closing-panel">
              <p className="closing-panel__quote">{release.closing}</p>
              <div className="closing-panel__archive">
                <span className="closing-panel__archive-label">
                  Release versions:
                </span>
                <div className="closing-panel__links">
                  {VERSIONS.filter((v) => v !== version)
                    .slice(0, 4)
                    .map((v) => (
                      <a
                        key={v}
                        className="chrome-coords--link"
                        href={v === LATEST ? '#' : `#${v}`}
                      >
                        {v}
                      </a>
                    ))}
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
              href={REPO}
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
