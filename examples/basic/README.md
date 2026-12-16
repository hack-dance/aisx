# Basic legacy rendering

From the repository root, run `bun install --frozen-lockfile`, `bun run build` and `bun examples/basic/src/index.ts`.

[The components](./src/template.aisx.tsx) demonstrate typed props, mapping lists and waiting for a simulated data source. [The entry point](./src/index.ts) prints a greeting, a composed prompt and a mixed async example.

These examples use the default runtime and trusted strings. For external data or required sections, see the [strict examples](../README.md).
