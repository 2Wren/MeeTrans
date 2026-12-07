// MeeTrans dropped the promoted and resold model platforms. Keep this migration
// independent of future provider defaults.
const REMOVED_PROVIDER_TYPES = new Set([
  "jalapenocloud",
  "ifapi",
  "atlascloud",
  "tensdaq",
  "volcengine",
])

export function migrate(oldConfig: any) {
  if (!oldConfig || typeof oldConfig !== "object") return oldConfig
  if (!Array.isArray(oldConfig.providersConfig)) return oldConfig
  const isRemoved = (p: any) => REMOVED_PROVIDER_TYPES.has(p?.provider)
  if (!oldConfig.providersConfig.some(isRemoved)) return oldConfig

  const config = structuredClone(oldConfig)
  const removedIds = new Set<string>(config.providersConfig.filter(isRemoved).map((p: any) => p.id))
  const providers: Record<string, any>[] = config.providersConfig.filter((p: any) => !isRemoved(p))
  config.providersConfig = providers

  function ensureProvider(template: {
    id: string
    name: string
    provider: string
    enabled: boolean
    model?: object
    reasoning?: string
  }) {
    const existing = providers.find((p) => p.provider === template.provider)
    if (existing) {
      existing.enabled = true
      return existing.id
    }
    let id = template.id
    while (providers.some((p) => p.id === id)) id += "-local"
    providers.push({ ...template, id })
    return id
  }
  function machine() {
    const free =
      providers.find((p) => p.enabled && p.provider === "microsoft-translate") ??
      providers.find((p) => p.enabled && p.provider === "google-translate")
    return (
      free?.id ??
      ensureProvider({
        id: "microsoft-translate-default",
        name: "Microsoft Translator",
        provider: "microsoft-translate",
        enabled: true,
      })
    )
  }
  function llm() {
    const candidates = providers.filter((p) => p.enabled && p.model)
    const configured = candidates.find((p) => p.apiKey || p.provider === "ollama")
    return (
      configured?.id ??
      candidates.find((p) => p.provider === "deepseek")?.id ??
      candidates[0]?.id ??
      ensureProvider({
        id: "deepseek-default",
        name: "DeepSeek",
        provider: "deepseek",
        enabled: true,
        model: { model: "deepseek-flash", isCustomModel: false, customModel: null },
        reasoning: "none",
      })
    )
  }
  function replace(holder: any, fallback: () => string) {
    if (holder && removedIds.has(holder.providerId)) holder.providerId = fallback()
  }

  const toolbar = config.selectionToolbar
  for (const holder of [
    config.pageTranslation,
    config.inputTranslation,
    config.videoSubtitles,
    toolbar?.features?.translate,
  ])
    replace(holder, machine)
  for (const holder of [
    toolbar?.noteSuggestion,
    ...Object.values(toolbar?.builtInActions ?? {}),
    ...(toolbar?.customActions ?? []),
  ])
    replace(holder, llm)
  // Detecting with a model nobody has set up would fail on every page, so fall
  // back to the built-in detector instead of picking another model.
  if (removedIds.has(config.languageDetection?.providerId)) {
    config.languageDetection.mode = "basic"
    delete config.languageDetection.providerId
  }
  if (Array.isArray(config.translationHub?.selectedProviderIds)) {
    const kept = config.translationHub.selectedProviderIds.filter(
      (id: string) => !removedIds.has(id),
    )
    config.translationHub.selectedProviderIds = kept.length > 0 ? kept : null
  }
  return config
}
