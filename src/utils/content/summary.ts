import type { BackgroundGenerateTextPayload } from "@/types/background-generate-text"
import type { PromptableProviderRef } from "@/utils/providers/provider-ref"
import { createLogger } from "@/utils/logging/logger"
import { getArticleSummaryPrompt } from "@/utils/prompts/summary"
import { MAX_TEXT_LENGTH } from "./utils"
import { cleanText } from "./utils"

const log = createLogger("content/summary")

/** The article title is untrusted page text; bound it like the body. */
const MAX_TITLE_LENGTH = 200

/**
 * Generate a brief summary of article content for translation context.
 *
 * The same function serves the page summary and the video summary.
 */
export async function generateArticleSummary(
  title: string,
  textContent: string,
  providerRef: PromptableProviderRef,
  options: {
    signal?: AbortSignal
    generate: (
      payload: BackgroundGenerateTextPayload,
      runOptions: { signal?: AbortSignal },
    ) => Promise<string>
  },
): Promise<string | null> {
  const preparedText = cleanText(textContent, MAX_TEXT_LENGTH)

  if (!preparedText) {
    return null
  }

  try {
    const { systemPrompt, prompt } = getArticleSummaryPrompt(
      cleanText(title, MAX_TITLE_LENGTH),
      preparedText,
    )

    const payload: BackgroundGenerateTextPayload = {
      providerRef,
      instructions: systemPrompt,
      prompt,
    }
    const summary = await options.generate(payload, { signal: options.signal })

    const cleanedSummary = summary.trim()
    log.debug("Generated article summary", { text: cleanedSummary })

    return cleanedSummary
  } catch (error) {
    log.error("Failed to generate article summary", { error })
    return null
  }
}
