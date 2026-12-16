# Hummingbird v1 — task list

Status: v1.0.0 shipped on 2026-12-14. Repo plus GitHub Pages.
All Phase 1-5 features live in `index.html` (one file, no runtime dependencies).
The Freebuff Sites deployment was taken down at the owner's request.
GitHub Pages serves `index.html` from `main` as the home, install, and sales page.
The public page does not run the app. The bookmarklet is the only way to start the app, and the app source is `src/app.txt`.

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

## Phase 7 — Public home page (GitHub Pages)
- [x] 7.1 Vector logo: one triangle SVG mark in `assets/logo.svg`, clear at 16-512 px. Replaces the broken small ASCII versions.
- [x] 7.2 Inline SVG favicon data URI in the app, so the file stays external-asset free.
- [x] 7.3 `assets/social-card.png` (1200x630) for link previews.
- [x] 7.4 Installer page: the block-letter banner is gone; it shows the triangle logo and links the live page.
- [x] 7.5 SEO head: title, description, keywords, author, robots, theme colour, canonical, Open Graph, Twitter card.
- [x] 7.6 AEO: JSON-LD graph with `WebSite`, `Organization`, `SoftwareApplication`, `HowTo`, `FAQPage`.
- [x] 7.7 Static copy on the start screen: what it is, what it does, install steps, six FAQ answers.
      No JavaScript is needed to read it. Clicking the copy or a link does not boot the session.
- [x] 7.8 Smoke test covers the metadata, the structured data, the logo assets, and the installer.
- [x] 7.9 README: logo image, live page link, asset map.

## Phase 9 — Project templates, preview and bookmarklet builder
- [x] 9.1 Move React, AngularJS and Bookmarklet templates to external `templates.json`, fetched only when picked. Vanilla stays built in; no template body in `src/app.txt`.
- [x] 9.2 Add menu starters for Vanilla JS, React, AngularJS and Bookmarklet; start replaces the VFS and chat after a confirm.
- [x] 9.3 Detect project kind and inject lazy preview/bundle runtimes: React 18 + Babel via esm.sh/unpkg, AngularJS 1.8.3 via ajax.googleapis.com. Nothing loads on boot.
- [x] 9.4 Bookmarklet builder: wrap in an IIFE, encode with bookmarkleter URL rules, read `bookmarklet.json` name, write and download `install.html` with a draggable link.
- [x] 9.5 Browser test against the built bookmarklet: no boot fetch/runtime; React and AngularJS previews render and update state; bookmarklet install page, encoder and download work.
- [x] 9.8 Headed Chromium agent and export tests: all four templates built through agent write blocks, previews and state updates, TAB preview, bundle download/open, clone restore, GitHub bundle/files, Netlify zip, Vercel inline, and bookmarklet install click. Fixed file-deploy runtime injection and the blank TAB preview.
- [ ] 9.6 Modern Angular (v17+) preview: needs a helper-page bridge because the sandboxed preview frame blocks the compiler's blob URLs.
- [x] 9.7 WASM language templates and lazy toolchains: Python (Pyodide), C/C++ (browsercc Clang/LLD + WASI shim), Rust (Weblings rustc + sysroot + WASI shim) and TypeScript (esbuild-wasm). Runtimes live in `runtimes/` and load only when the project runs. Tauri is deferred: a front-end-only build needs a separate WASM compiler/bundler project.

## Phase 8 — Sales page, no hosted app
- [x] 8.1 Split the app from the page: the IDE is `src/app.html`; `home.html` is the page source; `build.js` makes `index.html`.
- [x] 8.2 Took the boot session out of the hero. The page installs the app and never starts one.
      The build fails if the page ever holds app markup.
- [x] 8.3 Hero sells the product: one-line value claim, then INSTALL (primary), COPY SCRIPT, and LEARN MORE (secondary).
- [x] 8.4 Page sections: why ephemeral, install steps, screenshots, feature list, FAQ.
- [x] 8.5 Screenshots captured from a real Chromium session of the app (`assets/shots/`), not mockups.
- [x] 8.6 Contrast: page body 16:1, headings 19:1, small labels 11:1. App text also lifted
      (`--fg`, `--dim`, `--dimmer`). The smoke test computes the WCAG ratio.
- [x] 8.7 Smoke suite rewritten for the split: app rules on `src/app.html`, page and metadata on `index.html`.
- [x] 8.8 Docs updated: README, AGENTS.md (contrast and no-app-page rules), history.
- [x] 8.9 Bookmarklet only. The app source moved to `src/app.html`; `_config.yml` keeps `src/` off the
      published site; `dist/` no longer holds an app copy. No download, no offline app, no second path.
