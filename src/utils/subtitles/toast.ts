import { ToastPrimitive, toastManager } from "@/components/ui/base-ui/toast"

/**
 * The player's anchored toasts, rendered inside the player so they survive it
 * going fullscreen. The page's own anchored toasts, such as the floating
 * button's, share the content runtime's `anchoredToastManager` and must not
 * show up in here.
 */
export const subtitlesAnchoredToastManager: ReturnType<typeof ToastPrimitive.createToastManager> =
  ToastPrimitive.createToastManager()

/** Stable, so a double-click refreshes one toast instead of stacking two. */
const SUBTITLES_TOAST_ID = "read-frog-subtitles-toast"
/** Longer than the shared defaults (5s docked, 3s anchored): this toast is the only place the failure is explained. */
const SUBTITLES_TOAST_TIMEOUT_MS = 10_000

function isAnchorVisible(element: HTMLElement | null): boolean {
  if (!element?.isConnected) {
    return false
  }
  const { width, height } = element.getBoundingClientRect()
  return width > 0 && height > 0
}

function show(title: string, anchor: HTMLElement | null) {
  const manager = anchor ? subtitlesAnchoredToastManager : toastManager
  manager.add({
    id: SUBTITLES_TOAST_ID,
    type: "error",
    title,
    timeout: SUBTITLES_TOAST_TIMEOUT_MS,
    // base-ui's positioner reads side/align off this; its defaults (top,
    // center) are what "above the button" means.
    ...(anchor && { positionerProps: { anchor, sideOffset: 8 } }),
  })
}

/** A subtitles failure, raised over the control the reader just pressed when it is on screen, else docked in the page corner. */
export function showAnchoredSubtitlesToast(title: string, anchor: HTMLElement | null): void {
  show(title, isAnchorVisible(anchor) ? anchor : null)
}
