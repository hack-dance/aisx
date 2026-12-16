import { test } from "node:test"
import { equal } from "node:assert/strict"
import { readFileSync } from "node:fs"

test("the published entries provide the functions listed in the API index", async () => {
  const index = JSON.parse(readFileSync(new URL("../../docs/api.json", import.meta.url), "utf8"))
  const entries: Record<string, string[]> = index.functions
  for (const [specifier, functions] of Object.entries(entries)) {
    const runtime = await import(specifier)
    for (const name of functions) {
      equal(typeof runtime[name], "function", specifier + " " + name)
    }
  }
  for (const source of Object.keys(index.jsxSources)) {
    const runtime = await import(source + "/jsx-runtime")
    equal(typeof runtime.jsx, "function")
    equal(typeof runtime.jsxs, "function")
  }
})
