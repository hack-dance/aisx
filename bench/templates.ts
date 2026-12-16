import { jsx as current } from "aisx"
import { h } from "preact"
import { render } from "preact-render-to-string"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { jsx as spike } from "./spike.ts"

export const sizes = {
  "tiny": 1,
  "chat-context-5": 5,
  "chat-context-50": 50,
  "chat-context-200": 200,
  "extraction-static": 120,
  "report-dynamic": 500,
  "list-heavy-1000": 1000,
  "list-heavy-10000": 10000
}

type Factory = (tag: string | (() => unknown), props: Record<string, unknown>) => unknown
type Result = string | Promise<string>
type Item = { id: string; text: string }
export type Task = () => Result

export function templates(name: keyof typeof sizes, seed = 42): Record<string, Task> {
  const id = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0).toString(36)
  const items = Array.from({ length: sizes[name] }, (_, i) => ({
    id: id(),
    text: `Session ${i + 1} at hall ${id()}`
  }))
  const profile = `Guest ${id()} </profile> & <script>`
  const summary = "Asked about accessible seating"
  const instructions = Array.from(
    { length: 120 },
    (_, i) =>
      `Rule ${i + 1}. Match catalog field ${id()} to a labeled equipment specification. Preserve the unit and omit uncertain values.`
  ).join(" ")
  const tables = Array.from({ length: 5 }, (_, i) =>
    items
      .slice(0, [35, 80, 150, 320, 500][i])
      .map(row => `- ${row.id} ${row.text} ${id()}`)
      .join("\n")
  )
  const context = [
    ["identity", "Help guests plan a visit"],
    ["date", "2030-11-14"],
    ["zone", "UTC"],
    ["locale", "en"],
    ["currency", "EUR"],
    ["region", "North"],
    ["access", "Step free"],
    ["preferences", "Afternoon"],
    ["orders", items[0].id],
    ["returns", "None"],
    ["limits", "Four seats"],
    ["availability", "Verify before answering"],
    ["tools", "Use the calendar for dates"],
    ["policy", "Confirm changes"],
    ["tone", "Concise"],
    ["fallback", "Ask for the session number"]
  ]
  function tree(jsx: Factory, loaded?: string[]) {
    const tag = (t: string, children: unknown) => jsx(t, { children })
    const row = ({ id, text }: Item) => jsx("entry", { id, children: text })
    if (name === "tiny") return tag("task", items[0].text)
    if (name.startsWith("list")) return tag("list", items.map(row))
    if (name === "extraction-static")
      return tag("extract", [
        tag("rules", instructions),
        tag("field", items[0].id),
        tag("document-text", items[0].text)
      ])
    if (name === "report-dynamic")
      return tag(
        "system",
        tables.map(t => tag("records", t))
      )
    const block = (t: string, v: string) => jsx(() => tag(t, v), {})
    const load = (t: string, v: string, i: number) =>
      loaded ? block(t, loaded[i]) : jsx(async () => tag(t, await Promise.resolve(v)), {})
    return jsx(
      () =>
        tag("system", [
          ...context.map(([t, v]) => block(t, v)),
          jsx(() => tag("account", [load("profile", profile, 0), load("summary", summary, 1)]), {}),
          jsx(() => tag("calendar", tag("events", items.map(row))), {})
        ]),
      {}
    )
  }
  function literal() {
    if (name === "tiny") return `<task>${items[0].text}</task>`
    if (name === "extraction-static")
      return `<extract><rules>${instructions}</rules><field>${items[0].id}</field><document-text>${items[0].text}</document-text></extract>`
    if (name === "report-dynamic")
      return `<system>${tables.map(t => `<records>${t}</records>`).join("")}</system>`
    const entries = items.map(r => `<entry id="${r.id}">${r.text}</entry>`).join("")
    if (name.startsWith("list")) return `<list>${entries}</list>`
    return data().then(
      ([p, s]) =>
        `<system>${context.map(([t, v]) => `<${t}>${v}</${t}>`).join("")}<account><profile>${p}</profile><summary>${s}</summary></account><calendar><events>${entries}</events></calendar></system>`
    )
  }
  function join(loaded?: string[]) {
    const out: string[] = []
    if (name === "tiny") return ["<task>", items[0].text, "</task>"].join("")
    if (name === "extraction-static")
      return [
        "<extract><rules>",
        instructions,
        "</rules><field>",
        items[0].id,
        "</field><document-text>",
        items[0].text,
        "</document-text></extract>"
      ].join("")
    if (name === "report-dynamic")
      return ["<system><records>", tables.join("</records><records>"), "</records></system>"].join(
        ""
      )
    if (loaded) {
      out.push("<system>")
      for (const [t, v] of context) out.push("<", t, ">", v, "</", t, ">")
      out.push(
        "<account><profile>",
        loaded[0],
        "</profile><summary>",
        loaded[1],
        "</summary></account><calendar><events>"
      )
    } else out.push("<list>")
    for (const row of items) out.push('<entry id="', row.id, '">', row.text, "</entry>")
    out.push(loaded ? "</events></calendar></system>" : "</list>")
    return out.join("")
  }
  const data = () => Promise.all([Promise.resolve(profile), Promise.resolve(summary)])
  const withData = (fn: (loaded?: string[]) => string) =>
    name.startsWith("chat") ? data().then(fn) : fn()
  const preact = ((tag, props) => h(tag as string, props)) as Factory
  const react = ((tag, props) => createElement(tag as string, props)) as Factory
  return {
    aisx: () => tree(current as Factory) as Result,
    spike: () => tree(spike as Factory) as Result,
    literal,
    join: () => withData(join),
    preact: () => withData(v => render(tree(preact, v) as ReturnType<typeof h>)),
    react: () =>
      withData(v => renderToStaticMarkup(tree(react, v) as ReturnType<typeof createElement>))
  }
}
