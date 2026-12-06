// @vitest-environment jsdom

import type { ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { FloatingButtonPage } from ".."

vi.mock("../../../components/page-layout", () => ({
  PageLayout: ({ description, children }: { description: ReactNode; children: ReactNode }) => (
    <div>
      <p>{description}</p>
      {children}
    </div>
  ),
}))
vi.mock("../floating-button-preview", () => ({ FloatingButtonPreview: () => null }))
vi.mock("../display", () => ({ DisplaySection: () => <section>display</section> }))

describe("floating button page", () => {
  it("has no click action to set in Safari, which has no side panel", () => {
    render(<FloatingButtonPage />)

    expect(screen.getByText("display")).toBeInTheDocument()
    expect(
      screen.getByText("options.floatingButton.pageDescriptionWithoutClickAction"),
    ).toBeInTheDocument()
  })
})
