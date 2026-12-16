# Hummingbird

**[Live page: spuds0588.github.io/Hummingbird](https://spuds0588.github.io/Hummingbird/)** · the
install steps, screenshots, and FAQ. That page is the product site; the bookmarklet is the product.

<img src="assets/logo.svg" width="88" height="88" alt="Hummingbird logo">

**A whole IDE in one bookmark. Leave no trace when you are done.**

Hummingbird is a full code editor with an AI agent, delivered as one bookmarklet. It is the
world's smallest agentic IDE: a bookmarklet of about 80 KiB (232 KiB of HTML, 59 KiB gzipped), no
dependencies. Project runtimes and templates are external and load only when a project needs them.
There is no install, no account, and no server. You drag a bookmark, click it on any page,
and the whole IDE boots in a new tab. Files live in RAM and the API key lives in RAM.
Closing the tab is the only cleanup step there is.

**[Open the page and install it →](https://spuds0588.github.io/Hummingbird/)**

<img src="assets/shots/todo-app.png" alt="The Hummingbird IDE: the agent asked to build a todo app, and three new files appear in the file tree" width="100%">

## Try it

1. Open **[the page](https://spuds0588.github.io/Hummingbird/)** and drag **🐦 HUMMINGBIRD IDE**
   to your bookmarks bar. If the drag is blocked, press **COPY SCRIPT** and paste the script as
   the address of a new bookmark.
2. Click the bookmark on any page. A new tab opens and boots itself into the IDE in under a second.
3. Open **CONFIG** and pick a model.

The bookmarklet is the only way to run Hummingbird. There is no download, no second delivery
path, and no hosted copy of the app. A hosted version would break the one rule the product
stands on: your work lives in RAM and nowhere else.

## Why it is different

- **Nothing to install.** The whole program is one bookmarklet.
  About 80 KiB in the bookmarks bar, and it works on a page you already have open.
- **Nothing to clean up.** No cookies, no browser storage, no service worker, no database,
  no analytics. Close the tab and the files, the chat, and the key are gone.
- **Nothing to trust with your data.** No host server, no account, no telemetry. The model
  call goes from your browser to the provider you picked, with the key you typed.
- **No permission fights.** No extension, no background process, no site access prompt.

## What it does

- **Volatile file tree.** Browse folders with breadcrumbs and right-click for new file, upload
  folder, rename, or delete. Import a folder by picker or drag and drop. Binary files and files
  over 512 KB are skipped.
- **Text editor.** Synced line numbers, Tab inserts 4 spaces, Shift+Tab dedents, Ctrl+S saves,
  and the tab shows an unsaved mark until you do.
- **Seven model providers.** OpenRouter, Anthropic, OpenAI, or Google with your own key; a local
  Ollama; a Hugging Face model that runs on your device in the browser; or Google Nano built into
  Chrome. With no key set, the app looks for Ollama on `localhost:11434` at boot and uses it when
  it answers. Replies stream as they are made.
- **`@` file context.** Type `@` in the prompt, pick a file, and its contents join that request.
- **Agent writes.** The model answers with fenced `write:path` blocks. Hummingbird parses them
  and updates the files. A fenced example inside a written file, such as a README code block,
  stays in the file. The chat shows `» WROTE path · path`.
- **BUNDLE.** Inlines the project's relative CSS and JS into one downloadable HTML file that
  opens with no network.
- **Update check.** After boot the app reads `version.json` from the repository. If a newer release
  exists it says so in one quiet line at the bottom of the window. It never installs anything, and
  CONFIG can turn the check off.
- **Theme.** Pick an accent in CONFIG and the text, panels, and lines follow it. Background stays
  near black unless you pick one. Warnings stay amber and errors stay red.
- **Project templates.** Start Vanilla JS, React, AngularJS, Bookmarklet, Python, C, C++, Rust or
  TypeScript from MENU. Vanilla is built in; the other templates load from `templates.json` on the
  site only when picked. Python uses Pyodide, C and C++ use Clang/LLD via browsercc, Rust uses the
  Weblings rustc WASM toolchain, and TypeScript uses esbuild-wasm. Tauri is not supported.
- **PREVIEW.** Runs the project in a panel inside the editor column, with the same inline bundle
  that BUNDLE downloads. RELOAD renders again and TAB opens it in a new tab. React, AngularJS and
  WASM language runtimes load from CDNs only for projects that need them; the first preview of a
  WASM project downloads its toolchain.
- **ZIP and MHTML.** MENU > ZIP downloads every workspace file as `project.zip`. MENU > MHTML saves
  `project.mhtml`, a single-file web archive snapshot. The exporter code lives in `exporters.js`
  and loads only when an export or Netlify deploy needs it. Chromium opens MHTML as a static page
  with scripts disabled; it is not an interactive app bundle.
- **Bookmarklet builder.** Write `bookmarklet.js`; MENU > BOOKMARKLET wraps it, URL-encodes it
  with bookmarkleter's rules, writes `install.html` to the VFS and downloads it. Drag the link on
  that page to install it or share the HTML file.
- **DEPLOY.** One panel for GitHub, Netlify and Vercel. Send the project with a token, then pull
  the files back to keep working. File deploys inject the lazy React or AngularJS runtime into
  `index.html`, so the deployed site runs. The token lives in memory and no server is involved.
- **CLONE.** Downloads the IDE with your files and chat inside it. Open it later to pick up where
  you stopped. The API key is never included.
- **A short top bar.** CONFIG, PREVIEW, and MENU. Template starters, BUNDLE, ZIP, MHTML, CLONE,
  DEPLOY, HELP and BOOKMARKLET sit in the menu, which closes on a pick, Escape, or a click outside it.

## Quick start

Build the page and the bookmarklet:

```bash
npm run build
```

That writes:

- `index.html` — the public page with the bookmarklet baked in. GitHub Pages serves this file at
  <https://spuds0588.github.io/Hummingbird/>.
- `dist/index.html` — the same page, for a local copy. `dist/` stays local and is not committed.
- `dist/bookmarklet.txt` — the bookmarklet URL on its own.

Serve the folder and read the page:

```bash
python3 -m http.server 3000
# http://localhost:3000/index.html
```

Drag **🐦 HUMMINGBIRD IDE** to your bookmarks bar, then click it on any page.

## Connect a model

Open **CONFIG** in the IDE.

- **OpenRouter.** Paste a key from [openrouter.ai](https://openrouter.ai). It stays in JavaScript
  memory. Requests go only to `openrouter.ai`. A free-tier account has no credits, so pick the
  model **`openrouter/free`**; `openrouter/auto` can pick a model that needs credits.
- **Ollama.** Start the daemon with wildcard origins so the browser can call it:

  ```bash
  OLLAMA_ORIGINS="*" ollama serve
  ```

  Then use `http://localhost:11434` and a model you have pulled, for example `llama3.2:3b`. The
  MODEL list in CONFIG fills with the names on your machine once the app connects.
  Firefox and Safari can call it directly. Chrome blocks a page from calling localhost, so the
  first message to Ollama opens a small helper window on the Hummingbird site. Press **ALLOW** in
  that window once. Chrome remembers the answer for the site, so later sessions connect on their
  own. Keep the window open while you work. The helper only calls loopback.
- **Anthropic.** Paste an `sk-ant-` key and a model name such as `claude-sonnet-5-5`. Calls go to
  `api.anthropic.com`. Anthropic allows calls from a browser only when the request says so, and
  Hummingbird sends the header that asks for it.
- **OpenAI.** Paste an `sk-` key and a model name such as `gpt-5.4-mini`. Calls go to
  `api.openai.com`. `gpt-5` and `gpt-5-mini` stopped on 11 Dec 2026, so use a newer name.
- **Google.** Paste a key from [Google AI Studio](https://aistudio.google.com) and a model name
  such as `gemini-flash-latest`. Calls go to `generativelanguage.googleapis.com` and the key rides
  in the `x-goog-api-key` header, so it never appears in a URL. Gemini has a free tier with rate
  limits.
- **Browser (on-device).** Pick a Hugging Face model and press **OPEN MODEL HELPER**. A small
  window on the Hummingbird site loads [Transformers.js](https://huggingface.co/docs/transformers.js)
  from jsDelivr and the model weights from Hugging Face, then runs the model in that window. Tokens
  stream back to the IDE. WebGPU is used when the browser has it, else the CPU. The default
  `onnx-community/Qwen2.5-Coder-0.5B-Instruct` is about 0.55 GB with WebGPU or 0.64 GB on the CPU.
  WebGPU uses the q4f16 build; the CPU uses the smaller q8 build and runs inference in a worker so
  tokens stream and STOP works. CPU answers are much slower: the first token can take tens of
  seconds. On an older integrated GPU, the first run can also be slow while shaders compile. The library and weights are not part of the bookmarklet. The helper keeps no app
  storage, so keep the window open while you work.
- **Google Nano (Chrome).** In Google Chrome 148 or later, pick **GOOGLE NANO (CHROME)** and
  press **OPEN GOOGLE NANO HELPER**. It uses Chrome's built-in Gemini Nano model in a helper
  window on the Hummingbird site. No key is needed, and nothing is sent to a server. Chrome
  downloads and manages the model on the device; the first use needs 22 GB free disk, a supported
  GPU or 16 GB RAM, and an unmetered connection, and it can take minutes. The option appears only
  when the browser is detected as Google Chrome, not other Chromium browsers. The helper keeps no
  app storage, so keep the window open while you work.

No server sits in the middle for any of them. The key goes from the tab to the provider. The
browser model and Google Nano send nothing to a provider; only the prompt goes to the helper
window.

## Deploy or pull

**MENU**, then **DEPLOY**. The panel works with three services, and each one can send the project
and read it back.

| Service | DEPLOY sends | PULL reads |
| --- | --- | --- |
| GITHUB | the bundle as one HTML file, or every workspace file at its path | every text file of the repository or a named branch |
| NETLIFY | a zip of every workspace file | the files of the latest deploy |
| VERCEL | every file, inline | the files of the latest deployment |

1. Pick the service, paste a token, and press **CONNECT**. The panel shows who you are, and a link
   opens the provider token page to manage or revoke the token.
   - GitHub: <https://github.com/settings/personal-access-tokens/new> with **Contents: Read and write**.
   - Netlify: <https://app.netlify.com/user/applications#personal-access-tokens>.
   - Vercel: <https://vercel.com/account/tokens>.
2. Pick a repository, site, or project, or type a name for a new one.
3. **DEPLOY** sends. **PULL** shows what will change, then **CONFIRM PULL** writes it.

GitHub has two push modes under **PUSH AS**. **BUNDLE** writes the single-file HTML to the path
you give (`index.html` by default). **PROJECT FILES** sends every workspace file to its own path,
one commit per file, with an existing file's `sha` sent so GitHub accepts the update. The
**BRANCH** field lists the repository branches; leave it empty for the default branch or type a
name for push and pull. The **DELETE REPO** button asks first, then deletes the repository (the
token needs Administration: Read and write, or the `delete_repo` scope).

**IGNORE PATTERNS** is one list, comma or space separated. `*` stays in one folder, `**` crosses
folders, `?` is one character. A pattern with no slash matches the file name at any depth. It
filters what DEPLOY sends for GitHub project files, Netlify and Vercel. For example:
`node_modules/**, *.log, .env`.

PULL reads the files first and shows a preview: how many are new, how many will be replaced, what
is skipped, and the paths. Nothing is written until you press **CONFIRM PULL**. **CANCEL** or
Escape leaves the workspace untouched. It reads text files (dotfiles such as `.gitignore`
include) and skips images, other binaries, and files over 512 KB. It never deletes a file from the
workspace, and it keeps unsaved editor text in the open file. Each token stays in memory, is
never saved, and never goes into a clone. **DISCONNECT** drops it from memory; to revoke it at the
provider, use the token link.

**DELETE SITE** and **DELETE PROJECT** work the same way as DELETE REPO: a confirm dialog first,
then the provider call. Workspace files are never touched.

A busy model is not an error at once. A 429, a 5xx, or a dropped request is retried twice, and
the chat says `BUSY · 429 · RETRY 1/2` while it waits. STOP cancels the wait.

None of this has run against a real account here: no GitHub, Netlify, or Vercel token is on this
machine. The live tests still owed are listed in Phase 9 of `todo.md`. Then run the retry probe:

```bash
OPENROUTER_API_KEY=sk-or-... node test/openrouter-probe.mjs 3
```

It prints each free model, the status, the time, and any `Retry-After`, and never prints the key.

Errors name the cause and the fix: `AUTH 401` for a bad key, `PAYMENT 402` for a paid model on a
free account, `RATE LIMIT 429` when a free model is busy. A failed send puts your prompt back in
the composer, so SEND retries it.

Neither the key nor the endpoint is written to disk. Do not put secrets in the chat: a clone
carries the chat with it.

## Agent format

The system prompt asks the model to change files with fenced blocks:

````text
```write:src/app.js
console.log('hello');
```
````

Paths are relative. The app validates them and writes straight into the in-memory file system.

## Build and test

```bash
npm run build   # index.html, dist/page, dist/bookmarklet.txt
npm test        # 262 static checks on the app, the page, and the build output
```

The app has zero dependencies. Node is used only for the build and the tests.

Screenshots in `assets/shots/` come from a real Chromium session, never a mock:
`todo-app.png` (the agent building a todo app), `workspace.png` (the hero), `boot.png`
(the start screen), and `config.png` (the CONFIG panel).

## Bookmarklet notes

The launcher opens a new tab. Browsers block a top-level `data:` tab, so the tab is a blank
shell that holds the app in a full-screen `data:text/html` iframe. The iframe has a `null`
origin, so your open page cannot read it and its scripts cannot read your page.

If the browser blocks the popup, the launcher replaces the current page instead. Reload to get
that page back.

## Limits

- Memory only. Export a **CLONE** before you close the tab.
- No binary files, no shell, no packages, no server processes.
- The bundler inlines relative `<link rel="stylesheet">` and `<script src>` tags. It does not
  resolve ES module imports, images, or fonts.
- ZIP is a stored (uncompressed) archive of every workspace file. Netlify deploy uses the same
  lazy exporter module to build its upload zip; GitHub pushes the bundle or the files, and Vercel
  takes the files inline. MHTML is a static snapshot; Chromium blocks scripts inside MHTML files.
- React preview and bundle load React 18, `@babel/standalone` and an import map from esm.sh and
  unpkg only when a React project runs. AngularJS loads 1.8.3 from ajax.googleapis.com only when
  an AngularJS project runs. Python loads Pyodide from jsDelivr, C/C++ load browsercc and a WASI
  shim from jsDelivr, TypeScript loads esbuild-wasm from jsDelivr, and Rust loads the Weblings
  rustc WASM compiler and sysroot (about 159 MB on first run). The base bookmarklet carries none
  of these libraries or toolchains. C++ uses browsercc's Clang with WASI, so exceptions and
  threads are not available. The TypeScript runtime strips types from one file and does not
  type-check or resolve imports. A WASM program that exits with a non-zero code or traps shows
  its output and an error.
- Modern Angular (v17+) is not built in yet. Its browser compiler needs blob URLs that the
  sandboxed preview frame blocks; use AngularJS, or wait for a helper-page bridge.
- A large workspace or a long chat makes the clone file large.
- Ollama needs `OLLAMA_ORIGINS="*"` and a running daemon. In Chrome, local Ollama also needs the
  helper window open.
- A browser model needs a one-time download of the library and weights, and a device with enough
  memory. A 0.5B model is the practical floor; the 1.5B model wants a GPU and several GB of RAM.
  On a CPU the first token can take tens of seconds, and a large file can take minutes. The first
  run on an older integrated GPU can also be slow while shaders compile. STOP works while it
  streams.
- Google Nano needs Google Chrome 148 or later on a supported device, and a one-time Chrome
  model download. The option is shown only in Chrome. The helper window must stay open.
- The app needs a current browser. It is tested in Chromium.

## Layout

| Path | Purpose |
| --- | --- |
| `src/app.txt` | The entire IDE as one HTML document: markup, CSS, JS, ASCII art. Build input for the bookmarklet. It has no page of its own. |
| `home.html` | The public page source. Holds the `{{BOOKMARKLET}}` and `{{SIZE}}` placeholders. |
| `index.html` | Generated by the build: the page with the bookmarklet filled in. GitHub Pages serves it. |
| `_config.yml` | GitHub Pages settings. Keeps `src`, `test`, and the build files off the site. |
| `build.js` | Builds `index.html`, `dist/`, and the bookmarklet. |
| `ollama.html` | Helper page for local Ollama in Chrome. Static, no app. |
| `model.html` | Helper page for a Hugging Face model on the device. Loads Transformers.js and the weights at run time; no app. |
| `nano.html` | Helper page for Google Nano (Chrome's built-in Gemini Nano). Uses the `LanguageModel` API in a secure page; no app. |
| `templates.json` | External project templates for React, AngularJS, Bookmarklet, Python, C, C++, Rust and TypeScript. Fetched only when a template is picked; not in the bookmarklet. |
| `exporters.js` | Lazy ZIP and MHTML exporter module. Loaded on demand for MENU > ZIP, MENU > MHTML and Netlify deploy; not in the bookmarklet. |
| `runtimes/` | Lazy WASM project runtimes: `python.js` (Pyodide), `clang.js` (C and C++ via browsercc), `esbuild.js` (TypeScript) and `rust.js` (Weblings rustc). Loaded only by project previews, bundles and exports that need them. |
| `test/smoke.js` | Static checks. No dependencies. |
| `test/openrouter-probe.mjs` | Terminal probe for a real OpenRouter key: free models, status, `Retry-After`. |
| `assets/logo.svg` | Hummingbird mark. Used by this README, the page header, and the favicon. |
| `assets/social-card.png` | 1200x630 image for link previews. |
| `assets/shots/*.png` | Screenshots of the running app, used on the page. |
| `CREDITS.md` | Where the logo art came from, and its license. |
| `AGENTS.md` | Rules for coding agents that work on this repo. |
| `todo.md` | Phase plan and status. |
| `history.md` | Dated log of changes and decisions. |

## License

MIT. See [LICENSE](LICENSE). Logo art credit: [CREDITS.md](CREDITS.md).
