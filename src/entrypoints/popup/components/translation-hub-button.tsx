import { Icon } from "@iconify/react"
import { useAtomValue } from "jotai"
import { useEffect, useRef } from "react"
import { browser } from "#imports"
import { Button } from "@/components/ui/base-ui/button"
import { Kbd, KbdGroup } from "@/components/ui/base-ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/base-ui/tooltip"
import { configFieldsAtomMap } from "@/utils/atoms/config"
import { TRANSLATION_HUB_PAGE_PATH } from "@/utils/constants/translation-hub"
import { i18n } from "@/utils/i18n"
import { formatHotkeyParts } from "@/utils/os"
import { isShortcutEmpty } from "@/utils/shortcut"

export function TranslationHubButton() {
  const translationHub = useAtomValue(configFieldsAtomMap.translationHub)

  // Safari focuses the first focusable element when the popup opens, which is
  // this button, so its tooltip popped up on every open. Only let focus open the
  // tooltip once the user has pressed a key, i.e. is tabbing on purpose.
  const userUsedKeyboardRef = useRef(false)
  useEffect(() => {
    const markKeyboard = () => {
      userUsedKeyboardRef.current = true
    }
    window.addEventListener("keydown", markKeyboard, { capture: true, once: true })
    return () => window.removeEventListener("keydown", markKeyboard, { capture: true })
  }, [])

  const handleClick = async () => {
    await browser.tabs.create({
      url: browser.runtime.getURL(TRANSLATION_HUB_PAGE_PATH),
    })
  }

  // The hub is buried enough that people ask where it lives; the tooltip is the
  // one place that can teach the shortcut at the moment they reach for it.
  const shortcutParts = isShortcutEmpty(translationHub.shortcut)
    ? []
    : formatHotkeyParts(translationHub.shortcut)

  return (
    <Tooltip
      onOpenChange={(open, eventDetails) => {
        if (open && eventDetails.reason === "trigger-focus" && !userUsedKeyboardRef.current)
          eventDetails.cancel()
      }}
    >
      <TooltipTrigger render={<Button variant="ghost" size="icon" onClick={handleClick} />}>
        <Icon icon="tabler:language-hiragana" />
      </TooltipTrigger>
      <TooltipContent className="max-w-[200px] flex-col items-start text-wrap has-data-[slot=kbd]:pr-3">
        {i18n.t("popup.hub.tooltip")}
        {shortcutParts.length > 0 && (
          <KbdGroup className="flex">
            {shortcutParts.map((part) => (
              <Kbd key={part}>{part}</Kbd>
            ))}
          </KbdGroup>
        )}
      </TooltipContent>
    </Tooltip>
  )
}
