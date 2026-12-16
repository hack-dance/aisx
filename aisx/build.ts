import { cp, rm, writeFile } from "node:fs/promises"
import { $ } from "bun"

await rm("dist", { recursive: true, force: true })

// Both graphs use .js specifiers. The nearest package.json selects the module format.
await $`tsc -p tsconfig.json`
await $`tsc -p tsconfig.json --module commonjs --moduleResolution node --outDir dist/cjs`
await writeFile("dist/cjs/package.json", JSON.stringify({ type: "commonjs" }))
for (const dir of ["dist", "dist/cjs"]) {
  await cp("src/global.d.ts", `${dir}/global.d.ts`)
}
await cp("src/tsconfig/aisx.json", "dist/tsconfig/aisx.json")
