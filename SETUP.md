# Set up aisx

Install with `npm i aisx`, `bun add aisx` or `pnpm add aisx`. Use [the runnable example](./README.md) to check both synchronous and asynchronous rendering. No postinstall script or configuration generator runs.

## Existing TypeScript or React project

Use a TSX file such as `prompt.aisx.tsx`. Put `/** @jsxImportSource aisx */` above the imports. The pragma selects the JSX runtime and types for that file. Leave your project's JSX settings alone. Keep React elements in their own files and pass plain data to the prompt.

Use an automatic JSX transform that honors the pragma. Node does not run TSX directly. The README shows how to compile a single file without editing your project config. For a bundler, let the existing build handle TSX.

## Optional project-wide setup

Only use this for projects where **all** JSX is meant for aisx. With the following `tsconfig.json`, prompts can omit the pragma.

```json
{
  "extends": "aisx/tsconfig/aisx",
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "aisx",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ESNext",
    "strict": true,
    "noEmit": true
  }
}
```

The preset supplies the two JSX settings for TypeScript. Repeat them locally for Bun, which can fall back to React if it reads them only through `extends`. Run `bun prompt.aisx.tsx` directly. No `bunfig.toml` is needed. For a Bun-only project that already selects the JSX runtime in `bunfig.toml`, the corresponding settings are:

```toml
jsx = "react-jsx"
jsxImportSource = "aisx"
```

TypeScript reads the tsconfig or file pragma, not bunfig. Legacy projects can opt into the global JSX namespace with `/// <reference types="aisx/types" />` or `import type {} from "aisx/global"` in a declaration file. The automatic runtime supplies scoped types without that import.

## Checking the output

Compare the entire string in tests, including whitespace and punctuation. Await the result before comparing. A fragment combines siblings without adding a wrapper.

```tsx
/** @jsxImportSource aisx */
import { renderAsync } from "aisx"

async function check() {
  const output = await renderAsync(<><task>Classify</task><limit>3</limit></>)
  if (output !== "<task>Classify</task><limit>3</limit>") {
    throw new Error("Unexpected prompt output")
  }
}
check()
```

## Troubleshooting

- **React is missing.** Check the pragma, the TSX extension and the automatic JSX transform. For Bun without a pragma, check the local JSX settings.
- **Unknown JSX types.** Use a recent TypeScript 5 release with Node16, NodeNext or bundler resolution. Restart the TypeScript server after upgrading.
- **A section is missing.** Check for rejected promises, load required data before rendering, and await asynchronous output. The legacy runtime can also omit a single numeric zero. Convert it to a string when it matters.
- **Formatting changed.** Compare the raw bytes before changing a prompt. Legacy formatting normalizes spaces and line breaks and can remove commas. See [migration notes](./README.md#migrating-from-004).

## Editors and other runtimes

Open `.aisx.tsx` as TypeScript React in VS Code, Cursor or Zed. Use the TypeScript language server with TypeScript 5.1 or newer for strict async components. No custom plugin is needed. Start a tag to see the five named suggestions, or type a space after a custom component name to see its props. If the editor suggests HTML tags in a prompt file, check the import source and the active TypeScript project.

The library includes ESM and CommonJS builds. Deno can load the ESM package from an npm install. For a browser or worker, compile TSX with the automatic transform and bundle for the target. For example, with esbuild installed, use `esbuild prompt.aisx.tsx --jsx=automatic --bundle --platform=browser --format=esm --outfile=prompt.js`. The runtime needs no Node built-ins. Keep provider credentials on the server.
