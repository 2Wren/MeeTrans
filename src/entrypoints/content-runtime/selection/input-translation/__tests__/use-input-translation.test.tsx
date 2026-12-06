// @vitest-environment jsdom

import { act, cleanup, fireEvent, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useInputTranslation } from "../use-input-translation"

const { translate, config, inputAtom, providerAtom, toastAddMock, sendMessageMock } = vi.hoisted(
  () => ({
    translate:
      vi.fn<
        (
          text: string,
          from: string,
          to: string,
          onTarget: (target: string) => void,
        ) => Promise<string>
      >(),
    config: {
      enabled: true,
      fromLang: "cmn",
      toLang: "eng",
      enableCycle: false,
      providerId: "test",
      hotkey: "tripleSpace",
      shortcut: "Alt+Shift+K",
      timeThreshold: 300,
    },
    inputAtom: {},
    providerAtom: {},
    toastAddMock: vi.fn<(...args: any[]) => any>(),
    sendMessageMock: vi.fn<(...args: any[]) => any>(),
  }),
)

vi.mock("jotai", () => ({ useAtomValue: (atom: object) => (atom === inputAtom ? config : []) }))
vi.mock("@/utils/atoms/config", () => ({
  configFieldsAtomMap: { inputTranslation: inputAtom, providersConfig: providerAtom },
}))
vi.mock("@/utils/host/translate/translate-variants", () => ({ translateTextForInput: translate }))
vi.mock("@/components/ui/base-ui/toast", () => ({
  toastManager: { add: toastAddMock, close: vi.fn<() => void>() },
}))
vi.mock("@/utils/message", () => ({ sendMessage: sendMessageMock }))
vi.mock("@/utils/providers/provider-registry", () => ({
  resolveProviderRefForCapability: () => ({}),
}))

function textarea(shadowDepth = 0) {
  const host = document.createElement("div")
  document.body.append(host)
  let root: HTMLElement | ShadowRoot = host
  for (let depth = 0; depth < shadowDepth; depth++) {
    const nestedHost = document.createElement("div")
    root.append(nestedHost)
    root = nestedHost.attachShadow({ mode: "open" })
  }
  const element = document.createElement("textarea")
  element.value = "你好"
  root.append(element)
  element.focus()
  return element
}

function space(element: HTMLElement) {
  fireEvent.keyDown(element, { key: " ", bubbles: true, composed: true })
  fireEvent.keyUp(element, { key: " ", bubbles: true, composed: true })
}

/** Alt+Shift+K, the way a keyboard sends it; false when something kept it from the page. */
function pressShortcut(element: HTMLElement, init: KeyboardEventInit = {}) {
  const notPrevented = fireEvent.keyDown(element, {
    key: "K",
    code: "KeyK",
    altKey: true,
    shiftKey: true,
    bubbles: true,
    composed: true,
    ...init,
  })
  fireEvent.keyUp(element, { key: "K", code: "KeyK", bubbles: true, composed: true })
  return notPrevented
}

/** A fresh `document.execCommand` to assert on: jsdom has none. */
function stubExecCommand() {
  const execCommand = vi.fn<(command: string, showUi?: boolean, value?: string) => boolean>(
    () => true,
  )
  Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand })
  return execCommand
}

/** A rich editor holding one <p> per line, an empty line held open by a <br>, as in ChatGPT. */
function reply(text: string) {
  const element = document.createElement("div")
  element.tabIndex = 0
  for (const line of text.split("\n")) {
    const paragraph = document.createElement("p")
    paragraph.append(line || document.createElement("br"))
    element.append(paragraph)
  }
  // jsdom does not implement isContentEditable.
  Object.defineProperty(element, "isContentEditable", { value: true })
  document.body.append(element)
  element.focus()
  return element
}

