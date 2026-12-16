#!/usr/bin/env node
/**
 * Hummingbird smoke tests.
 * Fast, dependency-free checks on the app, the public page, and the build output.
 * Functional checks run in the browser (see AGENTS.md checklist).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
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

function hexLum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const parts = [0, 2, 4].map(function (i) {
    let v = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
}

function contrast(css, fgVar, bgVar) {
  const get = function (name) {
    const hit = new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{6})').exec(css);
    return hit ? hit[1] : null;
  };
  const fg = hexLum(get(fgVar) || '');
  const bg = hexLum(get(bgVar) || '');
  if (fg === null || bg === null) return 0;
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
}

console.log('HUMMINGBIRD smoke tests\n');

const app = read('src/app.txt');
const exporters = read('exporters.js');
const probe = read('test/openrouter-probe.mjs');
const home = read('home.html');
const page = read('index.html');

/* ---------- the app file ---------- */
check('app starts as a doctype html file', /^<!DOCTYPE html>/i.test(app));
check('app splash screen exists', app.includes('id="boot-screen"'));
check('app shell exists', app.includes('id="app"'));
check('app boot data tag exists', /<script type="application\/json" id="hb-boot">/.test(app));
const appHead = app.slice(0, app.indexOf('</head>'));
check('app has one inline style block in head', (appHead.match(/<style>/g) || []).length === 1);
check('app has no external stylesheet', !/<link\b[^>]*rel\s*=\s*["']?stylesheet/i.test(appHead));
check('app has an inline app script', app.includes('/* HUMMINGBIRD v1.0 — one file'));
check('web fetch is a toggle in CONFIG', app.includes('id="cfg-web"'));
check('web fetch goes through r.jina.ai', app.includes("https://r.jina.ai/"));
check('web fetch is capped per turn', app.includes('found.length < 2') && app.includes('round < 2'));
check('web fetch only shows in the prompt when on', app.includes('TOOL: WEB FETCH IS ON'));
check('system prompt bans plain code fences', app.includes('Never answer with ```html'));
check('near-miss write fences are folded in', app.includes('normalizeAgentFences'));
check('a fence-only reply says no files changed', app.includes('NO FILES CHANGED'));
check('deleting the last file leaves no orphan editor', app.includes('else openFile(null)'));
check('failed send puts the prompt back', app.includes("byId('chat-input').value = text"));
check('402 error points at a free model', app.includes('such as openrouter/free'));
check('app boots itself without a click', /autoBootTimer = setTimeout\(boot, \d+\)/.test(app));
check('boot is not a gate', app.includes('id="boot-menu" hidden'));
check('boot log stays fast', /lean \? 0 : 45/.test(app));
check('boot log can be skipped', app.includes('PRESS <kbd>ENTER</kbd> TO SKIP'));
check('page tells the reader the app boots itself', /boots itself/.test(page));
check('app has no external script tag', !/<script\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\//i.test(app));
check('app keeps the ASCII logo', app.includes('var LOGO = [') && app.includes('@'));
check('app logo has at least 20 rows', /var LOGO = \[([\s\S]*?)\n  \];/.test(app) && (app.match(/var LOGO = \[([\s\S]*?)\n  \];/)[1].split('\n').length >= 20));

const appAsset = /<(?:script|link|img|iframe|source|video|audio|style)\b[^>]*(?:src|href)\s*=\s*["'](?:https?:)?\/\//i;
check('app loads no external assets', !appAsset.test(app));
check('app has no CSS @import', !/@import\s/i.test(app));
check('app loads no remote CSS url()', !/url\(\s*["']?https?:/i.test(app));
check('app has no browser storage APIs', !/localStorage|sessionStorage|indexedDB|document\.cookie|serviceWorker|caches\.open/i.test(app));
check('app favicon is an inline data uri', /rel="icon" href="data:image\/svg\+xml/.test(app));

/* ---------- the public page does not ship the app ---------- */
// Strip the bookmarklet payload: it holds the whole app on purpose.
const pageShell = page
  .replace(/href="javascript:[^"]*"/g, 'href="#"')
  .replace(/<textarea[^>]*id="bm"[^>]*>[\s\S]*?<\/textarea>/g, '');
check('page has no app splash', !pageShell.includes('id="boot-screen"'));
check('page has no app shell', !pageShell.includes('id="app"'));
check('page has no boot action', !/BOOT SESSION/.test(pageShell));
check('page has no editor or file tree', !pageShell.includes('id="file-tree"') && !pageShell.includes('id="editor"'));
check('page carries the built bookmarklet', page.includes('href="javascript:(function()') && page.includes('data:text/html'));
check('hero has one primary call to action', (page.match(/class="cta"/g) || []).length === 1);
check('hero call to action is try it now', /class="cta" href="#install">TRY IT NOW/.test(page));
check('hero points at the install section', page.includes('id="install"'));
check('secondary action says learn more', page.includes('LEARN MORE'));
check('install section holds the drag link', /<a class="cta drag" id="install-drag" href="javascript:\(function\(\)/.test(page));
check('page ids are unique', new Set((page.match(/\sid="([a-zA-Z0-9_-]+)"/g) || []).map(function (m) { return m.slice(4); })).size === (page.match(/\sid="[a-zA-Z0-9_-]+"/g) || []).length);
check('install section holds copy script', page.includes('id="copy"') && page.includes('COPY SCRIPT'));
const dragLabel = (page.match(/id="install-drag"[^>]*>([^<]*)</) || [])[1] || '';
check('bookmark is named for what it does, not install', /HUMMINGBIRD IDE/.test(dragLabel) && !/^install/i.test(dragLabel.trim()), dragLabel);
check('bookmark name starts with a symbol', /^[^\w\s]+\s/.test(dragLabel.trim()), dragLabel);
check('install steps have two drawings', (page.match(/class="howto-step"/g) || []).length === 2);
check('drawings are labelled svg images', (page.match(/role="img" aria-labelledby="art-(drag|click)-title"/g) || []).length === 2);
check('drawings share one bird path', (page.match(/id="hb-bird"/g) || []).length === 1 && (page.match(/href="#hb-bird"/g) || []).length >= 3);
check('click drawing shows the real app screenshot', /<image [^>]*href="assets\/shots\/workspace\.png"/.test(page));
check('drawings use browser chrome, not the site palette', (page.match(/class="howto-art"/g) || []).length === 2 && (page.match(/#202124/g) || []).length >= 4);
check('page text drops the bare install label', !/>INSTALL [^<]*</.test(page));
check('page has no unresolved placeholders', !page.includes('{{BOOKMARKLET}}') && !page.includes('{{SIZE}}'));

/* ---------- no secrets in the repo ---------- */
const SECRET_PATTERNS = [
  /sk-or-v1-[A-Za-z0-9]{16,}/,
  /\bsk-[A-Za-z0-9_-]{24,}/,
  /\bsk_live_[A-Za-z0-9]{16,}/,
  /\bghp_[A-Za-z0-9]{20,}/,
  /\bAIza[0-9A-Za-z_-]{30,}/
];
function walkRepo(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
    if (entry.name === '.git' || entry.name === 'node_modules') return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkRepo(full, out);
    else out.push(full);
  });
  return out;
}
const offenders = [];
walkRepo(ROOT, []).forEach(function (file) {
  const buf = fs.readFileSync(file);
  if (buf.includes(0)) return;
  const text = buf.toString('utf8');
  if (SECRET_PATTERNS.some(function (rx) { return rx.test(text); })) offenders.push(path.relative(ROOT, file));
});
check('no api keys anywhere in the repo', offenders.length === 0,
  offenders.length ? 'found a key-shaped string in: ' + offenders.join(', ') : 'clean');
check('history.md holds no key', !SECRET_PATTERNS.some(function (rx) { return rx.test(read('history.md')); }));

/* ---------- screenshots ---------- */
const shots = (page.match(/assets\/shots\/[a-z0-9-]+\.png/gi) || []);
check('page shows the agent building a todo app', page.includes('assets/shots/todo-app.png'));
check('page shows at least three screenshots', new Set(shots).size >= 3, Array.from(new Set(shots)).join(', '));
Array.from(new Set(shots)).forEach(function (shot) {
  const file = path.join(ROOT, shot);
  check('screenshot exists: ' + path.basename(shot), fs.existsSync(file) && fs.statSync(file).size > 40 * 1024);
});
Array.from(new Set(shots)).forEach(function (shot) {
  const file = path.join(ROOT, shot);
  check('screenshot is a png: ' + path.basename(shot), fs.existsSync(file) && fs.readFileSync(file).slice(1, 4).toString() === 'PNG');
});

/* ---------- home page metadata (SEO) ---------- */
const title = (page.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
check('title names the product and the category', /hummingbird/i.test(title) && /ide/i.test(title), title);
const desc = (page.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
check('meta description is 80-200 chars', desc.length >= 80 && desc.length <= 200, desc.length + ' chars');
check('canonical url is the pages site', page.includes('<link rel="canonical" href="https://spuds0588.github.io/Hummingbird/">'));
check('robots meta allows indexing', /name="robots" content="index, follow/.test(page));
check('open graph tags present', page.includes('property="og:title"') && page.includes('property="og:url"') && /property="og:image" content="https:\/\//.test(page));
check('twitter card tags present', page.includes('name="twitter:card"') && /name="twitter:image" content="https:\/\//.test(page));

/* ---------- answer engine data (AEO) ---------- */
const ldTag = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
let ld = null;
try { ld = JSON.parse(ldTag[1]); } catch (error) { ld = null; }
check('structured data is valid json', !!ld, ldTag ? 'parse error' : 'tag missing');
const ldNodes = ld ? ld['@graph'] || [] : [];
function ldNode(type) { return ldNodes.filter(function (node) { return node['@type'] === type; })[0]; }
['WebSite', 'Organization', 'SoftwareApplication', 'HowTo', 'FAQPage'].forEach(function (type) {
  check('structured data has ' + type, !!ldNode(type));
});
const faq = ldNode('FAQPage');
check('faq has six questions', !!faq && faq.mainEntity.length === 6);
check('faq says there is no hosted app', !!faq && /hosted version/i.test(faq.mainEntity[0].name));
const howTo = ldNode('HowTo');
check('howto has four steps', !!howTo && howTo.step.length === 4);
const details = (page.match(/<details>/g) || []).length;
check('faq answers are in the static html', details >= 6, details + ' details blocks');
const pageMarkup = page.replace(/<script[\s\S]*?<\/script>/g, '');
check('single h1 on the page', (pageMarkup.match(/<h1\b/g) || []).length === 1);
const h1 = (pageMarkup.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || '';
check('hero tagline names the bookmark', /whole ide in one bookmark/i.test(h1), h1.replace(/\s+/g, ' ').trim());
check('hero tagline promises no trace', /leave no trace/i.test(h1));
const hero = (page.match(/<section class="hero wrap"[\s\S]*?<\/section>/) || [''])[0];
check('hero has no small label tags', !/class="eyebrow"|class="proof"|class="hint"|<figcaption|<kbd|class="num"/.test(hero));
check('hero holds one paragraph only', (hero.match(/<p\b/g) || []).length === 1);
check('hero calls it the world\'s smallest agentic ide', /the world's smallest agentic ide/i.test(hero));
check('page sets a mobile viewport meta', page.includes('<meta name="viewport" content="width=device-width, initial-scale=1">'));
const cssRule = function (name) { return (home.match(new RegExp('\\.' + name + ' \\{([^}]*)\\}')) || [])[1] || ''; };
check('wrap has side padding', /padding:\s*0 22px/.test(cssRule('wrap')) || /padding-left:\s*22px/.test(cssRule('wrap')));
check('top bar and hero keep the wrap side padding', cssRule('bar-in').length > 0 && cssRule('hero').length > 0 && !/\bpadding\s*:/.test(cssRule('bar-in')) && !/\bpadding\s*:/.test(cssRule('hero')));
const siteNode = ldNode('WebSite') || {};
const appNode = ldNode('SoftwareApplication') || {};
check('page descriptions call it a bookmarklet, not an HTML file',
  /bookmarklet/i.test(desc) && !/HTML file/i.test(desc) &&
  /bookmarklet/i.test(siteNode.description || '') && !/HTML file/i.test(siteNode.description || '') &&
  /bookmarklet/i.test(appNode.description || '') && !/HTML file/i.test(appNode.description || ''));
check('page says the whole program is one bookmarklet', /The whole program is one bookmarklet/.test(page) && !/One HTML file/.test(page) && !/single HTML file IDE/i.test(page));

/* ---------- contrast ---------- */
check('page body text is at least 7:1 on the background', contrast(home, 'ink-soft', 'bg') >= 7, contrast(home, 'ink-soft', 'bg').toFixed(2) + ':1');
check('page headings are at least 10:1 on the background', contrast(home, 'ink', 'bg') >= 10, contrast(home, 'ink', 'bg').toFixed(2) + ':1');
check('page small text is at least 4.5:1 on the background', contrast(home, 'ink-dim', 'bg') >= 4.5, contrast(home, 'ink-dim', 'bg').toFixed(2) + ':1');
check('app body text is at least 10:1 on the background', contrast(app, 'fg', 'bg') >= 10, contrast(app, 'fg', 'bg').toFixed(2) + ':1');
check('app dim text is at least 4.5:1 on the background', contrast(app, 'dim', 'bg') >= 4.5, contrast(app, 'dim', 'bg').toFixed(2) + ':1');
check('app dimmest text is at least 3:1 on the background', contrast(app, 'dimmer', 'bg') >= 3, contrast(app, 'dimmer', 'bg').toFixed(2) + ':1');

/* ---------- required engine parts ---------- */
const parts = [
  ['VFS seed', 'function seedVFS'],
  ['folder upload', 'webkitdirectory'],
  ['mention popover', 'function updateMentions'],
  ['mention expansion', 'function expandMentions'],
  ['agent write parser', 'function applyAgentWrites'],
  ['write block scanner', 'function agentWriteBlocks'],
  ['OpenRouter stream', 'function streamOpenRouter'],
  ['Ollama stream', 'function streamOllama'],
  ['bundle engine', 'function bundleProject'],
  ['clone exporter', 'function buildCloneHtml'],
  ['restore path', 'function restoreFromPayload'],
  ['Tab handling', "event.key === 'Tab'"],
  ['save shortcut', "toLowerCase() === 's'"]
];
parts.forEach(function (part) {
  check('app has ' + part[0], app.includes(part[1]));
});
check('sidebar uses breadcrumbs instead of file action buttons', app.includes('id="tree-crumbs"') && app.includes('function renderCrumbs') && app.includes('function openDir') && !/id="btn-(?:new|upload|rename|delete)"/.test(app) && !app.includes('class="tree-tools"'));
check('sidebar has a right-click menu for VFS actions', app.includes('id="ctx-menu"') && app.includes('function showContextMenu') && app.includes("addEventListener('contextmenu'") && app.includes("addItem('RENAME'") && app.includes("addItem('DELETE'") && app.includes("addItem('UPLOAD FOLDER'"));

/* ---------- no key in clone payload ---------- */
const cloneStart = app.indexOf('function buildCloneHtml');
const cloneEnd = app.indexOf('function doClone');
const cloneCode = app.slice(cloneStart, cloneEnd);
check('clone payload has no apiKey field', cloneStart > 0 && !/apiKey/.test(cloneCode));

/* ---------- ids referenced by JS exist ---------- */
const jsMatch = app.match(/<script>\s*(\/\* HUMMINGBIRD[\s\S]*?)<\/script>/);
const appJs = jsMatch ? jsMatch[1] : '';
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
const missing = Array.from(ids).filter(function (id) { return !new RegExp('id="' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"').test(app); });
check('all JS element ids exist', missing.length === 0, missing.join(', '));

/* ---------- build ---------- */
let buildOk = true;
try {
  execFileSync(process.execPath, ['build.js'], { cwd: ROOT, stdio: 'pipe' });
} catch (error) {
  buildOk = false;
  check('build runs', false, (error.stdout || error.stderr || '').toString().trim());
}
/* ---------- providers ---------- */

check('app offers seven providers in one dropdown', ['openrouter', 'ollama', 'browser', 'nano', 'anthropic', 'openai', 'google'].every(function (p) { return new RegExp('<option value="' + p + '"[\\s>]').test(app); }) && app.includes('id="cfg-provider"'));
check('google streams over sse', app.includes(':streamGenerateContent?alt=sse'));
check('the app opens the ollama helper page', app.includes("'ollama.html#t='"));
check('the app listens for helper messages', app.includes("data.token !== ollamaHelper.token"));
const helper = read('ollama.html');
check('the ollama helper page exists', helper.includes('OLLAMA HELPER') && helper.includes('postMessage'));
check('the helper only calls loopback', helper.includes('function endpointOk') && helper.includes('127\\.0\\.0\\.1|localhost'));
check('the helper waits for a click before it works', helper.includes('ALLOW THIS TAB TO USE LOCAL OLLAMA'));
check('the helper takes the endpoint from the app', helper.includes('decodeURIComponent(wanted)'));
check('the app waits for the helper to connect', app.includes('function waitForHelperReady') && app.includes('THE OLLAMA HELPER DID NOT CONNECT'));
check('a second OPEN reuses the live helper window', app.includes('THE OLLAMA HELPER WINDOW IS ALREADY OPEN'));
check('the app sends Chromium 142 and up through the helper', app.includes('function needsOllamaHelper') && app.includes('= 142'));
check('the helper reads the permission state', helper.includes('loopback-network') && helper.includes('permissionState'));
check('the helper closes itself when the app is gone', helper.includes("type: 'ping'") && app.includes("data.type === 'ping'"));
check('the app opens the model helper page', app.includes("'model.html#t='"));
check('the app streams from the browser model helper', app.includes('function streamBrowser') && app.includes("browser: streamBrowser") && app.includes('function sendBrowserChat'));
const modelHelper = read('model.html');
check('the model helper page exists', modelHelper.includes('ON-DEVICE MODEL HELPER') && modelHelper.includes('postMessage'));
check('the model helper loads transformers.js from a cdn', /cdn\.jsdelivr\.net\/npm\/@huggingface\/transformers@4/.test(modelHelper));
check('the model helper loads a hugging face model', modelHelper.includes("pipeline('text-generation'") && modelHelper.includes("device: 'webgpu'") && modelHelper.includes("dtype: 'q4f16'") && modelHelper.includes("device: 'wasm'") && modelHelper.includes("dtype: 'q8'"));
check('the model helper keeps no app storage', !/localStorage|sessionStorage|indexedDB|document\.cookie|caches\.open/.test(modelHelper) && modelHelper.includes('useBrowserCache = false'));
check('the model helper streams and can stop', modelHelper.includes('TextStreamer') && modelHelper.includes("'abort'") && modelHelper.includes("type: 'chunk'") && modelHelper.includes('wasm.proxy = true') && modelHelper.includes('enable_thinking: false'));
check('the model helper is not the app', !modelHelper.includes('id="boot-screen"') && !modelHelper.includes('id="app"'));
check('the bookmarklet holds no model library', !app.includes('@huggingface/transformers') && !app.includes('cdn.jsdelivr.net'));
check('the app names the model helper in config', app.includes('id="cfg-br-model"') && app.includes('id="br-helper"') && app.includes('OPEN MODEL HELPER'));
check('the page names the on-device model option', /on-device/i.test(page) && /Hugging Face model/i.test(page));
check('the app detects Google Chrome before offering Nano', app.includes('function isChromeBrowser()') && app.includes("brand === 'Google Chrome'") && /Edg\|OPR/.test(app) && app.includes("nanoOption.disabled = !isChromeBrowser()"));
check('the app offers Google Nano in the provider list', app.includes('<option value="nano" id="cfg-nano-option">GOOGLE NANO (CHROME)</option>') && app.includes('id="nano-fields"') && app.includes('id="nano-helper"'));
check('the app opens the Google Nano helper page', app.includes("'nano.html#t='") && app.includes('function streamNano') && app.includes('nano: streamNano') && app.includes('function sendNanoChat'));
check('Google Nano needs Chrome for send and config', app.includes("if (config.provider === 'nano') return isChromeBrowser();") && app.includes('GOOGLE NANO NEEDS DESKTOP CHROME'));
const nanoHelper = read('nano.html');
check('the Google Nano helper page exists', nanoHelper.includes('GOOGLE NANO HELPER') && nanoHelper.includes('postMessage') && nanoHelper.includes('LanguageModel'));
check('the Google Nano helper checks the built-in model', nanoHelper.includes('availability') && nanoHelper.includes('promptStreaming') && nanoHelper.includes('expectedInputs') && nanoHelper.includes('expectedOutputs'));
check('the Google Nano helper reports download progress', nanoHelper.includes('downloadprogress') && nanoHelper.includes("type: 'progress'") && nanoHelper.includes('LOAD GEMINI NANO'));
check('the Google Nano helper streams and can stop', nanoHelper.includes("type: 'chunk'") && nanoHelper.includes("'abort'") && nanoHelper.includes("type: 'done'") && nanoHelper.includes("type: 'error'"));
check('the Google Nano helper keeps no app storage and loads no outside script', !/localStorage|sessionStorage|indexedDB|document\.cookie|caches\.open|serviceWorker/.test(nanoHelper) && !/<script[^>]+src=/.test(nanoHelper) && !/cdn\.jsdelivr\.net|huggingface\.co/.test(nanoHelper));
check('the Google Nano helper is not the app', !nanoHelper.includes('id="boot-screen"') && !nanoHelper.includes('id="app"'));
check('the page names the Google Nano option', /Google Nano/i.test(page) && /Gemini Nano/i.test(page));
check('the app picks an installed ollama model', app.includes('function pickOllamaModel') && app.includes('OLLAMA HAS NO MODEL'));
check('a busy model is retried twice', app.includes('RETRY_MAX = 2') && app.includes('function runStream') && app.includes('RETRY '));
check('the wait honours retry-after and cancels on STOP', app.includes('retry-after') && app.includes('function waitFor') && app.includes("signal.addEventListener('abort', onAbort)"));
check('only 429, 5xx and a dead network are retried', app.includes('error.status === 429') && app.includes('error.status === 503') && app.includes('Failed to fetch'));
check('the error keeps the status for the retry', app.includes('function httpError') && app.includes('error.retryAfter = retryAfterOf'));
check('a partial reply is never restarted', app.includes('contentSoFar().trim()'));
check('a provider that throws before returning a promise is still retried', app.includes('return streamFn(messages, onDelta, signal);') && /Promise\.resolve\(\)\.then\(function \(\) \{\s*return streamFn/.test(app));
check('the deploy panel shows checking and rejected in the modal', app.includes("dpSetStatus('CHECKING THE ' + dpLabel() + ' TOKEN...')") && app.includes("dpSetStatus('TOKEN REJECTED')"));
check('the openrouter probe never prints the key', probe.includes('OPENROUTER_API_KEY') && !/console\.log\(key/.test(probe));
check('the ollama model list comes from the machine', app.includes('function fillOllamaModels') && app.includes('<datalist id="ol-models"></datalist>'));
check('Chrome skips the boot probe', app.includes('if (needsOllamaHelper()) return;'));
check('the helper is not the app', !helper.includes('id="boot-screen"') && !helper.includes('id="app"'));
check('google key rides a header, not a url', app.includes("'x-goog-api-key': config.googleKey"));
check('anthropic calls carry the browser header', app.includes("'anthropic-dangerous-direct-browser-access': 'true'"));
check('anthropic stream is parsed', app.includes("content_block_delta"));
check('anthropic merges two turns from the same role', app.includes('turns = merged;'));
check('a write block cut off mid-reply says so', app.includes('REPLY CUT OFF'));
check('openai uses chat completions', app.includes('https://api.openai.com/v1/chat/completions'));
check('an openai refusal names the hidden error', app.includes('OPENAI REFUSED THE CALL'));
check('an empty balance is not called a rate limit', app.includes('NO CREDITS: the account has no balance'));
check('ollama is found on loopback at boot', app.includes("'/api/tags'") && app.includes('http://127.0.0.1:11434'));
check('ollama stream reads a last line with no newline', app.includes('handleLine(buffer)'));
check('a failed stream keeps the text that already arrived', app.includes('[STREAM FAILED]'));
check('the app calls only known hosts', (app.match(/https?:\/\/[a-z0-9.:-]+/gi) || []).every(function (url) {
  // example.com is only a sample inside the system prompt, never a call target.
  return /^https:\/\/(openrouter\.ai|api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis\.com|r\.jina\.ai|example\.com|api\.github\.com|github\.com|raw\.githubusercontent\.com|spuds0588\.github\.io|api\.netlify\.com|api\.vercel\.com|app\.netlify\.com|vercel\.com|unpkg\.com|esm\.sh|ajax\.googleapis\.com)/.test(url) || /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);
}));
check('the deploy panel offers netlify and vercel', app.includes('id="dp-provider"') && app.includes('<option value="vercel">VERCEL</option>'));
check('the top bar keeps three actions and a menu', (app.match(/<div class="top-actions">[\s\S]*?<\/div>/) || [''])[0].split('<button').length - 1 === 4 && app.includes('id="btn-menu"'));
check('the secondary actions live in the menu', /<div class="menu" id="app-menu"[\s\S]{0,2600}id="btn-deploy"[\s\S]{0,400}id="btn-help"/.test(app));
check('the menu closes on escape and on a pick', app.includes('function closeMenu') && app.includes('function toggleMenu') && app.includes("if (event.target.closest('button')) closeMenu();"));
check('zip and mhtml exporters load from the site on demand', !app.includes('function zipStore') && !app.includes('function crc32') && app.includes("LIVE_URL + 'exporters.js'") && app.includes('function loadExporters') && app.includes('function doZip') && app.includes('function doMhtml') && app.includes('id="btn-zip"') && app.includes('id="btn-mhtml"'));
check('exporters module holds zip and mhtml builders', exporters.includes('function zipStore') && exporters.includes('function crc32') && exporters.includes('0x06054b50') && exporters.includes('function buildMhtml') && exporters.includes('multipart/related'));
check('netlify gets a zip upload', app.includes("'Content-Type': 'application/zip'") && app.includes('loadExporters().then(function (E) {'));
check('vercel gets the files inline', app.includes('/v13/deployments') && app.includes('textToB64(String(item.text'));
check('pull reads a netlify file raw', app.includes('application/vnd.bitballoon.v1.raw'));
check('pull reads a vercel file by id', app.includes('/v8/deployments/') && app.includes('b64ToText'));
check('pull reads dotfiles as text', app.includes("name.charAt(0) === '.'") && app.includes('PULL SKIPPED'));
check('a pull never throws away unsaved editor edits', app.includes('var keep = (dirty && activeFile !== null) ? activeFile : null;'));
check('escape closes the deploy panel', app.includes("if (!byId('deploy-modal').hidden) { dpClose(); return; }"));
check('a vercel pull needs a picked project', app.includes("if (!deploy.target) return Promise.reject(new Error('PICK A PROJECT FIRST'));"));
check('picking a target sets the name field', app.includes('field.value = found.name;'));
check('the deploy token stays out of a clone', !/JSON\.stringify\(deploy|deploy\.tokens\s*[,}]/.test(app));
check('the deploy token is memory only', app.includes("tokens: { github: '', netlify: '', vercel: '' }") && !/localStorage|sessionStorage/.test(app));

/* ---------- version check ---------- */

const pkg = JSON.parse(read('package.json'));
const verFile = JSON.parse(read('version.json'));
check('version.json matches package.json', verFile.version === pkg.version, verFile.version + ' vs ' + pkg.version);
check('the app version matches package.json', app.includes("var VERSION = '" + pkg.version + "';"));
check('the app checks the repository', app.includes('raw.githubusercontent.com/Spuds0588/Hummingbird/main/version.json'));
check('the update notice is a footer line', app.includes('id="update-line"') && app.includes('.update-line {'));
check('the update check can be turned off', app.includes('id="cfg-updates"') && app.includes('config.updateCheck'));
check('an update only shows a line, it never installs', !/location\.(reload|replace)/.test(app.split('checkForUpdate')[1] || ''));

/* ---------- glyphs ---------- */

// Windows fonts do not carry every symbol. A missing glyph shows as a box, so the app may only
// use characters that Consolas and the other monospace fallbacks carry.
const unsafeGlyphs = [...new Set(app.split(''))].filter(function (ch) {
  return ch.codePointAt(0) > 126 && !'·—↑█»'.includes(ch);
});
check('app uses only safe glyphs', unsafeGlyphs.length === 0, unsafeGlyphs.join(' '));
check('the brand mark is the inline logo, not a glyph', /class="brand"[^>]*><svg class="mark"[\s\S]{0,200}use href="#hb-bird"/.test(app));
check('the header is the mark alone, with no wordmark', !/<span>HUMMINGBIRD<\/span>/.test(app) && /class="brand" title="HUMMINGBIRD"><svg class="mark"/.test(app));
check('the logo symbol is in the app', app.includes('<symbol id="hb-bird"'));

/* ---------- theme ---------- */

check('config has an accent picker', app.includes('id="cfg-accent" type="color"') && app.includes('id="cfg-accent-hex"'));
check('background is optional', app.includes('id="cfg-bg-on"') && app.includes('id="cfg-bg-row" hidden'));
check('one accent drives the palette', /function themePalette/.test(app) && app.includes('mixHex(bg, accent, 0.3)'));
check('theme keeps text readable', app.includes('contrastRatio') && /contrastRatio\(fg, bg\) < 10/.test(app));
check('warning and error colours stay fixed', app.indexOf('--amber:') !== -1 && !/return \{[^}]*amber/.test(app));
check('theme is memory only', !/localStorage|sessionStorage|indexedDB|document\.cookie/.test(app));

/* ---------- links ---------- */

const readmeText = read('README.md');
const liveUrl = 'https://spuds0588.github.io/Hummingbird/';
check('readme links the live page at the top', readmeText.slice(0, 400).includes(liveUrl));
check('readme links the live page in the build notes', readmeText.includes('<https://spuds0588.github.io/Hummingbird/>'));
check('package.json points at the live page', JSON.parse(read('package.json')).homepage === liveUrl);

/* ---------- preview ---------- */

check('app has a preview pane', app.includes('id="preview-pane"') && app.includes('id="btn-preview"'));
check('preview runs the bundle', /function buildPreview[\s\S]{0,400}bundleProject\(\)/.test(app) && /function previewProject[\s\S]{0,300}buildPreview\(\)/.test(app));
check('preview frame is sandboxed', /id="preview-frame"[^>]*sandbox="[^"]*allow-scripts/.test(app) && !/id="preview-frame"[^>]*allow-same-origin/.test(app));
check('preview can open in a tab', app.includes('URL.createObjectURL(new Blob([bundle.html]'));
const previewTabCode = (app.match(/function previewInTab\(\)[\s\S]*?\n  \}/) || [''])[0];
check('TAB preview opens a usable blob tab and clears opener', previewTabCode.includes("window.open(url, '_blank')") && previewTabCode.includes('tab.opener = null') && !previewTabCode.includes("'noopener'"), previewTabCode.slice(0, 140));
check('TAB preview keeps the noopener fix note', !/window\.open\(url, '_blank', 'noopener'\)/.test(app));

/* ---------- templates and lazy runtimes ---------- */

const templates = JSON.parse(read('templates.json'));
const templateIds = ['vanilla', 'react', 'angularjs', 'bookmarklet', 'python', 'c', 'cpp', 'rust', 'typescript'];
const templateMap = (app.match(/var PROJECT_TEMPLATES = \{[\s\S]*?\n  \};/) || [''])[0];
check('project templates cover all starters', templateIds.every(function (id) { return templateMap.includes(id + ': {'); }) && app.includes('var PROJECT_TEMPLATES') && templateIds.filter(function (id) { return id !== 'vanilla'; }).every(function (id) { return templates[id] && templates[id].files && Object.keys(templates[id].files).length > 0; }));
check('templates load from the site only when picked', app.includes('templates.json') && app.includes('function loadTemplates') && app.includes('function chooseTemplate') && app.includes('function startTemplate') && !app.includes('HUMMINGBIRD REACT TEMPLATE') && !app.includes('HUMMINGBIRD ANGULARJS TEMPLATE') && !app.includes('HUMMINGBIRD BOOKMARKLET OK') && !app.includes('HUMMINGBIRD PYTHON TEMPLATE') && !app.includes('HUMMINGBIRD RUST TEMPLATE'));
check('template starters are in the menu', templateIds.every(function (id) { return app.includes('data-template="' + id + '"'); }) && app.includes("event.target.closest('[data-template]')"));
check('starting a template replaces the VFS and clears chat', /function startTemplate[\s\S]{0,1600}vfs = \{\}/.test(app) && /function startTemplate[\s\S]{0,1800}chat = \[\]/.test(app));
check('react template uses jsx and lazy react runtime', templates.react.files['app.jsx'].includes('useState') && templates.react.files['index.html'].includes('type="text/babel"') && app.includes('function reactRuntimeSnippet') && app.includes('https://esm.sh/react@18.3.1') && app.includes('@babel/standalone@7.26.4'));
check('angularjs template uses ng-app and lazy angularjs runtime', templates.angularjs.files['index.html'].includes('ng-app="hbApp"') && app.includes('function angularjsRuntimeSnippet') && app.includes('angularjs/1.8.3/angular.min.js'));
check('preview and bundle inject runtimes only for the project kind', app.includes('function projectKind') && /if \(kind === 'react'/.test(app) && /if \(kind === 'angularjs'/.test(app) && app.includes('LANGUAGE_RUNTIMES[kind]'));
check('file deploys inject lazy runtimes for react, angularjs and wasm languages', app.includes('function withProjectRuntime') && app.includes('if (!bundled) files = withProjectRuntime(files);') && /function withProjectRuntime[\s\S]{0,1400}reactRuntimeSnippet/.test(app) && /function withProjectRuntime[\s\S]{0,1400}angularjsRuntimeSnippet/.test(app) && /function withProjectRuntime[\s\S]{0,600}languageRuntimeSnippet/.test(app));
check('language templates use lazy runtime scripts and source files', ['python', 'c', 'cpp', 'rust', 'typescript'].every(function (id) {
  const files = templates[id].files;
  const html = files['index.html'];
  return html.includes('https://spuds0588.github.io/Hummingbird/runtimes/') && html.includes('id="hb-source"') && html.includes('id="hb-out"');
}) && templates.python.files['main.py'].includes('print(') && templates.c.files['main.c'].includes('#include <stdio.h>') && templates.cpp.files['main.cpp'].includes('#include <iostream>') && templates.rust.files['main.rs'].includes('fn main()') && templates.typescript.files['main.ts'].includes('const total: number'));
check('language runtimes live outside the bookmarklet', ['python', 'clang', 'esbuild', 'rust'].every(function (name) { return fs.existsSync(path.join(ROOT, 'runtimes', name + '.js')); }) && !app.includes('loadPyodide') && !app.includes('browsercc') && !app.includes('esbuild-wasm') && !app.includes('weblings'));
check('app maps language kinds to lazy runtimes', app.includes('var LANGUAGE_RUNTIMES') && app.includes("python: { file: 'python.js' }") && app.includes("c: { file: 'clang.js', lang: 'c' }") && app.includes("cpp: { file: 'clang.js', lang: 'cpp' }") && app.includes("rust: { file: 'rust.js' }") && app.includes("typescript: { file: 'esbuild.js' }") && app.includes('function languageRuntimeSnippet') && app.includes('function injectBody'));
check('runtimes read the source and report status', ['python', 'clang', 'esbuild', 'rust'].every(function (name) { const rt = read('runtimes/' + name + '.js'); return rt.includes('hb-source') && rt.includes('hb-out') && rt.includes('hbRuntime'); }));
check('language runtimes decode escaped script tags in inlined source', ['python', 'clang', 'esbuild', 'rust'].every(function (name) { const rt = read('runtimes/' + name + '.js'); return rt.includes("new RegExp(") && rt.includes("'</script')") && !rt.includes("'</script>')"); }));
check('clang and rust runtimes treat non-zero exits and traps as errors with output', ['clang', 'rust'].every(function (name) { const rt = read('runtimes/' + name + '.js'); return rt.includes('EXIT CODE ') && rt.includes("dataset.hbRuntime = (runError || exitCode) ? 'error' : 'ok'") && rt.includes('runError = (error && error.message) || String(error)'); }));
check('python and typescript runtimes keep output printed before an error', read('runtimes/python.js').includes("(out.textContent || '') + 'ERROR: '") && read('runtimes/python.js').includes("File \"<exec>\"") && read('runtimes/esbuild.js').includes('fail(error, lines.length ? lines.join') && read('runtimes/esbuild.js').includes("new Function('console', result.code)(fakeConsole)"));
check('mhtml export notes chromium disables scripts', app.includes('Chromium opens it with scripts off') && exporters.includes('disables script'));
check('the base app holds no framework library body', !app.includes('Babel.transform') && !app.includes('transform-react-jsx'));
check('bookmarklet builder wraps, encodes and writes install html', app.includes('function encodeBookmarklet') && app.includes('function buildBookmarkletInstall') && app.includes('function doBookmarklet') && app.includes('id="btn-bookmarklet"') && app.includes('void function () {') && app.includes('bookmarkleter rules') && app.includes("vfs['install.html'] = result.html") && app.includes('draggable="true"'));
check('bookmarklet encoder covers bookmarkleter special characters', app.includes('function encodeBookmarklet') && app.includes("wrapped.replace(/[%<>#@\" &?") && app.includes('encodeURIComponent(ch)'));

/* ---------- github ---------- */

function cloneSrc(source) {
  const at = source.indexOf('function cloneProject');
  return at === -1 ? '' : source.slice(at, at + 2000);
}

check('github is a deploy target', app.includes("github: {") && app.includes('<option value="github">GITHUB</option>') && app.includes('id="dp-provider"'));
check('github connects with a personal access token', app.includes('id="dp-token"') && app.includes("dpJson('/user').then"));
check('the token is checked against the api', app.includes("'Bearer ' + dpToken()"));
check('pull covers all three targets', app.includes('function dpListGithub') && app.includes('function dpReadGithub') && app.includes('function dpListNetlify') && app.includes('function dpReadNetlify') && app.includes('function dpListVercel') && app.includes('function dpReadVercel'));
check('a repo pull reads the tree then each blob', app.includes('/git/trees/') && app.includes('/git/blobs/'));
check('github can push the bundle or every file', app.includes('id="dp-github-mode"') && app.includes('function dpDeployGithubFiles') && app.includes('PUSH AS'));
check('github push and pull take a branch', app.includes('id="dp-branch"') && app.includes('/branches?per_page=100') && app.includes('body.branch = branch') && app.includes("'?ref=' + encodeURIComponent(branch)"));
check('pull shows a preview and waits for confirm', app.includes('id="dp-pull-preview"') && app.includes('id="dp-pull-confirm"') && app.includes('function dpShowPullPreview') && app.includes('function dpPullConfirm') && app.includes('CONFIRM PULL'));
check('pull preview is cancelled by cancel, close and a provider switch', app.includes('function dpPullCancel') && app.includes('if (deploy.pending) { dpHidePreview(); dpBusy(false); }'));
check('the live url is a real link', app.includes('id="dp-live-link"') && app.includes('function dpSetLive') && app.includes('target="_blank" rel="noopener noreferrer"'));
check('a deploy can be deleted after a confirm', app.includes('id="dp-remove"') && app.includes('function dpRemove') && app.includes("dpFetch('/repos/' + target.repo, { method: 'DELETE' })") && app.includes("dpFetch('/v9/projects/' + encodeURIComponent(target.id), { method: 'DELETE' })") && app.includes("okText: 'DELETE ' + dpNoun()"));
check('ignore patterns filter a deploy', app.includes('id="dp-ignore"') && app.includes('function dpGlobRe') && app.includes('function dpIgnored') && app.includes('function dpIgnorePatterns'));
check('the token settings link is offered', app.includes('id="dp-token-settings"') && app.includes('MANAGE OR REVOKE THE '));
check('the app calls github direct, with no relay', !/relay|device_code|GITHUB_RELAY|login\/device/i.test(app));
check('github pushes through the contents api', app.includes("'/repos/' + repo + '/contents/'"));
check('github token stays in memory', !/localStorage|sessionStorage|indexedDB|document\.cookie/.test(app));
check('the build bakes no relay', !/RELAY|worker\/relay\.txt/.test(fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8')));
check('the token has no path into a clone', !/github/i.test(cloneSrc(app)));

if (buildOk) {
  check('build runs', true);
  const dist = path.join(ROOT, 'dist');
  const distPage = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const bookmarklet = fs.readFileSync(path.join(dist, 'bookmarklet.txt'), 'utf8').trim();
  check('index.html is the built page', distPage === page);
  check('dist holds no app copy', !fs.existsSync(path.join(dist, 'app.html')));
check('the app payload is not an html file', fs.existsSync(path.join(ROOT, 'src', 'app.txt')));
check('no app.html exists to open as a page', !fs.existsSync(path.join(ROOT, 'src', 'app.html')));
check('the payload is not linked from the page', !/src\/app\.txt/.test(page));
  check('page config keeps the app source unpublished', /exclude:/.test(read('_config.yml')) && /\n\s*- src\b/.test(read('_config.yml')));
  check('bookmarklet is a javascript: url', bookmarklet.startsWith('javascript:'));
  const payloadMatch = bookmarklet.match(/atob\("([A-Za-z0-9+/=]+)"\),function\(c\)\{return c\.charCodeAt\(0\)\}\);new Response/);
  let inlined = '';
  try { inlined = zlib.gunzipSync(Buffer.from(payloadMatch[1], 'base64')).toString('utf8'); } catch (error) { inlined = ''; }
  check('bookmarklet embeds the app source', inlined === app, inlined.length + ' of ' + app.length + ' bytes');
  check('bookmarklet inflates the app in the browser', bookmarklet.includes('DecompressionStream') && bookmarklet.includes('"gzip"'));
  check('bookmarklet inlines the app', bookmarklet.includes('data:text/html') && bookmarklet.includes('encodeURIComponent(h)'));
  check('bookmarklet opens a new tab', bookmarklet.includes('about:blank') && bookmarklet.includes('window.open'));
  check('bookmarklet keeps an in-page fallback', bookmarklet.includes('document.head.innerHTML='));
  check('bookmarklet is under 80 KiB', Buffer.byteLength(bookmarklet) < 80 * 1024, (Buffer.byteLength(bookmarklet) / 1024).toFixed(1) + ' KiB');
  check('the built page carries the bookmarklet', distPage.includes('href="javascript:(function(){try{if(!window.DecompressionStream)'));
  check('the bookmarklet holds no backslash', !bookmarklet.includes('\\'));
  let runsAfterUrl = false;
  try { new Function(decodeURIComponent(encodeURI(bookmarklet.slice('javascript:'.length)))); runsAfterUrl = true; } catch (error) { runsAfterUrl = false; }
  check('the bookmarklet parses after the url round trip', runsAfterUrl);
  check('the bookmarklet carries no html escapes', !bookmarklet.includes('&quot;') && !bookmarklet.includes('&amp;'));
  check('the built page offers the bookmarklet size', distPage.includes('about ' + (Buffer.byteLength(bookmarklet) / 1024).toFixed(1) + ' KiB'));
}

/* ---------- repo files ---------- */
check('AGENTS.md exists', fs.existsSync(path.join(ROOT, 'AGENTS.md')));
check('todo.md exists', fs.existsSync(path.join(ROOT, 'todo.md')));
check('history.md exists', fs.existsSync(path.join(ROOT, 'history.md')));
const logoMark = read('assets/logo.svg');
check('logo asset is the credited hummingbird mark', /^<svg/.test(logoMark) && logoMark.includes('<path') && logoMark.includes('viewBox="0 0 128 128"'));
check('logo mark has no external reference', !/xlink:href|<image\b|url\(http/.test(logoMark));
check('page favicon inlines the bird mark', /rel="icon" href="data:image\/svg\+xml,%3Csvg[^"]*%3Cpath/.test(page));
check('credits file names the icon, author site and license', read('CREDITS.md').includes('svgrepo.com/svg/3466/hummingbird') && read('CREDITS.md').includes('svgrepo.com/page/licensing'));
check('page footer credits the logo art', /LOGO ART: <a href="https:\/\/www\.svgrepo\.com\/svg\/3466\/hummingbird">/.test(page));
check('social card exists', fs.existsSync(path.join(ROOT, 'assets/social-card.png')) && fs.statSync(path.join(ROOT, 'assets/social-card.png')).size > 20 * 1024);
check('README shows the logo asset', read('README.md').includes('assets/logo.svg'));
const readme = read('README.md');
check('README names the bookmark, not "INSTALL"', readme.includes('HUMMINGBIRD IDE') && !/\*\*INSTALL\*\*/.test(readme));
check('README explains the free-tier model', readme.includes('openrouter/free'));
check('README shows a screenshot', /assets\/shots\/[a-z0-9-]+\.png/.test(readme));

console.log('\n' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
