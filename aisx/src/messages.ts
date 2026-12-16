import type { Message } from "./strict/jsx-runtime.js"

export { renderMessages, type Message, type Prompt, type RenderOptions } from "./strict/jsx-runtime.js"

/** Text-only input compatible with AI SDK model messages. */
export type TextModelMessage =
  | { role: "system"; content: string }
  | { role: "user" | "assistant"; content: { type: "text"; text: string }[] }

/** Keep system instructions as text and convert turns to text parts. */
export function toModelMessages(messages: readonly Message[]): TextModelMessage[] {
  if (!Array.isArray(messages)) throw new Error("aisx: toModelMessages.messages failed")
  return Array.from(messages, message => {
    let field = "role"
    try {
      const role = message.role
      if (role !== "system" && role !== "user" && role !== "assistant") throw new TypeError()
      field = "content"
      const content = message.content
      if (typeof content !== "string") throw new TypeError()
      return role === "system" ? { role, content } : { role, content: [{ type: "text", text: content }] }
    } catch {
      throw new Error(`aisx: toModelMessages.${field} failed`)
    }
  })
}
