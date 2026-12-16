// Hummingbird lazy TypeScript runtime. Loads esbuild-wasm only when a TypeScript
// project runs, strips types, and executes the result in the preview frame.
(function () {
  'use strict';
  var out = document.getElementById('hb-out');
  var sourceEl = document.getElementById('hb-source');
  if (!out || !sourceEl) return;
  var ESBUILD = 'https://cdn.jsdelivr.net/npm/esbuild-wasm@0.28.2/lib/browser.min.js';
  var WASM = 'https://cdn.jsdelivr.net/npm/esbuild-wasm@0.28.2/esbuild.wasm';
  function fail(error, prefix) {
    out.textContent = (prefix || '') + 'ERROR: ' + (error && (error.message || error) || 'unknown error') + '\n';
    document.body.dataset.hbRuntime = 'error';
  }
  function loadScript() {
    return new Promise(function (resolve, reject) {
      if (window.esbuild) { resolve(); return; }
      var script = document.createElement('script');
      script.src = ESBUILD;
      script.onload = resolve;
      script.onerror = function () { reject(new Error('Could not load esbuild-wasm from jsDelivr.')); };
      document.head.appendChild(script);
    });
  }
  var code = sourceEl.textContent.replace(new RegExp('<\\\\/script', 'gi'), '</script');
  out.textContent = 'LOADING ESBUILD WASM...\n';
  loadScript().then(function () {
    return esbuild.initialize({ wasmURL: WASM, worker: false });
  }).then(function () {
    return esbuild.transform(code, { loader: 'ts', format: 'iife', target: 'es2020' });
  }).then(function (result) {
    var lines = [];
    function record() {
      lines.push(Array.prototype.slice.call(arguments).map(function (item) {
        return typeof item === 'string' ? item : JSON.stringify(item);
      }).join(' '));
    }
    var fakeConsole = { log: record, warn: record, error: record, info: record };
    try {
      new Function('console', result.code)(fakeConsole);
    } catch (error) {
      fail(error, lines.length ? lines.join('\n') + '\n' : '');
      return;
    }
    out.textContent = lines.join('\n') + '\n';
    document.body.dataset.hbRuntime = 'ok';
  }).catch(fail);
})();
