import { ReleaseDeck, type Release } from '../components/ReleaseDeck'
import diagram from '../diagrams/v4.13.0.mmd'

const release: Release = {
  version: 'v4.13.0',
  title: 'C joins in, headers included',
  lede: 'ast-bro reads .c and .h files: their outline, their includes and their callers. And a Rust call into std or another crate no longer counts as a call to your own function.',
  metrics: [
    { value: '16', label: 'languages, now that C is one of them' },
    { value: '0.84 s', label: 'to build the graph of aws-lc, 663 C files' },
    {
      value: '27 → 2',
      label: 'callers of LineIndex.new in ast-bro itself, wrong ones gone',
    },
  ],
  chips: ['#include "util.h"', 'extern "C"', '[external] std::fs::read'],
  diagram: {
    title: 'What a bare call in a .c file can reach',
    lead: 'C and C++ share one call graph, with the limits C sets.',
    svg: diagram,
    notes: [
      {
        term: 'static',
        body: 'A static function takes no call from another .c file, also when only an earlier prototype says static.',
      },
      {
        term: 'C++ members and namespaces',
        body: 'C cannot call them. So a libc read() in a .c file is not taken for your app::read.',
      },
      {
        term: 'extern "C"',
        body: 'It makes a function in a C++ namespace callable from C, so the call counts again.',
      },
    ],
  },
  changes: {
    title: 'What changed',
    lead: 'Three issues closed, two of them by first-time contributors.',
    items: [
      {
        title: 'C, and .h headers',
        body: '.c files are outlined and join the dependency and call graphs. .h is read as C++, so the classes of a project that keeps them in .h files show up.',
        tag: 'by @d-grund',
        issues: [235],
      },
      {
        title: 'C and C++ together',
        body: 'They share one call graph. A C call never reaches a class member, nor a function in a C++ namespace unless it is extern "C".',
        tag: 'by @d-grund',
        issues: [235],
      },
      {
        title: 'Rust paths outside the project',
        body: 'std::fs::read(), String::new() and calls into other crates are marked [external] instead of being guessed at by their last name.',
        tag: 'by @DanielLuning',
        issues: [145],
      },
      {
        title: 'Windows line endings',
        body: 'ast-bro install no longer takes a file that was converted to CRLF for one you edited, and a CRLF file stays CRLF.',
        tag: 'by @enezmeric',
        issues: [257],
      },
    ],
  },
  table: {
    title: 'Before and after',
    lead: 'The same commands on the same files.',
    head: ['Command', '4.12.0', '4.13.0'],
    rows: [
      ['map util.h', '0 parseable files', 'a struct and a function'],
      ['callees ring_push', 'no symbol matches', '2 callees, both Exact'],
      ['reverse-deps util.h', 'no importers', 'main.c and ring.c'],
      ["callers LineIndex.new, on ast-bro's own source", '27 callers', '2 callers'],
    ],
    note: 'Function prototypes are not outlined yet, so the plain declarations of a header are missing from map.',
  },
  demo: {
    title: 'A C header, its users and its callers',
    lead: 'Three commands on a small ring buffer.',
    command: 'ast-bro map util.h',
    session: `
$ ast-bro map util.h
# util.h ([tiny], 7 lines, 169 chars, 1 types, 1 methods, 2 fields)
struct ring  L3
    int head  L3
    int tail  L3

int clamp(int x)  L5

$ ast-bro callees ring_push
# 2 callee(s) for 'ring.c::ring_push':
ring.c:4     util.h::clamp  (Exact)
ring.c:4     ring.c::next  (Exact)

$ ast-bro reverse-deps util.h
util.h ← imported by: (2 total)
  main.c
  ring.c
`,
    summary: `## v4.13.0 in short

- **C** is supported: \`.c\`, and \`.h\` with the C++ grammar
- C and C++ are **one family** in the call graph
- \`std\` and other crates are **external** in Rust
- \`install\` copes with **CRLF** files
- No flag, default or JSON schema changed

\`\`\`bash
# Who includes this header?
ast-bro reverse-deps util.h

# Search and rewrite C by syntax
ast-bro run -p 'free($X)' --lang c
\`\`\`
`,
  },
  closing: 'Headers are code too. Now they show up in the map.',
}

export default function DeckV4130() {
  return <ReleaseDeck release={release} />
}
