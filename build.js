#!/usr/bin/env node
/**
 * Hummingbird build.
 * Sources: src/app.txt (the bookmarklet payload, one HTML file) and home.html (the page).
 * Output: index.html (the public page, bookmarklet inlined) and dist/.
 * The app is only ever delivered inside the bookmarklet. No app file is published.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const APP = path.join(ROOT, 'src', 'app.txt');
const HOME = path.join(ROOT, 'home.html');
const OUT = path.join(ROOT, 'index.html');
const DIST = path.join(ROOT, 'dist');

const app = fs.readFileSync(APP, 'utf8');
const appGzip = zlib.gzipSync(Buffer.from(app, 'utf8'), { level: 9 });

const home = fs.readFileSync(HOME, 'utf8');

if (!app.includes('id="boot-screen"') || !app.includes('id="hb-boot"')) {
  throw new Error('src/app.txt is missing its boot screen or boot data tag.');
}
if (/localStorage|sessionStorage|indexedDB|document\.cookie/.test(app)) {
  throw new Error('Persistence API found in src/app.txt. Hummingbird is memory-only.');
}
if (!home.includes('{{BOOKMARKLET}}') || !home.includes('{{SIZE}}')) {
  throw new Error('home.html must keep the {{BOOKMARKLET}} and {{SIZE}} placeholders.');
}
if (home.includes('id="boot-screen"') || home.includes('id="app"')) {
  throw new Error('home.html must not ship the app. The public page only installs it.');
}

function makeBookmarklet(source) {
  // The app is gzipped and then base64 encoded. Base64 keeps the URL free of quotes, backslashes
  // and percent escapes that a browser rewrites on the way through the URL parser. The shell
  // opens the new tab first (still inside the click), then inflates the app with
  // DecompressionStream and mounts it in the data: iframe. Gzip cuts the bookmarklet by about
  // three quarters.
  const b64 = function (text) { return Buffer.from(text, 'utf8').toString('base64'); };
  const packed = appGzip.toString('base64');
  const shell =
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>HUMMINGBIRD</title>' +
    '<style>html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}iframe{display:block}</style>' +
    '</head><body></body></html>';
  const code =
    '(function(){try{' +
    'if(!window.DecompressionStream){alert("HUMMINGBIRD NEEDS A BROWSER WITH DECOMPRESSIONSTREAM");return}' +
    'var td=new TextDecoder();' +
    'function u(x){return td.decode(Uint8Array.from(atob(x),function(c){return c.charCodeAt(0)}))}' +
    'var w=null;' +
    'try{w=window.open("about:blank","_blank")}catch(e){}' +
    'function mount(h){' +
    'function m(d){' +
    'var f=d.createElement("iframe");' +
    "f.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:2147483647;background:#000';" +
    "f.setAttribute('allow','clipboard-write');" +
    "f.src='data:text/html;charset=utf-8,'+encodeURIComponent(h);" +
    'd.body.appendChild(f);' +
    '}' +
    'var sh=u("' + b64(shell) + '");' +
    'if(w){try{w.document.open();w.document.write(sh);w.document.close();m(w.document)}catch(e){try{w.close()}catch(x){};w=null}}' +
    'if(!w){' +
    "document.head.innerHTML='';document.body.innerHTML='';" +
    'var s=document.createElement("style");' +
    "s.textContent='html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#000}';" +
    'document.head.appendChild(s);' +
    'm(document)' +
    '}' +
    '}' +
    'var b=Uint8Array.from(atob("' + packed + '"),function(c){return c.charCodeAt(0)});' +
    'new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text()' +
    '.then(mount).catch(function(e){try{if(w)w.close()}catch(x){};alert("HUMMINGBIRD BOOT FAILURE: "+e.message)});' +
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

const bookmarklet = makeBookmarklet(app);

// A browser percent-decodes a javascript: url before it runs it. The code must survive that trip.
try {
  new Function(decodeURIComponent(encodeURI(bookmarklet.slice('javascript:'.length))));
} catch (error) {
  throw new Error('The bookmarklet does not parse after the URL round trip: ' + error.message);
}
if (bookmarklet.includes('\\')) {
  throw new Error('The bookmarklet holds a backslash. A browser rewrites it in the url and breaks the script.');
}
const sizeKb = (Buffer.byteLength(bookmarklet) / 1024).toFixed(1);
const payloadKb = (Buffer.byteLength(app) / 1024).toFixed(1);
const gzipKb = (appGzip.length / 1024).toFixed(1);

const page = home
  .split('{{BOOKMARKLET}}').join(escapeAttr(bookmarklet))
  .split('{{SIZE}}').join(sizeKb);

if (page.includes('{{BOOKMARKLET}}') || page.includes('{{SIZE}}')) {
  throw new Error('Placeholder left in the public page.');
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

fs.writeFileSync(OUT, page);
fs.writeFileSync(path.join(DIST, 'index.html'), page);
fs.writeFileSync(path.join(DIST, 'bookmarklet.txt'), bookmarklet + '\n');

console.log('[build] payload    src/app.txt           ' + payloadKb + ' KiB raw, ' + gzipKb + ' KiB gzip');
console.log('[build] page       index.html            ' + (Buffer.byteLength(page) / 1024).toFixed(1) + ' KiB');
console.log('[build] bookmarklet dist/bookmarklet.txt ' + sizeKb + ' KiB');
