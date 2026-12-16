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
