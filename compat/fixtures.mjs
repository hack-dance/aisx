// Use only the injected factories so every nested component uses the same version.
export default function fixtures({ jsx, jsxs, Fragment, render, renderAsync }) {
  function Item({ id, label }) {
    return jsx("item", { id, children: label })
  }
  async function Section({ rows }) {
    return jsx("context", { children: rows.map(row => jsx(Item, row)) })
  }
  const cases = {
    tiny: render(jsx("user", { children: "Hello 🌎" })),
    mixed: renderAsync(jsxs(Fragment, { children: [
      jsx("system", { children: "Summarize" }),
      jsx(Section, { rows: [{ id: 1, label: "A,B" }, { id: 2, label: "Two" }] })
    ] })),
    attributes: jsx("note", { count: 0, active: true, other: false, text: '" & <', empty: "" }),
    asyncAttribute: jsx("note", { id: Promise.resolve(42), children: Promise.resolve("  line\nnext  ") }),
    asyncList: jsxs("items", { children: [Promise.resolve("a"), "b", Promise.resolve("c")] }),
    rejected: jsx(async function Missing() { throw new Error("Unavailable") }, {}),
    siblings: jsxs("items", { children: [null, undefined, false] }),
    list: jsx("list", { children: Array.from({ length: 1000 }, (_, id) => jsx(Item, { id, label: "x" })) })
  }
  for (const [i, children] of [0, "", null, undefined, false, true, { count: 3 }, "a,b", "</a> & <b>",
    "  a\n\n b  ", ["a", ["b", "c"]], "  🚲\r\n", "x".repeat(16384)].entries()) {
    cases["child-" + i] = jsx("context", { children })
    cases["fragment-" + i] = jsx(Fragment, { children })
  }
  return cases
}
