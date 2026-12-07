import type { ProviderConfig } from "@/types/config/provider"
import { describe, expect, it } from "vitest"
import { DEFAULT_CONFIG } from "@/utils/constants/config"
import { buildFeatureProviderPatch } from "@/utils/constants/feature-providers"
import { DEFAULT_PROVIDER_CONFIG } from "@/utils/constants/providers"
import { getSelectableProvidersForCapability } from "@/utils/providers/provider-registry"
import {
  computeLanguageDetectionFallbackAfterDeletion,
  computeProviderFallbacksAfterDeletion,
  computeSelectionToolbarCustomActionFallbacksAfterDeletion,
  findFeatureMissingProvider,
  resolveLanguageDetectionConfigForModeChange,
} from "../helpers"

function getProviderById(id: string): ProviderConfig {
  const provider = Object.values(DEFAULT_PROVIDER_CONFIG).find((item) => item.id === id)
  if (!provider) throw new Error(`Provider "${id}" not found in DEFAULT_PROVIDER_CONFIG`)
  return provider
}

describe("feature providers", () => {
  describe("buildFeatureProviderPatch", () => {
    it("builds patch for a single feature assignment", () => {
      const patch = buildFeatureProviderPatch({
        pageTranslation: "openai-default",
      })

      expect(patch).toEqual({
        pageTranslation: {
          providerId: "openai-default",
        },
      })
    })

    it("builds patch for the note suggestion feature", () => {
      const patch = buildFeatureProviderPatch({
        noteSuggestion: "openai-default",
      })

      expect(patch).toEqual({
        selectionToolbar: {
          noteSuggestion: {
            providerId: "openai-default",
          },
        },
      })
    })

    it("builds patch for multiple feature assignments", () => {
      const patch = buildFeatureProviderPatch({
        pageTranslation: "google-translate-default",
        selectionTranslation: "openai-default",
      })

      expect(patch).toEqual({
        pageTranslation: {
          providerId: "google-translate-default",
        },
        selectionToolbar: {
          features: {
            translate: {
              providerId: "openai-default",
            },
          },
        },
      })
    })
  })

  describe("getSelectableProvidersForCapability", () => {
    it("offers only the user's own enabled providers", () => {
      const openai = getProviderById("openai-default")
      const providers = getSelectableProvidersForCapability("customAction", [
        openai,
        { ...getProviderById("deepseek-default"), enabled: false },
        getProviderById("google-translate-default"),
      ])

      expect(providers).toEqual([openai])
    })
  })

  describe("computeProviderFallbacksAfterDeletion", () => {
    it("returns fallback assignments for every affected feature when candidates exist", () => {
      const config = {
        ...DEFAULT_CONFIG,
        pageTranslation: {
          ...DEFAULT_CONFIG.pageTranslation,
          providerId: "deleted-provider",
        },
        videoSubtitles: {
          ...DEFAULT_CONFIG.videoSubtitles,
          providerId: "deleted-provider",
        },
        selectionToolbar: {
          ...DEFAULT_CONFIG.selectionToolbar,
          features: {
            ...DEFAULT_CONFIG.selectionToolbar.features,
            translate: { enabled: true, providerId: "deleted-provider", shortcut: "Alt+T" },
          },
        },
        inputTranslation: {
          ...DEFAULT_CONFIG.inputTranslation,
          providerId: "deleted-provider",
        },
      }

      const remainingProviders = [
        getProviderById("google-translate-default"),
        getProviderById("openai-default"),
      ]

      const fallbacks = computeProviderFallbacksAfterDeletion(
        "deleted-provider",
        config,
        remainingProviders,
      )

      expect(fallbacks).toEqual({
        pageTranslation: "google-translate-default",
        videoSubtitles: "google-translate-default",
        selectionTranslation: "google-translate-default",
        inputTranslation: "google-translate-default",
      })
    })

    it("keeps a fresh profile off Microsoft when it deletes its provider in translationOnly mode", () => {
      // Microsoft cannot run translationOnly page mode (translation-only-gate.ts), and the
      // provider pickers hide it while that mode is active — falling back onto it leaves the
      // page-translate slot pointing at an option missing from its own list, which is what the
      // selector then crashes on. Nothing in the fallback consults the gate, so the guarantee
      // rests entirely on Google leading DEFAULT_PROVIDER_CONFIG_LIST.
      const config = {
        ...DEFAULT_CONFIG,
        pageTranslation: {
          ...DEFAULT_CONFIG.pageTranslation,
          mode: "translationOnly" as const,
          providerId: "deleted-provider",
        },
      }

      const fallbacks = computeProviderFallbacksAfterDeletion(
        "deleted-provider",
        config,
        DEFAULT_CONFIG.providersConfig,
      )

      expect(fallbacks.pageTranslation).toBe("google-translate-default")
    })

    it("leaves a feature as it is when no provider that can run it remains", () => {
      const config = {
        ...DEFAULT_CONFIG,
        pageTranslation: {
          ...DEFAULT_CONFIG.pageTranslation,
          providerId: "deleted-provider",
        },
        selectionToolbar: {
          ...DEFAULT_CONFIG.selectionToolbar,
          noteSuggestion: {
            ...DEFAULT_CONFIG.selectionToolbar.noteSuggestion,
            providerId: "deleted-provider",
          },
        },
      }

      const fallbacks = computeProviderFallbacksAfterDeletion("deleted-provider", config, [
        { ...getProviderById("openai-default"), enabled: false },
      ])

      expect(fallbacks).toEqual({})
    })
  })

  describe("findFeatureMissingProvider", () => {
    it("reports the first feature left with nothing that can run it", () => {
      expect(findFeatureMissingProvider([], DEFAULT_CONFIG)).toBe("pageTranslation")
    })

    it("counts a disabled provider as gone", () => {
      const remainingProviders = [
        { ...getProviderById("google-translate-default"), enabled: false },
      ]

      expect(findFeatureMissingProvider(remainingProviders, DEFAULT_CONFIG)).toBe("pageTranslation")
    })

    it("stays null while the remaining providers cover every feature", () => {
      // Keyless translate providers cover the translation features; an LLM covers the rest.
      const remainingProviders = [
        getProviderById("google-translate-default"),
        getProviderById("openai-default"),
      ]

      expect(findFeatureMissingProvider(remainingProviders, DEFAULT_CONFIG)).toBeNull()
    })

    it("reports the LLM-only feature when only keyless translate providers remain", () => {
      const remainingProviders = [
        getProviderById("google-translate-default"),
        getProviderById("microsoft-translate-default"),
      ]

      expect(findFeatureMissingProvider(remainingProviders, DEFAULT_CONFIG)).toBe("noteSuggestion")
    })

    it("guards a feature the user has switched off, because its providerId is still stored", () => {
      // computeProviderFallbacksAfterDeletion can only reassign a slot when a
      // replacement exists. Letting this through would leave
      // noteSuggestion.providerId pointing at a provider that no longer
      // exists, which resolves to null the moment it is switched back on.
      const config = {
        ...DEFAULT_CONFIG,
        selectionToolbar: {
          ...DEFAULT_CONFIG.selectionToolbar,
          noteSuggestion: { ...DEFAULT_CONFIG.selectionToolbar.noteSuggestion, enabled: false },
        },
      }
      const remainingProviders = [
        getProviderById("google-translate-default"),
        getProviderById("microsoft-translate-default"),
      ]

      expect(findFeatureMissingProvider(remainingProviders, config)).toBe("noteSuggestion")
    })
  })

  describe("computeSelectionToolbarCustomActionFallbacksAfterDeletion", () => {
    it("reassigns the built-in Dictionary provider without changing custom actions", () => {
      const config = {
        ...DEFAULT_CONFIG,
        selectionToolbar: {
          ...DEFAULT_CONFIG.selectionToolbar,
          builtInActions: {
            ...DEFAULT_CONFIG.selectionToolbar.builtInActions,
            dictionary: {
              ...DEFAULT_CONFIG.selectionToolbar.builtInActions.dictionary,
              providerId: "deleted-provider",
            },
          },
        },
      }

      const result = computeSelectionToolbarCustomActionFallbacksAfterDeletion(
        "deleted-provider",
        config,
        [getProviderById("deepseek-default")],
      )

      expect(result?.builtInActions.dictionary.providerId).toBe("deepseek-default")
      expect(result?.customActions).toEqual([])
    })

    it("reassigns the built-in Sentence Analysis provider and leaves the Dictionary's", () => {
      const config = {
        ...DEFAULT_CONFIG,
        selectionToolbar: {
          ...DEFAULT_CONFIG.selectionToolbar,
          builtInActions: {
            ...DEFAULT_CONFIG.selectionToolbar.builtInActions,
            sentenceAnalysis: { enabled: false, providerId: "deleted-provider" },
          },
        },
      }

      const result = computeSelectionToolbarCustomActionFallbacksAfterDeletion(
        "deleted-provider",
        config,
        [getProviderById("deepseek-default")],
      )

      expect(result?.builtInActions).toEqual({
        dictionary: DEFAULT_CONFIG.selectionToolbar.builtInActions.dictionary,
        sentenceAnalysis: {
          enabled: false,
          providerId: "deepseek-default",
          notebaseConnection: undefined,
        },
        improveWriting: DEFAULT_CONFIG.selectionToolbar.builtInActions.improveWriting,
      })
    })

    it("reassigns affected custom actions to the first enabled llm provider", () => {
      const config = {
        ...DEFAULT_CONFIG,
        selectionToolbar: {
          ...DEFAULT_CONFIG.selectionToolbar,
          customActions: [
            {
              id: "action-a",
              name: "Action A",
              enabled: true,
              icon: "tabler:sparkles",
              providerId: "deleted-provider",
              systemPrompt: "",
              prompt: "{{selection}}",
              outputSchema: [
                {
                  id: "field-a",
                  name: "summary",
                  type: "string" as const,
                  description: "",
                },
              ],
            },
          ],
        },
      }

      const remainingProviders = [
        {
          ...getProviderById("openai-default"),
          enabled: false,
        },
        getProviderById("deepseek-default"),
      ]

      const result = computeSelectionToolbarCustomActionFallbacksAfterDeletion(
        "deleted-provider",
        config,
        remainingProviders,
      )

      expect(result?.customActions).toEqual([
        expect.objectContaining({
          id: "action-a",
          providerId: "deepseek-default",
        }),
      ])
    })

    it("changes nothing when no enabled llm provider is available", () => {
      const config = {
        ...DEFAULT_CONFIG,
        selectionToolbar: {
          ...DEFAULT_CONFIG.selectionToolbar,
          builtInActions: {
            ...DEFAULT_CONFIG.selectionToolbar.builtInActions,
            dictionary: {
              ...DEFAULT_CONFIG.selectionToolbar.builtInActions.dictionary,
              providerId: "deleted-provider",
            },
          },
        },
      }

      const result = computeSelectionToolbarCustomActionFallbacksAfterDeletion(
        "deleted-provider",
        config,
        [{ ...getProviderById("openai-default"), enabled: false }],
      )

      expect(result).toBeNull()
    })
  })

  describe("resolveLanguageDetectionConfigForModeChange", () => {
    it("assigns the first enabled llm provider when switching from basic to llm", () => {
      const result = resolveLanguageDetectionConfigForModeChange(
        DEFAULT_CONFIG.languageDetection,
        "llm",
        DEFAULT_CONFIG.providersConfig,
      )

      expect(result).toEqual({
        mode: "llm",
        providerId: "deepseek-default",
      })
    })

    it("keeps the current provider when it is already an enabled llm provider", () => {
      const result = resolveLanguageDetectionConfigForModeChange(
        {
          mode: "basic",
          providerId: "deepseek-default",
        },
        "llm",
        DEFAULT_CONFIG.providersConfig,
      )

      expect(result).toEqual({
        mode: "llm",
        providerId: "deepseek-default",
      })
    })

    it("stays put when no enabled llm provider remains", () => {
      const result = resolveLanguageDetectionConfigForModeChange(
        DEFAULT_CONFIG.languageDetection,
        "llm",
        [
          {
            ...getProviderById("openai-default"),
            enabled: false,
          },
          {
            ...getProviderById("deepseek-default"),
            enabled: false,
          },
        ],
      )

      expect(result).toBeNull()
    })

    it("replaces a stored Built-in AI model, which this build cannot run", () => {
      const result = resolveLanguageDetectionConfigForModeChange(
        { mode: "basic", providerId: "read-frog-ai:claude-haiku-5-5" },
        "llm",
        DEFAULT_CONFIG.providersConfig,
      )

      expect(result).toEqual({ mode: "llm", providerId: "deepseek-default" })
    })
  })

  describe("computeLanguageDetectionFallbackAfterDeletion", () => {
    it("reassigns language detection to the first enabled llm provider", () => {
      const config = {
        ...DEFAULT_CONFIG,
        languageDetection: {
          mode: "llm" as const,
          providerId: "deleted-provider",
        },
      }

      const result = computeLanguageDetectionFallbackAfterDeletion("deleted-provider", config, [
        {
          ...getProviderById("openai-default"),
          enabled: false,
        },
        getProviderById("deepseek-default"),
      ])

      expect(result).toBe("deepseek-default")
    })
  })
})
