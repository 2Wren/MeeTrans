// @vitest-environment jsdom
import type { ProviderConfig } from "@/types/config/provider"
import type { ProviderSelectorOption } from "@/utils/providers/provider-display"
import { act, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/base-ui/tooltip"
import ProviderSelector from "../provider-selector"

vi.mock("@/utils/content-script/background-asset-url", () => ({
  resolveContentScriptAssetBlob: vi.fn<(url: string) => Promise<Blob | null>>(),
  shouldProxyAssetUrl: () => false,
}))

vi.mock("@/components/providers/theme-provider", () => ({
  useTheme: () => ({ theme: "light" }),
}))

vi.mock("@/utils/i18n", () => ({
  i18n: {
    t: (key: string, values?: Array<string | number>) =>
      values ? `${key}:${values.join("|")}` : key,
  },
  formatUiAlternatives: (items: readonly string[]) => items.join(" or "),
}))

const OWN_OPENAI: ProviderConfig = {
  id: "openai-default",
  name: "OpenAI",
  enabled: true,
  provider: "openai",
  model: { model: "gpt-5.4-mini", isCustomModel: false, customModel: null },
}

const MICROSOFT: ProviderConfig = {
  id: "microsoft-translate-default",
  name: "Microsoft Translator",
  enabled: true,
  provider: "microsoft-translate",
}

function getProviders(): ProviderSelectorOption[] {
  return [MICROSOFT, OWN_OPENAI]
}

function renderSelector(
  value: string,
  onChange = vi.fn<(id: string) => void>(),
  selectContentProps?: { positionerClassName: string },
) {
  render(
    <TooltipProvider>
      <ProviderSelector
        providers={getProviders()}
        value={value}
        onChange={onChange}
        placeholder="Pick a provider"
        selectContentProps={selectContentProps}
      />
    </TooltipProvider>,
  )
  return onChange
}

async function openMenu() {
  const trigger = screen.getByRole("combobox")
  await act(async () => {
    for (const type of ["pointerdown", "mousedown", "click"]) {
      trigger.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }))
    }
  })
  // The mousedown also schedules an open for the next animation frame.
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
  return screen.findAllByRole("option")
}

function findOption(options: HTMLElement[], name: string) {
  const option = options.find((element) => element.textContent?.startsWith(name))
  if (!option) {
    throw new Error(`No option ${name}`)
  }
  return option
}

describe("ProviderSelector", () => {
  it("lists the user's own providers", async () => {
    renderSelector(OWN_OPENAI.id)

    const options = await openMenu()

    expect(options.map((option) => option.textContent)).toEqual(
      expect.arrayContaining(["Microsoft Translator", "OpenAI"]),
    )
    expect(options).toHaveLength(2)
  })

  it("selects the provider picked", async () => {
    const onChange = renderSelector(OWN_OPENAI.id)

    const microsoft = findOption(await openMenu(), "Microsoft Translator")
    await act(async () => {
      for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
        microsoft.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }))
      }
    })

    expect(onChange).toHaveBeenCalledWith(MICROSOFT.id)
  })

  it("shows the placeholder when the value is not one of the options", () => {
    renderSelector("read-frog-ai:not-offered")

    expect(screen.getByRole("combobox")).toHaveTextContent("Pick a provider")
  })
})
