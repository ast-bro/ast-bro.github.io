import { ReleaseDeck, type Release } from '../components/ReleaseDeck'
import diagram from '../diagrams/v4.14.0.mmd'

const release: Release = {
  version: 'v4.14.3',
  title: 'Find callers by type, not just by name',
  lede: 'A session and a socket both have a close(). When the code says which one is the session, ast-bro lists that call as a caller of Session.close and leaves the socket out. On a project the size of VS Code, the first answer now takes 20 seconds instead of 93.',
  metrics: [
    {
      value: '93 → 20 s',
      label: 'first callers query on VS Code, 4.14.1 to 4.14.2',
    },
    {
      value: '34 → 2',
      label: 'callers of one is_empty() in ast-bro itself, wrong ones gone',
    },
    {
      value: '9 wrong',
      label: 'of 47,445 new exact answers, checked with tsc, jedi and rust-analyzer',
    },
  ],
  chips: ['one shared list per name', 'session: Session', 'crate::engine::compute()'],
  diagram: {
    title: 'How a call on a value is decided',
    lead: 'The type the code states comes first. The name alone decides only when there is none.',
    svg: diagram,
    notes: [
      {
        term: 'Exact',
        body: 'One function, and the code says so. It counts as a caller.',
      },
      {
        term: 'Ambiguous',
        body: 'Several functions could be meant. The call is listed apart, as a possible caller, so nothing is hidden and nothing is guessed.',
      },
      {
        term: 'A stated type',
        body: 'An annotated parameter, local or field, self and this, or new Foo(). What a called function returns is not used.',
      },
      {
        term: 'Languages',
        body: 'Rust, Python, TypeScript and JavaScript. Go, Java, C#, Kotlin, C++, PHP and Ruby still match by name.',
      },
    ],
  },
  changes: {
    title: 'Better answers in 4.14.0, much faster in 4.14.2',
    lead: 'The call graph follows types and modules, and it keeps up with very large projects. 4.14.3 corrects squeeze.',
    items: [
      {
        title: 'Calls on a value',
        body: 'session.close() goes to Session, also when Socket has a close too. names.is_empty() on a list is no longer a call to your own is_empty.',
        tag: '4.14.0',
        issues: [277],
      },
      {
        title: 'Calls through a module',
        body: 'utils.run() and crate::engine::compute() go to that module, so two files that both have a run() are not mixed up.',
        tag: '4.14.0',
        issues: [154, 228],
      },
      {
        title: 'The Rust module tree',
        body: 'mod, self::, super:: and crate:: lead where rustc takes them, #[path] and inline modules included.',
        tag: '4.14.0',
        issues: [133, 135],
      },
      {
        title: 'JavaScript base classes',
        body: 'implements Base finds class Child extends Base {} in a .js file. Before, only TypeScript files worked.',
        tag: '4.14.0',
        issues: [304],
      },
      {
        title: 'A graph for very large projects',
        body: 'Calls are resolved on all cores, and each name and candidate list is stored once. The cache for VS Code shrinks from 1,155 MB to 208 MB. No answer changes.',
        tag: '4.14.2',
        issues: [198],
      },
      {
        title: 'C and C++ headers',
        body: 'map no longer warns about a parse error for the usual extern "C" guard in a header.',
        tag: '4.14.2',
        issues: [306],
      },
      {
        title: 'Numbers in a squeezed log',
        body: 'squeeze keeps the zeros in a log, so 0.000412 no longer comes out as 0.412. Numbers read from a squeezed log before 4.14.3 may be wrong.',
        tag: '4.14.3',
        issues: [322],
      },
      {
        title: 'Every value reads back',
        body: 'Text in a log can no longer be mistaken for one of squeeze’s tags. The 16 real logs tried all read back as they were, and 10 of them did not before.',
        tag: '4.14.3',
        issues: [323],
      },
    ],
  },
  table: {
    title: 'How long a query takes',
    lead: 'The same answers from both versions. VS Code has 16,000 TypeScript files.',
    head: ['Project', 'Query', '4.14.1', '4.14.2'],
    rows: [
      ['VS Code', 'first build', '93.5 s', '20.0 s'],
      ['VS Code', 'after a one-line edit', '67.5 s', '8.7 s'],
      ['VS Code', 'nothing changed', '2.62 s', '1.50 s'],
      ["Python's standard library", 'first build', '6.59 s', '4.16 s'],
      ["Python's standard library", 'after a one-line edit', '3.99 s', '2.01 s'],
      ['9 Rust crates', 'first build', '4.06 s', '1.55 s'],
      ['9 Rust crates', 'after a one-line edit', '2.95 s', '0.79 s'],
    ],
    note: 'Medians of 3 to 5 runs on a Linux machine with 4 cores and 8 GB. 4.14.1 nearly filled that memory on VS Code, which may have slowed it further.',
  },
  demo: {
    title: 'The same question, before and after',
    lead: 'One function closes a session and a socket. Who calls Session.close?',
    command: 'ast-bro callers Session.close',
    session: `
# main.py, lines 4 to 6
def stop(session: Session, socket: Socket):
    session.close()
    socket.close()

$ ast-bro callers Session.close     # 4.13.0
# 0 caller(s) for 'Session.close':

## 2 unresolved call site(s) naming 'Session.close' (receiver not resolvable; possible additional callers):
main.py:5     in main.py::stop recv=session  (Ambiguous)
main.py:6     in main.py::stop recv=socket  (Ambiguous)

$ ast-bro callers Session.close     # 4.14.3
# 1 caller(s) for 'Session.close':
main.py:5     depth=1 main.py::stop  (Exact)
`,
    summary: `## v4.14 in short

- A method call goes to its **receiver's type**
- A call through a module goes to **that module**
- Rust paths follow the **real module tree**
- \`callers\` on VS Code is **up to 7.8 times faster**
- No flag, default or JSON schema changed

\`\`\`bash
# Who calls this method, by type
ast-bro callers Session.close

# How does main get to compute?
ast-bro trace main compute
\`\`\`

Built largely by [@DanielLuning](https://github.com/DanielLuning), with [@enezmeric](https://github.com/enezmeric) and [@d-grund](https://github.com/d-grund).
`,
  },
  closing:
    'Ask who calls a function and get the callers, not everything that shares its name.',
}

export default function DeckV4140() {
  return <ReleaseDeck release={release} />
}
