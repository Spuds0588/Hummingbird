# History

Dated log. Newest change at the top of its day. One entry per meaningful change, with the reason.

## 2026-12-16

### Lazy ZIP/MHTML export and WASM language templates
- Added MENU > ZIP (downloads `project.zip` with every workspace file as a stored zip) and MENU > MHTML (downloads a single-file `project.mhtml` archive). Moved CRC32, stored-zip and MHTML code out of `src/app.txt` into `exporters.js` at the site root; `loadExporters()` loads it once on demand for ZIP, MHTML and Netlify deploy. Netlify deploy now uses the same lazy module. MHTML is a static snapshot: tested in Chromium that CSS and text render while scripts are blocked, so the UI and docs say so.
- Added Python, C, C++, Rust and TypeScript templates to `templates.json` with source files and `runtimes/` lazy toolchains: `python.js` (Pyodide 0.29.5), `clang.js` (browsercc 0.1.1 Clang/LLD plus `@bjorn3/browser_wasi_shim`, C gets a custom clang driver invocation), `rust.js` (Weblings rustc WASM + wasm32-wasip1 sysroot + WASI shim), and `esbuild.js` (esbuild-wasm 0.28.2). Templates keep the runtime URL absolute and use a `type="text/plain"` `#hb-source` script; `bundleProject()` and `withProjectRuntime()` inline that source for previews, bundles, file deploys, ZIP and MHTML. Added `LANGUAGE_RUNTIMES`, extension-based `projectKind()` detection, runtime injection and new menu starters. Tauri is left out: a front-end-only build needs a separate WASM compiler/bundler project.
- Kept the bookmarklet under 80 KiB (81637 bytes, 79.7 KiB) after moving export code out and trimming verbose help and five old comment blocks; the base bookmarklet carries no exporter, template body or WASM toolchain code. Rebuilt `index.html`; recaptured all four `assets/shots/` screenshots from the built bookmarklet.
- Verification: `npm test` 281 passed. Headed Chromium tests: new export/language suite 24/24 (lazy exporter, ZIP extraction and contents, MHTML headers/static load, no boot fetches, all five language previews through the built bookmarklet, lazy runtimes loaded only on preview); existing full agent/export suite 45/45 (Netlify zip now via lazy exporters), templates 24/24, sidebar 20/20.
- Runtime pass: tested larger programs in all five previews (C++ STL containers, Rust std collections, Python math/exceptions, TypeScript classes/generics), error paths, non-zero exits, a Rust panic, and literal `</script>` source text. Fixed:
  - `clang.js` and `rust.js` ignored the WASI exit code from `wasi.start()`, so programs returning non-zero (or calling `exit`) were marked `ok`. They now keep program output, show `EXIT CODE n`, and set `error`. A trap keeps the output too, so the Rust panic message stays visible.
  - Inlined source containing the literal `</script>` was escaped to `<\/script>` by `bundleProject()`/`withProjectRuntime()`, which changed the program text. All four runtimes now decode the escaped tag back before compiling or running.
  - Python errors lost stdout printed before the error and showed internal Pyodide frames; the runtime now keeps prior output and starts the traceback at `File "<exec>"`. TypeScript now keeps console lines written before a thrown error.
- Runtime pass verification: `npm test` 284 passed.
  Headed Chromium against the built bookmarklet: preview suite 26/26 (all languages, simple and complex programs, compile/runtime errors, exit codes, panic output, `</script>` literal); build suite 26/26 (BUNDLE download, standalone bundle execution and ZIP contents for all five languages).

### Headed agent and export tests; TAB preview and deploy runtime fixes
- Ran a new 45-check headed Chromium test against the built bookmarklet. Model replies were stubbed through a fake OpenRouter SSE stream; the agent UI, stream parser, write-block parser and VFS writes were real. It covered Vanilla, React, AngularJS and Bookmarklet templates: start from MENU, agent writes, preview render and state update, TAB preview, BUNDLE download and execution in a new page, CLONE download and restore (files and chat, no key), GitHub bundle and files deploys, Netlify ZIP deploy, Vercel inline deploy, and a bookmarklet install link clicked in the browser. The extracted Netlify React site and GitHub AngularJS files were served and confirmed to run.
- Found and fixed two bugs in the app:
  - `previewInTab()` passed `noopener` to `window.open()` for a `blob:` URL created in the opaque-origin `data:` iframe. Chromium opened a blank tab with no frame. TAB now opens `window.open(url, '_blank')` and clears `tab.opener = null` immediately; the vanilla bundle opened and ran with `window.opener === null`.
  - File deploys (Netlify ZIP, Vercel inline, GitHub files) sent raw template files, so React lacked Babel/import map and AngularJS lacked `angular.min.js`. Added `withProjectRuntime(files)` in `dpDeploy` to inject the lazy runtime into deployed `index.html`; GitHub bundle mode already injected it. Extracted zip and pushed files now run.
- ZIP note: the app has no standalone ZIP download button. `zipStore()` builds a stored ZIP only for Netlify deploy. Export formats tested: `bundle.html`, `hummingbird-clone.html`, `install.html`, GitHub bundle (base64 HTML), GitHub files, Vercel inline files and Netlify ZIP.
- Existing headed suites also passed: templates 24/24, sidebar 20/20, Chrome detection probe OK. Static smoke checks updated for TAB opener handling and file-deploy runtime injection. Recaptured all four shots in `assets/shots/` from the built bookmarklet; `todo-app.png` still uses the stubbed Ollama reply.

### Home page brand uses a retro system font
- The HUMMINGBIRD wordmark in the home page top bar now uses a retro terminal system-font stack (IBM VGA / DOS VGA / Fixedsys / Terminal / Lucida Console / Cascadia Mono / Consolas / Courier New) with bold weight and a faint green glow. No external font is loaded. Rebuilt `index.html`; static checks pass.

### Project templates, lazy preview runtimes and bookmarklet builder
- Added external `templates.json` with React (JSX), AngularJS 1.8.3 and Bookmarklet starters. The menu now has NEW VANILLA, NEW REACT, NEW ANGULARJS and NEW BOOKMARKLET; picking an external template fetches `templates.json` once and installs its files after a confirm. Vanilla stays built in. No template body or framework library is in `src/app.txt`.
- Added `projectKind()` and lazy runtime injection. React preview/bundle adds an esm.sh import map for react/react-dom plus `@babel/standalone` from unpkg only for React projects; AngularJS adds 1.8.3 from ajax.googleapis.com only for AngularJS projects. Boot loads no template fetch and no runtime script; the base bookmarklet carries neither library.
- Added the bookmarklet builder (`encodeBookmarklet`, `buildBookmarkletInstall`, `doBookmarklet`). It wraps `bookmarklet.js` in `void function () {...}();`, percent-encodes `% < > # @ " space & ? \ CR LF TAB` per bookmarkleter, prefixes `javascript:`, reads the name from `bookmarklet.json`, writes `install.html` to the VFS and downloads it with a draggable link. No library is loaded for this.
- Removed modern Angular v17+ from the built-in templates after testing: the owner's Angular-In-Browser-Compiler compiles, but its nested sandboxed iframe cannot load the blob URL runner from the opaque-origin preview frame. A top-level helper page is the future bridge. AngularJS covers angular.js.
- Verified in headed Chromium against the built bookmarklet with CDP request interception for `templates.json`: 24 checks passed. React preview rendered and updated state; AngularJS preview rendered and updated state; bookmarklet preview showed the encoded draggable link, encoder covered bookmarkleter characters, and MENU > BOOKMARKLET wrote and downloaded `install.html`. Boot loaded no external script, no runtime and no `templates.json`.
- Updated README, AGENTS.md, todo.md, home features/FAQ; 272 static smoke checks pass. Bookmarklet stays under 80 KiB (80.0 KiB, 231.7 KiB raw / 58.8 KiB gzip payload). Recaptured all four shots in `assets/shots/` from the built bookmarklet; `todo-app.png` uses the stubbed Ollama reply as before.

### VFS sidebar breadcrumbs and right-click menu
- Replaced the `+ FILE`, `↑ DIR`, `REN` and `DEL` sidebar button row with a breadcrumb bar and a
  right-click menu. The sidebar now browses one folder at a time; clicking a folder opens it and
  each breadcrumb jumps back to that folder. Opening a file also shows its folder.
- Right-click on a file opens OPEN, RENAME, DELETE, NEW FILE and UPLOAD FOLDER. Right-click on a
  folder adds OPEN FOLDER and NEW FILE in that folder. Right-click on empty space adds NEW FILE
  and UPLOAD FOLDER for the current folder. Rename and delete act on the row that was clicked.
  Upload from a folder menu imports into that folder. The menu works with the Menu key or
  Shift+F10 on a row, arrow keys, Enter and Escape, and closes on a click outside.
- Updated the HELP file text, home feature list, README and AGENTS notes. Added two smoke checks
  for the breadcrumbs/no-button layout and the context menu: 262 static checks pass. Recaptured
  all four shots in `assets/shots/` from the built bookmarklet.

