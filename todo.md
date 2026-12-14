# Hummingbird v1 — task list

Status: v1.0.0 shipped on 2026-12-14. Repo-only.
All Phase 1-5 features live in `index.html` (one file, no runtime dependencies).
The Freebuff Sites deployment was taken down at the owner's request.

## Phase 0 — Setup
- [x] Read `Master Dev Doc.md`, `README.md`, `LICENSE`.
- [x] Write `AGENTS.md`, `todo.md`, `history.md`.
- [x] Set up repo scripts and a zero-dependency test harness.
- [x] Design the retro terminal look and the ASCII hummingbird splash.

## Phase 1 — Core layout and bootstrapping
- [x] 1.1 Vanilla CSS: variables, grid layout for sidebar, editor, chat, status bar.
- [x] 1.2 Single-file HTML structure with all UI parts.
- [x] 1.3 Boot screen with ASCII art, boot log, and click/key skip.
- [x] 1.4 `build.js`: emits `dist/` app, bookmarklet (`data:` iframe), and installer page.

## Phase 2 — In-memory VFS
- [x] 2.1 Global `vfs` object with starter files.
- [x] 2.2 File-tree sidebar renderer (folders, sorted, active state, dirty flag).
- [x] 2.3 File CRUD: create, rename, delete, with an in-app terminal dialog.
- [x] 2.4 Folder upload (`webkitdirectory`) and drag-and-drop, relative paths kept.
- [x] 2.5 File count / size footer.

## Phase 3 — Editor
- [x] 3.1 Textarea bound to the active file; open/save/switch, auto-save on switch.
- [x] 3.2 Line-number gutter with scroll sync and line count.
- [x] 3.3 Tab inserts 4 spaces. Shift+Tab dedents. Focus stays in the editor.
- [x] 3.4 State flags: synced vs unsaved, cursor line:col, Ctrl+S.
- [x] 3.5 Delete/rename current file edge cases; no stale editor content.

## Phase 4 — Inference and agent
- [x] 4.1 Settings dialog: provider, key, model, Ollama endpoint, in-memory warning.
- [x] 4.2 Streaming fetch for OpenRouter (SSE) and Ollama (`/api/chat` NDJSON).
- [x] 4.3 Chat UI: user/agent turns, streaming text, stop, readable errors.
- [x] 4.4 `@` mention popover with filter and keyboard control.
- [x] 4.5 Context inlining: replaces `@path` with a fenced file block before send.
- [x] 4.6 `write:path` block parser + VFS mutation + file list note.
- [x] 4.7 System prompt with VFS index and write-block rules.
- [x] 4.8 No key = clear error. The key goes only in the provider Authorization header.
- [x] 4.9 Clone restores provider/model but not the key. Verified.

## Phase 5 — Export
- [x] 5.1 Bundle engine: inline relative CSS/JS into one downloadable HTML.
- [x] 5.2 Self-clone exporter: embed VFS/chat into `hb-boot`, strip key, drop host scripts.
- [x] 5.3 Show clone size and restore hint. Restore works offline.
- [x] 5.4 Bookmarklet tested end-to-end: a click opens a new tab, leaves the host page intact, and boots inside a `data:` iframe. The current-page mount remains as the popup fallback.

## Phase 6 — Test, docs, ship
- [x] 6.1 `test/smoke.js`: 42 checks for rules, ids, build output, and the new-tab bookmarklet.
- [x] 6.2 Browser test: splash → boot → files → editor → bundle → clone → @ menu.
- [x] 6.3 Agent writes and restore tested with mocked OpenRouter SSE and Ollama NDJSON.
- [x] 6.4 Update `README.md` with usage, limits, build, and privacy notes.
- [x] 6.5 Commit and verify the build and bookmarklet. The hosted deployment was verified, then taken down at the owner's request.
- [ ] 6.6 Push to GitHub. Blocked: this workspace has no GitHub credentials.
      Add a repo-scoped token, then run `git push origin main`.

## Verification notes

- Desktop checked at 1440×900; mobile layout checked at 390×844 (splash, app, file drawer).
- Mocked provider streams: no paid API call was made and no real key was used.
- Folder import checked with File objects that carry real `webkitRelativePath` values.
  The native OS folder picker itself cannot be automated here.
- Drag-and-drop shares the same walker as folder import, but an OS drag was not automated.
- Blob contents for BUNDLE and CLONE were captured and checked. The OS save dialog was not.
- Hosting: none. The Freebuff Sites preview and production environments were unpublished on 2026-12-14. The repo is the only target.
- Not tested: a real OpenRouter account, a real local Ollama model, Safari/Firefox.
