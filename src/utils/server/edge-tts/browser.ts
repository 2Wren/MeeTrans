import { EDGE_TTS_HTTP_ENABLED } from "./constants"
import { EdgeTTSError } from "./errors"

export function isEdgeTTSBrowserSupported(): boolean {
  return true
}

export function assertEdgeTTSAvailable(): void {
  if (!EDGE_TTS_HTTP_ENABLED) {
    throw new EdgeTTSError("FEATURE_DISABLED", "Edge TTS HTTP route is disabled by feature flag")
  }
}
