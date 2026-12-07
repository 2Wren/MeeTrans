import { describe, expect, it } from "vitest"
import { migrate } from "../../migration-scripts/v141-to-v142"

const microsoft = {
  id: "microsoft-translate-default",
  name: "Microsoft Translator",
  provider: "microsoft-translate",
  enabled: true,
}
const jalapeno = {
  id: "jalapenocloud-default",
  name: "Jalapeno Cloud",
  provider: "jalapenocloud",
  enabled: true,
  model: { model: "glm-5.3", isCustomModel: false, customModel: null },
}
const ifapi = {
  id: "ifapi-default",
  name: "IF API",
  provider: "ifapi",
  enabled: true,
  model: { model: "gpt-5.5", isCustomModel: false, customModel: null },
}
const ownKey = {
  id: "my-openai",
  name: "OpenAI",
  provider: "openai",
  enabled: true,
  apiKey: "example-key",
  model: { model: "gpt-6-luna", isCustomModel: false, customModel: null },
}

describe("v141-to-v142 migration", () => {
  it("drops the removed providers and moves features onto ones that remain", () => {
    const oldConfig = {
      providersConfig: [microsoft, jalapeno, ifapi, ownKey],
      pageTranslation: { providerId: jalapeno.id },
      videoSubtitles: { providerId: microsoft.id },
      selectionToolbar: {
        features: { translate: { providerId: ifapi.id } },
        builtInActions: { dictionary: { providerId: jalapeno.id } },
        customActions: [{ id: "a", providerId: ifapi.id }],
        noteSuggestion: { providerId: jalapeno.id },
      },
      languageDetection: { mode: "llm", providerId: ifapi.id },
      translationHub: { selectedProviderIds: [jalapeno.id, microsoft.id] },
    }
    const snapshot = structuredClone(oldConfig)

    const migrated = migrate(oldConfig)

    expect(oldConfig).toEqual(snapshot)
    expect(migrated.providersConfig).toEqual([microsoft, ownKey])
    expect(migrated.pageTranslation.providerId).toBe(microsoft.id)
    expect(migrated.videoSubtitles.providerId).toBe(microsoft.id)
    expect(migrated.selectionToolbar.features.translate.providerId).toBe(microsoft.id)
    expect(migrated.selectionToolbar.builtInActions.dictionary.providerId).toBe(ownKey.id)
    expect(migrated.selectionToolbar.customActions[0].providerId).toBe(ownKey.id)
    expect(migrated.selectionToolbar.noteSuggestion.providerId).toBe(ownKey.id)
    expect(migrated.languageDetection).toEqual({ mode: "basic" })
    expect(migrated.translationHub.selectedProviderIds).toEqual([microsoft.id])
    expect(migrate(migrated)).toBe(migrated)
  })

  it("adds DeepSeek and Microsoft Translator when nothing else is left", () => {
    const migrated = migrate({
      providersConfig: [jalapeno],
      pageTranslation: { providerId: jalapeno.id },
      selectionToolbar: { builtInActions: { dictionary: { providerId: jalapeno.id } } },
      translationHub: { selectedProviderIds: [jalapeno.id] },
    })

    expect(migrated.providersConfig.map((p: any) => p.provider)).toEqual([
      "microsoft-translate",
      "deepseek",
    ])
    expect(migrated.pageTranslation.providerId).toBe("microsoft-translate-default")
    expect(migrated.selectionToolbar.builtInActions.dictionary.providerId).toBe("deepseek-default")
    expect(migrated.translationHub.selectedProviderIds).toBeNull()
  })

  it("leaves configs without the removed providers untouched", () => {
    const config = { providersConfig: [microsoft], pageTranslation: { providerId: microsoft.id } }
    expect(migrate(config)).toBe(config)
  })
})
