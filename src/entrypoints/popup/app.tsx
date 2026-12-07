import { Icon } from "@iconify/react"
import { useEffect } from "react"
import { useFeatureOn } from "@/hooks/use-feature-on"
import { i18n } from "@/utils/i18n"
import { openOptionsPage } from "@/utils/navigation"
import { version } from "../../../package.json"
import { AISmartContext } from "./components/ai-smart-context"
import { AlwaysTranslate } from "./components/always-translate"
import LanguageOptionsSelector from "./components/language-options-selector"
import Hotkey from "./components/node-translation-hotkey-selector"
import ProvidersField from "./components/providers-field"
import { SimpleModeButton } from "./components/simple-mode-button"
import { SiteControlToggle } from "./components/site-control-toggle"
import TranslateButton from "./components/translate-button"
import TranslatePromptSelector from "./components/translate-prompt-selector"
import { TranslationHubButton } from "./components/translation-hub-button"
import TranslationModeSelector from "./components/translation-mode-selector"

// Safari focuses the first focusable element when the popup opens, which drew a
// focus ring (and the tooltip) on the top-left button every time. Drop that
// automatic focus until the user does something themselves.
function useDropInitialFocus() {
  useEffect(() => {
    const blur = () => {
      const active = document.activeElement
      if (active instanceof HTMLElement && active !== document.body) active.blur()
    }
    const stop = () => {
      document.removeEventListener("focusin", blur, true)
      window.removeEventListener("pointerdown", stop, true)
      window.removeEventListener("keydown", stop, true)
    }
    blur()
    document.addEventListener("focusin", blur, true)
    window.addEventListener("pointerdown", stop, true)
    window.addEventListener("keydown", stop, true)
    return stop
  }, [])
}

function App() {
  useDropInitialFocus()
  const pageTranslationOn = useFeatureOn("pageTranslation")
  const translationHubOn = useFeatureOn("translationHub")

  return (
    <>
      <div className="relative">
        <div className="flex flex-col gap-4 bg-background px-6 pt-5 pb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex shrink-0 items-center gap-1">
              {translationHubOn && <TranslationHubButton />}
              <SimpleModeButton />
            </div>
          </div>
          <LanguageOptionsSelector />
          <ProvidersField />
          {pageTranslationOn && <TranslatePromptSelector />}
          {/* The row goes when simple mode turns page translation off. */}
          <div className="flex w-full items-center gap-2 empty:hidden">
            {pageTranslationOn && (
              <>
                <TranslationModeSelector />
                <TranslateButton className="min-w-0 flex-1" />
              </>
            )}
          </div>
          <SiteControlToggle />
          {pageTranslationOn && (
            <>
              <AlwaysTranslate />
              <Hotkey />
              <AISmartContext />
            </>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between bg-neutral-200 px-2 py-1 dark:bg-neutral-800">
        <button
          type="button"
          className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 hover:bg-neutral-300 dark:hover:bg-neutral-700"
          onClick={() => {
            void openOptionsPage()
          }}
        >
          <Icon icon="tabler:settings" className="size-4" strokeWidth={1.6} />
          <span className="text-[13px] font-medium">{i18n.t("popup.options")}</span>
        </button>
        <span className="text-sm text-neutral-500 dark:text-neutral-400">{version}</span>
      </div>
    </>
  )
}

export default App
