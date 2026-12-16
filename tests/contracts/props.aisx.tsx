/** @jsxImportSource aisx */
import type { JSX as RuntimeJSX } from "aisx/jsx-runtime"
import { jsx, type Component, type JSXFunction } from "aisx"

interface NoteProps {
  title: string
  children: string
  count?: number
}

const Note: Component<NoteProps> = ({ title, count, children }) => (
  <context title={title} count={count}>{children}</context>
)

const example = <Note title="Item" count={2}>Summary</Note>
const custom = <catalog-entry id="A">{example}</catalog-entry>
const asyncContent = <system>{Promise.resolve("Hello")}</system>

// @ts-expect-error title is required
const missing = <Note>Summary</Note>
// @ts-expect-error count must be numeric
const wrong = <Note title="Item" count="two">Summary</Note>
// @ts-expect-error Note takes text children
const wrongChild = <Note title="Item">{42}</Note>
// @ts-expect-error automatic JSX must not install a global namespace
type Ambient = JSX.Element
// @ts-expect-error JSX factories are module exports
const factory = globalThis.jsx

// Remove the catch-all signature to verify each tag has a named completion.
type NamedTags = {
  [K in keyof RuntimeJSX.IntrinsicElements as string extends K ? never : K]: true
}
type Role = "system" | "user" | "assistant" | "context" | "example"
const tags: Pick<NamedTags, Role> = {
  system: true,
  user: true,
  assistant: true,
  context: true,
  example: true
}

const values: NoteProps = { title: "Test", children: "Summary" }
const factoryCall = jsx(Note, values)
const create: JSXFunction = jsx
const typedCall = create(Note, values)
// @ts-expect-error direct calls also require title
jsx(Note, { children: "Summary" })
