import { strictEqual } from "node:assert"
import { test } from "node:test"
import { jsx as legacy } from "aisx"
import { jsx as spike } from "./spike.ts"
const jsx = process.env.SPIKE ? spike : legacy

const cases: [string, unknown, string][] = [
  ["zero", 0, "0"],
  ["empty", "", ""],
  ["empty with sibling", ["", "x"], "x"],
  ["omissions", [null, undefined, false], ""],
  ["object", { x: 1 }, '{"x":1}'],
  ["text", "</a> & <script>", "&lt;/a&gt; &amp; &lt;script&gt;"],
  ["layout", "one\n\n- two", "one\n\n- two"],
  ["commas", "a,b", "a,b"]
]
for (const [name, children, expected] of cases) {
  test(name, async () => strictEqual(await jsx("a", { children }), `<a>${expected}</a>`))
}
test("quoted attribute", async () => {
  strictEqual(await jsx("a", { title: '"' }), '<a title="&quot;"></a>')
})
test("rejected section", async () => {
  const section = async () => {
    throw new Error("missing section")
  }
  await (await import("node:assert")).rejects(async () => jsx(section, {}), /missing section/)
})
