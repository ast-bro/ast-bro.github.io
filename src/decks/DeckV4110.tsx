import { ReleaseDeck, type Release } from '../components/ReleaseDeck'
import diagram from '../diagrams/v4.11.0.mmd'

const release: Release = {
  version: 'v4.11.0',
  title: 'See the calls made outside functions',
  lede: "A factory or a config loader that only sets a field or a constant no longer looks unused. Go methods are found in every file of their package, and Ruby's private is read the way Ruby reads it.",
  metrics: [
    { value: '6 languages', label: 'record the calls in their initializers' },
    { value: '~36,000', label: 'random Ruby classes compared with Ruby itself, 11 differ' },
    { value: '5 issues', label: 'closed, with no flag or schema change' },
  ],
  chips: ['private def helper', 'App.SEED', 'server_ops.go'],
  diagram: {
    title: 'How s.listen() finds its target',
    lead: "When several functions share the name, the caller's imports decide. For Go, its own package comes next.",
    svg: diagram,
    notes: [
      {
        term: 'Why Go is different',
        body: 'A Go file sees the rest of its package without an import. So s.listen() in server.go reaches listen in server_ops.go.',
      },
      {
        term: 'Imports come first',
        body: 'http.Get() or chi.NewRouter() names an import, so it never falls back to a function of your own package.',
      },
      {
        term: 'Inferred',
        body: 'One candidate is left, but the type of s is not known. A likely answer, marked as such.',
      },
    ],
  },
  changes: {
    title: 'What changed',
    lead: 'Three kinds of code the graph or the outline had missed.',
    items: [
      {
        title: 'Calls in initializers',
        body: 'A field, property, constant or package variable that calls something is now the source of that call, in Java, C#, Kotlin, Go, Rust and Scala.',
        tag: 'call graph',
        issues: [181],
      },
      {
        title: 'Go methods split across files',
        body: 'A method in server_ops.go belongs to the type in server.go, so show and callers find it as Server.listen.',
        tag: 'Go',
        issues: [183],
      },
      {
        title: 'Ruby visibility',
        body: "private def helper is outlined, and private :a, private_class_method and module_function follow Ruby's rules.",
        tag: 'Ruby',
        issues: [253],
      },
      {
        title: 'A tighter Explore agent',
        body: 'The Claude Code subagent that install writes gets Read, Grep, Glob and Bash, and no longer Edit and Write.',
        tag: 'by @DanielLuning',
        issues: [158, 113],
      },
    ],
  },
  table: {
    title: 'Before and after',
    lead: 'The same commands on the same files.',
    head: ['Command', '4.10.0', '4.11.0'],
    rows: [
      ['callers build', '0 callers', '1 caller, the field App.SEED'],
      ['callees Server.Start', '[unresolved] listen', 'Server::listen, Inferred'],
      ['callers Server.listen', 'no symbol matches', '1 caller, Server.Start'],
      ['show . Server.Stop', 'no symbol matching', 'srv/server_ops.go:5'],
    ],
    note: 'Initializers in TypeScript, JavaScript, Python, C++, Ruby and Elixir still have no calls.',
  },
  demo: {
    title: 'A Ruby class, read as Ruby reads it',
    lead: 'helper was missing in 4.10.0, and the visibility of make and open was wrong.',
    command: 'ast-bro map a.rb',
    session: `
$ ast-bro map a.rb               # 4.10.0
class A  L1-22
    def run()  L2-4
    def self.make()  L10-12
    attr_reader :token  L17
    private def self.open()  L19-21

$ ast-bro map a.rb               # 4.11.0
class A  L1-22
    def run()  L2-4
    private def helper()  L6-8
    private def self.make()  L10-12
    private attr_reader :token  L17
    def self.open()  L19-21
`,
    summary: `## v4.11.0 in short

- Calls in **initializers** have a caller
- **Go** methods belong to their type, in any file of the package
- **Ruby** visibility follows the interpreter
- An update after an edit **matches a rebuild** in two more cases
- No flag or JSON schema changed

\`\`\`bash
# Finds the static field that calls it
ast-bro callers build

# Finds the method, whichever file it is in
ast-bro show . Server.Stop
\`\`\`
`,
  },
  closing: 'Code that only runs at start-up is still code someone calls.',
}

export default function DeckV4110() {
  return <ReleaseDeck release={release} />
}
