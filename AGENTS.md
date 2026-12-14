# AGENTS.md

Working rules for Hummingbird. Read this, `todo.md`, and `history.md` before you change code.

## Product

Hummingbird is a 100% serverless, zero-infrastructure, ephemeral browser IDE and AI agent harness.
It runs from one HTML file. A bookmarklet injects it into a `data:` iframe.
When the tab closes, the workspace is gone.

## Hard rules (v1)

1. One app file: `index.html`. All CSS and JS are inline.
   No external assets, fonts, CDNs, frameworks, images, or build step for the app.
2. No persistence: no `localStorage`, `sessionStorage`, `IndexedDB`, cookies, Cache API, or service worker.
3. API keys stay in JS memory. Never write a key to a file, export, clone, log, or URL.
4. Render model output with `textContent`. Never inject model output as HTML.
5. Vanilla JS (ES2020) and vanilla CSS only.
   Node is allowed for the build script and tests only. Zero npm dependencies.
6. Keep the retro DOS/terminal look: green phosphor, scanlines, box drawing, ASCII logo.
7. The app must work when opened as a local file and inside the bookmarklet `data:` iframe.

## File map

| Path | Purpose |
| --- | --- |
| `index.html` | The whole IDE: markup, CSS, JS, ASCII logo. Source of truth. |
| `build.js` | Node build. Makes `dist/` with the app copy, bookmarklet, installer. |
| `test/smoke.js` | Static checks on the app and the build output. No dependencies. |
| `worker.js` | Static asset Worker for Sites hosting. |
| `sites.manifest.json` | Deploy manifest for Sites (assets = `dist`). |
| `site.json` | Sites ID and public URLs. Not a secret. |
| `todo.md` | Phased task list and status. Update it as work lands. |
| `history.md` | Dated log of changes and decisions. One entry per meaningful change. |

## Architecture notes

- VFS is a flat object: `{ "path/file.ext": "contents" }`, in memory only.
- `activeFile` + `editor` textarea hold the open file. Edits mark the file dirty.
  Save (Ctrl+S) or switching files writes the text back to the VFS.
- Chat is an array of `{role, content}` plus rendered log nodes. History is memory only.
- Provider config: `openrouter` or `ollama`, model name, optional endpoint. Key is memory only.
- The system prompt tells the model to use fenced `write:path` blocks for changes.
  `applyAgentWrites()` parses them after the stream ends and mutates the VFS.
- Bundle: read `index.html` from the VFS, inline relative `<link rel=stylesheet>` and `<script src>`.
- Clone: serialize the live document, inject `vfs` + chat + provider/model (never the key)
  into `<script type="application/json" id="hb-boot">`, download it.
- `window.HB` exposes a few pure functions for tests (parse, bundle, clone). Not UI.

## Workflow

- Take the top unchecked item in `todo.md`. Check it off only when it works.
- Add one dated entry to `history.md` for each meaningful change. Say what and why.
- Keep v1 scoped: no accounts, database, analytics, extra pages, or server calls.
- Test before commit: `npm run build && npm test`.
  Then start a server and check the changed flow in the browser.
- Commit messages: `area: short why` (for example `vfs: add folder upload`).
  One idea per commit.

## Deploy

- Build first: `npm run build`. It writes `dist/` (ignored by git).
- Manifest: `sites.manifest.json` serves `dist/` through `worker.js`.
- Site ID and URLs are in `site.json`. Do not deploy or publish again unless the user asks.
- Production is live at https://hummingbird-5hbscb.freebuff.site.

## Browser checklist

1. Splash shows the ASCII hummingbird. Enter boots into the IDE.
2. Create, rename, delete a file. Line numbers track. Tab inserts 4 spaces. Ctrl+S clears the dirty flag.
3. Folder upload maps relative paths into the VFS.
4. `@` opens the file menu. Picking a file inserts `@path`. Sending expands file contents into the prompt.
5. A streamed response with a ` ```write:path ` block updates the target file.
6. Bundle on `index.html` downloads one file with inline style/script. It opens with no network.
7. Clone downloads a working copy with files and chat restored, and no API key.
8. No network request happens until the user sends a chat message.

## v1 done

All Phase 1-5 tasks in `todo.md` are checked, `npm test` passes, the prod URL boots,
and `history.md` has the story.
