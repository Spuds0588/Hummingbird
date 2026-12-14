#!/usr/bin/env node
/**
 * Hummingbird smoke tests.
 * Fast, dependency-free checks on the single app file and the build output.
 * Functional checks run in the browser (see AGENTS.md checklist).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
let failures = 0;
let passes = 0;

function check(name, condition, detail) {
  if (condition) {
    passes++;
    console.log('  ok   ' + name);
  } else {
    failures++;
    console.log('  FAIL ' + name + (detail ? ' -> ' + detail : ''));
  }
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

console.log('HUMMINGBIRD smoke tests\n');

const html = read('index.html');

/* ---------- shape ---------- */
check('starts as a doctype html file', /^<!DOCTYPE html>/i.test(html));
check('splash screen exists', html.includes('id="boot-screen"'));
check('app shell exists', html.includes('id="app"'));
check('boot data tag exists', /<script type="application\/json" id="hb-boot">/.test(html));
const head = html.slice(0, html.indexOf('</head>'));
check('single inline style block in head', (head.match(/<style>/g) || []).length === 1);
check('no external stylesheet in head', !/<link\b[^>]*rel\s*=\s*["']?stylesheet/i.test(head));
check('has an inline app script', html.includes('/* HUMMINGBIRD v1.0 — one file'));
check('no external script tag', !/<script\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\//i.test(html));
check('ASCII logo is embedded', html.includes('var LOGO = [') && html.includes('@'));
check('logo has at least 20 rows', /var LOGO = \[([\s\S]*?)\n  \];/.test(html) && (html.match(/var LOGO = \[([\s\S]*?)\n  \];/)[1].split('\n').length >= 20));

/* ---------- zero external assets ---------- */
const extAsset = /<(?:script|link|img|iframe|source|video|audio|style)\b[^>]*(?:src|href)\s*=\s*["'](?:https?:)?\/\//i;
check('no external tag assets', !extAsset.test(html));
check('no CSS @import', !/@import\s/i.test(html));
check('no CSS remote url()', !/url\(\s*["']?https?:/i.test(html));

/* ---------- no persistence ---------- */
check('no browser storage APIs', !/localStorage|sessionStorage|indexedDB|document\.cookie|serviceWorker|caches\.open/i.test(html));
check('no cookies mention in code paths', !/document\.cookie/i.test(html));

/* ---------- required engine parts ---------- */
const parts = [
  ['VFS seed', 'function seedVFS'],
  ['folder upload', 'webkitdirectory'],
  ['mention popover', 'function updateMentions'],
  ['mention expansion', 'function expandMentions'],
  ['agent write parser', 'function applyAgentWrites'],
  ['OpenRouter stream', 'function streamOpenRouter'],
  ['Ollama stream', 'function streamOllama'],
  ['bundle engine', 'function bundleProject'],
  ['clone exporter', 'function buildCloneHtml'],
  ['restore path', 'function restoreFromPayload'],
  ['Tab handling', "event.key === 'Tab'"],
  ['save shortcut', "toLowerCase() === 's'"]
];
parts.forEach(function (part) {
  check('has ' + part[0], html.includes(part[1]));
});

/* ---------- no key in clone payload ---------- */
const cloneStart = html.indexOf('function buildCloneHtml');
const cloneEnd = html.indexOf('function doClone');
const cloneCode = html.slice(cloneStart, cloneEnd);
check('clone payload has no apiKey field', cloneStart > 0 && !/apiKey/.test(cloneCode));

/* ---------- ids referenced by JS exist ---------- */
const jsMatch = html.match(/<script(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/);
let appJs = '';
if (jsMatch) appJs = jsMatch[1];
try {
  new Function(appJs);
  check('app JavaScript parses', true);
} catch (error) {
  check('app JavaScript parses', false, error.message);
}

const ids = new Set();
const idRegex = /(?:byId|getElementById)\('([^']+)'\)/g;
let match;
while ((match = idRegex.exec(appJs)) !== null) ids.add(match[1]);
const missing = Array.from(ids).filter(function (id) { return !new RegExp('id="' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"').test(html); });
check('all JS element ids exist', missing.length === 0, missing.join(', '));

/* ---------- build ---------- */
let buildOk = true;
try {
  execFileSync(process.execPath, ['build.js'], { cwd: ROOT, stdio: 'pipe' });
} catch (error) {
  buildOk = false;
  check('build runs', false, (error.stdout || error.stderr || '').toString().trim());
}
if (buildOk) {
  check('build runs', true);
  const dist = path.join(ROOT, 'dist');
  const distHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const bookmarklet = fs.readFileSync(path.join(dist, 'bookmarklet.txt'), 'utf8').trim();
  const installer = fs.readFileSync(path.join(dist, 'install.html'), 'utf8');
  check('dist app equals source', distHtml === html);
  check('bookmarklet is a javascript: url', bookmarklet.startsWith('javascript:'));
  check('bookmarklet inlines the app', bookmarklet.includes('data:text/html'));
  check('bookmarklet opens a new tab', bookmarklet.includes('about:blank') && bookmarklet.includes('window.open'));
  check('bookmarklet keeps an in-page fallback', bookmarklet.includes('document.head.innerHTML='));
  check('bookmarklet is under 400 KiB', Buffer.byteLength(bookmarklet) < 400 * 1024);
  check('installer offers a drag link', /<a class="btn" href="javascript:/.test(installer));
  check('installer has copy script', installer.includes('COPY SCRIPT'));
}

/* ---------- repo files ---------- */
check('AGENTS.md exists', fs.existsSync(path.join(ROOT, 'AGENTS.md')));
check('todo.md exists', fs.existsSync(path.join(ROOT, 'todo.md')));
check('history.md exists', fs.existsSync(path.join(ROOT, 'history.md')));
check('worker entry exists', fs.existsSync(path.join(ROOT, 'worker.js')));
check('sites manifest exists', fs.existsSync(path.join(ROOT, 'sites.manifest.json')));

console.log('\n' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
