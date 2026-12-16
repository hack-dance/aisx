const node = Symbol.for("aisx.strict.node")

/** A strict prompt keeps tag boundaries until rendered. */
export interface Prompt {
  readonly [node]: {
    readonly tag: string | typeof Fragment | ((props: never) => unknown)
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
    system: Props
    user: Props
    assistant: Props
    context: Props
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

async function content(input: unknown, name: string): Promise<string> {
  const value = await checked(name, "children", () => input)
  if (value == null || typeof value === "boolean") return ""
  if (typeof value === "string" || typeof value === "number") return String(value)
  if (Array.isArray(value)) {
    return (await Promise.all(value.map(child => content(child, name)))).join("")
  }
  if (typeof value === "object") return evaluatePrompt(value, name)
  throw failure(name, "children")
}

async function evaluatePrompt(value: object, parent: string): Promise<string> {
  const { tag, prepared } = await checked(parent, "children", async () => {
    const { tag, pending } = (value as Prompt)[node]
    return { tag, prepared: await pending }
  })
  const component = typeof tag === "function"
  const valid = component || tag === Fragment || (typeof tag === "string" && identifier.test(tag))
  const name = component ? componentName(tag) : typeof tag === "string" ? tag : "Fragment"
  if (!valid) throw failure("Element", "tag")
  if (!prepared.entries) throw failure(name, prepared.failed)
  const entries = prepared.entries
  if (component) {
    const values = Object.fromEntries(entries.map(({ field, raw }) => [field, raw]))
    const result = await checked(name, "render", () => resolveChildren(tag(values as never)))
    return content(result, name)
  }
  const body = await content(entries.find(entry => entry.field === "children")?.value, name)
  if (tag === Fragment) return body
  const attrs = entries.map(({ field: key, value }) =>
    key === "children" ? "" : attribute(name, key, value)
  ).join("")
  return `<${name}${attrs}>${body}</${name}>`
}

function attribute(name: string, field: string, value: unknown) {
  if (!identifier.test(field)) throw failure(name, "attribute")
  if (value == null || value === false || field === "key" || field === "ref") return ""
  if (value === true) return ` ${field}`
  if (typeof value !== "number" && typeof value !== "string") throw failure(name, field)
  return ` ${field}="${value}"`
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

/** Render a strict prompt, rejecting on invalid input or component failure. */
export async function render(prompt: Prompt): Promise<string> {
  return evaluatePrompt(prompt, "Prompt")
}