- [x] 8.10 Hero tagline: "A whole IDE in one bookmark. Leave no trace when you are done."
      Support line: there when you need it, gone when you don't; no bloat, no tracking, no permission fights.
- [x] 8.11 Hero action is TRY IT NOW, which jumps to the install section. INSTALL and COPY SCRIPT
      live in that section, not in the hero.
- [x] 8.12 Style rule: no eyebrow, chips, stats, captions, or small labels around the hero.
      The smoke test fails if any return.
- [x] 8.14 The bookmarklet is named for what it does: the button reads `🐦 HUMMINGBIRD IDE`, and the
      browser copies that name into the bookmarks bar. No "Install" label, no bare glyph.
- [x] 8.15 Two inline SVG drawings in the install section: drag the button onto the bookmarks bar,
      then click the bookmark to open the IDE in a new tab. Styled in the page palette, labelled for
      screen readers, stacked on mobile.
- [x] 8.34 GitHub takes a personal access token. Device flow and the relay are gone; nothing deploys.
- [x] 8.33 Drop the scanlines, vignette, text glows and backdrop blur from the IDE. Page keeps them.
- [x] 8.32 Header is the mark alone. Version chip dropped from the header; the footer keeps it.
- [x] 8.31 Version check: reads version.json after boot and shows one quiet footer line. Version 1.1.0.
- [x] 8.30 Relay URL baked at build time, so no user pastes it. One deploy, then sign in with a code.
- [x] 8.29 Contrast pass on the IDE: white text, neon accents, lighter panels, weaker scanlines,
      bigger base font. Theme engine targets 10:1.
- [x] 8.36 Ollama helper page (`ollama.html`). Chrome blocks a page from calling localhost, so the
      app opens this static page on the site in a popup. It asks for local network access once,
      then passes the model stream back with `postMessage`. Loopback only, opener only, token
      checked, and nothing runs until the ALLOW click. The app sends its endpoint and a second OPEN
      reuses the live window. Chromium 142+ opens the helper on the first send by itself; the helper
      reads the `loopback-network` permission, so after the grant it connects with no click, and
      the app waits for ready instead of asking for a second send. Firefox and Safari keep the
      direct call. Tested in headless Chrome with the helper served from loopback: auto-open, wait,
      42k `@file`, Unicode, wrong-port fallback, a foreign tab, a closed window, stop then resend,
      and a Firefox user agent. The real https prompt is untested until the page is deployed.
- [x] 8.35 Google (Gemini) provider. Key in the `x-goog-api-key` header, SSE from
      `:streamGenerateContent?alt=sse`, thinking parts skipped. Tested live with a real key: reply,
      file write, second turn, and a rejected key. Google echoes the origin, so the turn order is
      merged the same way as Anthropic.
- [x] 8.28 Header mark is the inline logo, not the `▚` character that shows as a box on Windows.
      The app is now limited to glyphs every monospace font carries.
- [x] 8.27 Checked the size claim: two single-file IDEs are smaller, so the hero says "very small
      agentic IDE" and the README carries the measured numbers.
- [x] 8.26 Theme picker in CONFIG: accent hex input, optional background, derived palette, contrast guard.
- [x] 8.25 PREVIEW panel: runs the bundle in a sandboxed frame, with RELOAD and TAB.
- [x] 8.24 GitHub push through a stateless relay and the device flow. Tested end to end with a
      stub, in the real bookmarklet frame. Netlify and Vercel are still open. (Superseded: the relay
      and device flow are gone, all three now live in DEPLOY, and the live tests are in Phase 9.)
- [x] 8.23 Anthropic and OpenAI providers (browser calls, no proxy), and Ollama auto-detect on
      loopback at boot. Tested in the bookmarklet frame.
- [x] 8.22 Bookmarklet fires again. The payload is base64 and the build rejects a backslash or a
      URL that will not parse. Verified in Chrome from the browser's own `href`.
- [x] 8.21 The app source is `src/app.txt`. The old `.html` name invited tests on a page that is not
      the product. The dev server now 404s `/src/app.html` and serves the payload as text/plain.
- [x] 8.20 Ollama tested in a throwaway sandbox with `qwen2.5-coder:3b`. Small models write
      `write:path` on a bare line, so the parser folds that in, the prompt bans plain fences, and a
      reply with fences but no blocks says NO FILES CHANGED. See `history.md`.
