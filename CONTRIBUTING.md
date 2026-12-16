# Contributing

Use Bun 1.4.5 and Node 20, 22 or 24. Run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun run typecheck
bun run lint:check
bun run build
bun run test:node
bun run test
bun run publint
bun run attw
```

Build before testing and after changing the library. The tests use the workspace package through its public exports. Both runners use the same assertions. Node loads TSX with tsx and Bun loads it directly.

To inspect the package locally, run `npm pack ./aisx` and install the tarball in an empty project.

## Compare output with 0.0.4

After building, run `bun run compat`. Node and Bun each run the same fixtures against the registry tarball and the workspace runtime in separate processes. A mismatch reports the first differing UTF-8 byte offset and both hashes. Spaces, newlines and punctuation count.

To compare your own cases, copy `compat/fixtures.mjs` and run `node compat/check.mjs ./cases.mjs` or `bun compat/check.mjs ./cases.mjs`. Export a function returning a nonempty object of named strings or promises for strings. Use the supplied runtime for every component. Keep inputs deterministic and reserve standard output for the harness.

## Prompt authoring tools

See the [authoring guide](./docs/AGENTS.md), [portable skill](./skills/aisx-prompts/SKILL.md), [API index](./docs/api.json) and [documentation links](./llms.txt). The skill is optional. Installing the package leaves your editor and agent configuration alone.
