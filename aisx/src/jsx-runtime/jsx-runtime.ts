import type {
  BaseProps,
  BasePropsWithChildren,
  Component,
  RenderNode,
  RenderTreeContext,
  AsyncContext,
  Child,
  Children
} from "./types.js"

/**
 * AisxError types
 */
type AisxErrorType = "AisxError" | "PendingError" | "RenderTreeError" | "PromiseRejection"

/**
 * AisxError class
 */
class AisxError extends Error {
  type: AisxErrorType
  context: RenderTreeContext
  message: string
  renderTree?: string
  originalError?: Error

  constructor(
    type: AisxErrorType,
    message: string,
    context: RenderTreeContext,
    originalError?: Error
  ) {
    super(message)
    this.name = "AisxError"
    this.type = type
    this.context = context
    this.originalError = originalError
    this.message = this.buildMessage(message)

    if (context.tree) {
      this.renderTree = formatRenderTree(context.tree)
    }

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AisxError)

      if (originalError?.stack) {
        this.stack = `${this.stack}\nCaused by: ${originalError.stack}`
      }
    }
  }

  buildMessage(message: string): string {
    let fullMessage = `${this.type}: ${message}`

    if (this.renderTree) {
      fullMessage += "\n\nRender Tree:\n" + this.renderTree
    }

    return fullMessage
  }

  static isAisxError(error: unknown): error is AisxError {
    return error instanceof AisxError
  }
}

/**
 * Helper to check if a Promise is pending
 * @param p - The Promise to check
 * @returns True if the Promise is pending, false otherwise
 */
const isPending = (p: Promise<unknown>) => {
  const temp = {}
  return Promise.race([p, temp]).then(
    v => v === temp,
    () => false
  )
}

/**
 * Logger utility for Aisx
 */
const AisxLogger = {

  error(error: AisxError) {
    const lines: string[] = []

    lines.push("\n❌ AISX Error ❌")
    lines.push("═".repeat(50))

    lines.push(`Type: ${error.type}`)
    lines.push(`Message: ${error.message}`)

    if (error.renderTree) {
      lines.push("\nRender Tree:")
      lines.push("─".repeat(50))
      lines.push(error.renderTree)
    }

    if (error.originalError) {
      lines.push("\nOriginal Error:")
      lines.push("─".repeat(50))
      lines.push(error.originalError.message)
      if (error.originalError.stack) {
        lines.push("\nStack Trace:")
        lines.push(error.originalError.stack)
      }
    }

    lines.push("═".repeat(50))

    console.error("\x1b[31m%s\x1b[0m", lines.join("\n"))
  }
}

/**
 * Enforce await on async content
 * @param result - The result to enforce await on
 * @param context - The async context
 * @returns The result of the Promise
 */
const enforceAwait = async (
  result: Promise<string>,
  context: AsyncContext & { tree?: RenderNode } = {}
): Promise<string> => {
  if (context.isRoot && !context.parentIsAsync) {
    const pending = await isPending(result)
    if (pending) {
      let errorMessage =
        "Render result must be awaited - there are pending Promises in the render tree"

      if (context.tree) {
        const validation = validateRenderTree(context.tree)
        if (!validation.valid) {
          errorMessage += "\n\nValidation Issues:\n" + validation.issues.join("\n")
        }
      }

      const error = new AisxError("PendingError", errorMessage, context)
      AisxLogger.error(error)

      const detectAwait = new Promise<never>((_, reject) => {
        queueMicrotask(() => {
          reject(error)
        })
      })

      return Promise.race([result, detectAwait])
    }
  }
  return result
}

/**
 * Type guard for RenderNode
 * @param value - The value to check
 * @returns True if the value is a RenderNode, false otherwise
 */
function isRenderNode(value: unknown): value is RenderNode {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    "isAsync" in value &&
    "depth" in value &&
    "children" in value &&
    "childNodes" in value
  )
}

function warnDropped(context: RenderTreeContext | undefined, field: string) {
  const name = context?.parent?.name ?? "Component"
  const valid = /^[a-zA-Z_$][a-zA-Z0-9_$.:-]*$/
  const section = valid.test(name) ? name : "Component"
  const prop = valid.test(field) ? field : "attribute"
  console.warn(`aisx: ${section}.${prop} failed, using empty output`)
}

