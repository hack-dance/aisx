import type { BaseProps, Children } from "./types.js"
import { Fragment, jsx, jsxs } from "./jsx-runtime.js"
import type { RenderTreeContext } from "./types.js"

export { jsx as jsxDEV } from "./jsx-runtime.js"
export { jsx, jsxs, Fragment }

export * from "./types.js"

const defaultContext: RenderTreeContext = {
  isRoot: true,
  depth: 0,
  tree: undefined,
  parent: undefined
}

/** Render legacy children immediately, or return a promise for asynchronous content. */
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

/** Await legacy children and return the complete formatted string. */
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

/** Scoped JSX types for files using the default or legacy runtime. */
export declare namespace JSX {
  export interface IntrinsicElements {
    /** Instructions that apply to the conversation. */
    system: BaseProps
    /** Input from the user. */
    user: BaseProps
    /** A previous or example assistant response. */
    assistant: BaseProps
    /** Supporting data for the current task. */
    context: BaseProps
    /** A demonstration of the expected input or output. */
    example: BaseProps
    [tag: string]: BaseProps
  }
  export type Element = string | Promise<string>
  export interface ElementChildrenAttribute {
    children: Children
  }
}
