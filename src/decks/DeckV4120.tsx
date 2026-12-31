import { ReleaseDeck, type Release } from '../components/ReleaseDeck'
import diagram from '../diagrams/v4.12.0.mmd'

const release: Release = {
  version: 'v4.12.0',
  title: 'Did you mean run_impact?',
  lede: 'A name that matches nothing now comes back with the closest names that do exist. And show skips the files that cannot hold a name, so a rare one is found in 0.29 seconds across 8,529 files.',
  metrics: [
    { value: '1.9 → 0.3 s', label: 'show for a rare name in 8,529 files' },
    { value: '1.8 → 0.6 s', label: 'show for a typo, suggestion included' },
    { value: '8 commands', label: 'suggest names, on the command line and in MCP' },
  ],
  chips: ['run_impcat', 'run_impact', 'main-helpers.rs'],
  diagram: {
    title: 'What show does with each file',
    lead: 'It reads before it parses, and it parses again only when nothing matched.',
    svg: diagram,
    notes: [
      {
        term: 'Reading is cheap',
        body: "A declaration's name is in its file's text. A file without the name cannot declare it, so it is not parsed.",
      },
      {
        term: 'Near',
        body: 'The same name once case, _ and - are set aside, or a few edits away. At most five, closest first.',
      },
      {
        term: 'Still an error',
        body: 'The command exits with 2 and names what you may have meant. It never answers for a name you did not type.',
      },
    ],
  },
  changes: {
    title: 'What changed',
    lead: 'Two issues closed. A wrong name costs one retry instead of a search.',
    items: [
      {
        title: 'Did you mean',
        body: 'show, log, implements, callers, callees, trace, impact and context name the declarations a typo or a naming convention away.',
        tag: 'suggestions',
        issues: [297],
      },
      {
        title: 'Suggestions that work',
        body: 'They come from the names the lookup searched, through the same filters. Paste one back and it resolves.',
        tag: 'suggestions',
        issues: [297],
      },
      {
        title: 'Path repair',
        body: 'src/main_helpers.rs is found for src/main-helpers.rs, and so is a file named in the wrong case.',
        tag: 'paths',
        issues: [297],
      },
      {
        title: 'show reads before it parses',
        body: 'A file whose text cannot hold the name is not parsed. 1,200 real names gave byte-identical output in 4.11.0 and 4.12.0.',
        tag: 'speed',
        issues: [298],
      },
    ],
  },
  table: {
    title: 'How long show takes',
    lead: 'The packages folder of anomalyco/opencode, 8,529 files.',
    head: ['Name', '4.11.0', '4.12.0'],
    rows: [
      ['a rare name, in 1 file', '1.90 s', '0.29 s'],
      ['a common name, in 71 files', '1.88 s', '0.81 s'],
      ['a typo, suggestion included', '1.81 s', '0.63 s'],
      ['a naming slip, suggestion included', '1.88 s', '0.78 s'],
      ['a name that is nowhere', '1.80 s', '0.69 s'],
    ],
    note: 'Best of five runs on macOS arm64.',
  },
  demo: {
    title: 'A typo, answered',
    lead: 'The hint comes first, spelled so it can be pasted back.',
    command: 'ast-bro show src run_impcat',
    session: `
$ ast-bro show src run_impcat
error: no symbol matching 'run_impcat' in 3 file(s) searched
  Did you mean \`run_impact\`?
  Suffix matching is supported: try 'Type.method' or check \`ast-bro map <target>\` for the declared names.

$ ast-bro callers Player.run_impact
error: no symbol matches 'Player.run_impact'
  \`run_impact\` is declared as \`run_impact\`
  Try a more specific suffix like 'Type.method', or \`ast-bro search\` to locate the name.
`,
    summary: `## v4.12.0 in short

- A missed name gets **up to five suggestions**
- \`--json\` lists them under \`suggestions\`
- A missed path is **repaired** across case, \`-\` and \`_\`
- \`show\` over a folder is **2 to 6 times faster**
- No flag or default changed

\`\`\`bash
# A typo now tells you the name
ast-bro show src run_impcat

# Works for types too
ast-bro implements LanguageAdaptor src
\`\`\`
`,
  },
  closing: 'A wrong name should cost one retry, not a search.',
}

export default function DeckV4120() {
  return <ReleaseDeck release={release} />
}
