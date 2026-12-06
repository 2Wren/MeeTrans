import type { PrimitiveAtom } from "jotai"
import type { ReactNode } from "react"
import type { CustomActionRequest } from "./atoms"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { createContext, use, useMemo, useRef } from "react"
import { SelectionPopover } from "@/components/ui/selection-popover"
import { SelectionToolbarErrorAlert } from "@/components/ui/selection-popover/selection-toolbar-error-alert"
import {
  SelectionToolbarFooterContent,
  SelectionToolbarProviderSelect,
} from "@/components/ui/selection-popover/selection-toolbar-footer-content"
import { SelectionToolbarTitleContent } from "@/components/ui/selection-popover/selection-toolbar-title-content"
import { configFieldsAtomMap, writeConfigAtom } from "@/utils/atoms/config"
import { getSourceDocumentTitle } from "@/utils/content/document-title"
import { findSelectionToolbarAction, patchSelectionToolbarAction } from "@/utils/custom-actions"
import {
  getSelectableProvidersForCapability,
  resolveProviderRefForCapability,
} from "@/utils/providers/provider-registry"
import { customActionRequestAtom } from "./atoms"
import { CustomActionContent } from "./custom-action-content"
import { CustomActionToolButton } from "./custom-action-tool-button"
import {
  buildCustomActionExecutionPlan,
  useCustomActionExecution,
  useCustomActionWebPageContext,
} from "./use-custom-action-execution"

// The shared action card, in parts each host puts together:
//
//   <CustomActionPanel.Root>
//     <CustomActionPanel.Header />
//     <CustomActionPanel.Body />
//     <ReviewDueTab source="…" />
//     <CustomActionPanel.Footer>
//       <CustomActionPanel.ProviderSelect />
//     </CustomActionPanel.Footer>
//   </CustomActionPanel.Root>
//
// Root runs the action of `customActionRequestAtom` (or the atom it is given)
// and renders nothing without a request. The footer's left side is the host's: the selection toolbar and
// subtitle words put the provider picker there.

function useCustomActionPanelState(requestAtom: PrimitiveAtom<CustomActionRequest | null>) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const [request, setRequest] = useAtom(requestAtom)
  const language = useAtomValue(configFieldsAtomMap.language)
  const selectionToolbarConfig = useAtomValue(configFieldsAtomMap.selectionToolbar)
  const providersConfig = useAtomValue(configFieldsAtomMap.providersConfig)
  const setConfig = useSetAtom(writeConfigAtom)
  const open = request !== null
  const actionId = request?.actionId ?? null
  const cleanSelection = request?.cleanSelection ?? ""

  const action = useMemo(() => {
    const found = actionId && findSelectionToolbarAction(selectionToolbarConfig, actionId)
    return found && found.enabled !== false ? found : null
  }, [actionId, selectionToolbarConfig])
  const provider = useMemo(
    () =>
      action && resolveProviderRefForCapability("customAction", providersConfig, action.providerId),
    [action, providersConfig],
  )
  const providers = useMemo(
    () => getSelectableProvidersForCapability("customAction", providersConfig),
    [providersConfig],
  )

  const webPageContext = useCustomActionWebPageContext(open, request?.sessionKey ?? 0)
  const { executionContext, error: precheckError } = useMemo(
    () =>
      buildCustomActionExecutionPlan(
        { language, action, provider },
        cleanSelection,
        request?.contextText ?? "",
        webPageContext,
      ),
    [action, cleanSelection, language, provider, request?.contextText, webPageContext],
  )
  const execution = useCustomActionExecution({
    bodyRef,
    executionContext,
    open,
    popoverSessionKey: request?.sessionKey ?? 0,
    rerunNonce: request?.rerunNonce ?? 0,
  })

  if (!request) {
    return null
  }

  const error = execution.error ?? precheckError
  const isRunning = webPageContext === undefined || (executionContext ? execution.isRunning : false)
  return {
    request,
    action,
    providerId: provider?.id ?? "",
    providers,
    bodyRef,
    targetCode: language.targetCode,
    result: executionContext ? execution.result : null,
    thinking: executionContext ? execution.thinking : null,
    error,
    isRunning,
    status: isRunning ? ("streaming" as const) : error ? ("error" as const) : ("done" as const),
    titleText: (webPageContext?.webTitle ?? getSourceDocumentTitle()) || null,
    changeProvider: (providerId: string) => {
      void setConfig({
        selectionToolbar: patchSelectionToolbarAction(selectionToolbarConfig, request.actionId, {
          providerId,
        }),
      })
    },
    regenerate: () => setRequest({ ...request, rerunNonce: request.rerunNonce + 1 }),
  }
}

type CustomActionPanelState = NonNullable<ReturnType<typeof useCustomActionPanelState>>

const PanelContext = createContext<CustomActionPanelState | null>(null)

/** The running action's state, for parts a host adds to the card (inside Root). */
export function useCustomActionPanel(): CustomActionPanelState {
  const state = use(PanelContext)
  if (!state) {
    throw new Error("useCustomActionPanel must be used inside CustomActionPanel.Root")
  }
  return state
}

/** `requestAtom`: where the request comes from, for a card beside the one every host shares. */
function Root({
  children,
  requestAtom = customActionRequestAtom,
}: {
  children: ReactNode
  requestAtom?: PrimitiveAtom<CustomActionRequest | null>
}) {
  const state = useCustomActionPanelState(requestAtom)
  return state && <PanelContext value={state}>{children}</PanelContext>
}

function Header() {
  const { action } = useCustomActionPanel()
  return (
    <SelectionPopover.Header className="border-b">
      <SelectionToolbarTitleContent
        title={action?.name ?? "Custom Action"}
        icon={action?.icon ?? "tabler:sparkles"}
      />
      <div className="flex items-center gap-1">
        <SelectionPopover.Pin />
        <SelectionPopover.Close />
      </div>
    </SelectionPopover.Header>
  )
}

function Body() {
  const { action, bodyRef, error, request, result, status, targetCode, thinking } =
    useCustomActionPanel()
  return (
    <SelectionPopover.Body key={`${request.sessionKey}:${request.selectionText}`} ref={bodyRef}>
      <CustomActionContent
        action={action}
        status={status}
        selection={request.cleanSelection}
        targetCode={targetCode}
        selectionContent={request.selectionText}
        value={result}
        thinking={thinking}
      />
      <SelectionToolbarErrorAlert error={error} />
    </SelectionPopover.Body>
  )
}

/** The footer: `children` on the left, the card's own buttons on the right. */
function Footer({ children }: { children?: ReactNode }) {
  const { action, regenerate, request, titleText } = useCustomActionPanel()
  return (
    <SelectionToolbarFooterContent
      start={children}
      paragraphsText={request.contextText}
      titleText={titleText}
      onRegenerate={regenerate}
    >
      {action && (
        <>
          <CustomActionToolButton action={action} />
        </>
      )}
    </SelectionToolbarFooterContent>
  )
}

/** Picks the action's provider. */
function ProviderSelect() {
  const { changeProvider, providerId, providers } = useCustomActionPanel()
  return (
    <SelectionToolbarProviderSelect
      providers={providers}
      value={providerId}
      onChange={changeProvider}
    />
  )
}

export const CustomActionPanel = { Root, Header, Body, Footer, ProviderSelect }