/**
 * Stringify a value
 * @param value - The value to stringify
 * @param isAttribute - Whether the value is an attribute
 * @param context - The async context
 * @returns The stringified value
 */
const stringifyValue = async (
  value: unknown,
  isAttribute = false,
  context?: RenderTreeContext,
  field = "children"
): Promise<string> => {
  // handle falsy values from short-circuit operations
  if (value === false || value === null || value === undefined) {
    return ""
  }

  // Handle unknown values that are falsy (from && operations)
  if (!value) {
    return ""
  }

  if (value instanceof Promise) {
    try {
      const resolvedValue = await value
      return stringifyValue(resolvedValue, isAttribute, context, field)
    } catch {
      warnDropped(context, field)
      return ""
    }
  }

  // Handle RenderNode objects
  if (isRenderNode(value)) {
    return value.name
  }

  // Handle other objects
  if (typeof value === "object" && value !== null) {
    if (value instanceof Date) {
      return value.toISOString()
    }

    try {
      return JSON.stringify(value)
    } catch {
      warnDropped(context, field)
      return ""
    }
  }

  if (Array.isArray(value)) {
    const settled = await Promise.allSettled(
      value.map(v => stringifyValue(v, isAttribute, context, field))
    )
    return settled
      .map(result => (result.status === "fulfilled" ? result.value : ""))
      .filter(Boolean)
      .join("")
  }

  if (!isAttribute && typeof value === "boolean") {
    return ""
  }

  if (typeof value === "function") {
    try {
      const functionResult = (value as () => unknown)()
      return stringifyValue(functionResult, isAttribute, context, field)
    } catch {
      warnDropped(context, field)
      return ""
    }
  }

  return String(value as string | number | boolean | bigint | symbol)
}

const formataisx = (str: string) => {
  // Short, already formatted strings need none of the replacements below.
  // Large strings keep the original path to avoid a second full scan.
  if (str.length < 4096 && !/(^\s|\s$|,|[^\S ]| {2}| >|> | <)/.test(str)) return str
  return str
    .trim()
    .replace(/>\s*,\s*</g, "><")
    .replace(/,\s*</g, "<")
    .replace(/>\s*,/g, ">")
    .replace(/\s+/g, " ")
    .replace(/\s+>/g, ">")
    .replace(/>\s+/g, ">")
    .replace(/\s+</g, "<")
    .replace(/,([^,\s])/g, "$1")
    .replace(/([^,\s]),/g, "$1")
}

/**
 * Fragment component name
 */
const Fragment = "Fragment"

/**
 * Reserved props
 */
const RESERVED_PROPS = new Set(["key", "ref", "children"])

const formatRenderTree = (node: RenderNode | Child, indent = ""): string => {
  if (!node) return ""

  if (typeof node === "string" || typeof node === "number" || typeof node === "boolean") {
    return `${indent}${String(node)}\n`
  }

  if (node instanceof Promise) {
    return `${indent}Promise\n`
  }

  if (typeof node === "function") {
    return `${indent}${node.name}\n`
  }

  if (Array.isArray(node)) {
    return node.map(child => formatRenderTree(child, indent)).join("")
  }

  // Type guard for RenderNode
  if (
    typeof node === "object" &&
    node !== null &&
    "name" in node &&
    "isAsync" in node &&
    "depth" in node &&
    "children" in node &&
    "childNodes" in node &&
    Array.isArray((node as RenderNode).childNodes)
  ) {
    const renderNode = node as RenderNode
    const asyncMark = renderNode.isAsync ? "⚡️" : "  "
    const promiseMark = renderNode.hasPromises ? "🔄" : "  "
    let result = `${indent}${asyncMark}${promiseMark} ${renderNode.name}\n`

    const sortedChildren = [...renderNode.childNodes].sort((a, b) => a.name.localeCompare(b.name))
    for (const child of sortedChildren) {
      result += formatRenderTree(child, indent + "  ")
    }

    return result
  }

  return `${indent}Unknown\n`
}