### Google Nano provider for Chrome and larger agent tests
- Owner asked for Google Nano support on Google Chrome only, selected by browser detection, and
  for larger end-to-end tests of the agent actions on this slow laptop.
- Added `nano.html`, a top-level HTTPS helper page that uses Chrome's built-in Prompt API
  (`LanguageModel`). It checks `availability()`, shows a LOAD GEMINI NANO button when the model
  must download (with `downloadprogress`), reports unsupported/unavailable clearly, creates a
  session per chat with English input/output expectations and a system prompt, streams deltas,
  aborts and destroys the session on STOP, and skips the ping watchdog while busy. It uses no
  storage, cookies, service worker, or outside script. The app cannot call `LanguageModel` from
  its `data:` iframe, so the helper is the browser bridge, same pattern as `model.html`.
- App: GOOGLE NANO (CHROME) provider, fields and OPEN GOOGLE NANO HELPER button, `streamNano`,
  helper wait/ready handling, compact browser system prompt and last-4-message/3000-char trim.
  `isChromeBrowser()` requires the Google Chrome brand (rejects Edge, Opera, Brave, Vivaldi and
  Samsung) and falls back to a Chrome UA regex with the same exclusions. On non-Chrome the option is
  hidden and disabled, and save/restore/clone guards reject `nano`.
- Real Chrome 159 on this machine: fresh profile reported `downloadable`; clicking LOAD GEMINI NANO
  downloaded the model and reached GEMINI NANO READY (raw probe: about 162 s, 9216-token window);
  then the agent wrote `note.txt` in 11.6 s. Existing profile wrote `note.txt` in 14.0 s with live
  streaming, STOP returned `STREAM STOPPED`, and a follow-up answered OK. Detection test passed:
  real Chrome true; Firefox, Edge UA and Chromium UA-CH false; Chrome UA-CH true; simulated Firefox
  hid and disabled the option and a Chrome restore still worked.
- Larger agent tests against the built bookmarklet:
  - Google Nano completed all three stages: created `notes.html`, `notes.css`, `notes.js` in 26.3 s
    with working links and a visible bundle preview; edited `notes.html` to title Notes Board in
    11.7 s keeping the links; called `fetch:https://example.com` and wrote `fetched.txt` with the
    page title and first sentence in 21.5 s (page fetch stubbed at r.jina.ai; app flow real).
  - 1.5B WebGPU alone loaded in 57.1 s and built `notes.html`, `notes.css`, `notes.js` in 96.8 s
    (first token 13.7 s) with working links and a visible bundle preview. Running it at the same
    time as Nano hit `VK_ERROR_DEVICE_LOST` on this old integrated GPU, so run one WebGPU model at
    a time. A full follow-up run stalled in its edit stage for more than 8 minutes and was stopped.
  - 0.5B WebGPU completed a 46.9 s build but wrote only `index.html`, no edit file after 60.4 s, and
    fetched the page in 20.9 s without a write block. Qwen3 0.6B CPU produced `write:` prose without
    fences and placeholders, no build/edit files, and wrote `hello.txt` on the fetch follow-up.
    These small models did not complete the multi-file/edit/fetch cycle.
  - Prompt fixes from those runs: require every requested file at its exact user path even when
    not in FILES, forbid renaming to listed starter files, avoid literal `write:path` wording that
    small models copied as a filename, and repeat the USER REQUEST in the fetch follow-up. With the
    fixes Nano wrote the exact requested files and `fetched.txt` instead of reusing starter files.
- Smoke tests updated for seven providers, Chrome detection, Nano helper behavior and no storage:
  260 checks pass. README, AGENTS.md, home page copy/FAQ/JSON-LD updated. Recaptured all four
  shots in `assets/shots/` from the built bookmarklet; `config.png` now shows GOOGLE NANO selected.

### Headed Chromium tests for the browser model options
- Ran the built bookmarklet in headed Chromium with real downloads and generation for the three
  browser model choices, then tuned the helper and app from the results.
- Default 0.5B `onnx-community/Qwen2.5-Coder-0.5B-Instruct` on WebGPU: load 33-36 s (about 25 s
  download and 8-10 s compile), first chat 6-8 s, live streaming, wrote `note.txt` with `hello\n`.
  STOP test passed: clicked STOP at 12.1 s during `[ WRITING index.html ... ]`, app returned to
  `STREAM STOPPED` in 12.8 s, helper `READY · WEBGPU`, and `Say OK.` answered `OK` in 3.5 s.
- 0.5B on the CPU fallback (WASM q8): load 35 s, chat 33.3 s with first token at 30.3 s, live
  streaming, wrote `note.txt` with `hello\n`. Earlier CPU runs took 44 s and did not stream live.
- 1.5B `onnx-community/Qwen2.5-Coder-1.5B-Instruct` on WebGPU: load 69 s, chat 266 s with first
  token at 263.7 s on this machine's old Intel iGPU, live streaming, wrote `note.txt` with
  `hello\n`. The long first token is shader compile on the old integrated GPU.
- Qwen3 `onnx-community/Qwen3-0.6B-ONNX` on CPU: load 35 s, chat 56.5 s with first token at 52.2 s,
  live streaming, wrote `note.txt` with `Hello\n`, and no visible thinking output. On WebGPU it
  loaded in 38 s but gave no tokens after 5.5 minutes on this old Intel GPU; the run was stopped.
- Fixes from the tests: check `navigator.gpu.requestAdapter()` before trying WebGPU; set
  `device: 'wasm'` and q8 explicitly for the CPU fallback (v4 defaults to WebGPU when `device` is
  omitted, and q4 was unusable on WASM); set `env.backends.onnx.wasm.proxy = true` so WASM runs in
  a worker and streams live; fix the `TextStreamer` name collision that broke streaming; skip the
  ping watchdog while loading or active so it no longer closes the helper during load; throttle
  progress to whole percents; show `STARTING THE MODEL...` at 100%; ignore STOP that arrives
  during load; disable Qwen3 thinking with `tokenizer_encode_kwargs: { enable_thinking: false }`.
- App tuning: the browser provider now sends a short browser-specific system prompt and only the
  last 4 messages (capped at 3000 chars) to cut CPU prefill. CONFIG copy now gives 0.55 GB with
  WebGPU or 0.64 GB on the CPU for the 0.5B model. README and AGENTS cover the backends and limits.
- Smoke test checks the q4f16 WebGPU build, the q8 WASM fallback, the worker proxy, and Qwen3
  thinking off. Recaptured all four shots in `assets/shots/` from the built bookmarklet after the
  CONFIG copy changed: `workspace.png`, `config.png` (now shows BROWSER selected), `todo-app.png`
  (driven with a stubbed Ollama NDJSON reply; UI, parser and VFS writes are real), and `boot.png`.

### On-device models with Transformers.js
- Owner asked for local agentic workflows in the browser, with Hugging Face models on the device,
  loaded as separate libraries so the bookmarklet stays small. Added a BROWSER (ON-DEVICE)
  provider and a new `model.html` helper page.
- The helper imports Transformers.js from jsDelivr (`@huggingface/transformers@4`) and the weights
  from Hugging Face, runs text generation with WebGPU (`q4f16`) or WASM (`q4`), and streams tokens
  back with `postMessage`. It keeps the same token check, ping/pong, and abort path as the Ollama
  helper. `env.useBrowserCache = false` keeps the helper free of app storage.
- The app gains `browserModel`, a model field with three small onnx-community choices, an OPEN
  MODEL HELPER button, provider label, error hint, clone/restore of the model name, and a
  `streamBrowser` path. No library or weight is in `src/app.txt`; the bookmarklet size is
  unchanged in kind.
- The helper downloads about 0.6 GB (WebGPU, q4f16) or 0.9 GB (CPU, q4) for the default 0.5B model on first use. Not tested against a
  real model here: this machine has no WebGPU session to drive, and the download is large.
- README, AGENTS, home page feature list and FAQ now name the browser option. Smoke tests check
  the helper page, its CDN import, the abort path, and that the app holds no model library.
- Recaptured all four shots in `assets/shots/` from the built bookmarklet after the CONFIG
  provider list changed: `workspace.png`, `config.png`, `todo-app.png`, `boot.png`.
- Checked in headless Chromium: the BROWSER option shows its fields, the default model name, the
  OPEN MODEL HELPER button, and the label `BROWSER / Qwen2.5-Coder-0.5B-Instruct`. 249 static
  checks pass. A real model download was not run.

### Home page says bookmarklet, not "one HTML file"
- Owner caught that the page still called the IDE "one HTML file" that runs. The meta description,
  keywords, Open Graph and Twitter descriptions, WebSite and SoftwareApplication JSON-LD, the
  "Why ephemeral" paragraph, the No server card and the Zero dependencies bullet now say one
  bookmarklet. BUNDLE and CLONE lines still say HTML file because those exports are one HTML file.
  README's "one HTML file, carried inside the bookmark" line now says one bookmarklet.
- Smoke test checks the metadata and visible copy name the bookmarklet. 238 checks pass.

