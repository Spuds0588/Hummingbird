# Hummingbird

Hummingbird is a 100% serverless, zero-infrastructure, ephemeral browser-based IDE and AI agent harness. It operates via a single browser bookmarklet that spawns a completely isolated, volatile environment.

One HTML file. No server. No install. No data left behind.

## Live

- **App:** https://hummingbird-5hbscb.freebuff.site
- **Installer:** https://hummingbird-5hbscb.freebuff.site/install.html
- **Preview:** https://hummingbird-5hbscb-preview.freebuff.site
- **Bookmarklet text:** https://hummingbird-5hbscb.freebuff.site/bookmarklet.txt

The deployed app is the same `index.html` you get from `npm run build`.

```
                    ___
                   /   \
                  |  o  |
                   \___/
                    |=|          ~<{
```

## What v1 does

- **Volatile VFS.** Create, rename, and delete files in a flat in-memory tree. Import a folder (file picker or drag and drop). Anything binary or over 512 KB is skipped.
- **Text editor.** `<textarea>` with a synced line-number gutter, Tab = 4 spaces, Shift+Tab dedent, Ctrl+S save, and unsaved/synced flags.
- **Two inference engines.** OpenRouter with your own key, or a local Ollama at `http://localhost:11434`. Responses stream token by token.
- **`@` file context.** Type `@` in the prompt, pick a file, and its contents are attached to that request.
- **Autonomous file writes.** The agent answers with fenced `write:path` blocks. Hummingbird parses them and updates the VFS for you.
- **Single-file export.** `BUNDLE` reads `index.html` from the VFS and inlines relative stylesheets and scripts into one downloadable HTML file.
- **Self-cloning workspace.** `CLONE` downloads a copy of the whole IDE with your files and chat embedded. Open it later to resume where you stopped. The API key is never included.

Everything is memory only: no cookies, no browser storage, no database, no analytics, no external runtime assets. Close the tab and the workspace is gone.

Hosted note: the Freebuff Sites / Cloudflare layer injects its own analytics beacon into served pages. That code is not part of `index.html`. A downloaded clone removes non-app scripts, so it does not make that call. Self-host the single file if you want a page with no third-party script at all.

## Quick start

### Build the bookmarklet

```bash
npm run build
```

This creates:

- `dist/index.html` — the IDE as one offline file.
- `dist/bookmarklet.txt` — the bookmarklet URL.
- `dist/install.html` — a drag-and-drop installer page.

Serve the folder and open `install.html`:

```bash
python3 -m http.server 3000 --directory dist
# open http://localhost:3000/install.html
```

Drag **HUMMINGBIRD** to your bookmarks bar. Go to any page and click it. Or open `dist/index.html` directly.

### Connect a model

Open `CONFIG` in the IDE.

- **OpenRouter** — paste a key. It stays in JavaScript memory. Requests go to `openrouter.ai`.
- **Ollama** — start the daemon with wildcard origins so the browser can call it:

  ```bash
  OLLAMA_ORIGINS="*" ollama serve
  ```

  Then use `http://localhost:11434` and a model you have pulled (for example `llama3.2`).

No key or endpoint is written to disk, except as part of a conversation if you type it there. Do not share a clone that contains secrets in the chat.

## Agent format

The system prompt asks the model to change files with fenced blocks:

````text
```write:src/app.js
console.log('hello');
```
````

Paths are relative. The app validates them and writes directly into the VFS.

## Build and test

```bash
npm run build   # dist/ output
npm test        # static checks on rules, ids, build and bookmarklet
```

The app has zero dependencies. Node is used only for the build and tests.

## Bookmarklet notes

The launcher opens a new tab (or replaces the current page if the popup is blocked by the browser). Browsers block a top-level `data:` tab, so the tab is a blank `about:blank` shell that holds the app in a full-screen `data:text/html` iframe. The iframe has a `null` origin, so the host page's CSP does not restrict the app. If a site blocks `data:` frames, use `dist/index.html` or host the app yourself.

## Limits

- Memory only. Export a clone before you close the tab.
- No binary files, shell, packages, or server processes.
- The bundler inlines relative `<link rel="stylesheet">` and `<script src>` tags. It does not resolve ES module imports, images, or fonts.
- A very large workspace or chat will make the clone file large.
- Ollama needs `OLLAMA_ORIGINS="*"` and a running daemon.

## Layout

| Path | Purpose |
| --- | --- |
| `index.html` | The entire IDE. |
| `build.js` | Builds `dist/` and the bookmarklet. |
| `test/smoke.js` | Static checks. |
| `worker.js` | Static asset Worker for Sites. |
| `sites.manifest.json` | Deploy manifest. |
| `AGENTS.md` | Rules for coding agents. |
| `todo.md` | Phase plan and status. |
| `history.md` | Dated log. |

## License

MIT. See [LICENSE](LICENSE).