/**
 * Validate the render tree for async safety
 * @param node - The node to validate
 * @returns The validation result
 */
const validateRenderTree = (node: RenderNode): { valid: boolean; issues: string[] } => {
  const issues: string[] = []

  if (!node.isAsync && node.hasPromises) {
    const getNodePath = (node: RenderNode, path: string[] = []): string[] => {
      path.unshift(node.name)
      if (node.parent) {
        return getNodePath(node.parent, path)
      }
      return path
    }

    issues.push(
      `Component "${getNodePath(node).join(" -> ")}" contains Promises but is not marked async. This will cause runtime errors.`
    )
  }

  for (const child of node.childNodes) {
    const childValidation = validateRenderTree(child)
    issues.push(...childValidation.issues)
  }

  return { valid: issues.length === 0, issues }
}

/**
 * Convert a child to a RenderNode
 * @param tag - The tag to render
 * @param props - The props to render
 * @param context - The async context
 * @returns The rendered string or Promise<string>
 */
function childToRenderNode<P extends object = BaseProps>(
  tag: string | Component<P>,
  props: P,
  context: RenderTreeContext
): RenderNode {
  const nodeName = typeof tag === "function" ? tag.name || "AnonymousComponent" : tag
  return {
    name: nodeName,
    isAsync: typeof tag === "function" && tag.constructor.name === "AsyncFunction",
    depth: context.depth ?? 0,
    children: [],
    childNodes: [],
    props: props as Record<string, unknown>,
    hasPromises: false,
    parent: context.parent
  }
}

/**
 * Add children to a node
 * @param node - The node to add children to
 * @param children - The children to add
 * @param context - The async context
 */
function addChildren(node: RenderNode, children: Children | null) {
  if (!children) {
    node.children = []
    return
  }

  node.children = children

  const childArray = Array.isArray(children) ? children : [children]
  childArray.forEach((child, index) => {
    if (!child) return

    const childNode = createChildNode(child, node, index)
    node.childNodes.push(childNode)

    if (childNode.hasPromises) {
      node.hasPromises = true
    }
  })
}

/**
 * Create a child node from a Child type
 */
function createChildNode(child: Child, parentNode: RenderNode, index?: number): RenderNode {
  const childName =
    typeof child === "function" ? child.name || `Child${index ?? ""}`
    : child instanceof Promise ? "AsyncContent"
    : Array.isArray(child) ? `ArrayNode${index ?? ""}`
    : typeof child === "object" ? `Child${index ?? ""}`
    : `TextNode${index ?? ""}`

  return {
    name: childName,
    isAsync:
      typeof child === "function" ?
        child.constructor.name === "AsyncFunction"
      : child instanceof Promise,
    depth: parentNode.depth + 1,
    children: Array.isArray(child) ? child : [],
    childNodes: [],
    props: null,
    hasPromises:
      child instanceof Promise || (Array.isArray(child) && child.some(c => c instanceof Promise)),
    parent: parentNode
  }
}

/**
 * JSX runtime function
 * @param tag - The tag to render
 * @param props - The props to render
 * @param context - The async context
 * @returns The rendered string or Promise<string>
 */
