import { describe, expect, it } from "vitest"
import { DEFAULT_CONFIG } from "@/utils/constants/config"
import {
  getBuiltInAiModelId,
  getBuiltInAiProviderId,
  isBuiltInAiProviderId,
} from "@/utils/constants/provider-ids"
import {
  doesProviderSupportsCapability,
  getProviderIdsForCapability,
  getSelectableProvidersForCapability,
  resolveProviderRefForCapability,
} from "../provider-registry"

const LUNA_PROVIDER_ID = "read-frog-ai:gpt-6-luna"

describe("Built-in AI provider ids", () => {
  it("names one provider per model", () => {
    expect(getBuiltInAiProviderId("gpt-6.2-sol")).toBe("read-frog-ai:gpt-6.2-sol")
    expect(getBuiltInAiModelId("read-frog-ai:gpt-6.2-sol")).toBe("gpt-6.2-sol")
    expect(isBuiltInAiProviderId(LUNA_PROVIDER_ID)).toBe(true)
  })

  it("rejects the old tier ids and malformed model ids", () => {
    expect(isBuiltInAiProviderId("read-frog-free-ai")).toBe(false)
    expect(isBuiltInAiProviderId("read-frog-advance-ai")).toBe(false)
    expect(isBuiltInAiProviderId("read-frog-ai:")).toBe(false)
    expect(isBuiltInAiProviderId("read-frog-ai: gpt-6-luna")).toBe(false)
    expect(isBuiltInAiProviderId(`read-frog-ai:${"x".repeat(65)}`)).toBe(false)
    expect(getBuiltInAiModelId("openai-default")).toBeNull()
  })

  it("reads no model from a missing id, which stored configs can hold", () => {
    expect(getBuiltInAiModelId(null)).toBeNull()
    expect(isBuiltInAiProviderId(undefined)).toBe(false)
    expect(
      resolveProviderRefForCapability(
        "videoSubtitles",
        DEFAULT_CONFIG.providersConfig,
        null as unknown as string,
      ),
    ).toBeNull()
  })
})

describe("capabilities and resolution", () => {
  const providersConfig = DEFAULT_CONFIG.providersConfig

  it("lets a stored Built-in AI id parse, so a config read before its migration is kept", () => {
    expect(
      doesProviderSupportsCapability("pageTranslation", providersConfig, "read-frog-ai:gpt-5-mini"),
    ).toBe(true)
    expect(
      doesProviderSupportsCapability("customAction", providersConfig, "read-frog-free-ai"),
    ).toBe(false)
  })

  it("offers no Built-in AI model in any list or menu", () => {
    expect(getProviderIdsForCapability("customAction", [])).toEqual([])
    expect(
      getSelectableProvidersForCapability("pageTranslation", providersConfig).every(
        (option) => !option.id.startsWith("read-frog-ai:"),
      ),
    ).toBe(true)
  })

  it("resolves no Built-in AI model to run", () => {
    expect(
      resolveProviderRefForCapability("selectionTranslation", providersConfig, LUNA_PROVIDER_ID),
    ).toBeNull()
  })
})
