# History

Dated log. Newest change at the top of its day. One entry per meaningful change, with the reason.

## 2026-12-14

### Repo only — hosting removed
- At the owner's request, unpublished the Freebuff Sites preview and production environments. Both URLs are offline. The site record and its data still exist in the Sites panel.
- Removed the deployment-only files: `worker.js`, `sites.manifest.json`, and `site.json`.
- Removed live URLs and hosting notes from `README.md`, `AGENTS.md`, and `todo.md`. Deleted the two hosting checks; the smoke suite is now 42 checks.
- The GitHub repository and the local `dist/` build are the only delivery targets. The app and bookmarklet behavior did not change.

### Bookmarklet opens a new tab
- The first launcher replaced the current page. The product owner clarified the intent: a bookmarklet click must leave the page and open a new tab.
- Browsers block a top-level `data:` tab. The launcher now opens `about:blank` and puts the null-origin `data:` iframe there. The host page is not touched.
- If the popup is blocked or the new tab cannot be written, it falls back to the old in-page full-screen mount.
- Verified with a trusted click: a new tab opened, the host page stayed intact, and the iframe went splash → IDE.
- Rebuilt and redeployed preview and production. The production bookmarklet check passed: 97,247-byte new-tab launcher, host page unchanged, new tab booted 4 files.
- Smoke test was 44 checks at this point; the production site was published at that point. Hosting was removed later.

### v1.0.0 shipped
- Built the whole product into `index.html`: one HTML file with inline CSS and JS, no runtime dependencies.
- VFS, sidebar CRUD, folder import, editor + gutter, Tab/Shift+Tab, Ctrl+S, synced/unsaved flags.
- OpenRouter SSE and Ollama NDJSON streaming. Config stays in memory.
- `@` menu, file context inlining, `write:path` agent blocks applied to the VFS.
- Bundle engine inlines relative CSS/JS from the VFS `index.html`.
- Self-clone embeds VFS/chat/provider in `hb-boot`, removes host scripts, and never includes the API key.
- Added a retro green-phosphor terminal theme and a 29-row ASCII hummingbird boot screen.
- Added `build.js` (bookmarklet installer), `worker.js`, `sites.manifest.json`, and a smoke test (44 checks after the new-tab launcher).
- Deployed preview and production on Sites (later unpublished at the owner's request).
- Production verified in a browser: splash, boot, seeded VFS, editor content, installer, and bookmarklet.
- The v1 source and docs are committed on local `main`. GitHub push is blocked: this workspace has no GitHub credentials. Nothing was pushed.

### Bugs found in browser tests and fixed
- Boot landed with an empty editor: `startApp` set `activeFile` before `openFile`, so the open path hit the
  "same file" early return. Now it resets the active path and opens the target.
- Folder import did not redraw the sidebar or refresh the open file when it overwrote that file.
  Now the active editor is reloaded and the tree is always rendered.
- Clone was truncated and would not boot. The cleanup regex `<script ... id="hb-boot">` matched strings inside
  the app's own script text and ate the script tail. Now the clone is built from a DOM copy, the old boot
  element is removed with the DOM API, and host-injected external scripts/links are stripped.
- The toast covered the chat composer. Moved it to the top right.
- Added an inline SVG favicon to stop the 404.

### Verified in browser
- Boot via Enter and via click. Bookmarklet launcher on a host page (data: iframe) → splash → app.
- Open file, edit, unsaved state, Ctrl+S, switch file, Tab indent.
- Create, rename, and delete files. Folder import with root stripping and binary skip.
- `@` menu filtering, insertion, and file content in the model request.
- Mocked OpenRouter SSE response with a write block created `agent/hello.txt` and showed the write note.
- Mocked Ollama NDJSON response returned PONG and cleared the streaming state.
- BUNDLE output inlines `styles/global.css` and `app.js`; no external references remain.
- CLONE restores files, chat, provider/model, and active file. The sentinel key was absent.
- Responsive layout at 390×844: splash, stacked app, file drawer, no horizontal page overflow.

### Kickoff
- Read the Master Dev Doc: single-file ephemeral IDE, bookmarklet `data:` iframe, in-memory VFS,
  dual inference (OpenRouter/Ollama), `@` context, `write:` agent blocks, bundle, self-clone.
- Chose the retro green-phosphor terminal style with an ASCII hummingbird splash.
- Added `AGENTS.md` (rules), `todo.md` (phase plan), `history.md` (this log).
- Decision: `dist/` is generated and not committed. `index.html` is the only app source.
- Decision: no API key in clone exports. The spec says keys must never rest on disk.
