import { expect, it } from "vitest"
import { configSchema } from "@/types/config/config"
import { buildFreshDefaultConfig } from "@/utils/constants/config"
import { migrate } from "../migration-scripts/v140-to-v141"

it("preserves custom provider keys and maps a hosted translation to a free translator", () => {
  const config = buildFreshDefaultConfig()
  const local = config.providersConfig.find((p) => p.provider === "deepseek")!
  Object.assign(local, { id: "my-provider", apiKey: "example-key" })
  config.pageTranslation.providerId = "read-frog-ai:legacy"
  for (const action of Object.values(config.selectionToolbar.builtInActions)) {
    action.providerId = "read-frog-ai:legacy"
  }
  config.selectionToolbar.noteSuggestion.providerId = local.id
  const result = configSchema.parse(migrate(config))
  expect(result.pageTranslation.providerId).toBe("microsoft-translate-default")
  expect(result.selectionToolbar.builtInActions.dictionary.providerId).toBe(local.id)
  expect(result.providersConfig).toContainEqual(local)
  expect(migrate(result)).toEqual(result)
})

it("starts with valid providers without a configured account or API key", () => {
  const result = configSchema.parse(buildFreshDefaultConfig())
  expect(result.pageTranslation.providerId).toBe(result.videoSubtitles.providerId)
  expect(result.pageTranslation.providerId).toBe("microsoft-translate-default")
})

it("drops stored Notebase connections, which nothing reads any more", () => {
  const config = buildFreshDefaultConfig() as any
  const connection = {
    notebaseId: "nb",
    notebaseNameSnapshot: "Notes",
    connectedAccount: { id: "u", name: "User", email: "user@example.com" },
    mappings: [],
  }
  config.selectionToolbar.builtInActions.dictionary.notebaseConnection = connection
  config.selectionToolbar.customActions = [
    { ...config.selectionToolbar.customActions[0], notebaseConnection: connection },
  ].filter((action) => action.id)
  const result = configSchema.parse(migrate(config))
  expect(result.selectionToolbar.builtInActions.dictionary.notebaseConnection).toBeUndefined()
  for (const action of result.selectionToolbar.customActions) {
    expect(action.notebaseConnection).toBeUndefined()
  }
})
