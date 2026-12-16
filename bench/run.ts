import { loadavg } from "node:os"
import { createHash } from "node:crypto"
import { sizes, templates, type Task } from "./templates.ts"

const bun = process.versions.bun
const collect =
  bun ?
    () => (globalThis as unknown as { Bun: { gc(full: boolean): void } }).Bun.gc(true)
  : global.gc
if (!collect) throw Error("Use node --expose-gc")
const heap = () => process.memoryUsage().heapUsed
const jsc = "bun:jsc"
const allocator = bun ? (await import(jsc)).heapStats : undefined
const allocated = () => {
  if (!allocator) return 0
  const m = allocator().mimalloc
  return m.malloc_normal.total + m.malloc_huge.total
}
const encoder = new TextEncoder()
const target = new Uint8Array(1024 * 1024)

function parity(ref: string, result: string) {
  const a = Buffer.from(ref)
  const b = Buffer.from(result)
  let pos = 0
  while (pos < a.length && a[pos] === b[pos]) pos++
  return {
    bytes: b.length,
    sha256: createHash("sha256").update(b).digest("hex"),
    difference:
      a.equals(b) ? null : (
        {
          offset: pos,
          aisx: a.toString("utf8", pos, pos + 64),
          actual: b.toString("utf8", pos, pos + 64)
        }
      )
  }
}

async function measure(task: Task, n: number) {
  const result = await task()
  const bytes = Buffer.byteLength(result)
  function consume(value: string) {
    if (encoder.encodeInto(value, target).written !== bytes)
      throw Error("Unstable size or output too large")
  }
  for (let i = 0; i < Math.max(10, n / 5); i++) consume(await task())
  const samples = new Float64Array(n)
  collect!()
  const start = performance.now()
  for (let i = 0; i < n; i++) {
    const before = performance.now()
    const value = task()
    consume(typeof value === "string" ? value : await value)
    samples[i] = performance.now() - before
  }
  const ops = (n * 1000) / (performance.now() - start)
  samples.sort()
  const percentile = (q: number) => samples[Math.ceil(n * q) - 1]
  const batch = Math.max(1, Math.min(100, Math.floor(50000 / bytes)))
  collect!()
  const initial = allocated()
  const base = heap()
  const outputs: string[] = []
  for (let i = 0; i < batch; i++) {
    const output = await task()
    consume(output)
    outputs.push(output)
  }
  const heapDelta = (heap() - base) / batch
  const allocatorBytes = (allocated() - initial) / batch
  collect!()
  const retained = (heap() - base) / outputs.length
  if (outputs[batch - 1] !== result) throw Error("Inconsistent render")
  return {
    allocatorBytes: bun ? allocatorBytes : undefined,
    retained,
    n,
    ops,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    batch,
    heapDelta
  }
}

const smoke = process.argv.includes("--smoke")
for (let round = 0; round < (smoke ? 1 : 5); round++) {
  for (const name of Object.keys(sizes) as (keyof typeof sizes)[]) {
    const engines = templates(name)
    const reference = await engines.aisx()
    const entries = Object.entries(engines)
    entries.push(...entries.splice(0, round))
    for (const [engine, task] of entries) {
      const output = await task()
      const check = parity(reference, output)
      if (engine === "spike" && check.difference) throw Error(JSON.stringify({ name, check }))
      const n =
        name === "tiny" ? 30000
        : name.startsWith("list") ?
          sizes[name] === 10000 ?
            100
          : 300
        : name === "report-dynamic" ? 200
        : 1000
      const metrics = await measure(task, smoke ? 2 : n)
      console.log(
        JSON.stringify({
          runtime: bun ? "bun " + bun : process.version,
          load: loadavg(),
          round,
          name,
          engine,
          ...check,
          ...metrics
        })
      )
    }
  }
}
