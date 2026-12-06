import { i18n } from "@/utils/i18n"
import { PageLayout } from "../../components/page-layout"
import { DisplaySection } from "./display"
import { FloatingButtonPreview } from "./floating-button-preview"

export function FloatingButtonPage() {
  // Safari has no side panel, so translating is the only thing a click can do.
  return (
    <PageLayout
      title={i18n.t("options.floatingButton.title")}
      description={i18n.t("options.floatingButton.pageDescriptionWithoutClickAction")}
      innerClassName="flex flex-col gap-10"
    >
      <FloatingButtonPreview />
      <DisplaySection />
    </PageLayout>
  )
}
