# Writing prompts with aisx

Check the installed version before choosing an API. The strict and message entries require 0.1.0. Use the TypeScript server's TSX support and type each component's props. A per-file JSX import source keeps the rest of the app on its existing renderer.

| Task | Starting point |
| --- | --- |
| Edit an existing prompt with tuned bytes | Keep `aisx` or `aisx/legacy`. Capture its complete output before editing. |
| Render external data or required async sections | Use `aisx/strict` and await its `render` with `escape: "xml"`. |
| Send role messages | Use strict JSX and `renderMessages` from `aisx/messages`. Keep instructions separate from user text. |
| Adapt text for the AI SDK | Pass the records to `toModelMessages`. No network call occurs. |

## Verify the result

1. Render with deterministic props. Compare the full UTF-8 bytes, including newlines and commas. In this repository run `bun run build` then `bun run compat` for legacy parity.
2. Test a zero count, empty input, a rejected loader, a quote in an attribute and a closing tag in text. Exercise both fast and slow siblings. Check roles separately from their content.
3. If text disappears, check which runtime the file actually imports. Legacy JSX renders eagerly and can drop failed sections. Strict errors identify a component and field. Reproduce with synthetic values instead of logging the original prompt.
4. When migrating, review every byte change and keep a fixture for the intended result. Switching to strict rendering changes whitespace and falsy values.

See the [quickstart](../README.md), [setup guide](../SETUP.md), [portable skill](../skills/aisx-prompts/SKILL.md) and [API index](./api.json).
