import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"

// Port the upstream suite at run time so assertions cannot drift.
const output = "build"
mkdirSync(output, { recursive: true })
writeFileSync(output + "/jsx-runtime.ts", 'export * from "../spike.ts"')
writeFileSync(output + "/jsx-dev-runtime.ts", 'export * from "../spike.ts"')
for (const name of readdirSync("../tests/src")) {
  if (!/\.tsx?$/.test(name)) continue
  const source = readFileSync("../tests/src/" + name, "utf8")
  writeFileSync(
    output + "/" + name,
    source
      .replaceAll("@jsxImportSource aisx", "@jsxImportSource .")
      .replaceAll('from "aisx"', 'from "../spike.ts"')
  )
}
