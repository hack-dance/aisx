# aisx

Write prompts as TypeScript components. aisx renders JSX to strings, including components that load data asynchronously.

```sh
npm i aisx
# or bun add aisx
# or pnpm add aisx
```

Save this as `prompt.aisx.tsx`. The first line selects aisx for this file only.

```tsx
/** @jsxImportSource aisx */
import { render, renderAsync } from "aisx"

async function Context() {
  const count = await Promise.resolve(3)
  return <context>{count} results</context>
}

console.log(render(<system>Summarize the results.</system>))
renderAsync(<Context />).then(console.log)
```

Run `bun prompt.aisx.tsx`. With Node and TypeScript, compile the file first.

```sh
npx tsc prompt.aisx.tsx --jsx react-jsx --module node16 --target es2022 --outDir out
node out/prompt.aisx.js
```

```text
<system>Summarize the results.</system>
<context>3 results</context>
```

## Custom components

Give the function a props type. Your editor can then suggest properties and check required values and children.

```tsx
/** @jsxImportSource aisx */
type ExampleProps = { label: string; children: string }

function Example({ label, children }: ExampleProps) {
  return <example label={label}>{children}</example>
}

const prompt = <Example label="category">Equipment</Example>
console.log(prompt) // <example label="category">Equipment</example>
```

## Rendering

- A synchronous JSX expression returns a string. `render(element)` also accepts fragments and may return a promise when content is asynchronous.
- Use `await renderAsync(element)` when a component or attribute might load data. Independent promises keep their order in the output.
- Tags such as `<system>` and `<user>` produce literal tags in a string. **Role messages and adapters are coming in 0.1.0.** For now, pass the string to your provider using its own message format.

## Migrating from 0.0.4

The automatic runtime now keeps `jsx`, `jsxs` and `Fragment` local to the module. If you previously accessed these names on `globalThis`, import them from `aisx/jsx-runtime` instead. The optional `aisx/global` and `aisx/types` declarations remain available.

The packaging update keeps the same default render output. ESM imports and CommonJS requires now resolve to separate builds with matching declarations. Use the public package exports instead of importing files inside `dist`. The optional TypeScript preset selects automatic JSX. Remove old `jsxFactory` and `jsxFragmentFactory` settings if you switch to that preset.

The examples describe the updated package. If your registry still serves 0.0.4, the improved declarations and CommonJS build require the next release.

The legacy renderer can collapse whitespace, remove commas and drop rejected async sections after a warning. Text and attributes are inserted without escaping. Escape untrusted values before interpolation and keep essential data loading outside the template so failures reach your caller. Escaping and whitespace modes will be opt-in.

See [Setup](./SETUP.md) for React coexistence, the optional TypeScript preset, Bun configuration and troubleshooting.

## License

MIT