### Screenshots refreshed from the built bookmarklet
- Replaced all four shots in `assets/shots/` (1440x900): `workspace.png`, `config.png`,
  `todo-app.png` and `boot.png`. The old shots predated the short top bar, the bird-mark logo,
  the AGENT v1.1 start screen and the "world's smallest" wording.
- Captured in headless Chromium from the built page: the capture clicked the real install-drag
  bookmarklet link and shot the IDE inside its `data:` iframe. `todo-app.png` came from a real UI
  session (CONFIG, provider Ollama, model `qwen2.5-coder:7b`, prompt, send, file tree click).
  The reply came from a stubbed Ollama NDJSON stream in the capture script; no key and no paid
  call. The UI, stream parser, write blocks and VFS writes are real. `boot.png` was captured
  mid-boot with the log interval slowed in the capture session.
- `home.html` and `index.html` needed no edit: the same four paths are used by the hero, the
  install drawing, the gallery and the README. AGENTS.md now requires recapturing every shot
  after any app UI change.


### Home page mobile layout fixed
- On mobile, the top bar and hero ran flush to both screen edges with no side padding. `.bar-in` and
  `.hero` used the `padding` shorthand with `0` sides, which overrode `.wrap`'s 22px side padding.
  Both now set only top and bottom padding, so the wrap padding applies.
- Added a small-screen block at 600px: 16px side padding, smaller hero type and CTA spacing, and
  tighter section and drawing gaps. Header nav stays on one line at 320px.
- Smoke test checks the viewport meta, the wrap side padding, and that the top bar and hero do not
  reset the side padding with a shorthand. Checked at 390px and 320px in headless Chrome with no
  horizontal overflow.

### Wording changed to "the world's smallest IDE"
- The hero lede, meta description, README and app start screen now say "the world's smallest IDE"
  instead of "a very small IDE" / "(world's smallest)". The smoke test checks the new hero line.

### "(world's smallest)" claim added to the page and README
- Owner asked for the claim after the bookmarklet size drop to 69 KiB. The hero lede and meta
  description on the home page now say "a very small agentic IDE (world's smallest)" and the
  README says "very small agentic IDE (world's smallest)". Size numbers stay beside the claim.
- Earlier note that the claim was not checkable stays in the 2026-12-15 log below; the owner
  accepts the risk.

## 2026-12-15

### Bookmarklet payload compressed from 260 KiB to about 70 KiB
- `build.js` now gzips `src/app.txt` and base64 encodes it inside the bookmarklet. The shell opens
  the new tab inside the click, inflates the app with `DecompressionStream`, and mounts it in the
  same sandboxed `data:` iframe. The app source is unchanged and still opens as a local file.
- A browser without `DecompressionStream` gets a clear alert instead of a blank tab. Chrome 80+,
  Firefox 113+ and Safari 16.4+ support it. Gzip cuts the bookmarklet by about three quarters.
- The page size line, README, AGENTS and smoke tests now report the bookmarklet size. The smoke
  test decodes and gunzips the embedded payload and compares it with `src/app.txt`.
- Checked the built bookmarklet in headless Chrome: it opens the tab, boots the IDE and keeps the
  host page intact.

### Full-cycle browser tests find three bugs
- Ran four full development cycles in headless Chrome with a stubbed network, driven through the
  real UI: (1) ask the agent for a site, hand-edit, iterate with `@file`, preview, bundle, clone
  and restore the clone; (2) in the restored clone rename and delete files, another agent round,
  GitHub PROJECT FILES deploy, pull preview and confirm, a pull that keeps a dirty editor file;
  (3) import a folder, Netlify zip deploy and pull, Vercel deploy, preview with a missing
  stylesheet; (4) unsaved edits, an empty workspace, a first file from the agent, a cut-off reply,
  a README with a fenced code example and a web-fetch round. 96 checks pass; the 139 earlier
  browser checks still pass.
- A queued animation frame from the last stream chunk repainted the reply with the streaming text
  (`[ WRITE path ]`) after the final text (`[ WROTE path ]`) was set. `sendRound()` now marks the
  reply finished and the queued frame returns early.
- PREVIEW and DEPLOY read the VFS without saving the open editor file, so an unsaved edit did not
  reach the preview or any deploy. `previewProject()`, `previewInTab()` and `dpDeploy()` now call
  `commitActive(true)` first, like BUNDLE and CLONE.
- A write block with a fenced code example inside it (a README with a language-tagged block, or a
  bare block) ended at the inner fence. The new `agentWriteBlocks()` scanner tracks nested fences and
  closing fences at the end of the last content line; `applyAgentWrites()` and `displayAgentText()`
  both use it. An unclosed block still writes nothing and shows `WRITING`.
- App is now 194 KiB. Docs updated; `README` test count is 232.

### Six DEPLOY features: file push, branch, pull preview, live link, delete, ignore rules
- GitHub PUSH AS: BUNDLE stays the single bundled HTML at `PATH IN REPO`. PROJECT FILES pushes
  every workspace file to its own path with the contents API, one commit per file, sending the
  existing `sha` when a file is already there. Nothing is deleted on the repo.
- BRANCH on GitHub: a datalist from `/repos/{repo}/branches` and the repo default branch as the
  placeholder. Empty means the default. A typed name goes on every PUT as `branch`, on the sha
  lookup as `?ref=`, and on PULL as the tree ref.
- PULL now shows a preview first: counts of new, replaced and skipped files, the first 40 paths
  with `+` or `~`, and a warning when the open editor file has unsaved text. Nothing is read or
  written until CONFIRM PULL. CANCEL, Escape, close, sign-out and a provider switch drop the
  pending plan. The old one-step pull functions are now `dpList*` (plan) and `dpRead*` (read).
- The live URL from a deploy is a real link (`#dp-live-link`, new tab, `noopener`) instead of
  only text in the status line.
- DELETE REPO / DELETE SITE / DELETE PROJECT with a danger confirm dialog, then DELETE on
  `/repos/{owner}/{repo}`, `/sites/{id}` or `/v9/projects/{id}`, and a refreshed list. Workspace
  files are never touched. The signed-in panel links the provider token page for a real revoke;
  DISCONNECT drops the token from memory only, since no provider lets a PAT revoke itself.
- IGNORE PATTERNS for GitHub project files, Netlify and Vercel: comma or space separated globs
  (`**` crosses folders, `*` does not, `?` is one character, trailing `/` means `/**`, a pattern
  with no slash matches a file name at any depth). `dpGlobRe`, `dpIgnored`, `dpIgnorePatterns`.
  An all-ignored workspace says so and sends nothing; the chat note reports the ignored count.
- `dpFetch` now names a 401 as `TOKEN REJECTED 401`.
- Checked in headless Chrome with stubbed APIs: 48 new checks, and the 91 earlier checks still
  pass (DEPLOY 43, retry 25, UI 23). No real token exists here, so live testing stays in Phase 9.
- Docs: help panel, README, AGENTS and todo Phase 11 updated. App size is 191 KiB.

### Browser pass on DEPLOY, PULL and retry finds nine bugs
- Drove the app in headless Chrome with a stubbed network: 43 checks on the DEPLOY panel,
  25 on the retry path, 23 on the rest of the UI. Nine bugs fixed.
- PULL skipped dotfiles (`.gitignore`, `.env`, `.env.local`). `dpTextPath()` now treats a leading
  dot as text unless the name ends in a known binary type.
- Escape did not close the DEPLOY panel. It does now, in the same handler as CONFIG and HELP.
- Picking a site or project left an earlier typed name in place, so a Vercel deploy went to the
  wrong project. Picking now sets the name, and going back to NEW clears a name that only came
  from the pick.
- Vercel PULL with no project read the newest deployment of the whole account (`?limit=1`). It
  now refuses until a project is picked.
- PULL replaced the open file even when the editor held unsaved text. `dpApply()` now skips that
  file, keeps the edits, and adds a chat note. It also returns the paths it really wrote.
- A GitHub path with a leading slash produced `contents//...` and a double slash in the link.
  The path is normalized and written back to the field.
- HELP had an old duplicate DEPLOY line that named only Netlify and Vercel.
- CONNECT left the modal status at READY after a rejected token; it shows CHECKING, then TOKEN
  REJECTED. DISCONNECT and a provider switch also clear the repo suggestions now.
- `runStream()` wraps the provider call in `Promise.resolve().then(...)`, so a provider function
  that throws before returning a promise is retried instead of locking the composer.
- Checked CORS for real from an `Origin: null` preflight: all three APIs answer
  `access-control-allow-origin: *` and allow the authorization header. Still no real token, so
  the live tests stay in Phase 9 of `todo.md`. Ideas that need a decision are listed after it.

### Notes name the live tests, and the docs catch up
- `todo.md` gets a Phase 9 for the tests that need a real credential: DEPLOY and PULL on GitHub,
  Netlify and Vercel, a real OpenRouter reply and the retry probe, the Ollama permission prompt,
  and a re-drag of the bookmarklet. Each one stays unchecked until the owner supplies a token.
- Docs corrected after the menu change and the deploy work: the README menu list no longer names
  GITHUB, the page size is 172 KiB (45 KiB gzipped), and the test count is 216. The README now
  says how to run the OpenRouter probe and that a busy model is retried twice.
