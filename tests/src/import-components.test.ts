import { describe, expect, test } from "./runner"

import { AsyncExample } from "./async-component.aisx"

describe("Importing aisx Components", () => {
  test("should import and use AsyncExample component", async () => {
    // Invoke the imported component as a function
    const result = await AsyncExample()

    // Verify the result using looser matching
    expect(typeof result).toBe("string")
    expect(result).toContain('<user-profile id="123">')
    expect(result).toContain("Jane Doe")
    expect(result).toContain("Administrator")
  })

  test("should verify the imported component structure", async () => {
    const result = await AsyncExample()

    expect(result).toContain("<test-container>")
    expect(result).toContain("<user-profile")
    expect(result).toContain('<user role="guest">')
    expect(result).toContain("<data-value>This is async content</data-value>")
    expect(result).toContain("</test-container>")
  })

  test("should handle importing and composing multiple components", async () => {
    const ComposedComponent = async () => {
      const innerResult = await AsyncExample()
      return `<composed-wrapper>${innerResult}</composed-wrapper>`
    }

    const result = await ComposedComponent()

    // Verify composition worked
    expect(result).toContain("<composed-wrapper>")
    expect(result).toContain("<test-container>")
    expect(result).toContain('<user-profile id="123">')
    expect(result).toContain("</composed-wrapper>")
  })

  test("should wrap imported output", async () => {
    const result = `<wrapper>${await AsyncExample()}</wrapper>`
    expect(result).toContain("<wrapper>")
    expect(result).toContain("<test-container>")
  })
})
