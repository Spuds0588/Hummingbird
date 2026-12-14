#!/usr/bin/env node
/**
 * Hummingbird build.
 * Source: index.html (one file, zero runtime dependencies).
 * Output: dist/ with the app, the bookmarklet, and a small installer page.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'index.html');
const DIST = path.join(ROOT, 'dist');

const html = fs.readFileSync(SRC, 'utf8');

if (!html.includes('id="boot-screen"') || !html.includes('id="hb-boot"')) {
  throw new Error('index.html is missing its boot screen or boot data tag.');
}
if (/localStorage|sessionStorage|indexedDB|document\.cookie/.test(html)) {
  throw new Error('Persistence API found in index.html. Hummingbird is memory-only.');
}

function makeBookmarklet(source) {
  const payload = JSON.stringify(source).replace(/<\/script/gi, '<\\/script');
  const shell =
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>HUMMINGBIRD</title>' +
    '<style>html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}iframe{display:block}</style>' +
    '</head><body></body></html>';
  const code =
    '(function(){try{' +
    'var h=' + payload + ';' +
    'function m(d){' +
    'var f=d.createElement("iframe");' +
    "f.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:2147483647;background:#000';" +
    "f.setAttribute('allow','clipboard-write');" +
    "f.src='data:text/html;charset=utf-8,'+encodeURIComponent(h);" +
    'd.body.appendChild(f);' +
    '}' +
    'var w=null;' +
    'try{w=window.open("about:blank","_blank")}catch(e){}' +
    'if(w){try{' +
    'w.document.open();' +
    'w.document.write(' + JSON.stringify(shell) + ');' +
    'w.document.close();' +
    'm(w.document)' +
    '}catch(e){try{w.close()}catch(x){};w=null}}' +
    'if(!w){' +
    "document.head.innerHTML='';document.body.innerHTML='';" +
    'var s=document.createElement("style");' +
    "s.textContent='html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#000}';" +
    'document.head.appendChild(s);' +
    'm(document)' +
    '}' +
    "}catch(e){alert('HUMMINGBIRD BOOT FAILURE: '+e.message)}})()";
  return 'javascript:' + code;
}

function escapeAttr(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const bookmarklet = makeBookmarklet(html);
const sizeKb = (Buffer.byteLength(html) / 1024).toFixed(1);

const installer = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HUMMINGBIRD // INSTALL</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; padding: 32px 20px;
    background: #050906; color: #8bffb0;
    font: 14px/1.6 "Courier New", Courier, monospace;
  }
  body::after {
    content: ""; position: fixed; inset: 0; pointer-events: none;
    background: repeating-linear-gradient(0deg, rgba(0,0,0,.22) 0 1px, transparent 1px 3px);
  }
  main { max-width: 760px; margin: 0 auto; }
  h1 { margin: 0 0 4px; font-size: 24px; letter-spacing: .25em; color: #c9ffd9; }
  .sub { color: #4c9a68; margin: 0 0 26px; letter-spacing: .08em; }
  pre { color: #33ff77; text-shadow: 0 0 8px rgba(51,255,119,.5); font-size: 12px; line-height: 1.15; overflow-x: auto; }
  .panel { border: 1px solid #1d5c35; background: #071009; padding: 18px; margin: 18px 0; }
  .panel h2 { margin: 0 0 10px; font-size: 13px; letter-spacing: .18em; color: #9dffbe; }
  ol { margin: 0; padding-left: 22px; }
  li { margin: 6px 0; }
  a { color: #ffe081; }
  .btn {
    display: inline-block; margin: 6px 8px 6px 0; padding: 10px 18px;
    border: 1px solid #33ff77; background: #0a1a10; color: #baffd0;
    font: inherit; letter-spacing: .12em; text-decoration: none; cursor: grab;
  }
  .btn:hover { background: #123a22; }
  .btn:active { cursor: grabbing; }
  .copy {
    border: 1px solid #ffe081; background: #1a1607; color: #ffe081;
    font: inherit; padding: 10px 18px; cursor: pointer; letter-spacing: .12em;
  }
  .copy:hover { background: #2a2408; }
  .muted { color: #4c9a68; font-size: 12px; }
  .warn { color: #ffb54d; }
  code { color: #ffe081; }
  textarea { position: fixed; left: -9999px; top: 0; width: 1px; height: 1px; opacity: 0; }
</style>
</head>
<body>
<main>
  <pre aria-hidden="true">  _    _                                  _     _         _
 | |  | |                                | |   (_)       | |
 | |__| |_   _ _ __ ___  _ __ ___  _ __  | |__  _ _ __ __| |
 |  __  | | | | '_ \` _ \| '_ \` _ \| '_ \ | '_ \| | '__/ _\` |
 | |  | | |_| | | | | | | | | | | | | | || |_) | | | | (_| |
 |_|  |_|\__,_|_| |_| |_|_| |_| |_|_| |_||_.__/|_|_|  \__,_|</pre>
  <h1>INSTALL</h1>
  <p class="sub">SERVERLESS · ZERO INFRASTRUCTURE · EPHEMERAL</p>

  <div class="panel">
    <h2>01 // GET THE BOOKMARKLET</h2>
    <p>Drag this button to your bookmarks bar:</p>
    <a class="btn" href="${escapeAttr(bookmarklet)}" title="Drag HUMMINGBIRD to your bookmarks bar">HUMMINGBIRD ▚</a>
    <button class="copy" id="copy" type="button">COPY SCRIPT</button>
    <textarea id="blob" readonly>${escapeAttr(bookmarklet)}</textarea>
    <p class="muted">If dragging is blocked, use COPY SCRIPT, then make a bookmark and paste it as the URL.</p>
  </div>

  <div class="panel">
    <h2>02 // RUN IT</h2>
    <ol>
      <li>Open any page (or a blank tab).</li>
      <li>Click the <strong>HUMMINGBIRD</strong> bookmark.</li>
      <li>A new tab opens with a full-screen sandbox. If the browser blocks the tab, the current page is replaced instead.</li>
      <li>Press ENTER in the sandbox to boot.</li>
      <li>Close the tab. Everything is gone.</li>
    </ol>
    <p class="muted">The bookmarklet runs the IDE in a <code>data:</code> iframe. The host page's CSP does not apply.</p>
  </div>

  <div class="panel">
    <h2>03 // OPTIONAL: DIRECT FILE</h2>
    <p>Download the <a href="./index.html" download="hummingbird.html">single-file IDE</a> (${sizeKb} KiB).
    Open it offline. Same app, no bookmarklet.</p>
  </div>

  <div class="panel">
    <h2>04 // CLOUD MODELS</h2>
    <p>Open <strong>CONFIG</strong> in the IDE. Pick OpenRouter and paste a key, or pick Ollama at
    <code>http://localhost:11434</code>.</p>
    <p class="warn">The key lives in memory only. It dies with the tab. A cloned workspace never includes it.</p>
  </div>

  <p class="muted">MIT licensed. No cookies, no storage, no tracking.</p>
</main>
<script>
  document.getElementById('copy').addEventListener('click', async function () {
    var text = document.getElementById('blob').value;
    try {
      await navigator.clipboard.writeText(text);
      this.textContent = 'COPIED';
    } catch (e) {
      var ta = document.getElementById('blob');
      ta.focus(); ta.select();
      document.execCommand('copy');
      this.textContent = 'COPIED';
    }
    var btn = this;
    setTimeout(function () { btn.textContent = 'COPY SCRIPT'; }, 1400);
  });
</script>
</body>
</html>
`;

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

fs.writeFileSync(path.join(DIST, 'index.html'), html);
fs.writeFileSync(path.join(DIST, 'bookmarklet.txt'), bookmarklet + '\n');
fs.writeFileSync(path.join(DIST, 'install.html'), installer);

console.log('[build] app        dist/index.html      ' + sizeKb + ' KiB');
console.log('[build] bookmarklet dist/bookmarklet.txt ' + (Buffer.byteLength(bookmarklet) / 1024).toFixed(1) + ' KiB');
console.log('[build] installer  dist/install.html');
