import { beforeEach, describe, expect, it, vi } from "vitest"

const onMessageMock = vi.fn<(...args: any[]) => any>()
const generateTextForProviderRefMock = vi.fn<(...args: any[]) => any>()

vi.mock("@/utils/message", () => ({
  onMessage: onMessageMock,
}))

// Every model-tuning detail lives in background-stream's generateTextForProviderRef; this module is only the
// message adapter over it, so that is the boundary worth mocking.
vi.mock("../background-stream", () => ({
  generateTextForProviderRef: generateTextForProviderRefMock,
}))

const localPayload = {
  providerRef: { kind: "local" as const, config: { id: "openai-default" } as never },
  instructions: "system",
  prompt: "hello world",
}

function getRegisteredMessageHandler(name: string) {
  const registration = onMessageMock.mock.calls.find((call) => call[0] === name)
  if (!registration) {
    throw new Error(`Message handler not registered: ${name}`)
  }
  return registration[1] as (message: {
    data: Record<string, unknown>
  }) => Promise<{ text: string }>
}

describe("llm-generate-text", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
  })

  it("returns the generated text for the given provider ref", async () => {
    generateTextForProviderRefMock.mockResolvedValue("eng")

    const { runGenerateTextInBackground } = await import("../llm-generate-text")
    const result = await runGenerateTextInBackground(localPayload)

    expect(generateTextForProviderRefMock).toHaveBeenCalledWith(localPayload)
    expect(result).toEqual({ text: "eng" })
  })

  it("passes the payload through untouched from the message handler", async () => {
    generateTextForProviderRefMock.mockResolvedValue("cmn")

    const { setupLLMGenerateTextMessageHandlers } = await import("../llm-generate-text")
    setupLLMGenerateTextMessageHandlers()

    const handler = getRegisteredMessageHandler("backgroundGenerateText")
    await expect(handler({ data: localPayload })).resolves.toEqual({ text: "cmn" })
    expect(generateTextForProviderRefMock).toHaveBeenCalledWith(localPayload)
  })

  it("logs and rethrows handler errors", async () => {
    generateTextForProviderRefMock.mockRejectedValue(new Error("provider unavailable"))

    // vi.resetModules() brings a fresh logger with the fresh module; capture that one.
    const logs = (await import("@/utils/logging/testing")).captureLogs()
    const { setupLLMGenerateTextMessageHandlers } = await import("../llm-generate-text")
    setupLLMGenerateTextMessageHandlers()
    const handler = getRegisteredMessageHandler("backgroundGenerateText")

    await expect(handler({ data: localPayload })).rejects.toThrow("provider unavailable")
    expect(logs.filter((record) => record.level === "error")).not.toHaveLength(0)
  })
})