- [x] 8.19 Test drive in Chromium. Fixed: 402/429 error copy, free-model hint in CONFIG, prompt lost
      after a failed send, orphan editor after deleting the last file, restored caret scroll. See
      `history.md` for the full pass and the gaps (live model stream, Ollama, folder picker).
- [x] 8.18 Screenshots refreshed: `boot.png` shows the self-booting splash, and `todo-app.png` shows a
      live session where the agent writes a todo app (three files, streamed reply, status bar).
      `todo-app.png` leads the gallery at full width.
- [x] 8.17 The app auto-boots: 220 ms splash, 45 ms per log line, 140 ms settle, IDE in ~0.8 s.
      ENTER or a click skips. No gate before the workspace.
- [x] 8.16 Install drawings rebuilt as a real browser: neutral grey chrome, traffic lights, tab,
      omnibox, bookmarks bar with normal bookmarks, a drop caret, and a mouse cursor. The click
      drawing embeds the real app screenshot in the window it opens. Site palette is broken here
      on purpose.
- [x] 8.37 A busy model is waited for: `runStream()` retries a 429, a 5xx, and a dropped fetch
      twice, honours `Retry-After`, and STOP cancels the wait. Tested with a stubbed fetch.
- [x] 8.38 The top bar is CONFIG, PREVIEW, MENU. BUNDLE, CLONE, DEPLOY and HELP sit in the menu.
- [x] 8.39 DEPLOY sends the workspace to GitHub, Netlify or Vercel and pulls it back. One panel,
      provider dropdown, token per service in memory. Tested with a stubbed API only.
- [x] 8.13 New logo mark: hummingbird silhouette from SVG Repo (icon 3466, Birds Silhouette,
      SVG Repo License). Used in the header, the favicon, `assets/logo.svg`, the README, and the
      social card. Credit in `CREDITS.md`, in the page footer, and in the smoke test.

## Verification notes

- Desktop checked at 1440×900; mobile layout checked at 390×844 (splash, app, file drawer).
- Mocked provider streams: no paid API call was made and no real key was used.
- Folder import checked with File objects that carry real `webkitRelativePath` values.
  The native OS folder picker itself cannot be automated here.
- Drag-and-drop shares the same walker as folder import, but an OS drag was not automated.
- Blob contents for BUNDLE and CLONE were captured and checked. The OS save dialog was not.
- Hosting: GitHub Pages serves `index.html` from `main` as the home page. The Freebuff Sites preview and production environments were unpublished on 2026-12-14.
- New page work: the logo was checked as a raster at 16, 24, 32, 48, 96, 192, and 300 px, and on a light background.
  The SEO/AEO head and the FAQ were checked in the source and by the smoke test, not with a search-engine tool.
- Page checked in Chromium at 1440 px and in the preview panel: hero, install row, cards, steps, gallery, features, FAQ.
  The INSTALL drag itself was not tested, because a real drag to a bookmarks bar cannot be automated here.
  The bookmarklet payload was decoded in the test and matches the app source.
- Not tested: a real OpenRouter account, a real local Ollama model, Safari/Firefox, and a real
  GitHub, Netlify or Vercel token.

## Phase 16 — VFS sidebar breadcrumbs and context menu (built 2026-12-16)

- [x] Removed the sidebar `+ FILE`, `↑ DIR`, `REN` and `DEL` buttons. Added folder breadcrumbs
      that show the current path, open one folder at a time, and jump back up.
- [x] Added a right-click menu for VFS actions: OPEN, RENAME and DELETE on files; OPEN FOLDER
      and NEW FILE on folders; NEW FILE and UPLOAD FOLDER on empty space. Rename and delete act
      on the clicked row; folder upload lands in the chosen folder. Keyboard support uses the
      Menu key / Shift+F10, arrow keys, Enter and Escape; outside click closes it.
- [x] Updated HELP copy, home feature text, README, AGENTS and smoke checks (262 pass). Recaptured
      all four `assets/shots/` screenshots from the built bookmarklet.

## Phase 15 — Google Nano for Chrome (built 2026-12-16)

- [x] Add `nano.html` helper page using Chrome's Prompt API (`LanguageModel`): availability check,
      LOAD GEMINI NANO download button with progress, clear unavailable error, per-chat session with
      expected English input/output, streaming deltas, STOP abort/destroy, ping watchdog skip, no
      storage or outside script.
- [x] App: GOOGLE NANO (CHROME) provider option, CONFIG fields/helper button, `streamNano`, helper
      ready wait, compact prompt and history trim, Chrome-only save/restore/clone guards.
- [x] Chrome detection via `navigator.userAgentData.brands` and UA fallback; excludes Edge, Opera,
      Brave, Vivaldi and Samsung; option hidden and disabled on non-Chrome.
