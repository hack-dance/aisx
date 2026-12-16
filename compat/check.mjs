import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { fileURLToPath, pathToFileURL } from "node:url"
import { resolve } from "node:path"

const digest = bytes => createHash("sha256").update(bytes).digest("hex")

function compare(name, before, after) {
  const a = Buffer.from(before)
  const b = Buffer.from(after)
  if (a.equals(b)) return
  let index = 0
  while (index < Math.min(a.length, b.length) && a[index] === b[index]) index++
  throw new Error(`${name} differs at byte ${index} (SHA-256 ${digest(a)} vs ${digest(b)})`)
}

// Run each version in its own process. Older releases install global JSX factories.
function capture(specifier, fixture) {
  const args = [fileURLToPath(import.meta.url), "--capture", specifier, fixture]
  const stdout = execFileSync(process.execPath, args, { maxBuffer: 16 * 1024 * 1024, stdio: "pipe" })
  return JSON.parse(stdout.toString("utf8"))
}

if (process.argv[2] === "--capture") {
  const runtime = await import(process.argv[3] + "/jsx-runtime")
  const { default: fixtures } = await import(process.argv[4])
  const cases = Object.entries(await fixtures(runtime))
  assert.ok(cases.length > 0, "Expected at least one fixture")
  const outputs = await Promise.all(cases.map(async ([name, value]) => {
    const text = await value
    assert.equal(typeof text, "string", `${name} must render to a string`)
    return [name, text]
  }))
  process.stdout.write(JSON.stringify(outputs))
} else {
  const fixture = process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href :
    new URL("./fixtures.mjs", import.meta.url).href
  assert.throws(() => compare("space", "é a", "é  a"), /byte 3/)
  assert.notEqual(import.meta.resolve("aisx-legacy/jsx-runtime"), import.meta.resolve("aisx/jsx-runtime"))
  const before = capture("aisx-legacy", fixture)
  const after = new Map(capture("aisx", fixture))
  assert.equal(before.length, after.size)
  for (const [name, text] of before) {
    assert.ok(after.has(name), `Missing fixture ${name}`)
    compare(name, text, after.get(name))
  }
  console.log(`${before.length} fixtures matched aisx 0.0.4 byte for byte`)
}
