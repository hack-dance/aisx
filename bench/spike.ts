type Props = Record<string, unknown>
type Output = string | Promise<string>
export const Fragment = "Fragment"

function compact(value: string) {
  if (!/(^\s|\s$|,|[^\S ]|  | >|> | <)/.test(value)) return value
  return value
    .trim()
    .replace(/>\s*,\s*</g, "><")
    .replace(/,\s*</g, "<")
    .replace(/>\s*,/g, ">")
    .replace(/\s+/g, " ")
    .replace(/\s+>/g, ">")
    .replace(/>\s+/g, ">")
    .replace(/\s+</g, "<")
    .replace(/,([^,\s])/g, "$1")
    .replace(/([^,\s]),/g, "$1")
}

function drop(error: unknown) {
  console.warn("Dropped section", error)
  return ""
}

function attribute(name: string, value: unknown) {
  if (value === false || value === undefined) return ""
  if (value === true) return " " + name
  return ` ${name}="${value instanceof Date ? value.toISOString() : String(value)}"`
}

/** Eager JSX factory. Allocate a continuation only for an unresolved slot. */
export function jsx(tag: string | ((props: Props) => Output), props: Props = {}): Output {
  if (typeof tag === "function") {
    const value = tag(props)
    return value instanceof Promise ? value.then(compact, drop) : compact(String(value))
  }
  let start = tag === Fragment ? "" : "<" + tag
  let pending: Output[] | undefined
  if (tag !== Fragment) {
    for (const name in props) {
      if (name === "children" || name === "key" || name === "ref" || !Object.hasOwn(props, name))
        continue
      const value = props[name]
      if (value instanceof Promise) {
        pending ??= [start]
        pending.push(value.then(v => attribute(name, v), drop))
      } else if (pending) pending.push(attribute(name, value))
      else start += attribute(name, value)
    }
    if (pending) pending.push(">")
    else start += ">"
  }
  const end = tag === Fragment ? "" : "</" + tag + ">"
  const children = props.children
  if (Array.isArray(children)) {
    for (const child of children) {
      if (child instanceof Promise) {
        pending ??= [start]
        pending.push(child.then(String, drop))
      } else if (pending) pending.push(String(child ?? ""))
      else start += String(child ?? "")
    }
  } else if (children instanceof Promise) {
    pending ??= [start]
    pending.push(children.then(String, drop))
  } else if (children) {
    if (pending) pending.push(String(children))
    else start += String(children)
  }
  if (!pending) return compact(start + end)
  return Promise.all(pending).then(parts => compact(parts.join("") + end))
}

export const jsxs = jsx
export const jsxDEV = jsx
export const render = (children: unknown) => jsx(Fragment, { children })
export default { render, jsx, jsxs, Fragment }
