/** @jsxRuntime automatic */
/** @jsxImportSource aisx/strict */
import { test } from "node:test"
import { equal, rejects } from "node:assert/strict"
import { Raw, render } from "aisx/strict"

test("XML mode escapes data once and keeps component boundaries", async () => {
  async function Label() { return "a & b" }
  const value = Promise.resolve('"</item> & <script>\'')
  const prompt = <item title={value}><Label />{value}</item>
  const encoded = "&quot;&lt;/item&gt; &amp; &lt;script&gt;&apos;"
  equal(await render(prompt, { escape: "xml" }),
    `<item title="${encoded}">a &amp; b${encoded}</item>`)
})

test("each render has independent options, including through async siblings", async () => {
  const text = "one,\n\n- two & three"
  const prompt = <system>{Promise.resolve(text)}<example>{text}</example></system>
  const [original, compact] = await Promise.all([
    render(prompt, { whitespace: "preserve" }),
    render(prompt, { escape: "xml", whitespace: "collapse" })
  ])
  equal(original, `<system>${text}<example>${text}</example></system>`)
  equal(compact, "<system>one, - two &amp; three<example>one, - two &amp; three</example></system>")
})

test("Raw accepts only an explicit string and leaves neighboring data escaped", async () => {
  const prompt = <system><Raw>{"<b>\n  a & b</b>"}</Raw>{"<x>"}</system>
  equal(await render(prompt, { escape: "xml", whitespace: "collapse" }),
    "<system><b>\n  a & b</b>&lt;x&gt;</system>")
  // @ts-expect-error Raw does not accept a component or object
  await rejects(render(<Raw><example /></Raw>), { message: "aisx: Raw.children failed" })
})

test("invalid settings cannot silently disable escaping", async () => {
  // @ts-expect-error simulate an invalid JavaScript option
  await rejects(render(<user />, { escape: "typo" }), { message: "aisx: render.escape failed" })
  // @ts-expect-error simulate an invalid JavaScript option
  await rejects(render(<user />, { whitespace: "typo" }), { message: "aisx: render.whitespace failed" })
})
