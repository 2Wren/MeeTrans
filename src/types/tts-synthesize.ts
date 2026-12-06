import type { EdgeTTSErrorPayload, EdgeTTSSynthesizeWireSuccess } from "@/types/edge-tts"
import type { EdgeTTSRequestParams } from "@/utils/server/edge-tts/types"

export type TTSSynthesizeRequest = EdgeTTSRequestParams

export interface TTSSynthesizeFailure {
  ok: false
  error: EdgeTTSErrorPayload
}

export interface TTSSynthesizeSuccess {
  ok: true
  audio: ArrayBuffer
  contentType: string
}

export type TTSSynthesizeResponse = TTSSynthesizeSuccess | TTSSynthesizeFailure

export type TTSSynthesizeWireResponse = EdgeTTSSynthesizeWireSuccess | TTSSynthesizeFailure
