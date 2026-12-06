import type { PromptableProviderRef } from "@/utils/providers/provider-ref"

export interface BackgroundGenerateTextPayload {
  providerRef: PromptableProviderRef
  instructions: string
  prompt: string
  /** Retries are the request queue's business, so callers normally leave this at 0. */
  maxRetries?: number
}

export interface BackgroundGenerateTextResponse {
  text: string
}
