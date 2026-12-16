import { test } from "node:test"
import { equal } from "node:assert/strict"
import { jsx, type RenderTreeContext } from "aisx"

test("an explicit context still exposes its text child", () => {
  const context: RenderTreeContext = { isRoot: true }
  equal(jsx("item", { children: "text" }, context), "<item>text</item>")
  equal(context.tree?.name, "item")
  equal(context.tree?.childNodes.length, 1)
})

test("legacy property access and async attributes work with text children", async () => {
  let reads = 0
  const props = { get children() { return String(++reads) }, id: Promise.resolve(4) }
  equal(await jsx("item", props), '<item id="4">3</item>')
})

test("already formatted leaves and normalization boundaries stay distinct", () => {
  equal(jsx("x", { children: "A B" }), "<x>A B</x>")
  equal(jsx("x", { children: "  A   B,\r\n C　" }), "<x>A B C</x>")
  equal(jsx("x", { children: "a,b" }), "<x>ab</x>")
})
