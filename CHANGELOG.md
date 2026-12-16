# Changelog

## 0.1.0

### Compatibility

- The default renderer keeps 0.0.4 formatting and coercion. Use `aisx/legacy` to select it explicitly. The compatibility suite compares UTF-8 output against the registry package.
- Import `jsx`, `jsxs` and `Fragment` from `aisx/jsx-runtime` if you previously read those factories from globals. Automatic JSX no longer writes to the host or installs ambient types. The optional `aisx/types`, `aisx/global` and `aisx/tsconfig/aisx` entries remain available.
- ESM and CommonJS resolve to matching JavaScript and TypeScript declarations. Use public entries instead of importing files inside `dist`.

### New APIs

- Select `aisx/strict` per file for deferred components and an async renderer that rejects failed sections. It preserves strings and zero, omits booleans and nullish children, and rejects unsupported objects. Use TypeScript 5.1 or later for strict component typing.
- Strict rendering accepts `escape: "xml"` for text and attribute values and `whitespace: "collapse"` for text. Defaults are unescaped and preserved. Reserve `Raw` for trusted markup.
- Use `renderMessages` from `aisx/messages` to collect ordered system, user and assistant records from strict JSX. The optional `toModelMessages` adapter converts text to AI SDK message parts without an SDK dependency.
- Editors suggest common prompt tags and typed component props. See the [setup guide](https://github.com/hack-dance/aisx/blob/main/SETUP.md) and [examples](https://github.com/hack-dance/aisx/tree/main/examples).

### Fixes and performance

- Observe rejected children while asynchronous attributes load. Legacy warnings identify the failed section without printing rejected values.
- Avoid building an unused render tree for plain string elements. Skip redundant whitespace and punctuation replacements on short strings that are already formatted.
