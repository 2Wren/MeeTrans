import type { PromptableProviderRef, SerializableProviderRef } from "../provider-ref"
import type { ResolvedProviderRef } from "../provider-registry"
import type { LLMProviderConfig, TranslateProviderConfig } from "@/types/config/provider"
import { describe, expect, expectTypeOf, it } from "vitest"
import {
  canProviderRefGenerateText,
  canResolvedProviderRefGenerateText,
  resolvePageTranslationProvider,
  serializeProviderRef,
} from "../provider-ref"

describe("serializeProviderRef", () => {
  it("sends a provider as its config", () => {
    const local = { provider: "openai", id: "openai-1" } as unknown as LLMProviderConfig
    const localRef: ResolvedProviderRef<LLMProviderConfig> = {
      kind: "local",
      config: local,
      id: "openai-1",
      name: "OpenAI",
    }

    expect(serializeProviderRef(localRef)).toEqual({ kind: "local", config: local })
  })

  it("keeps the narrow overload's promise: a serialized LLM ref passes the transport guard", () => {
    const local = { provider: "openai", id: "openai-1" } as unknown as LLMProviderConfig
    const ref = serializeProviderRef({
      kind: "local",
      config: local,
      id: "openai-1",
      name: "OpenAI",
    })
    // The overload asserts PromptableProviderRef; the implementation must
    // actually deliver one, or every payload typed on the narrow ref lies.
    expect(canProviderRefGenerateText(ref)).toBe(true)
  })
})

describe("overload contracts", () => {
  it("pins the promptable overloads at the type level", () => {
    // Never called — the assertions inside are checked by the type-aware
    // linter, not executed.
    function pinOverloadContracts(
      promptable: ResolvedProviderRef<LLMProviderConfig>,
      translate: ResolvedProviderRef<TranslateProviderConfig>,
      bareConfig: TranslateProviderConfig,
    ) {
      expectTypeOf(serializeProviderRef(promptable)).toEqualTypeOf<PromptableProviderRef>()
      expectTypeOf(serializeProviderRef(translate)).toEqualTypeOf<SerializableProviderRef>()
      expectTypeOf(resolvePageTranslationProvider).returns.toEqualTypeOf<
        ResolvedProviderRef<TranslateProviderConfig>
      >()
      if (canResolvedProviderRefGenerateText(translate)) {
        expectTypeOf(translate).toEqualTypeOf<ResolvedProviderRef<LLMProviderConfig>>()
      }
      // @ts-expect-error — a bare provider config is no longer a resolvable ref
      void serializeProviderRef(bareConfig)
    }
    expect(pinOverloadContracts).toBeInstanceOf(Function)
  })
})
