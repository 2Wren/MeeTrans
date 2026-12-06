// Keep this migration independent of future provider defaults.
export function migrate(oldConfig: any) {
  if (!oldConfig || typeof oldConfig !== "object") return oldConfig
  const config = structuredClone(oldConfig)
  const providers: Record<string, any>[] = config.providersConfig
  if (!Array.isArray(providers)) return oldConfig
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
      candidates.find((p) => p.provider === "openai")?.id ??
      candidates[0]?.id ??
      ensureProvider({
        id: "openai-default",
        name: "OpenAI",
        provider: "openai",
        enabled: true,
        model: { model: "gpt-6-luna", isCustomModel: false, customModel: null },
        reasoning: "none",
      })
    )
  }
  const hosted = (id: unknown) =>
    typeof id === "string" &&
    (id.startsWith("read-frog-ai:") || ["read-frog-free-ai", "read-frog-advance-ai"].includes(id))
  function replace(holder: any, fallback: () => string) {
    if (hosted(holder?.providerId)) holder.providerId = fallback()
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
    config.languageDetection,
    toolbar?.noteSuggestion,
    ...Object.values(toolbar?.builtInActions ?? {}),
    ...(toolbar?.customActions ?? []),
  ])
    replace(holder, llm)
  if (Array.isArray(config.translationHub?.selectedProviderIds)) {
    config.translationHub.selectedProviderIds = [
      ...new Set(
        config.translationHub.selectedProviderIds.map((id: string) =>
          hosted(id) ? machine() : id,
        ),
      ),
    ]
  }
  if (config.tts) config.tts.useReadFrogVoice = false
  if (config.pdf) config.pdf.viewerButton = false
  if (config.siteIntros) config.siteIntros.enabled = false
  if (config.difficultWords) config.difficultWords.enabled = false
  if (toolbar?.noteSuggestion) toolbar.noteSuggestion.enabled = false
  // Notebase is gone: a stored connection is dead data the action schema would still check.
  for (const action of [
    ...Object.values(toolbar?.builtInActions ?? {}),
    ...(toolbar?.customActions ?? []),
  ] as any[]) {
    if (action && typeof action === "object") delete action.notebaseConnection
  }
  config.builtInAi = { models: {} }
  return config
}