describe("input translation across editors", () => {
  beforeEach(() => {
    translate.mockReset().mockResolvedValue("Hello")
    config.enableCycle = false
    sessionStorage.clear()
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: vi.fn<() => boolean>(() => true),
    })
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value: vi.fn<() => void>(),
    })
  })

  afterEach(() => {
    cleanup()
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it("translates after three space presses in a regular textarea", async () => {
    const element = textarea()
    renderHook(useInputTranslation)
    await act(async () => {
      space(element)
      space(element)
      space(element)
    })
    expect(translate).toHaveBeenCalledWith("你好", "cmn", "eng")
  })

  it("takes the typed spaces out of a textarea before translating", async () => {
    const pending = Promise.withResolvers<string>()
    translate.mockReturnValueOnce(pending.promise)
    const execCommand = stubExecCommand()
    const element = textarea()
    element.value = "你好  "
    renderHook(useInputTranslation)
    await act(async () => {
      space(element)
      space(element)
      space(element)
    })

    expect(execCommand).toHaveBeenCalledWith("insertText", false, "你好")
    await act(async () => pending.resolve("Hello"))
  })

  it("leaves the spaces typed in a password field alone", async () => {
    const element = document.createElement("input")
    element.type = "password"
    element.value = "secret"
    document.body.append(element)
    element.focus()
    renderHook(useInputTranslation)
    const presses: boolean[] = []
    await act(async () => {
      for (let i = 0; i < 3; i++) {
        presses.push(fireEvent.keyDown(element, { key: " ", bubbles: true }))
      }
    })
    expect(presses).toEqual([true, true, true])
    expect(translate).not.toHaveBeenCalled()
  })

  it("translates the other way after cycling the input direction", async () => {
    config.enableCycle = true
    translate.mockResolvedValue("Hello")
    const element = textarea()
    renderHook(useInputTranslation)
    await act(async () => {
      space(element)
      space(element)
      space(element)
    })

    expect(translate).toHaveBeenCalledWith("你好", "eng", "cmn")
  })

  it.each([1, 2])("translates a focused textarea inside %i shadow roots", async (depth) => {
    const element = textarea(depth)
    renderHook(useInputTranslation)
    await act(async () => {
      space(element)
      space(element)
      space(element)
    })
    expect(translate).toHaveBeenCalledWith("你好", "cmn", "eng")
  })

  it("reads one blank line between rich-text paragraphs as one blank line", async () => {
    const element = reply("你好\n\n谢谢分享")
    // What Chrome's innerText gives for it: two line breaks around each <p>, plus the <br>.
    Object.defineProperty(element, "innerText", { value: "你好\n\n\n\n\n谢谢分享" })
    renderHook(useInputTranslation)
    await act(async () => {
      space(element)
      space(element)
      space(element)
    })
    expect(translate).toHaveBeenCalledWith("你好\n\n谢谢分享", "cmn", "eng")
  })

  it("targets the original reply when focus changes during translation", async () => {
    const pending = Promise.withResolvers<string>()
    translate.mockReturnValueOnce(pending.promise)
    const post = vi.spyOn(window, "postMessage").mockImplementation(() => {})
    const first = reply("第一条")
    const second = reply("第二条")
    renderHook(useInputTranslation)
    first.focus()
    await act(async () => {
      space(first)
      space(first)
      space(first)
    })
    second.focus()
    await act(async () => pending.resolve("First reply"))
    expect(document.activeElement).toBe(first)
    expect(post).toHaveBeenCalledWith(
      { type: "READ_FROG_INPUT_REPLACE", text: "First reply" },
      window.location.origin,
    )
    expect(second.textContent).toBe("第二条")
  })

  it("does not replace text the user edited while translation was pending", async () => {
    const pending = Promise.withResolvers<string>()
    translate.mockReturnValueOnce(pending.promise)
    const post = vi.spyOn(window, "postMessage").mockImplementation(() => {})
    const element = reply("你好")
    renderHook(useInputTranslation)
    await act(async () => {
      space(element)
      space(element)
      space(element)
    })
    element.firstElementChild!.textContent = "你好，新内容"
    await act(async () => pending.resolve("Hello"))
    expect(post).not.toHaveBeenCalled()
  })

  it("does not write into another reply after the original editor was removed", async () => {
    const pending = Promise.withResolvers<string>()
    translate.mockReturnValueOnce(pending.promise)
    const post = vi.spyOn(window, "postMessage").mockImplementation(() => {})
    const first = reply("第一条")
    const second = reply("第二条")
    renderHook(useInputTranslation)
    first.focus()
    await act(async () => {
      space(first)
      space(first)
      space(first)
    })
    first.remove()
    second.focus()
    await act(async () => pending.resolve("First reply"))
    expect(post).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(second)
  })
})

