import { catalog } from "./catalog.aisx.js"
import { report } from "./report.aisx.js"

async function main() {
  const turns = await catalog("Lamp & stand, 12 V")
  console.log(JSON.stringify(turns, null, 2))

  const current = [{ name: "Lamps", count: 2 }, { name: "Stands", count: 0 }]
  const previous = [{ name: "Lamps", count: 1 }]
  console.log(await report(current, previous))
}

main()