- `home.html` feature line now names GitHub, Netlify and Vercel. `AGENTS.md` gains a retry note and
  says Phase 9 waits on real tokens.

## 2026-12-14

### GitHub moves into DEPLOY, and PULL works on all three
- GitHub had its own panel and its own menu item, next to a DEPLOY panel for Netlify and Vercel.
  One place to ship is enough, so the GITHUB panel is gone: DEPLOY now has a GITHUB / NETLIFY /
  VERCEL dropdown, and the GitHub fields (repository, path in repo, commit message) show only for
  GitHub. The menu is BUNDLE, CLONE, DEPLOY, HELP.
- Pull was Netlify and Vercel only. GitHub now pulls too: the default branch tree, then each text
  blob, so a developer can open a repo and work on it. Files over 512 KB and binary files are
  skipped, and nothing is deleted from the workspace.
- Everything GitHub moved rather than changed: same token (`deploy.tokens.github`), same contents
  API push, same `Accept: application/vnd.github+json` header, same rule that no token reaches a
  clone. `ghBase64()` became `textToB64()`, which the Vercel path already used.
- Tested with a stubbed API and the real panel: GitHub connect and repo list, a first push with no
  `sha` and a second that sends the existing one, the pushed bytes decoding to the bundle, a pull
  of three text files from a tree that also held a `.png` and a 600 KB file (both skipped), and
  Netlify and Vercel deploy and pull still working after the switch. 216 checks pass.
- No real push or pull was made: no GitHub, Netlify or Vercel token is on this machine.

### The top bar is three actions and a menu
- Seven buttons (FILES, CONFIG, PREVIEW, GITHUB, DEPLOY, BUNDLE, CLONE, HELP) crowded the bar and
  gave the rare actions the same weight as the common ones. CONFIG, PREVIEW and MENU now stay in
  the bar; BUNDLE, CLONE, GITHUB, DEPLOY and HELP move into the MENU dropdown, each with a dim hint
  (`ONE HTML FILE`, `PUSH A BUNDLE`, `NETLIFY OR VERCEL`, ...).
- The menu closes on a pick, on Escape, and on a click outside. It sets `aria-expanded`, and the
  first item takes focus when it opens. The item ids did not change, so every existing handler and
  every test kept working.
- Checked in Chromium at 1280 wide: four top buttons, the menu hidden at start, five items with
  their hints, focus on the first item, DEPLOY and HELP opening from the menu with the menu closed
  after, Escape closing it, and a click in the editor closing it. 214 checks pass.

### DEPLOY sends the workspace to Netlify or Vercel
- New DEPLOY panel with the same idea as CONFIG: pick NETLIFY or VERCEL, paste a token, connect,
  pick a site or project (or type a name for a new one), then DEPLOY or PULL. The token lives in
  `deploy.tokens` in memory, and DISCONNECT or CLOSE drops it.
- Checked CORS before writing code: both APIs answer `access-control-allow-origin: *` and allow
  `authorization` and `content-type` on the preflight, and Netlify echoes the raw media type used
  to read one file back.
- Netlify gets one POST of a zip built in the app (`zipStore()`: local headers, central directory,
  end record, CRC32, no compression). Vercel gets `POST /v13/deployments` with the files inline as
  base64. PULL reads the latest deploy: Netlify lists `/sites/{id}/files` then reads each file raw,
  Vercel lists `/v6/deployments/{id}/files` then reads `/v8/deployments/{id}/files/{uid}`.
- Tested with a stubbed API and the real panel: the token check, the site and project lists, a new
  site created and then used, the zip pulled out of the request and opened with `unzip -t` (four
  files, correct contents), the Vercel body (name, `target: production`, base64 per file), and a
  pull on both providers landing in the VFS while a `.png` was skipped. Two bugs fell out: a site
  made moments before slid back to `NEW` because the refreshed list did not hold it yet, and the
  refresh hid the live URL. 211 checks pass.
- No real deploy was made: no Netlify or Vercel token is on this machine. The request shapes come
  from each API's documentation and the preflight answers.

### A busy model is waited for, not failed
- OpenRouter's free tier answers 429 a lot, and the app stopped with `RATE LIMIT 429` on the first
  one. `runStream()` now retries twice: a 429 (honouring `Retry-After`), 500/502/503/504, and a
  dead network, and only while no text has arrived, so a reply that started is never restarted.
  With no number from the provider it waits 8 s, then 20 s, capped at 60 s. A chat note reads
  `BUSY · 429 · RETRY 1/2 IN 8s · STOP CANCELS`, and STOP cancels the wait. `httpError()` keeps the
  status and the header on the error, which the old throw dropped.
- Tested with a stubbed network, the real send path and parser: 429 then answer waited 1.0 s and
  gave one answer; two 429s then answer took three requests; three 429s gave up with the rate-limit
  message and put the prompt back in the composer; a 503 retried; a dropped fetch retried; STOP
  during a 5 s wait made no second request.
- No real call was made: this machine has no OpenRouter key, and the rule keeps keys out of files
  and chat. `test/openrouter-probe.mjs` makes the same calls from a terminal with the key in
  `OPENROUTER_API_KEY`, prints the free models the key can see and the status, time and
  `Retry-After` of each try, and never prints the key. 203 checks pass.

### The local Ollama test install is gone
- Removed the Ollama test install from the laptop: `~/hummingbird-ollama` (9.1 GB: the tarball
  binary plus four models) is deleted and the daemon is stopped. Nothing was installed system-wide:
  no package, no service, no `ollama` user, no autostart entry, and no `~/.ollama`.
- The app keeps Ollama as a provider. Checked with no daemon: it boots, CONFIG still offers
  OLLAMA (LOCAL) with ENDPOINT and MODEL, and a send reports `Cannot reach the endpoint` instead
  of crashing. 197 checks pass.
- That check found a stale line: the network-failure hint still said to turn on a CONFIG checkbox
  for the helper window, which no longer exists. It now says the helper window opens on the first
  send and to click ALLOW there once.

### Local Ollama in Chrome through a helper page
- Chrome 142+ blocks a page from calling localhost, and a `data:` iframe can never ask for the
  permission. A relay does not help: a localhost relay hits the same block, and a public tunnel
  breaks the no-server rule.
- The app now opens `ollama.html` on the site in a popup. That page is a normal https origin, so
  Chrome asks once; after ALLOW it fetches `127.0.0.1:11434` and passes the stream back with
  `postMessage`. The app stays on `data:`, and the helper is a static page, not a backend.
- Guards: the helper only calls loopback, only answers its opener, checks a token from the URL
  hash, and does nothing until the ALLOW click. It is not a proxy for any other site.
- Tested in headless Chrome with the helper served from loopback: popup, token, ALLOW, 4 models,
  a file write through the helper, STOP mid-stream, the next send after a stop, a refused
  non-loopback endpoint, and a closed window (clear error).
- Refinements from that pass. The app puts its endpoint in the helper URL, so the helper probes the
  configured address first, then `127.0.0.1:11434`, then `localhost:11434`, and sends the working
  one back. A scheme-less `127.0.0.1:11434` is accepted. A send before ALLOW now fails at once with
  `THE OLLAMA HELPER IS NOT READY` instead of hanging. A second press of OPEN OLLAMA HELPER focuses
  the live window instead of making a token the window does not know. The Chrome network-failure
  text now names the helper.
- Second pass: a 42k-char `@file` reaches the model through the helper (42,398-char prompt in the
  request), `héllo → wörld ☕` round-trips through `postMessage`, a wrong port falls back to 11434 and
  the app takes the working endpoint, a foreign tab with the same token cannot drive the helper,
  the helper says `HUMMINGBIRD CLOSED` when the app tab goes, and a stop followed at once by a new
  send works. 191 checks pass.
- No checkbox any more. `needsOllamaHelper()` reads the Chromium version: 142 and up open the
  helper on the first send, Firefox and Safari call loopback direct. The helper reads
  `navigator.permissions` for `loopback-network`, so once the site has the grant it connects with
  no click. The app waits for `ready` and then sends, so one ALLOW is the only click and no second
  send is needed. Tested in headless Chrome: the send opened the helper, the app waited, ALLOW
  started the answer (`auto.txt`), STOP during the wait ended clean, and a Firefox user agent kept
  the direct path. 193 checks pass.
- Two failures from a real session. The console showed two blocked `/api/tags` calls: the boot
  probe still asked loopback from the `data:` frame in Chrome. It now returns early when
  `needsOllamaHelper()` is true, and the helper opens on the first send instead. The second was
  `HTTP 404 model "llama3.2" not found` after the helper said READY: the picked model had a tag
  (`llama3.2:3b`) or was not pulled. `pickOllamaModel()` now chooses an installed name (exact, then
  the same name with a tag, then a prefix, then the first), at ready and before every send, and
  says so in a note. A 404 that names a model now reads `MODEL NOT FOUND: ...`. 195 checks pass.
