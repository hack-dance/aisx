/** @jsxRuntime automatic */
/** @jsxImportSource aisx/strict */
import { test } from "node:test"
import { equal, rejects } from "node:assert/strict"
import { jsx, render } from "aisx/strict"

const privateText = "confidential prompt text"
function fail(): never {
  throw new Error(privateText)
}

test("strict prompts support async components, fragments and custom tags", async () => {
  async function Title({ value }: { value: string }) {
    return <title>{value}</title>
  }
  const prompt = <><Title value="Book" /><item id={Promise.resolve(2)}>Text</item></>
  equal(await render(prompt), '<title>Book</title><item id="2">Text</item>')
})

test("component failures omit the thrown message and input", async () => {
  function Broken({ text }: { text: string }): string {
    throw new Error(text)
  }
  async function Loader() {
    return fail()
  }
  await rejects(render(<Broken text={privateText} />), { message: "aisx: Broken.render failed" })
  await rejects(render(<system><Loader /></system>), { message: "aisx: Loader.render failed" })
})

test("rejections identify the exact attribute, child or component prop", async () => {
  function Search({ query }: { query: Promise<string> }) {
    return <context>{query}</context>
  }
  await rejects(render(<item title={Promise.reject(privateText)} />), {
    message: "aisx: item.title failed"
  })
  await rejects(render(<user>Start{Promise.reject(privateText)}</user>), {
    message: "aisx: user.children failed"
  })
  await rejects(render(<Search query={Promise.reject(privateText)} />), {
    message: "aisx: Search.query failed"
  })
})

test("invalid inputs and getters never expose values", async () => {
  // @ts-expect-error raw objects are invalid strict children
  await rejects(render(<user>{{ data: privateText }}</user>), { message: "aisx: user.children failed" })
  // @ts-expect-error raw objects are invalid strict attributes
  await rejects(render(<context data={{ text: privateText }} />), { message: "aisx: context.data failed" })
  await rejects(render(jsx("invalid tag", {})), { message: "aisx: Element.tag failed" })
  await rejects(render(jsx("item", { get amount() { return fail() } })), {
    message: "aisx: item.amount failed"
  })
})

test("a delayed render still observes nested rejections immediately", async () => {
  const prompt = <system>{["first", [Promise.reject(privateText)]]}</system>
  await new Promise(resolve => setTimeout(resolve, 10))
  await rejects(render(prompt), { message: "aisx: system.children failed" })
})

test("a component reads the original promised prop and getters run once", async () => {
  let reads = 0
  const request = Promise.resolve("text")
  function Item({ query }: { query: Promise<string> }) {
    equal(query, request)
    return <item>{query}</item>
  }
  const prompt = jsx(Item, { get query() { reads++; return request } })
  equal(await render(prompt), "<item>text</item>")
  equal(reads, 1)
})

test("invalid root and cyclic child arrays reject with a field", async () => {
  // @ts-expect-error JavaScript callers can pass a legacy string by mistake
  await rejects(render(privateText), { message: "aisx: Prompt.children failed" })
  const children: unknown[] = []
  children.push(children)
  // @ts-expect-error unknown arrays require validation before rendering
  await rejects(render(<context>{children}</context>), { message: "aisx: context.children failed" })
})

test("function names are diagnostic labels, not intrinsic tags", async () => {
  function $Section() { return <context>Text</context> }
  const Bound = $Section.bind(null)
  equal(await render(<$Section />), "<context>Text</context>")
  equal(await render(<Bound />), "<context>Text</context>")
  function $Failure(): string { return fail() }
  await rejects(render(<$Failure />), { message: "aisx: $Failure.render failed" })
  const anonymous = Object.defineProperty($Failure, "name", { value: privateText })
  await rejects(render(jsx(anonymous, {})), { message: "aisx: Component.render failed" })
})

test("strict components are deferred and can return conditional or list content", async () => {
  let calls = 0
  function Optional({ show }: { show: boolean }) {
    calls++
    return show ? <x /> : null
  }
  const Zero = () => 0
  const List = async () => [<Zero />, false, null, "a,b\n  c"]
  const prompt = <context enabled hidden={false} missing={null}><Optional show={false} /><List /></context>
  equal(calls, 0)
  equal(await render(prompt), "<context enabled>0a,b\n  c</context>")
  equal(calls, 1)
})

test("a foreign object cannot supply a render callback", async () => {
  const foreign = { [Symbol.for("aisx.strict.evaluate")]: fail }
  await rejects(render(jsx("user", { children: foreign })), { message: "aisx: user.children failed" })
})
