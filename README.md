# ast-bro Website

Presentation website and landing-page deck for [ast-bro](https://github.com/aeroxy/ast-bro), a fast AST-based code navigation toolkit for source files, coding agents, and developers who want code structure without paying to read every file line-by-line.

This site is built to present the ast-bro visual identity, the `sb squeeze` story, and the broader ast-bro product surface: `map`, `show`, `digest`, `surface`, dependency graphs, call graphs, hybrid semantic code search, and reversible log compression.

## What Is ast-bro?

`ast-bro` is an AST-based code-navigation toolkit that helps humans and LLM coding agents understand unfamiliar repositories faster and with fewer tokens.

Core capabilities include:

- `diff`, `review`: AST declaration diffing across git commits and impact review against the call graph
- `log`, `blame`: follow declaration history commit-by-commit across renames and file moves
- `map`, `digest`, `show`: inspect file shape and symbol source across 16 languages without dumping full bodies, with `--rev` support
- `surface`: resolve the true public API of a package, crate, or module
- `deps`, `reverse-deps`, `cycles`, `graph`: inspect file-level dependency graphs with multi-module workspace support
- `callers`, `callees`: inspect AST-accurate symbol-level call graphs with language-scoped precision (C++ linkage, Go package, Python roots)
- `trace`: find the shortest static call path between two functions with inlined bodies
- `impact`: blast radius analysis combining callers, callees, reverse-deps, and tests
- `context`: token-budgeted relevant code extraction for LLM coding agents with `--kind` disambiguation
- `search`, `find-related`: blazing-fast hybrid BM25 + dense semantic search with bounded excerpts
- `run`: metavariable AST pattern search and rewrite with deduplicated walks
- `squeeze`: compress repetitive logs and text into a smaller reversible format

## ast-outline Rename

`ast-bro` was previously called `ast-outline`.

That rename matters for both users and search:

- `ast-outline` is the legacy project name
- `ast-bro` is the current and canonical project name
- `sb` is the short command alias
- searches for `ast outline`, `ast-outline`, `ast-bro`, `sb squeeze`, `AST code navigation`, `dependency graph`, `call graph`, and `semantic code search` should all point back to the same product story

## Local Development

```bash
bun install
bun run dev
bun run build
```

## Adding a Release

1. Add the version to the top of `src/versions.ts` and a case for it in `src/App.tsx`.
2. Copy `src/decks/DeckV4140.tsx` and fill in the new release. `ReleaseDeck` holds the layout.
3. Put the diagram of its release notes in `src/diagrams/<version>.mmd`, with an `accTitle` and an `accDescr`. `vite.config.ts` draws it as an SVG at build time, so visitors download no Mermaid and a diagram that does not parse fails the build.

Terminal sessions on a release page are real output: copied from the release notes, or recorded with that version of ast-bro.

## Main Project

- Main repo: [github.com/aeroxy/ast-bro](https://github.com/aeroxy/ast-bro)
- Main product docs: [github.com/aeroxy/ast-bro#readme](https://github.com/aeroxy/ast-bro#readme)