- A reload left the old helper window behind with a token nobody held. The helper now pings the
  app every 20s and closes itself after two unanswered pings (about 40s); the app answers with a
  pong. The app also posts `bye` on pagehide, but Chrome does not fire pagehide for the `data:`
  iframe on a top-level navigation, so the ping is the real guard. Tested: the window stays while
  the app lives, and closes about 40s after a reload.
- The helper's model list is a snapshot. If the chosen model is not in it, the app asks the helper
  for a fresh list before swapping, so a model pulled during the session is not replaced by an
  older one. Tested: a saved `llama3.2` made the helper call `/api/tags` then `/api/chat` and use
  `llama3.2:3b`. 195 checks pass.
- CONFIG's Ollama model list was four fixed names (`llama3.2`, `qwen2.5-coder`, `codellama`,
  `mistral`). None matched the installed tags, so the dropdown could not pick a real model.
  `fillOllamaModels()` now fills it from the helper's list, and from the boot probe where that
  runs, and the field still takes free text. Tested: the list shows the four installed names after
  READY, and a switch to `qwen2.5-coder:7b` is the model the request used. 196 checks pass.
- The model is pre-filled from the connection. When the helper reports the names, a model that is
  not installed is replaced by one that is (`llama3.2` becomes `llama3.2:3b`) with a note, and the
  CONFIG list holds the real names. A 404 from the helper now goes through `apiError`, so it reads
  `MODEL NOT FOUND` with the installed names instead of a bare HTTP line. Tested: the default name
  became `llama3.2:3b` and the reply came back; a switch to `qwen2.5-coder:7b` was the model the
  request used. 197 checks pass.
- CONFIG had five provider tabs. It now has one PROVIDER dropdown, and the fields for the chosen
  provider appear below it. The tab CSS is gone. Tested: the dropdown shows the current provider,
  only its fields show, a change swaps them, and a save keeps the choice. 197 checks pass.
- Not tested: the permission prompt on the real https helper. The page must be deployed first.

### An empty balance is not a rate limit
- The second OpenAI key is valid: `GET /v1/models` lists 94 models, including `gpt-5.4-mini`,
  `gpt-6.2-sol`, and `gpt-6.3-astra`. Every completion answers `429 insufficient_quota`,
  `credit_balance_exhausted`, "You have no credits remaining", so no reply could be made.
- The app mapped every 429 to `RATE LIMIT 429: the model is busy. Wait a minute`, which is wrong
  for an empty balance: waiting never helps. `apiError` now reads the error text and says
  `NO CREDITS` for `insufficient_quota`, `credit_balance_exhausted`, `credit balance`, or
  `no credits remaining`. Anthropic's low-balance 400 gets the same line. Google's free-tier 429
  says "quota" but means the rate limit, so it keeps the rate-limit text.
- 182 checks pass, one new.

### Google joins as the fifth provider
- Gemini keys are free to make in AI Studio and the API has a free tier with rate limits, so it is
  the cheapest way to run a real model. The CONFIG panel now has a GOOGLE tab with a key field and a
  model field, next to OPENROUTER, OLLAMA, ANTHROPIC and OPENAI.
- `streamGoogle` posts to
  `https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse`
  and sends the key in the `x-goog-api-key` header, so it never appears in a URL. The system prompt
  goes in `systemInstruction`; turns use `user` and `model`, merged when two match, and a trailing
  model turn is dropped. Parts marked `thought` are skipped, so a thinking model does not print its
  reasoning into the chat.
- Google echoes the request origin in `access-control-allow-origin`, including `null` from the
  bookmarklet iframe, and its preflight allows `x-goog-api-key`, so the browser calls it direct.
- Tested live with a real key: `gemini-flash-latest` wrote `notes.txt`, a second turn edited the
  same file, and a rejected key showed `AUTH 401`. The network log shows the key only in the
  request header. 181 checks pass, three new.

### OpenAI tested, and a wrong key blamed CORS
- The supplied key is rejected: `GET /v1/models` and `POST /v1/chat/completions` both answer `401
  invalid_api_key`, so no call could be made with it. `gpt-5.4-mini`, the default in CONFIG, is a real
  model id (chat completions, $0.75 in and $4.50 out per million tokens).
- The app's OpenAI path was checked by pausing its request in the browser and returning a hand-made
  stream: two write blocks land in the VFS, the request carries only `model`, `messages`, `stream`
  and `Authorization`, a mid-stream error shows a card, and a `finish_reason: length` cutoff now
  shows `REPLY CUT OFF`.
- Bug: OpenAI sends no CORS header on an error answer, so a rejected key reached the app as
  `Failed to fetch` and the app told the user to check CORS and start Ollama with OLLAMA_ORIGINS.
  `streamOpenAI` now replaces that with the real story: OpenAI refused the call and the browser
  cannot read why, so check the key and the model.
- 179 checks pass, one new.

### Anthropic tested with a real key, and two bugs fell out
- The key reached `GET /v1/models` and listed the current models, so `claude-sonnet-5-5` as the
  default name is right. Completion calls answer `400 invalid_request_error: Your credit balance is
  too low`, so no real reply could be made. The browser still sent the request, read the answer, and
  showed the reason in an error card.
- The rest of the path was checked with the request intercepted in the browser and a hand-made SSE
  body: text deltas, a write block, `[ WRITE x.txt ]`, and the file in the VFS all work. The request
  carries `x-api-key`, `anthropic-version`, `anthropic-dangerous-direct-browser-access`, and
  `Origin`, with no cookie and no `Authorization` header. It sends `max_tokens: 8000` and the system
  prompt as one string.
- Bug: after a failed send the assistant turn is dropped, so the next request held two `user` turns
  back to back. Anthropic rejects that (`messages: roles must alternate`), so one error made every
  retry fail. `streamAnthropic` now merges turns of the same role and drops a trailing assistant
  turn. Merging keeps the failed prompt in the retry.
- Bug: a reply cut off by `max_tokens` leaves the write block open, so no file is written and the
  note blamed code fences, which was wrong. An odd number of fences with an open `write:` block now
  says `REPLY CUT OFF` and tells the user to ask for a smaller file.
- 178 checks pass, two new.

### Ollama tested against a live daemon, and Chrome blocks it
- Ran the app against Ollama 0.40.22 with qwen2.5-coder 1.5b, 3b, and 7b, and llama3.2:3b.
  Auto-detect, streaming, two write blocks, a two-turn edit, a 40,000-character @file, Unicode, STOP,
  a stopped runner, and a wrong port all work. Write blocks, the "no files changed" hint, and the
  error cards behave as intended.
- Chrome 142 and later block the app from reaching localhost. The IDE runs in a `data:` iframe, which
  is not a secure context, so a call to `127.0.0.1:11434` fails with `InsecureLocalNetwork` even
  with `OLLAMA_ORIGINS="*"`. On a normal HTTPS page the same call fails as
  `LocalNetworkAccessPermissionDenied`. This is the browser's Local Network Access rule, and no
  CORS header or Ollama setting changes it. Ollama works only in a browser without that rule
  (Firefox, Safari), or in Chrome started with `--disable-features=LocalNetworkAccessChecks`.
- Two stream defects found and fixed. A reply whose last line arrived without a trailing newline was
  dropped and shown as `[EMPTY RESPONSE]`; `streamOllama` now parses the remaining buffer at the end
  of the body. A reply that failed mid-stream lost its visible text while that text stayed in the
  chat history; the partial text now stays on screen with a `[STREAM FAILED]` mark.
- 176 checks pass, two new.

### GitHub takes a token, and the relay is gone
- Signing in needed a deployed worker, an OAuth app, and a baked URL, which is a lot of setup for one
  button. `api.github.com` already sends `access-control-allow-origin: *`, so the push never needed
  a relay at all. Only the sign-in did.
- The GITHUB panel now asks for a personal access token: a password field, where to make one, and
  the scope it needs (fine-grained Contents read and write, or a classic `repo` token). CONNECT
  checks it with `GET /user` and shows the login; a rejected token clears itself and says why.
- Deleted the device flow: `ghSignIn`, `ghPoll`, the relay URL field, the code line, the baked
  `GITHUB_RELAY`, and the relay injection in `build.js`. The app now has no sign-in server and
  nothing to deploy.
- The token follows the API key rules: `github.token` in memory only, never in a clone, a log, a URL,
  or a file. DISCONNECT and CLOSE both clear the field.
- Saved 3,248 B of source and 4,332 B of bookmarklet.
- 174 checks pass, four new: the token field, the `/user` check, nothing relay-shaped left in the
  app, and the token has no path into a clone.

### The IDE lost its scanlines
- The full-window scanline layer and the vignette sat above everything at z-index 9000, so every
  glyph was striped and dimmed at the edges. That costs readability for no function, and the CSS
  costs bytes in a bookmarklet.
- Removed: the two `body::before` / `body::after` overlays, the grid and radial wash behind the boot
  screen (now a flat background), the two text glows on the ASCII art and the boot title, and the
  backdrop blur on the modal. The caret and live dots keep their blink; they carry meaning.
