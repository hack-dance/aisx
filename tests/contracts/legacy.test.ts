import { test } from "node:test"
import { equal, deepEqual } from "node:assert/strict"
import { jsx } from "aisx"

test("a rejected child is observed while attributes are still loading", async () => {
  const slow = new Promise(resolve => setTimeout(() => resolve("ok"), 20))
  const element = jsx("item", { state: slow, children: [Promise.reject("unavailable"), "text"] })
  equal(await element, '<item state="ok">text</item>')
})

test("legacy warnings identify the failed section without copying rejected values", async () => {
  const original = console.warn
  const warnings: unknown[][] = []
  console.warn = (...args) => warnings.push(args)
  try {
    async function Missing(): Promise<string> {
      throw new Error("sensitive input")
    }
    equal(await jsx(Missing, {}), "")
    equal(await jsx("item", { total: Promise.reject(new Error("sensitive input")) }), '<item total=""></item>')
    deepEqual(warnings, [
      ["aisx: Missing.render failed, using empty output"],
      ["aisx: item.total failed, using empty output"]
    ])
  } finally {
    console.warn = original
  }
})

test("the legacy entry points use the default factories", async () => {
  equal((await import("aisx/legacy")).jsx, jsx)
  equal((await import("aisx/legacy/jsx-runtime")).jsx, jsx)
  equal((await import("aisx/legacy/jsx-dev-runtime")).jsxDEV, jsx)
})
