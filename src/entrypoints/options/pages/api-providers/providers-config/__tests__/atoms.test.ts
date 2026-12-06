// @vitest-environment jsdom
import { createStore } from "jotai"
import { describe, expect, it } from "vitest"
import { getAPIProvidersConfig } from "@/utils/config/helpers"
import { DEFAULT_CONFIG } from "@/utils/constants/config"
import { selectedProviderIdAtom } from "../atoms"

describe("selectedProviderIdAtom", () => {
  it("opens on the provider that leads the list", () => {
    const store = createStore()

    expect(store.get(selectedProviderIdAtom)).toBe(
      getAPIProvidersConfig(DEFAULT_CONFIG.providersConfig)[0]!.id,
    )
  })

  it("keeps the provider picked afterwards", async () => {
    const store = createStore()

    await store.set(selectedProviderIdAtom, "provider-1")

    expect(store.get(selectedProviderIdAtom)).toBe("provider-1")
  })
})
