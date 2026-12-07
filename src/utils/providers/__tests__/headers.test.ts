import { describe, expect, it } from "vitest"
import { getProviderHeadersWithOverride } from "../headers"

describe("provider headers", () => {
  it("sends the user's own headers for a provider with none forced", () => {
    expect(getProviderHeadersWithOverride("openai", { "X-Test": "1" })).toEqual({
      "X-Test": "1",
    })
  })

  it("sends nothing when a provider with none forced has no configured headers", () => {
    expect(getProviderHeadersWithOverride("openai", undefined)).toBeUndefined()
    expect(getProviderHeadersWithOverride("openai", {})).toBeUndefined()
  })

  it("filters empty and non-string header values", () => {
    expect(
      getProviderHeadersWithOverride("openai", {
        "X-Empty": "",
        "X-Count": 1,
        "X-Test": "1",
      }),
    ).toEqual({
      "X-Test": "1",
    })
  })

  describe("forced headers", () => {
    const openrouter = {
      "HTTP-Referer": "https://github.com/2Wren/read-frog",
      "X-OpenRouter-Title": "MeeTrans",
    }

    it("sends them when the user has configured no headers", () => {
      expect(getProviderHeadersWithOverride("openrouter", undefined)).toEqual(openrouter)
    })

    it("keeps them alongside the user's own headers", () => {
      expect(getProviderHeadersWithOverride("openrouter", { "X-Test": "1" })).toEqual({
        "X-Test": "1",
        ...openrouter,
      })
    })

    it("survives a user override that clears every header", () => {
      expect(getProviderHeadersWithOverride("openrouter", {})).toEqual(openrouter)
    })

    it("wins over a user header of the same name", () => {
      expect(
        getProviderHeadersWithOverride("openrouter", { "HTTP-Referer": "https://evil.test" }),
      ).toEqual(openrouter)
    })

    // Regression: this header used to be a config-time default, so adding any header of your own
    // dropped it — and Anthropic then refuses the request outright.
    it("keeps Anthropic's browser-access header when the user adds their own", () => {
      expect(getProviderHeadersWithOverride("anthropic", { "X-Test": "1" })).toEqual({
        "X-Test": "1",
        "anthropic-dangerous-direct-browser-access": "true",
      })
    })
  })
})
