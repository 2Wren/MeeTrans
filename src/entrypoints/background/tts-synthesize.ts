import type { TTSSynthesizeRequest, TTSSynthesizeResponse } from "@/types/tts-synthesize"
import { synthesizeEdgeTTS } from "@/utils/server/edge-tts/api"

export function synthesizeReadAloud(params: TTSSynthesizeRequest): Promise<TTSSynthesizeResponse> {
  return synthesizeEdgeTTS(params)
}
