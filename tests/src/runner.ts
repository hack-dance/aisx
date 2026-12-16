import { ok, strictEqual } from "node:assert"

export { describe, test } from "node:test"

export function expect(actual: unknown) {
  return {
    toBe(expected: unknown) {
      strictEqual(actual, expected)
    },
    toContain(text: string) {
      ok(typeof actual === "string" && actual.includes(text), `Expected output to contain ${text}`)
    }
  }
}