describe("input translation on a custom shortcut", () => {
  beforeEach(() => {
    translate.mockReset().mockResolvedValue("Hello")
    config.hotkey = "custom"
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: vi.fn<() => boolean>(() => true),
    })
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value: vi.fn<() => void>(),
    })
  })

  afterEach(() => {
    config.hotkey = "tripleSpace"
    config.shortcut = "Alt+Shift+K"
    cleanup()
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it("translates on the shortcut, and keeps the key from the page and the field", async () => {
    const element = textarea(1)
    const pageListener = vi.fn<() => void>()
    document.addEventListener("keydown", pageListener, true)
    renderHook(useInputTranslation)

    let notPrevented = true
    await act(async () => {
      notPrevented = pressShortcut(element)
    })

    expect(notPrevented).toBe(false)
    expect(pageListener).not.toHaveBeenCalled()
    expect(translate).toHaveBeenCalledWith("你好", "cmn", "eng")
    document.removeEventListener("keydown", pageListener, true)
  })

  it("leaves the field as typed while translating, and after a failure", async () => {
    const pending = Promise.withResolvers<string>()
    translate.mockReturnValueOnce(pending.promise)
    const execCommand = stubExecCommand()
    const element = textarea()
    element.value = "  你好\n"
    renderHook(useInputTranslation)
    await act(async () => {
      pressShortcut(element)
    })

    expect(translate).toHaveBeenCalledWith("你好", "cmn", "eng")
    expect(execCommand).not.toHaveBeenCalled()

    await act(async () => pending.reject(new Error("offline")))
    expect(execCommand).not.toHaveBeenCalled()
    expect(element.value).toBe("  你好\n")
  })

  it("no longer listens for three spaces", async () => {
    const element = textarea()
    renderHook(useInputTranslation)
    await act(async () => {
      space(element)
      space(element)
      space(element)
    })
    expect(translate).not.toHaveBeenCalled()
  })

  it("translates once while the shortcut is held", async () => {
    const element = textarea()
    renderHook(useInputTranslation)
    await act(async () => {
      pressShortcut(element)
    })
    let notPrevented = true
    await act(async () => {
      notPrevented = pressShortcut(element, { repeat: true })
    })
    expect(notPrevented).toBe(false)
    expect(translate).toHaveBeenCalledTimes(1)
  })

  it("leaves the keys to the page outside a text field and in a password field", async () => {
    const password = document.createElement("input")
    password.type = "password"
    password.value = "secret"
    document.body.append(password)
    renderHook(useInputTranslation)

    let inPassword = false
    let outside = false
    await act(async () => {
      password.focus()
      inPassword = pressShortcut(password)
      password.blur()
      outside = pressShortcut(document.body)
    })

    expect(inPassword).toBe(true)
    expect(outside).toBe(true)
    expect(translate).not.toHaveBeenCalled()
  })

  it("does nothing while no shortcut is recorded", async () => {
    config.shortcut = ""
    const element = textarea()
    renderHook(useInputTranslation)
    let notPrevented = false
    await act(async () => {
      notPrevented = pressShortcut(element)
      space(element)
      space(element)
      space(element)
    })
    expect(notPrevented).toBe(true)
    expect(translate).not.toHaveBeenCalled()
  })
})
