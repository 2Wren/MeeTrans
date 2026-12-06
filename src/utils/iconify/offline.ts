import { addCollection, addIcon } from "@iconify/react/offline"
import tabler from "./tabler-icons.json"

addCollection(tabler)

// Stored toolbar actions also use these identifiers from older configurations.
const actionIcons = {
  "garden:translation-exists-stroke-16": "language",
  "ri:translate": "language",
  "streamline-color:dictionary-language-book-flat": "book-2",
  "streamline-color:ai-edit-spark-flat": "sparkles",
  "streamline-color:pen-tool-flat": "pencil",
  "streamline-color:search-visual-flat": "search",
} as const

for (const [name, icon] of Object.entries(actionIcons)) {
  addIcon(name, { ...tabler.icons[icon], width: tabler.width, height: tabler.height })
}

export { Icon, addIcon } from "@iconify/react/offline"
