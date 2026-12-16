/** Options are scoped to one strict render. */
export interface RenderOptions {
  /** Encode text and attribute values as XML entities. Defaults to none. */
  escape?: "none" | "xml"
  /** Preserve input strings or collapse runs of whitespace in text. */
  whitespace?: "preserve" | "collapse"
}

const entities: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
}

function encode(value: string, options: RenderOptions) {
  return options.escape === "xml" ? value.replace(/[&<>"']/g, ch => entities[ch]) : value
}

const raw = Symbol.for("aisx.strict.raw")

/** Insert a reviewed markup literal without escaping or whitespace changes. */
export function Raw(props: { children: string }): Prompt {
  return { [node]: { tag: raw, pending: prepare(props) } }
}

const node = Symbol.for("aisx.strict.node")

/** A strict prompt keeps tag boundaries until rendered. */
export interface Prompt {
  readonly [node]: {
    readonly tag: string | typeof raw | typeof Fragment | ((props: never) => unknown)
    readonly pending: ReturnType<typeof prepare>
  }
}

type Scalar = string | number | boolean | null | undefined
type Content = Scalar | Prompt | readonly Children[]

/** Values accepted as strict component results and nested children. */
export type Children = Content | Promise<Content>

type Props = { children?: Children; [key: string]: Children }

const identifier = /^[a-zA-Z_][a-zA-Z0-9_.:-]*$/

/** A group of children without an enclosing tag. */
export const Fragment = Symbol.for("aisx.strict.Fragment")

/** TypeScript automatic JSX support for strict files. */
export declare namespace JSX {
  type Element = Prompt
  type ElementType = string | ((props: never) => Children)
  interface IntrinsicElements {
    /** Instructions for the conversation. */
    system: Props
    /** Input from the user. */
    user: Props
    /** A previous or example response. */
    assistant: Props
    /** Supporting information inside a message. */
    context: Props
    /** A demonstration of the expected output. */
    example: Props
    [tag: string]: Props
  }
  interface ElementChildrenAttribute {
    children: unknown
  }
}

function failure(name: string, field: string) {
  return new Error(`aisx: ${name}.${field} failed`)
}

// Keep errors thrown by user code outside the diagnostic, including their cause.
async function checked<T>(name: string, field: string, read: () => T): Promise<Awaited<T>> {
  try {
    return await read()
  } catch {
    throw failure(name, field)
  }
}

// Start observing sibling promises together, even when render is called later.
async function resolveChildren(input: unknown, ancestors: unknown[] = []): Promise<unknown> {
  const value = await input
  if (!Array.isArray(value)) return value
  if (ancestors.includes(value)) throw new TypeError()
  return Promise.all(value.map(child => resolveChildren(child, [...ancestors, value])))
}

async function prepare(props: object) {
  let fields: string[]
  try {
    fields = Object.keys(props)
  } catch {
    return { failed: "props" }
  }
  try {
    const entries = await Promise.all(fields.map(async field => {
      try {
        const raw: unknown = Reflect.get(props, field)
        const value = field === "children" ? await resolveChildren(raw) : await raw
        return { field, raw, value }
      } catch {
        throw field
      }
    }))
    return { entries }
  } catch (field) {
    return { failed: typeof field === "string" && identifier.test(field) ? field : "attribute" }
  }
}

async function content(input: unknown, name: string, options: RenderOptions): Promise<string> {
  const value = await checked(name, "children", () => input)
  if (value == null || typeof value === "boolean") return ""
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value)
    return encode(options.whitespace === "collapse" ? text.replace(/\s+/g, " ") : text, options)
  }
  if (Array.isArray(value)) {
    return (await Promise.all(value.map(child => content(child, name, options)))).join("")
  }
  if (typeof value === "object") return evaluatePrompt(value, name, options)
  throw failure(name, "children")
}

async function resolveNode(value: object, parent: string) {
  const { tag, prepared } = await checked(parent, "children", async () => {
    const { tag, pending } = (value as Prompt)[node]
    return { tag, prepared: await pending }
  })
  if (tag === raw) {
    if (!prepared.entries) throw failure("Raw", prepared.failed)
    for (const { field } of prepared.entries) {
      if (field !== "children" && field !== "key" && field !== "ref") {
        throw failure("Raw", identifier.test(field) ? field : "attribute")
      }
    }
    const literal = prepared.entries.find(entry => entry.field === "children")?.raw
    if (typeof literal !== "string") throw failure("Raw", "children")
    return { kind: "raw", literal } as const
  }
  const component = typeof tag === "function"
  const valid = component || tag === Fragment || (typeof tag === "string" && identifier.test(tag))
  const name = component ? componentName(tag) : typeof tag === "string" ? tag : "Fragment"
  if (!valid) throw failure("Element", "tag")
  if (!prepared.entries) throw failure(name, prepared.failed)
  const entries = prepared.entries
  if (component) {
    const values = Object.fromEntries(entries.map(({ field, raw }) => [field, raw]))
    const result = await checked(name, "render", () => resolveChildren(tag(values as never)))
    return { kind: "component", name, children: result } as const
  }
  const children = entries.find(entry => entry.field === "children")?.value
  return { kind: "tag", tag, name, entries, children } as const
}

