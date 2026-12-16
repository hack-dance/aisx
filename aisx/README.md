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
- Tags such as `<system>` and `<user>` produce literal tags in a string. For role-tagged arrays, see [Messages](#messages).

## Strict rendering

For prompts that must fail if a section is missing, use the strict runtime in each prompt file. It requires TypeScript 5.1 or newer for JSX components that return strings or promises.

```tsx
/** @jsxImportSource aisx/strict */
import { render } from "aisx/strict"

async function Count() {
  return <context total={Promise.resolve(3)}>Results</context>
}

const prompt = <system><Count /></system>
render(prompt).then(console.log, error => console.error(error.message))
```

Strict JSX builds a prompt. Its own `render` runs the components and returns a promise. Handle rejections before sending anything. A rejected attribute reports `aisx: context.total failed`. An exception inside a component reports `aisx: Count.render failed`. These messages leave out values and the original exception. Use static tag and prop names.

Strict tags accept text, numbers, nested prompts, arrays and promises as children. They omit nulls and booleans, keep zero and preserve the strings they receive. Attributes accept strings, numbers, booleans and promises for those values. Pass structured data through a typed component first. Keep strict and legacy components in separate trees.

### Escaping and whitespace

Strict rendering preserves strings and leaves them unescaped by default. Select XML escaping for external data. This encodes ampersands, angle brackets and both quotes in text and attribute values. It preserves the tags built by the runtime.

```tsx
/** @jsxImportSource aisx/strict */
import { Raw, render } from "aisx/strict"

const input = "</context> & more"
const prompt = <context><Raw>{"<label>Source</label>"}</Raw>{input}</context>
render(prompt, { escape: "xml", whitespace: "preserve" }).then(console.log)
```

Only use `Raw` for a trusted markup string. It bypasses both options. Treat documents as data and keep instructions separate. Escaping protects tag boundaries but cannot prevent a model from following instructions in the text.

Use string expressions for paragraphs because a JSX compiler can fold literal whitespace. With `whitespace: "collapse"` each run of whitespace within a text value becomes one space. Attributes and commas stay intact.

## Messages

Use strict JSX and `renderMessages` to get ordered `{ role, content }` records. The outer roles come from the JSX tree. Text that looks like a tag stays inside its original message.

```tsx
/** @jsxImportSource aisx/strict */
import { renderMessages, toModelMessages } from "aisx/messages"

const turns = (
  <>
    <system>Extract the product name.</system>
    <user><context>{"Lamp & stand"}</context></user>
  </>
)
renderMessages(turns, { escape: "xml" }).then(messages => {
  console.log(JSON.stringify(toModelMessages(messages)))
})
```

Use one or more top-level `system`, `user` or `assistant` tags, optionally inside fragments and components. Put attributes on inner tags. Nested tags stay in the content. A failed component rejects the request.

The optional `toModelMessages` adapter keeps system text and wraps user and assistant text in AI SDK text parts. It requires no SDK dependency. It supports text only.

## Migrating from 0.0.4

The default import source keeps legacy formatting. You can also select it explicitly with `/** @jsxImportSource aisx/legacy */` and import from `aisx/legacy`. Warnings for dropped sections now identify the section and field without printing the rejected value.

The automatic runtime now keeps `jsx`, `jsxs` and `Fragment` local to the module. If you previously accessed these names on `globalThis`, import them from `aisx/jsx-runtime` instead. The optional `aisx/global` and `aisx/types` declarations remain available.

The packaging update keeps the same default render output. ESM imports and CommonJS requires now resolve to separate builds with matching declarations. Use the public package exports instead of importing files inside `dist`. The optional TypeScript preset selects automatic JSX. Remove old `jsxFactory` and `jsxFragmentFactory` settings if you switch to that preset.

The strict runtime, message adapter and updated declarations require aisx 0.1.0. See the [changelog](https://github.com/hack-dance/aisx/blob/main/CHANGELOG.md) for the full list of changes.

The legacy renderer can collapse whitespace, remove commas and drop rejected async sections after a warning. Text and attributes are inserted without escaping. Escape untrusted values before interpolation and keep essential data loading outside the template so failures reach your caller. Use the strict runtime for opt-in escaping and whitespace control.

See [Setup](./SETUP.md) for React coexistence, the optional TypeScript preset, Bun configuration and troubleshooting.

See the [runnable examples](https://github.com/hack-dance/aisx/tree/main/examples) for catalog extraction and report generation. The [agent guide](https://github.com/hack-dance/aisx/blob/main/docs/AGENTS.md) covers testing and debugging.

## License

MIT