function jsx<P extends object = BaseProps>(
  tag: string | Component<P>,
  props: P | null,
  context?: RenderTreeContext
): string | Promise<string> {
  // Preserve the legacy property reads, including for getters. A plain string
  // child needs no tree unless a caller supplied a context to inspect it.
  const baseProps = props as BaseProps | null
  const inspect = context === undefined && typeof tag === "string" && tag !== Fragment
  const child = inspect && baseProps?.children ? baseProps.children : undefined
  if (inspect && typeof child === "string") {
    return intrinsic(tag, baseProps as BasePropsWithChildren)
  }
  context ??= { isRoot: true, depth: 0 }
  let hasPromise = false
  let result: string | Promise<string>

  const currentNode: RenderNode = childToRenderNode<P>(tag, props as P, context)

  if (context.isRoot) {
    context.tree = currentNode
  } else if (context.parent) {
    currentNode.depth = context.parent.depth + 1
    context.parent.childNodes.push(currentNode)
  }

  if (inspect) {
    if (child) addChildren(currentNode, child)
  } else if (baseProps?.children) {
    addChildren(currentNode, baseProps.children)
  }

  const updateParentChain = () => {
    if (currentNode.hasPromises) {
      let parent = currentNode.parent
      while (parent) {
        parent.hasPromises = true
        if (parent.name !== Fragment) {
          parent.isAsync = true
        }
        parent = parent.parent
      }
    }
  }

  const childContext: RenderTreeContext = {
    isRoot: false,
    parentIsAsync: currentNode.isAsync,
    depth: currentNode.depth + 1,
    parent: currentNode,
    tree: context.tree
  }

  if (typeof tag === "function") {
    try {
      result = tag(props as P)

      if (result instanceof Promise) {
        hasPromise = true
        currentNode.hasPromises = true
        currentNode.isAsync = true
        updateParentChain()

        return enforceAwait(
          result
            .then(async r => {
              const resultNode: RenderNode = {
                name: `${currentNode.name}Result`,
                isAsync: true,
                depth: currentNode.depth + 1,
                children: baseProps?.children ?? [],
                childNodes: [],
                hasPromises: false,
                parent: currentNode
              }
              currentNode.childNodes.push(resultNode)

              const str = typeof r === "string" ? r : await stringifyValue(r, false, childContext)
              return formataisx(str)
            })
            .catch(() => {
              warnDropped(childContext, "render")
              return ""
            }),
          childContext
        )
      }

      // Handle children props
      const propsChildren = baseProps?.children
      if (propsChildren) {
        if (Array.isArray(propsChildren)) {
          const hasAsyncChildren = propsChildren.some(
            child => child?.constructor?.name === "AsyncFunction" || child instanceof Promise
          )
          if (hasAsyncChildren) {
            currentNode.isAsync = true
            currentNode.hasPromises = true
            updateParentChain()
          }
        } else if (
          propsChildren?.constructor?.name === "AsyncFunction" ||
          propsChildren instanceof Promise
        ) {
          currentNode.isAsync = true
          currentNode.hasPromises = true
          updateParentChain()
        }
      }

      const allValues = [
        ...Object.values(props || {}),
        ...(Array.isArray(propsChildren) ? propsChildren : [propsChildren])
      ].filter(Boolean)

      hasPromise = allValues.some(v => v instanceof Promise)
      currentNode.hasPromises = hasPromise
      currentNode.isAsync = currentNode.isAsync || hasPromise
      updateParentChain()

      if (hasPromise) {
        return enforceAwait(
          Promise.allSettled(
            allValues.map(v => (v instanceof Promise ? v : Promise.resolve(v)))
          ).then(async settled => {
            const str = settled
              .filter(result => result.status === "fulfilled")
              .map(result => (result as PromiseFulfilledResult<unknown>).value)
              .map(r => (typeof r === "string" ? r : stringifyValue(r, false, childContext)))
              .join("")

            return formataisx(str)
          }),
          childContext
        )
      }

      return formataisx(typeof result === "string" ? result : String(result))
    } catch (error) {
      if (error instanceof Promise) {
        hasPromise = true
        currentNode.hasPromises = true
        currentNode.isAsync = true
        updateParentChain()

        return enforceAwait(
          error
            .then(async resolved => {
              const str =
                typeof resolved === "string" ? resolved : (
                  await stringifyValue(resolved, false, childContext)
                )
              return formataisx(str)
            })
            .catch(() => {
              warnDropped(childContext, "render")
              return ""
            }),
          childContext
        )
      }
      throw error
    }
  }

  if (tag === Fragment) {
    const { children } = (props ?? {}) as BasePropsWithChildren

    if (!children) {
      return ""
    }

    const childrenArray = Array.isArray(children) ? children : [children]

    childrenArray.forEach((child, index) => {
      if (child) {
        const childNode = createChildNode(child, currentNode, index)
        currentNode.childNodes.push(childNode)
        if (childNode.hasPromises) {
          currentNode.hasPromises = true
        }
      }
    })

    const hasPromiseChildren = childrenArray.some(child => child instanceof Promise)
    if (hasPromiseChildren) {
      hasPromise = true
      currentNode.hasPromises = true
      updateParentChain()

      return Promise.allSettled(
        childrenArray.map(child => (child instanceof Promise ? child : Promise.resolve(child)))
      ).then(async settled => {
        const results = await Promise.allSettled(
          settled
            .filter(result => result.status === "fulfilled")
            .map(result => (result as PromiseFulfilledResult<unknown>).value)
            .map(r => (typeof r === "string" ? r : stringifyValue(r, false, childContext)))
        )

        return formataisx(
          results
            .filter(result => result.status === "fulfilled")
            .map(result => (result as PromiseFulfilledResult<string>).value)
            .join("")
        )
      })
    }

    return formataisx(childrenArray.map(child => String(child)).join(""))
  }

  return intrinsic(tag, (props ?? {}) as BasePropsWithChildren, childContext)
}

