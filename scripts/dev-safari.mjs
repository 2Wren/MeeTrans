// Rebuild on source changes. A WebKit extension background cannot finish
// loading through the WebSocket used by the WXT development server.
import path from "node:path"
import { build } from "wxt"

const outDir = path.resolve(import.meta.dirname, "../.output/safari-mv3-dev")

await build({ browser: "safari", mode: "development" })
console.log(`
Safari build: ${outDir}
Reload Read Frog under Safari > Settings > Extensions to run it.
First time: in Safari > Settings > Developer, click Add Temporary Extension…, press ⌘⇧G and paste the path above.`)
