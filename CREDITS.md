# Credits

## Logo

The hummingbird mark is the **Hummingbird** icon from the Birds Silhouette collection on SVG Repo.

- Icon page: https://www.svgrepo.com/svg/3466/hummingbird
- Collection: https://www.svgrepo.com/collection/birds-silhouette/
- License: SVG Repo License — https://www.svgrepo.com/page/licensing/
- Changes: recoloured to the project green (`#46ff85`) and set on a rounded dark tile.

The SVG Repo License does not require attribution and allows commercial use.
This file gives credit anyway, as a courtesy to the author and the site.

> Vectors and icons by [SVG Repo](https://www.svgrepo.com).

The mark is used in these places, and all of them come from `assets/logo.svg` or the same path data:

- the header of `home.html`
- the favicon data URI in `home.html` and `src/app.txt`
- `assets/social-card.png`

## Lazy WASM toolchains

These libraries are not part of the bookmarklet. Project previews load them from their hosts only
when a project of that language runs.

- **Pyodide 0.29.5** (CPython on WebAssembly), loaded from jsDelivr for Python projects. License: MPL-2.0 (Pyodide), PSF-2.0 (CPython).
- **browsercc 0.1.1** (Clang, LLD and sysroot compiled to WebAssembly), loaded from jsDelivr for C and C++ projects. License: Apache-2.0 with LLVM Exceptions (Clang/LLD); see the package for full notices.
- **@bjorn3/browser_wasi_shim 0.4.2**, loaded from jsDelivr as the WASI shim for C, C++ and Rust. License: MIT or Apache-2.0.
- **esbuild-wasm 0.28.2**, loaded from jsDelivr for TypeScript projects. License: MIT.
- **Weblings rustc WASM and wasm32-wasip1 sysroot** (`weblings.forest-anderson.ca/rustc/`), loaded for Rust projects. Built from the Rust compiler; see AngelOnFira/weblings and AngelOnFira/wasm-rustc for attribution and license terms (MIT).

## Everything else

All other code, copy, and art in this repository is original work, released under the MIT
License in `LICENSE`. That includes the ASCII hummingbird in `src/app.txt`, the terminal theme,
and the page layout.
