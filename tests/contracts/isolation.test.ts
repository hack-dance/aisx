import { strictEqual } from "node:assert"
import { test } from "node:test"

test("automatic JSX leaves host globals alone", async () => {
  const names = ["jsx", "jsxs", "Fragment"]
  const before = names.map(name => Reflect.get(globalThis, name))
  await import("aisx")
  await import("aisx/jsx-runtime")
  await import("aisx/jsx-dev-runtime")
  for (const [i, name] of names.entries()) {
    strictEqual(Reflect.get(globalThis, name), before[i])
  }
})
