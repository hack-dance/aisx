import type { JSX as LegacyJSX } from "../jsx-runtime/index.js"

/** A strict prompt keeps tag boundaries until rendered. */
export interface Prompt {
  readonly [evaluate]: () => Promise<string>
}

const evaluate = Symbol.for("aisx.strict.evaluate")
const identifier = /^[a-zA-Z_][a-zA-Z0-9_.:-]*$/

/** A group of children without an enclosing tag. */
export const Fragment = Symbol("aisx.Fragment")

/** TypeScript automatic JSX support for strict files. */
export declare namespace JSX {
  type Element = Prompt
  type ElementType = string | ((props: never) => Prompt | string | Promise<Prompt | string>)
  type IntrinsicElements = LegacyJSX.IntrinsicElements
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

async function prepare(name: string, props: object) {
  let fields: string[]
  try {
    fields = Object.keys(props)
  } catch {
    throw failure(name, "props")
  }
  return Promise.all(fields.map(async field => {
    const label = identifier.test(field) ? field : "attribute"
    return checked(name, label, async () => {
      const raw = Reflect.get(props, field)
      const value = field === "children" ? await resolveChildren(raw) : await raw
      return { field, raw, value }
    })
  }))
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

async function evaluatePrompt(value: object, name: string): Promise<string> {
  let run: Prompt[typeof evaluate]
  try {
    run = (value as Prompt)[evaluate]
    if (typeof run !== "function") throw new TypeError()
  } catch {
    throw failure(name, "children")
  }
  return run()
}

function attribute(name: string, field: string, value: unknown) {
  if (!identifier.test(field)) throw failure(name, "attribute")
  if (value == null || value === false || field === "key" || field === "ref") return ""
  if (value === true) return ` ${field}`
  if (typeof value !== "number" && typeof value !== "string") throw failure(name, field)
  return ` ${field}="${value}"`
}

/** Build a strict prompt without invoking its components. */
export function jsx<P extends object>(
  tag: string | typeof Fragment | ((props: P) => unknown),
  props: P | null
): Prompt {
  const component = typeof tag === "function"
  const name = component ? tag.name || "Component" : tag === Fragment ? "Fragment" : tag
  const valid = typeof name === "string" && identifier.test(name)
  const pending = prepare(valid ? name : "Element", props ?? {})
  // Keep the original rejection for render without a host unhandled-rejection event.
  void pending.catch(() => {})
  return {
    async [evaluate]() {
      if (!valid) throw failure("Element", "tag")
      const entries = await pending
      if (component) {
        const values = Object.fromEntries(entries.map(({ field, raw }) => [field, raw]))
        const result = await checked(name, "render", () => resolveChildren(tag(values as P)))
        return content(result, name)
      }
      const body = await content(entries.find(entry => entry.field === "children")?.value, name)
      if (tag === Fragment) return body
      const attrs = entries.map(({ field: key, value }) =>
        key === "children" ? "" : attribute(name, key, value)
      ).join("")
      return `<${name}${attrs}>${body}</${name}>`
    }
  }
}

/** Automatic runtime entry points for siblings and development builds. */
export { jsx as jsxs, jsx as jsxDEV }

/** Render a strict prompt, rejecting on invalid input or component failure. */
export async function render(prompt: Prompt): Promise<string> {
  return evaluatePrompt(prompt, "Prompt")
}
