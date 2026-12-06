// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { SelectionToolbarErrorAlert } from "../selection-toolbar-error-alert"

describe("SelectionToolbarErrorAlert", () => {
  it("shows the error's title and message", () => {
    render(
      <SelectionToolbarErrorAlert
        error={{ title: "Translation failed", description: "Incorrect API key provided" }}
      />,
    )

    expect(screen.getByText("Translation failed")).toBeInTheDocument()
    expect(screen.getByText("Incorrect API key provided")).toBeInTheDocument()
  })

  it("renders nothing without an error", () => {
    const { container } = render(<SelectionToolbarErrorAlert error={null} />)

    expect(container).toBeEmptyDOMElement()
  })
})
