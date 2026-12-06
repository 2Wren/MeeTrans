import type { ProxyRequest, ProxyResponse } from "@/types/proxy-fetch"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { onMessage } from "@/utils/message"
import { proxyFetch } from "../proxy-fetch"

const getCachedMock = vi.fn<(...args: unknown[]) => Promise<unknown>>()
vi.mock("@/utils/message", () => ({ onMessage: vi.fn<(...args: unknown[]) => void>() }))
vi.mock("@/utils/session-cache/session-cache-group-registry", () => ({
  SessionCacheGroupRegistry: {
    getCacheGroup: async () => ({
      clear: vi.fn<() => void>(),
      get: getCachedMock,
      set: async () => {},
    }),
    clearAllCacheGroup: async () => {},
  },
}))

type BackgroundFetch = (message: { data: ProxyRequest }) => Promise<ProxyResponse>

function backgroundFetchHandler(): BackgroundFetch {
  const registration = vi
    .mocked(onMessage)
    .mock.calls.findLast(([type]) => (type as string) === "backgroundFetch")
  if (!registration) throw new Error("Expected backgroundFetch to be handled")
  return registration[1] as unknown as BackgroundFetch
}

describe("proxyFetch in Safari", () => {
  const plainFetch = vi.fn<typeof fetch>(async () => new Response("from anywhere"))

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("fetch", plainFetch)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("forwards provider requests without attaching an account session", async () => {
    proxyFetch()
    const result = await backgroundFetchHandler()({
      data: { url: "https://example.test/translate" },
    })
    expect(result.body).toBe("from anywhere")
    expect(plainFetch).toHaveBeenCalledOnce()
  })

  it("answers from the cache without a request", async () => {
    vi.stubEnv("BROWSER", "safari")
    proxyFetch()
    const cached = {
      status: 200,
      statusText: "OK",
      headers: [],
      body: "cached",
      bodyEncoding: "text",
    }
    getCachedMock.mockResolvedValueOnce(cached)

    const result = await backgroundFetchHandler()({
      data: {
        url: "https://example.test/translate",
        cacheConfig: { enabled: true, groupKey: "translation" },
      },
    })

    expect(result).toBe(cached)
    expect(plainFetch).not.toHaveBeenCalled()
  })
})