- The public page keeps its own effects. It is a page, not a work surface.
- Saved 809 B of source and 1,076 B of bookmarklet.
- Checked in the bookmarklet frame: `::before` and `::after` compute to `none`, the boot screen has
  no background image, text is sharp, and the boot art and the editor both read clean.
- 176 checks pass. AGENTS rule 6 now says the app carries no decorative overlay.

### The header is just the bird
- The wordmark next to the mark was redundant: the tab, the boot lines and the page all say the name.
  The header is now the SVG mark alone, 19px instead of 17px, with `title="HUMMINGBIRD"` for a hover
  label and a screen reader name on the parent.
- The version chip in the header went with it. The footer already shows the version, so there is one.
- Saved 356 B of source and 476 B of bookmarklet.
- 176 checks pass, one new: the header has no `HUMMINGBIRD` text.

### A quiet update line in the footer
- The app now reads `version.json` from the repository about two seconds after boot and compares it
  with its own version. A newer release adds one underlined line to the footer: `v1.2.0 IS OUT ·
  GET IT`, which opens the site. Nothing downloads, nothing reloads.
- The request is `cache: no-store`, `referrerPolicy: no-referrer`, and sends nothing about the
  session. It is a plain GET of a public file. CONFIG has `CHECK FOR A NEW VERSION ON START`, on by
  default, so it can be turned off completely.
- Version is now 1.1.0 in `package.json`, `version.json`, and the app. The header and footer read the
  version from one constant instead of hardcoded text.
- Checked in the real bookmarklet frame with a stub: same version keeps the line hidden, `1.2.0`
  shows `v1.2.0 IS OUT · GET IT` with the chat note, and the header and footer both read `v1.1`.
- 175 checks pass, six new: `version.json` matches `package.json`, the app version matches, the
  repository URL, the footer line, the switch, and that the check never reloads the page.

### The relay URL is baked in, so nobody pastes it
- Pasting the worker URL was the worst step in the GitHub flow. The build now carries one relay for
  everyone: `worker/relay.txt` or `HB_GITHUB_RELAY` is injected into the payload at build time, and
  the GITHUB panel skips the field when it is there.
- The panel shows the relay host as a dim line with a `CHANGE` button, so a fork with its own worker
  can still override it for the session. With no relay baked in, the field appears as before.
- `build.js` rejects a relay that is not a bare `https://` host, so a typo cannot ship.
- Checked with a baked `https://relay.example.workers.dev`: the field is hidden, the line reads the
  host, and sign-in posts to the baked URL and shows the code without any typing. Stub responses,
  no real call.
- 169 checks pass, three new: the build can bake it, the app reads it, and the field hides.
- Still one deploy. GitHub blocks browser reads on its sign-in endpoints, so a relay is the floor;
  everything else in the app stays front end only.

### GitHub OAuth app: the exact field values
- Device flow has no callback, so the setup question was "what catches the response". Nothing does:
  the app asks for a code, shows it, and polls `POST /token` through the relay until GitHub returns
  the access token in the response body.
- README now lists each field with its value, and says to leave "Expire user access tokens"
  unticked, because the app does not refresh tokens. The GITHUB panel repeats the device-flow point.
- The client secret is not used anywhere. It must not be pasted into the app, the relay, or a chat.

### The IDE is bright enough to read without leaning in
- The palette measured 12:1 on paper, so the colours were not the whole problem: `body::after` drew
  scanlines at 0.2 black and 0.55 opacity, and `body::before` put a 0.48 black vignette over the
  edges. Small dim greens on top of that read as grey.
- New palette: `--fg` is pure white, `--green` is `#3dff8a`, `--dim` is `#bfffd4`, `--dimmer` is
  `#86e8a8`, `--amber` is `#ffd84d`, `--red` is `#ff8080`, and the borders went from `#173f27` to
  `#2a7048` so the panes have an edge. Panels sit at `#08150f` and `#0d2118`.
- Scanlines dropped to 0.1 black at 0.28 opacity, and the vignette to 0.22, so the texture stays
  without fogging the text. Base font is 14px, and the editor follows it instead of a fixed 13px.
- The hardcoded muted greens in buttons, mention rows and chat bodies moved up with it.
- The theme engine now targets 10:1 instead of 7:1 and starts dim text brighter, so a custom
  accent stays readable. Default accent is `#3dff8a`.
- 166 checks pass; two existing ones were updated to the new mix and target values.
- Checked in the real bookmarklet frame at 1280 wide: boot screen and IDE both render bright, and
  the top bar still fits with PREVIEW and GITHUB in it.

### The header shows the real logo, not a font character
- In production the header mark showed as a box. The mark was `▚` (U+259A, quadrant blocks). Consolas
  and the other Windows monospace fallbacks do not carry it, so the browser drew a missing-glyph box.
- The mark is now the hummingbird itself: the path from `assets/logo.svg` inlined once as
  `<symbol id="hb-bird">`, drawn in the top bar with `<use>` and filled from the theme accent. No
  request, so it works in the `data:` frame.
- The same coverage problem hit three more characters: `SEND ▸` and the file tree caret `▸`/`▾`.
  The button now says `SEND >`, the tree uses `>` and `-`, and `STOP ■` is just `STOP`. The boot
  logo is plain ASCII and was never affected.
- `npm test` now fails on any non-ASCII character in the app outside `· — ↑ █ »`, so the next such
  character cannot ship. 166 checks pass, three of them new.
- Checked in the real bookmarklet frame: the boot splash and the top bar both render, with the bird
  in the header instead of a box.
- The live page is still an older build, and the bookmarklet in the screenshot is older still (no
  PREVIEW or GITHUB buttons). A new bookmarklet comes from the current `index.html` after a push.

### "Very small" in the hero, not "the smallest"
- Checked the record claim before writing it. Three single-file browser IDEs, measured today:
  ExCodes 11,876 B raw, Claudi 91,501 B raw (file tree, editor, preview, agent), Hummingbird
  130,803 B raw and 34,468 B gzipped. Two are smaller, so the superlative would have been false,
  and no careful look could make "smallest in the world" true either.
- The hero now calls it **a very small agentic IDE**, which is true and checkable, and the README
  carries the two numbers beside it.
- For the record, the editors Hummingbird avoids are much larger: CodeMirror 6 about 135 KB
  gzipped, Ace about 475 KB raw, Monaco about 2 MB gzipped.
- 163 checks pass, one new: the hero phrase.

### A theme picker: one accent, optional background
- CONFIG has an ACCENT colour input with the hex beside it, so a picker and a typed value both work.
  The choice drives the whole palette: text, dim text, panels, and lines are derived from it in HSL,
  with the panel and line shades mixed from the background and the accent.
- Background stays `#040806` unless CUSTOM BACKGROUND is ticked. Its own picker then takes over and
  the panels follow it.
- Text is pulled toward 7:1 contrast against the chosen background, and the note under the fields
  says so in amber when a combo is too weak. `--amber` and `--red` never move: they mean warning and
  error, and should not change with a colour choice.
- Changing a colour previews at once, before SAVE. Clearing back to the default removes the inline
  properties entirely, so the stylesheet values return.
- Checked in the real bookmarklet frame with `#4da3ff` on `#141018`: the variables, the body colours,
  and the saved values all followed, and reset returned `#35ff79` with an empty `style` attribute.
  162 checks pass, six of them new.

### The live page is linked from the top of the repository
- The README linked the site, but only after the logo and the tagline. Added the live URL on line 3,
  so the first thing a visitor sees is the page that installs the bookmarklet. Also linked it in the
  build notes next to `index.html`.
- `package.json` now carries `homepage`, `repository`, and `bugs`, so tooling and a reader both find
  the site and the tracker.
- Set the repository's About website to the live page with `gh repo edit --homepage`. Checked back
  through the API: `homepageUrl` is `https://spuds0588.github.io/Hummingbird/`.
- 156 checks pass. Three are new: the link near the top of the README, the link in the build notes,
  and the `homepage` field.

### PREVIEW runs the project in a panel
- There was no way to see the project without downloading it. BUNDLE and CLONE both wrote a file,
  so a quick look meant a trip through the downloads folder.
- Added a PREVIEW button. It renders the same bundle into a sandboxed frame over the editor
  column, so files and chat stay in view. The frame has `allow-scripts` and no `allow-same-origin`:
  the project cannot read the IDE, its files, or its keys. RELOAD renders again, TAB opens the
  bundle from a blob URL, and ESC closes the panel.
- Missing `index.html` shows the reason in the bar instead of a blank pane.
- Checked in the real bookmarklet frame: the pane opened, the note read `2 FILES INLINED`, and the
  sample project rendered with its CSS and script. 153 checks pass, four of them new.

### GitHub sign-in and push, through one stateless relay
- Tested GitHub's sign-in endpoints from a browser origin. `POST github.com/login/device/code`
  answers `200` with a real `device_code` but sends no `access-control-allow-origin`, and the
  preflight returns `404`. A browser can send the call and cannot read the reply, so device flow
  needs a relay. `api.github.com` is fine (`access-control-allow-origin: *`).
- Added `worker/github-device.js`: two routes that forward `/code` and `/token` to github.com and
  add the CORS header. It stores nothing, logs nothing, and reads the client id from its
  environment, so it holds no secret.
