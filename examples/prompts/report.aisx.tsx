/** @jsxRuntime automatic */
/** @jsxImportSource aisx/strict */
import { render } from "aisx/strict"

type Row = { name: string; count: number }

function Table({ title, rows }: { title: string; rows: readonly Row[] }) {
  const list = rows.map(row => `- ${row.name}, ${row.count}`).join("\n")
  return <table title={title}>{list}</table>
}

export function report(current: Row[], previous: Row[]) {
  return render(
    <system>
      Compare the two periods. Report any missing categories.
      <Table title="Current" rows={current} />
      <Table title="Previous" rows={previous} />
    </system>,
    { escape: "xml", whitespace: "preserve" }
  )
}