- [x] Real Chrome 159 tests: fresh profile downloaded Nano and wrote `note.txt` in 11.6 s after
      download (~162 s, 9216-token context); existing profile wrote `note.txt` in 14.0 s, STOP
      stopped the stream, follow-up answered OK. Detection test passed for Chrome, Firefox, Edge UA,
      Chrome UA-CH, Edge UA-CH and Chromium UA-CH.
- [x] Larger agent test: Google Nano created `notes.html`, `notes.css`, `notes.js` (26.3 s, links
      ok, bundle preview visible), edited `notes.html` keeping links (11.7 s), and fetched
      `https://example.com` then wrote `fetched.txt` (21.5 s; page fetch stubbed at r.jina.ai).
      1.5B WebGPU alone loaded in 57.1 s and completed the same three-file build in 96.8 s (links
      ok, preview visible); a concurrent Nano + 1.5B run hit `VK_ERROR_DEVICE_LOST`, and a full
      1.5B follow-up stalled in edit for over 8 minutes and was stopped. 0.5B WebGPU and Qwen3
      0.6B CPU did not complete the multi-file/edit/fetch cycle; prompt fixes for exact paths,
      avoiding literal `write:path`, and repeating the fetch USER REQUEST made Nano write the exact
      requested files.
- [x] Smoke tests cover seven providers, Chrome detection, Nano helper, streaming/abort and no
      storage: 260 checks pass. README, AGENTS.md, home copy/FAQ/JSON-LD updated. Recaptured all
      four `assets/shots/` screenshots; `config.png` shows GOOGLE NANO selected.

## Phase 14 — On-device models (built 2026-12-16)

- [x] New `model.html` helper page loads Transformers.js from jsDelivr and a Hugging Face model,
      runs it on the device with WebGPU or WASM, and streams tokens to the app. The library and
      weights stay out of the bookmarklet.
- [x] App: BROWSER (ON-DEVICE) provider, model field with three onnx-community choices, helper
      button, provider label, STOP, error hint, and clone/restore of the model name.
- [x] Smoke tests cover the helper page, the CDN import, no app storage, abort, and no model
      library in the app. Page copy and README name the option.
- [x] Headed Chromium tests with real models and tuning (2026-12-16): 0.5B WebGPU wrote
      `note.txt` in 6-8 s after a 33-36 s load and passed STOP (stopped in 12.8 s, follow-up OK in
      3.5 s); 0.5B CPU q8 wrote `note.txt` in 33 s (first token 30 s) with live streaming after a
      35 s load; 1.5B WebGPU wrote `note.txt` in 266 s (first token 264 s on the old Intel iGPU)
      after a 69 s load; Qwen3 0.6B CPU wrote `note.txt` in 57 s after a 35 s load with no thinking
      output. Qwen3 0.6B WebGPU loaded in 38 s but gave no tokens after 5.5 minutes on this old
      Intel GPU, so that run was stopped. Fixed along the way: WebGPU adapter check, explicit WASM
      q8 fallback, WASM worker proxy for live streaming and STOP, TextStreamer binding, ping
      watchdog while busy, progress throttle, abort during load, compact browser prompt and
      history, and Qwen3 `enable_thinking: false`. Download is 0.55 GB with WebGPU or 0.64 GB on
      the CPU for the 0.5B model.

## Phase 13 — Bookmarklet size (built 2026-12-15)

- [x] Gzip the app payload in `build.js` and inflate it in the bookmarklet shell with
      `DecompressionStream`. Bookmarklet is now about 70 KiB instead of 260 KiB. The new tab still
      opens inside the click, before the async inflate.
- [x] Smoke test decodes and gunzips the embedded payload and matches `src/app.txt`; page size
      line and README report the bookmarklet size.
- [x] Owner asked to add the "(world's smallest)" claim to the hero lede, meta description and
      README, then changed the wording to "the world's smallest IDE" (2026-12-16).
- [x] Mobile home page fix: top bar and hero keep the wrap side padding, small-screen spacing and
      type at 600px, no horizontal overflow at 390px or 320px (2026-12-16).
- [x] Refreshed all four `assets/shots/` screenshots from the built bookmarklet (2026-12-16).
      AGENTS.md now says to recapture them after any app UI change.
- [x] Home page metadata, JSON-LD and copy changed from "one HTML file" to "one bookmarklet"
      (2026-12-16).

## Phase 12 — Found in the 2026-12-15 full-cycle browser tests (fixed)