- Added a GITHUB panel: SIGN IN WITH GITHUB shows the code and a link, then polls until the user
  approves. After that it takes `owner/repo`, a path, and a message, and pushes the bundled
  single-file HTML with `PUT /repos/.../contents/...`, reusing the existing sha when the file is
  already there. The token stays in memory and never reaches a clone.
- Tested in the real bookmarklet frame with a stubbed relay and API: code shown, pending poll,
  token accepted, user loaded, commit pushed with the right path and size. No real token was used.
- 149 checks pass. Seven are new: the panel, the two relay calls, the contents API, the memory
  rule, the relay file, the relay keeping nothing, and the relay holding no client id.

### Anthropic and OpenAI providers, and Ollama finds itself
- Checked CORS from a `null` origin before writing code. Anthropic returns `access-control-allow-origin: *`
  and accepts the `anthropic-dangerous-direct-browser-access` header. OpenAI answers
  `access-control-allow-origin: null`. Both take calls from the bookmarklet, so no proxy, no
  server, and no Durable Object is needed for the session to stay record-less.
- Added ANTHROPIC and OPENAI tabs with their own key and model. The two chat-completions streams
  now share one reader; the Anthropic stream has its own parser for `content_block_delta`.
  Model lists follow the current names: `claude-sonnet-5-5` (Sonnet 4.5 retired on 30 Nov 2026)
  and `gpt-5.4-mini` (`gpt-5` shut down on 11 Dec 2026).
- Ollama now finds itself: with no key set, the app asks the two loopback addresses at boot and
  picks the first model it finds, preferring a coder. CONFIG has a checkbox for it.
- Tested in the real bookmarklet frame: the 7B model was detected with no setup and wrote a file.
  The Anthropic and OpenAI paths were driven with a stubbed stream: correct URL, correct auth
  header, correct browser header, parsed reply, file written. No real key was used or needed.
- 142 checks pass. Six are new: four providers, the browser header, the Anthropic parser, the
  OpenAI endpoint, the loopback probe, and a list of the only hosts the app may call.

### Bookmarklet did not fire: quotes in the payload broke the URL
- A click on the install link threw `Unexpected identifier 'http'`. The app's favicon data URI has
  `"` inside it, so the payload was full of `\"`. Chrome percent-decodes a `javascript:` URL and
  rewrites backslashes before it runs it, and the string then ended at `xmlns=`. The browser ran
  broken code, not the app.
- My earlier checks missed it. They ran the attribute value through `eval`, which skips the URL
  parser. Proof it broke: take the browser's own `a.href`, percent-decode it, and `node --check`
  fails at the favicon.
- Fix: the app and the popup shell now travel as base64, so the URL holds no quotes, backslashes
  or percent escapes. `build.js` refuses to write a bookmarklet with a backslash, or one that
  does not parse after `decodeURIComponent(encodeURI(code))`.
- Verified in Chrome: the browser's own URL decoded and run opens the popup tab, the `data:`
  frame holds the IDE (boot screen, 4 files, origin `null`). Bookmarklet 132.5 KiB, page 298 KiB.
- Old bookmarks carry the broken code. Drag the new button again.

### The app source is now `src/app.txt`, not a page
- Testing kept opening `src/app.html` in a tab, which is not the product. That copy is a build
  input, and the only runnable form is the bookmarklet. The file is now `src/app.txt`, so a
  browser serves it as plain text and it cannot be mistaken for a page.
- `build.js`, the smoke suite, `AGENTS.md`, `README.md`, `CREDITS.md`, and the current-state line in
  `todo.md` point at the new name. History entries that talk about the old name stay as they are:
  they describe what happened.
- Three new checks lock it down: `src/app.txt` exists, `src/app.html` does not, and the page never
  links the payload. Checked on the dev server: `/src/app.html` returns 404 and `/src/app.txt`
  returns `text/plain`. Suite is 133 checks.

### Local model test: Ollama in a sandbox
- Ran a real Ollama v0.40.22 from an extracted tarball in `/tmp/ollama-sandbox` with its own
  `HOME` and `OLLAMA_MODELS`, CUDA folders deleted, and `OLLAMA_ORIGINS="*"`. The whole thing
  was 2.0 GB on disk and left no trace outside `/tmp`.