function intrinsic(
  tag: string,
  propsWithDefaults: BasePropsWithChildren,
  context?: RenderTreeContext
): string | Promise<string> {
  const { children: propChildren, ...propAttrs } = propsWithDefaults

  const attrsEntries = Object.entries(propAttrs).filter(
    ([k, v]) => v !== undefined && !RESERVED_PROPS.has(k)
  )

  const hasPromiseAttrs = attrsEntries.some(([_, v]) => v instanceof Promise)
  const hasPromiseChildren =
    propChildren instanceof Promise ||
    (Array.isArray(propChildren) && propChildren.some(child => child instanceof Promise))

  if (hasPromiseAttrs || hasPromiseChildren) {
    const childContext = context ?? {
      isRoot: false,
      parent: childToRenderNode(tag, propsWithDefaults, {})
    }
    if (childContext.parent) childContext.parent.hasPromises = true

    // Observe rejections now. Consume the original promises after the attributes
    // so the legacy formatting and ordering stay unchanged.
    if (hasPromiseChildren) {
      const children = Array.isArray(propChildren) ? propChildren : [propChildren]
      for (const child of children) {
        if (child instanceof Promise) void child.catch(() => {})
      }
    }

    return enforceAwait(
      (async () => {
        const attrResults = await Promise.allSettled(
          attrsEntries.map(async ([k, v]) => {
            if (typeof v === "boolean") {
              return v ? ` ${k}` : ""
            }
            const valueStr = await stringifyValue(v, true, childContext, k)
            return ` ${k}="${valueStr}"`
          })
        )

        const attrs = attrResults
          .filter(result => result.status === "fulfilled")
          .map(result => (result as PromiseFulfilledResult<string>).value)
          .filter(Boolean)
          .join("")

        let content = ""

        if (propChildren instanceof Promise) {
          try {
            const resolved = await propChildren
            content = await stringifyValue(resolved, false, childContext)
          } catch {
            content = ""
          }
        } else if (Array.isArray(propChildren)) {
          const resolvedChildren = await Promise.allSettled(
            propChildren.map(child =>
              child instanceof Promise ?
                child.then(r => stringifyValue(r, false, childContext))
              : stringifyValue(child, false, childContext)
            )
          )

          content = resolvedChildren
            .filter(result => result.status === "fulfilled")
            .map(result => (result as PromiseFulfilledResult<string>).value)
            .join("")
        } else {
          content = await stringifyValue(propChildren, false, childContext)
        }

        return formataisx(`<${tag}${attrs}>${content}</${tag}>`)
      })(),
      childContext
    )
  }

  let attrs = ""
  for (const [key, value] of attrsEntries) {
    if (typeof value === "boolean") {
      if (value) attrs += " " + key
    } else {
      attrs += " " + key + '="' + String(value) + '"'
    }
  }

  const content = propChildren ? String(propChildren) : ""
  return formataisx(`<${tag}${attrs}>${content}</${tag}>`)
}

/**
 * JSX runtime function for arrays
 * @param tag - The tag to render
 * @param props - The props to render
 * @param context - The async context
 * @returns The rendered string or Promise<string>
 */
const jsxs = jsx

export { jsx, jsxs, Fragment }
