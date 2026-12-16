# Prompt examples

Run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun run build
bun examples/basic/src/index.ts
bun examples/prompts/index.ts
```

- [Basic](./basic/src/template.aisx.tsx) composes a system prompt with a greeting and a simulated async lookup using legacy formatting.
- [Catalog extraction](./prompts/catalog.aisx.tsx) keeps the document in its own user message and escapes tag delimiters. Validate the model's output separately.
- [Report](./prompts/report.aisx.tsx) keeps table order stable and uses a string expression for markdown line breaks. JSX can fold whitespace before a renderer sees it.

Run the strict examples with Node by compiling TSX first.

```sh
node_modules/.bin/tsc examples/prompts/index.ts --strict --types node --jsx react-jsx --module node16 --target es2022 --outDir dist/examples
node dist/examples/index.js
```

The examples construct strings and messages locally. No model access is needed.
