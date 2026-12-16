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

test("malformed options and throwing getters fail without exposing inputs", async () => {
  const prompt = <user>{"<x>"}</user>
  for (const value of [null, "xml", [], { escpae: "xml" }]) {
    // @ts-expect-error invalid JavaScript inputs
    await rejects(render(prompt, value), { message: "aisx: render.options failed" })
  }
  const bad = { get escape(): never { throw new Error("sensitive") } }
  await rejects(render(prompt, bad), { message: "aisx: render.escape failed" })
})

test("collapse leaves attributes intact and Raw rejects extra or promised input", async () => {
  const text = "a  b\n c"
  equal(await render(<x label={text}>{text}</x>, { whitespace: "collapse" }), '<x label="a  b\n c">a b c</x>')
  // @ts-expect-error Raw requires an explicit string
  await rejects(render(<Raw>{Promise.resolve("<x>")}</Raw>), { message: "aisx: Raw.children failed" })
  // @ts-expect-error missing props
  await rejects(render(Raw(null)), { message: "aisx: Raw.props failed" })
  // @ts-expect-error unsupported attribute
  await rejects(render(Raw({ children: "", extra: 2 })), { message: "aisx: Raw.extra failed" })
  // @ts-expect-error rejected unexpected attribute
  await rejects(render(Raw({ children: "", extra: Promise.reject("hidden") })), { message: "aisx: Raw.extra failed" })
})
