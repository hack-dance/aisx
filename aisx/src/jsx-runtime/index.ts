import type { BaseProps, Component, Children } from "./types.js"
import { Fragment, jsx, jsxs } from "./jsx-runtime.js"
import { JSXFunction, RenderTreeContext } from "./types.js"

/* eslint-disable no-var -- Ambient global properties must merge across ESM and CommonJS. */
declare global {
  var jsx: JSXFunction
  var jsxs: JSXFunction
  var Fragment: string | Component<BaseProps>
}
/* eslint-enable no-var */

// Register JSX runtime globally
if (typeof globalThis !== "undefined") {
  globalThis.jsx = jsx
  globalThis.jsxs = jsxs
  globalThis.Fragment = Fragment
}

export { jsx as jsxDEV } from "./jsx-runtime.js"
export { jsx, jsxs, Fragment }

export * from "./types.js"

const defaultContext: RenderTreeContext = {
  isRoot: true,
  depth: 0,
  tree: undefined,
  parent: undefined
}

export function render(
  element: Children,
  context: RenderTreeContext = defaultContext
): string | Promise<string> {
  return jsx(
    Fragment,
    { children: element },
    {
      ...context,
      isRoot: true,
      parentIsAsync: false,
      depth: 0
    }
  )
}

export async function renderAsync(
  element: Children,
  context: RenderTreeContext = defaultContext
): Promise<string> {
  return jsx(
    Fragment,
    { children: element },
    {
      ...context,
      isRoot: true,
      parentIsAsync: true,
      depth: 0
    }
  )
}

export default (function aisx() {
  return {
    render,
    renderAsync,
    jsx,
    jsxs,
    Fragment
  }
})()

// Automatic JSX resolution looks for JSX on the runtime module.
export declare namespace JSX {
  export interface IntrinsicElements {
    [tag: string]: BaseProps
  }
  export type Element = string | Promise<string>
  export interface ElementChildrenAttribute {
    children: Children
  }
}