async function evaluatePrompt(value: object, parent: string, options: RenderOptions): Promise<string> {
  const section = await resolveNode(value, parent)
  if (section.kind === "raw") return section.literal
  const { name, children } = section
  const body = await content(children, name, options)
  if (section.kind === "component") return body
  const { tag, entries } = section
  if (tag === Fragment) return body
  const attrs = entries.map(({ field: key, value }) =>
    key === "children" ? "" : attribute(name, key, value, options)
  ).join("")
  return `<${name}${attrs}>${body}</${name}>`
}

function attribute(name: string, field: string, value: unknown, options: RenderOptions) {
  if (!identifier.test(field)) throw failure(name, "attribute")
  if (value == null || value === false || field === "key" || field === "ref") return ""
  if (value === true) return ` ${field}`
  if (typeof value !== "number" && typeof value !== "string") throw failure(name, field)
  return ` ${field}="${encode(String(value), options)}"`
}

function componentName(component: { name: string }): string {
  try {
    const label = component.name.replace(/^(?:bound )+/, "")
    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(label)) return label
  } catch {
    // Diagnostic metadata can be unavailable, for example on a proxy.
  }
  return "Component"
}

/** Build a strict prompt without invoking its components. */
export function jsx<P extends object>(
  tag: string | typeof Fragment | ((props: P) => unknown),
  props: P | null
): Prompt {
  return { [node]: { tag, pending: prepare(props ?? {}) } }
}

/** Automatic runtime entry points for siblings and development builds. */
export { jsx as jsxs, jsx as jsxDEV }

function settings(options: RenderOptions): RenderOptions {
  let field = "options"
  let escape: RenderOptions["escape"]
  let whitespace: RenderOptions["whitespace"]
  try {
    if (!options || typeof options !== "object" || Array.isArray(options) ||
        Reflect.ownKeys(options).some(key => key !== "escape" && key !== "whitespace")) {
      throw new TypeError()
    }
    field = "escape"
    escape = options.escape
    field = "whitespace"
    whitespace = options.whitespace
  } catch {
    throw failure("render", field)
  }
  if (escape === undefined) escape = "none"
  if (whitespace === undefined) whitespace = "preserve"
  if (escape !== "none" && escape !== "xml") throw failure("render", "escape")
  if (whitespace !== "preserve" && whitespace !== "collapse") throw failure("render", "whitespace")
  return { escape, whitespace }
}

/** Render a strict prompt, rejecting on invalid input or component failure. */
export async function render(prompt: Prompt, options: RenderOptions = {}): Promise<string> {
  return evaluatePrompt(prompt, "Prompt", settings(options))
}

/** One text message with a role defined by its outer JSX tag. */
export interface Message {
  role: "system" | "user" | "assistant"
  content: string
}

async function collect(input: unknown, options: RenderOptions): Promise<Message[]> {
  if (input == null || typeof input === "boolean") return []
  if (Array.isArray(input)) {
    return (await Promise.all(input.map(child => collect(child, options)))).flat()
  }
  if (typeof input !== "object") throw failure("messages", "role")
  const section = await resolveNode(input, "messages")
  if (section.kind === "raw") throw failure("messages", "role")
  if (section.kind === "component") return collect(section.children, options)
  const { tag, entries, children } = section
  if (tag === Fragment) return collect(children, options)
  if (tag !== "system" && tag !== "user" && tag !== "assistant") {
    throw failure("messages", "role")
  }
  for (const { field } of entries) {
    if (field !== "children" && field !== "key" && field !== "ref") {
      throw failure(tag, identifier.test(field) ? field : "attribute")
    }
  }
  return [{ role: tag, content: await content(children, tag, options) }]
}

/** Collect ordered top-level roles without parsing the rendered text. */
export async function renderMessages(prompt: Prompt, options: RenderOptions = {}): Promise<Message[]> {
  if (!prompt || typeof prompt !== "object" || Array.isArray(prompt)) {
    throw failure("messages", "prompt")
  }
  const messages = await collect(prompt, settings(options))
  if (messages.length === 0) throw failure("messages", "role")
  return messages
}
