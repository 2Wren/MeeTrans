import { expect, it, vi } from "vitest"
import { synthesizeEdgeTTS } from "@/utils/server/edge-tts/api"
import { synthesizeReadAloud } from "../tts-synthesize"

vi.mock("@/utils/server/edge-tts/api", () => ({
  synthesizeEdgeTTS: vi.fn<typeof synthesizeEdgeTTS>(),
}))
it("uses the independent voice even with a legacy paid voice preference", async () => {
  const params = { text: "hello", voice: "en-US-AriaNeural", useReadFrogVoice: true }
  await synthesizeReadAloud(params)
  expect(synthesizeEdgeTTS).toHaveBeenCalledWith(params)
})