- The keyboard path works: CONFIG -> LOCAL OLLAMA -> `qwen2.5-coder:3b` streamed and wrote
  `notes/hello.txt` in about 6 s. Measured 18.8 tokens/s on this CPU. A null-origin frame
  reached it too (the bookmarklet's origin class): status 200.
- A three-file todo app took 47 s and first failed for a real reason: the model wrote
  `write:index.html` on its own line and then a plain ```html fence, so no files changed and the
  chat said nothing about it. Three fixes:
  1. The system prompt now says outright that ```html, ```css, and "### file" headings are never
     applied, and that a reply without write blocks changes nothing.
  2. A reply with code fences but no write blocks now adds the chat note
     "NO FILES CHANGED ... ask again and say: use write:path blocks", so the failure is visible.
  3. `normalizeAgentFences()` folds the bare-path-then-fence near miss into a real write block
     before display and before applying, and leaves correct blocks alone.
- After that the same prompt wrote three files in 47 s and the bundle inlined `todo.css` and
  `todo.js` with no external links. Suite is 126 checks.

### Keys stay out of the repo
- Scanned every file and the whole git history for key-shaped strings: nothing found. The only
  `sk-or-` text in the repo is the input placeholder `sk-or-...`.
- `npm test` now walks the repo (skipping `.git` and `node_modules`) and fails if a file holds an
  OpenRouter, OpenAI, Stripe, GitHub, or Google key shape. It reports the file name, never the
  value. A second check does the same for `history.md`.
- Proved with a fake key in a throwaway file: the suite fails and names the file only, never the
  value. The file was removed and the suite passes again.
- `AGENTS.md` rule 3 now lists every place a key must not go, including this file, and says what to
  do if one is ever committed: rotate the key first, then clean up.

### README rewritten for the current product
- The README still told people to drag "INSTALL", called the logo the triangle mark, and claimed
  94 checks. It also opened with a definition instead of the offer.
- It now opens with the tagline, the page link, and the todo-app screenshot, then "Try it" in three
  steps with the real button name. "Why it is different" covers the no-install, no-trace story.
  The feature list is current, CONFIG explains `openrouter/free` and the 401/402/429 errors, and
  the limits and layout table match the repo. Nothing in it is aspirational.
- The smoke suite now guards the README: the button name (never "INSTALL"), the free-model line,
  and a real screenshot. 121 checks.

### Test drive: bookmarklet, files, bundle, clone, agent
- Drove the real app in Chromium and the built bookmarklet. Finds and fixes below.
- `openrouter/auto` on a free-tier key returns 402, and the message said only "wants credits".
  It now names `openrouter/free`, the model list offers it, and CONFIG says that auto can pick a
  paid model. The 429 line now says the model is busy and to send again.
- A failed send lost the typed prompt. The prompt now goes back into the composer, so RETRY is one
  click. The user message stays in the chat, as before.
- Deleting the last file left the editor enabled with an empty value: typing there went nowhere.
  It now disables the editor and shows the placeholder.
- OpenRouter's 400 body was printed as raw JSON with a user id. The error line now reads
  `HTTP 400: <message>` from the body's `error.message`.
- A reload let the browser restore the old caret, so the editor opened scrolled to line 12. The
  scroll is reset to line 1 after the file opens.
- Verified working: auto-boot, create (nested paths), rename, rename clash refused, delete, Tab and
  Shift+Tab, Ctrl+S and the dirty flag, the mention menu by mouse and by keyboard, CONFIG save and
  CLEAR KEY, Escape to close, CLR chat, bundle (inlines CSS/JS, no external refs, clear error when
  `index.html` is missing), clone (files and chat restored in a fresh document, no key, boots), a
  single-file import, the mobile layout at 420 px with the FILES drawer closing on pick, and the
  bookmarklet in real Chrome (data: iframe, full screen, IDE boots).
- A null-origin frame (the bookmarklet's origin class) can POST to OpenRouter: the probe came back
  401, which is a real CORS-allowed reply, not a network failure.
- Not verified: a streamed completion with a live model. The test key is free tier and every free
  model answered 429 for the whole session after one success early on. The stream parser and the
  write path were exercised with a stubbed Ollama stream instead. Ollama itself is uninstalled, and
  a real folder picker cannot be driven from script.

### Screenshots: self-boot, and the agent at work
- `boot.png` was captured before auto-boot, so it showed the ENTER BOOT SESSION menu that no longer
  exists. It now shows the splash with the log filling on its own.
- New `todo-app.png`: the agent session asked to build a todo app. The prompt, the streamed reply,
  the three `[ WRITE ... ]` markers, `» WROTE todo.html · todo.css · todo.js`, the file tree, the
  open `todo.js`, and `AGENT WROTE 3 FILES` in the status bar.
- How it was captured, so nobody repeats the guesswork: a copy of `src/app.html` with a small driver
  script. The driver clicks CONFIG, picks LOCAL OLLAMA, types the prompt, and sends. The model reply
  came from a local stub that speaks the Ollama NDJSON stream, so the shot needs no key and no paid
  call. The UI, the stream parser, and the file writes are the real ones, rendered in Chromium at
  1440x900.
- The page gallery leads with `todo-app.png` at full width (`shot-wide`), then `boot.png` and
  `config.png`. The boot caption says it boots itself. `AGENTS.md` records the capture method.
  Smoke suite is 115 checks.

### The app boots itself
- The start screen was a gate: it waited for ENTER or a click, which cost the user a step and a
  guess every time they opened the bookmark.
- It now boots on its own: splash at once, boot log lines every 45 ms (was 120 ms), 140 ms settle
  (was 260 ms), IDE in about 0.8 s. ENTER or a click still skips ahead. `prefers-reduced-motion`
  removes the line delays.
- The splash menu (ENTER BOOT SESSION / WHAT IS THIS PLACE) is hidden now that nothing waits on it.
  The foot reads "BOOTING · PRESS ENTER TO SKIP". Restoring a clone still skips the splash.
- Page copy, the click drawing caption and the HowTo step now say the app boots itself. `AGENTS.md`
  says the boot must stay under a second and must not become a gate. Smoke suite is 112 checks.

### Install drawings now look like a browser
- The owner allowed a break from the site palette in the install section. The two drawings were
  green line art that read as a diagram, not as a thing you do.
- Both drawings are now a dark-mode browser: traffic lights, a tab, an omnibox, a bookmarks bar with
  ordinary bookmarks (Docs, Mail, GitHub), system sans font, and Chrome's blue for the drag target.
  Drawing 1 shows the button under the mouse, an insert caret, and a dashed preview of the new
  bookmark in the bar. Drawing 2 shows the bookmark being clicked with a ripple, an arrow, and a
  second window that holds the real IDE screenshot (`assets/shots/workspace.png`) in a clip path.
- Still inline SVG, still one shared bird path for the icons, still labelled for screen readers and
  stacked on mobile. `AGENTS.md` now says these drawings must look like a real browser and may embed
  the app screenshot. Smoke suite is 107 checks.

### The bookmarklet is called Hummingbird IDE, and the install is drawn
- The owner's point: the button said "INSTALL ▚", and a saved bookmark keeps that text. A user
  would end up with a bookmark named "INSTALL" and a glyph that says nothing. Browsers do not ask
  for a new name when you drag a link.
- The button now reads `🐦 HUMMINGBIRD IDE`. It names the thing and carries the bird mark. The
  section copy says the browser will name the bookmark after the button. The HowTo structured data
  follows the same words.
- The old text steps were not visual. Added two inline SVG drawings in the install section:
  - drag: a browser window, a bookmarks bar with a dashed drop slot, a curved arrow from the button,
    and a cursor holding it.
  - click: a page with the bookmark, a click ripple, and an arrow to the IDE opening in a new tab.
  Both use the page palette, one shared bird path in a sprite, a `<title>` for screen readers, and
  a caption with the step number. They stack on narrow screens.
- The install section heading is now "Add Hummingbird to your browser". The four text steps became
  three short ones after the drawings (boot, CONFIG, close).
- `AGENTS.md` gained two rules: name the bookmarklet after its function with a leading symbol, and
  keep the two drawings as SVG. Smoke suite is 105 checks.

### New logo mark from SVG Repo
- The owner said the small triangle mark looked bad. Replaced it with a hummingbird silhouette
  from SVG Repo: icon 3466, "Birds Silhouette" collection, SVG Repo License. Six candidates were
  rendered at 96 px and 26 px side by side, and this one stayed readable at the small size.
- The license needs no attribution and allows commercial use. Credit is given anyway, in three
  places: `CREDITS.md` (source, collection, license, what changed), the page footer (LOGO ART),
  and a smoke check. `AGENTS.md` says to keep the credit if the art changes.
- The same mark now runs through the whole product: header, favicon data URI (2.3 KB) in both
  `home.html` and `src/app.html`, `assets/logo.svg` (badge version for the README and the schema),
  and a regenerated `assets/social-card.png`.
- Removed the triangle art entirely. The app still shows the `▚` glyph in its top bar, which is a
  terminal character, not the logo.
- Smoke suite is 99 checks.

### Bookmarklet only, and a cleaner hero
- The owner caught the last gap: `app.html` was still published, so the site still served a
  runnable copy of the IDE. Moved the source to `src/app.html` and added `_config.yml` so GitHub
  Pages leaves `src/`, `test/`, and the build files out of the site. `dist/` no longer holds an
  app copy. The bookmarklet is now the only way to run Hummingbird: no download, no offline app,
  no second install path. The README and AGENTS.md say so.
- Hero tagline, in the owner's words: "A whole IDE in one bookmark. Leave no trace when you are done."
  Support line: there when you need it, gone as soon as you don't. No bloat, no tracking,
  no permission fights.
- The hero now has one primary action, TRY IT NOW, which jumps to the install section.
  INSTALL (drag) and COPY SCRIPT live in that section, with the four-step list under them.
  The old separate "Install in four steps" section is gone.
- Dropped the small text around the hero: the eyebrow line, the proof chips, the install hint,
  and the screenshot caption. Added it as a rule in AGENTS.md and as a test, so it does not
  creep back. LEARN MORE stays as a quiet text link.
- Headline sizing: three passes until both tagline lines fit on their own line at 1440 px
  (27 px, letter-spacing 0). Smoke suite is 94 checks.

### The site installs the app; it does not run it
- The owner's point: the hero still pushed BOOT SESSION, which ran the IDE on the hosted page.
  A hosted web version is the one thing the product says it is not, so it came out.
- Split the files. `app.html` is now the whole IDE and the only app file. `home.html` is the page
  source. `build.js` fills `{{BOOKMARKLET}}` and `{{SIZE}}` and writes `index.html`, which is committed
  because GitHub Pages serves it. `dist/` now holds `index.html`, `app.html`, and `bookmarklet.txt`.
  `dist/install.html` is gone; the page is the installer.
- The build stops if `home.html` or the built page carries app markup: no boot screen, no editor.
  The smoke test checks the same on the page with the bookmarklet payload stripped out.
- Hero now sells: value claim, then INSTALL (drag to the bookmarks bar) as the primary action,
  COPY SCRIPT for browsers that block the drag, and LEARN MORE as the secondary action.
  Sections: why ephemeral, install steps, screenshots, features, FAQ, footer.
- The manual and JSON-LD left `app.html`; the page owns them now. The app head is lean again.
- Screenshots: three, captured from a real Chromium session of `app.html` at 1440x900, saved to
  `assets/shots/`: the start screen, the workspace after boot, and the CONFIG panel.
  No mockups and no invented data.
- Contrast: the owner reported unreadable text. The page moved to near-white copy on near-black
  (body 16:1, headings 19:1, labels 11:1). The app also lifted `--fg`, `--dim`, and `--dimmer`,
  which were as low as 2.6:1. `npm test` now computes the WCAG ratio from the `:root` values.
- Smoke suite rewritten for the split: 87 checks. README and AGENTS.md follow the new file map,
  and AGENTS.md gained rules for contrast and for keeping the app off the public page.

### Public home page: triangle logo, SEO and AEO
- GitHub Pages is live from `main` and serves `index.html` at https://spuds0588.github.io/Hummingbird/.
  That page is now the home page, the install page, and the sales page, and it is still the app.
- The owner reported that only the big 29-row ASCII hummingbird reads well, and that the small
  versions break. Replaced the broken ones with one vector mark: `assets/logo.svg`, a bird built
  from three triangles. It was drafted as nine candidates, rendered at 16 to 300 px with headless
  Chrome, and the three-triangle bird stayed legible at the small sizes.
- The app favicon is the same mark as an inline SVG data URI (376 bytes), so `index.html` still
  loads no external file. `assets/social-card.png` is a new 1200x630 link preview.
- The installer banner was block letters that misaligned. It is now the triangle logo and a plain
  title, and it links the live page.
- SEO: real title, meta description, keywords, author, robots, theme colour, canonical, Open Graph,
  and Twitter card tags. AEO: a JSON-LD graph with `WebSite`, `Organization`, `SoftwareApplication`,
  `HowTo`, and `FAQPage` with six answers.
- Added a static manual under the start screen: what it is, feature list, install steps, and the same
  six FAQ answers in `<details>` blocks. It is plain markup, so a crawler that does not run
  JavaScript still reads it. Clicks and links inside it do not boot the session.
- The start screen changed from `align-items: center` to `flex-start` with auto margins on the inner
  column, so a tall page scrolls from the top instead of clipping.
- README: the broken five-line ASCII block is gone. It now shows the logo, the live page, and the
  asset map. `AGENTS.md` gained the hosting, SEO, and AEO rules; the smoke test went from 42 to 67 checks.
- Note: the live page cannot hand out a bookmarklet. The bookmarklet is generated by `build.js`
  from `index.html`, so the install step points at `npm run build` and `dist/install.html`.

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
