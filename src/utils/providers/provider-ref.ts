import type { ResolvedProviderRef } from "./provider-registry"
import type { Config } from "@/types/config/config"
import type { LLMProviderConfig, TranslateProviderConfig } from "@/types/config/provider"
import { isLLMProviderConfig } from "@/types/config/provider"
import { resolveProviderRefForCapability } from "./provider-registry"

/** A provider flattened for structured-clone transport to the background: its whole config. */
export interface SerializableProviderRef {
  kind: "local"
  config: TranslateProviderConfig
}

/**
 * A ref that can be prompted for free-form text. Structural, not branded:
 * `LLMProviderConfig` is a real subtype of `TranslateProviderConfig`, so this
 * stays assignable to `SerializableProviderRef` — caches, transport and
 * `getProviderCacheIdentity` see no difference.
 *
 * Message payloads that prompt a model require this type, which turns
 * "forgot the promptability check" from a silent per-request failure into a
 * compile error at the sender: the only way to produce one is
 * `canProviderRefGenerateText` or a resolution that applied it.
 */
export interface PromptableProviderRef {
  kind: "local"
  config: LLMProviderConfig
}

/**
 * The provider page translation runs on in this document instead of the configured one, or
 * null to follow the config. Set for each page-translation run; see `PageTranslationManager`.
 */
let pageTranslationProviderIdOverride: string | null = null

export function setPageTranslationProviderIdOverride(providerId: string | null): void {
  pageTranslationProviderIdOverride = providerId
}

/** The provider page translation runs on: the override, or the configured one. */
export function getPageTranslationProviderId(config: Config): string {
  return pageTranslationProviderIdOverride ?? config.pageTranslation.providerId
}

export function resolvePageTranslationProvider(
  config: Config,
): ResolvedProviderRef<TranslateProviderConfig> {
  const providerId = getPageTranslationProviderId(config)
  const resolved = resolveProviderRefForCapability(
    "pageTranslation",
    config.providersConfig,
    providerId,
  )
  if (!resolved) {
    throw new Error(`No page translation provider for id "${providerId}"`)
  }
  return resolved
}

export function resolvePageTranslationProviderOrNull(
  config: Config,
): ResolvedProviderRef<TranslateProviderConfig> | null {
  try {
    return resolvePageTranslationProvider(config)
  } catch {
    return null
  }
}

/**
 * Cache identity for a provider: its whole config, so a changed key or temperature invalidates.
 * One helper so every cache (page, subtitles, summaries, segmentation) keys the same way.
 */
export function getProviderCacheIdentity(ref: SerializableProviderRef): string {
  return JSON.stringify(ref.config)
}

/**
 * Whether this ref can be prompted for free-form text.
 *
 * Capability and promptability are not the same question. A feature's provider
 * list is capability-gated — `videoSubtitles` admits any translate provider —
 * but a summary is a generation, and Google, Microsoft and DeepLX have no model
 * to prompt. Without this, enqueueing a summary for a translate-only subtitles
 * provider is admitted to the queue and can only ever throw, after burning its
 * retries.
 */
export function canProviderRefGenerateText(
  ref: SerializableProviderRef,
): ref is PromptableProviderRef {
  return isLLMProviderConfig(ref.config)
}

/** Pre-serialization twin of `canProviderRefGenerateText`. Keep the pair in sync. */
export function canResolvedProviderRefGenerateText(
  ref: ResolvedProviderRef,
): ref is ResolvedProviderRef<LLMProviderConfig> {
  return isLLMProviderConfig(ref.config)
}

export function serializeProviderRef(
  provider: ResolvedProviderRef<LLMProviderConfig>,
): PromptableProviderRef
export function serializeProviderRef(
  provider: ResolvedProviderRef<TranslateProviderConfig>,
): SerializableProviderRef
export function serializeProviderRef(
  provider: ResolvedProviderRef<TranslateProviderConfig>,
): SerializableProviderRef {
  return { kind: "local", config: provider.config }
}
