---
name: aisx-prompts
description: Write, migrate, test and debug TypeScript prompts built with the aisx JSX runtime, including async context, role messages and byte compatibility.
---

# aisx prompts

Check which aisx version is installed. Preserve the existing runtime when editing a tuned prompt. For a new prompt with required sections or external text, use aisx 0.1.0 or later and strict JSX throughout the component tree.

Put the pragma first in a `.aisx.tsx` file and leave other JSX files alone. Type props and children explicitly. Use the strict `Prompt` type for a nested prompt, or `Children` for mixed content.

```tsx
/** @jsxImportSource aisx/strict */
import { render } from "aisx/strict"

function RecordName({ value }: { value: string }) {
  return <context>{value}</context>
}

export async function describe(value: string) {
  return render(<RecordName value={value} />, { escape: "xml" })
}
```

For role arrays, pass a strict fragment of system, user and assistant tags to `renderMessages` from `aisx/messages`. Keep untrusted documents in user content. Never concatenate role tags into user text or pass untrusted data to `Raw`. Escaping preserves boundaries. It cannot make the document trustworthy.

Await rendering before making a provider call. On failure, isolate the named component and field with synthetic inputs. Check that the request stops if a required loader rejects. Keep prompt text out of diagnostics.

Compare complete outputs in tests. Include malicious closing tags, quotes, zero, blank lines and promises that settle out of order. The default runtime can strip commas, collapse whitespace and warn while dropping a rejected section. For a byte-sensitive change, compare both versions with the same fixture before accepting a snapshot update.