- [x] Full development cycles in headless Chrome with a stubbed network: build a site with the
      agent, hand-edit, iterate with `@file`, preview, bundle, clone, restore the clone, rename and
      delete, push and pull on GitHub files mode, import a folder, deploy and pull on Netlify,
      deploy on Vercel, and a broken preview. 96 checks pass, plus 232 static checks and the 139
      earlier browser checks. No real token or model was used.
- [x] A queued animation frame from the last stream chunk could repaint the reply with the
      streaming marker `[ WRITE path ]` after the final `[ WROTE path ]` had been set.
      `sendRound()` now sets `finished` and the queued frame returns early.
- [x] PREVIEW and DEPLOY read the VFS without saving the open editor file first, so an unsaved
      edit was missing from the preview and from every deploy. `previewProject()`, `previewInTab()`
      and `dpDeploy()` now call `commitActive(true)`.
- [x] A write block holding a fenced code example (a README with a language-tagged code block)
      was cut at the inner fence. `agentWriteBlocks()` keeps nested fences, bare pairs and a closing fence on the
      last content line, and the display uses the same scanner.

## Phase 9 — Live tests with real accounts

These need credentials the owner supplies. Each one is a real request with a real CORS answer, so a
pass here is the only proof that the panel works against the service.

- [ ] DEPLOY against GitHub, Netlify and Vercel with a real token each.
      For every service: CONNECT shows the account, the list fills, DEPLOY answers with a live URL,
      and PULL previews then confirms the files back into the workspace. Then DEPLOY again, to
      prove the update path (GitHub sends the existing `sha`; Netlify and Vercel keep the same
      site or project). Also try: GitHub PROJECT FILES mode, a named branch, IGNORE PATTERNS
      skipping a file, and DELETE on a throwaway repo, site or project.
- [ ] OpenRouter with a key: one real reply through the app, then `OPENROUTER_API_KEY=sk-or-...
      node test/openrouter-probe.mjs 3` for the free-model rate limit and the `Retry-After` wait.
- [ ] The Ollama permission prompt on `https://spuds0588.github.io/Hummingbird/ollama.html`.
      The local test install is gone, so this waits for a daemon somewhere.
- [ ] Re-drag the bookmarklet after a pass, so the bar holds the current build.

## Phase 10 — Found in the 2026-12-15 browser pass (fixed)

- [x] Dotfiles (`.gitignore`, `.env`, `.env.local`) were skipped by PULL. They now count as text,
      and only a known binary extension under a leading dot is skipped.
- [x] Escape did not close the DEPLOY panel. It does now, like CONFIG and HELP.
- [x] Picking a site or project left an old typed name in the name field, so Vercel deployed to
      the wrong project. Pick sets the name; NEW clears a name that came from the pick only.
- [x] Vercel PULL with no project selected read the newest deployment of the whole account. It
      now asks for a project first.
- [x] PULL threw away unsaved editor text in the open file. It now skips that file and says so.
- [x] A GitHub path with a leading slash made a double slash in the URL and in the link. The
      path is normalized and shown back in the field.
- [x] The HELP panel had an old duplicate DEPLOY line that named only Netlify and Vercel.
- [x] CONNECT left the panel status at READY after a rejected token. It shows CHECKING then
      TOKEN REJECTED.
- [x] A provider function that throws before returning a promise locked the composer. The retry
      loop now catches it.

## Phase 11 — Deploy features from the ideas list (built 2026-12-15)

- [x] GitHub PUSH AS: BUNDLE pushes the single-file HTML as before, PROJECT FILES pushes every
      workspace file to its own path with one commit per file and the existing `sha` for updates.
- [x] GitHub BRANCH field with a branch list from the repo. Empty means the default branch. A
      typed name is used for the sha lookup, the push and the pull tree.
- [x] PULL asks first: a preview lists new and replaced files, skipped files and the unsaved
      editor file, then CONFIRM PULL reads and writes. CANCEL, Escape, close, sign-out and a
      provider switch drop the plan without touching the workspace.
- [x] The live URL after a deploy is a clickable link in the panel.
- [x] DELETE REPO / DELETE SITE / DELETE PROJECT, each behind a confirm dialog. Workspace files
      are untouched. A token link on the signed-in panel opens the provider page to revoke the
      token for real (no provider lets a token revoke itself).
- [x] IGNORE PATTERNS: comma or space separated globs (`*`, `**`, `?`, a trailing `/`) filter
      what GitHub project files, Netlify and Vercel send. The chat note reports the count.
- [x] Checked in headless Chrome with stubbed APIs: 48 new checks plus the 91 existing ones pass.
      No real token was used, so the live versions stay in Phase 9.
