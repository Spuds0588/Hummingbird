// Hummingbird lazy Python runtime. Loads Pyodide (CPython on WebAssembly) only
// when a Python project runs. Nothing here is in the bookmarklet.
(function () {
  'use strict';
  var out = document.getElementById('hb-out');
  var source = document.getElementById('hb-source');
  if (!out || !source) return;
  var code = source.textContent.replace(new RegExp('<\\\\/script', 'gi'), '</script');
  function fail(error) {
    var message = String(error && (error.message || error) || 'unknown error');
    var at = message.indexOf('File "<exec>"');
    if (at !== -1) {
      var lineStart = message.lastIndexOf('\n', at);
      message = 'Traceback (most recent call last):\n' + message.slice(lineStart + 1);
    }
    out.textContent = (out.textContent || '') + 'ERROR: ' + message + '\n';
    document.body.dataset.hbRuntime = 'error';
  }
  out.textContent = 'LOADING PYODIDE...\n';
  var script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js';
  script.onload = function () {
    if (typeof loadPyodide !== 'function') { fail('Pyodide did not load.'); return; }
    loadPyodide().then(function (py) {
      out.textContent = '';
      py.setStdout({ batched: function (line) { out.textContent += line + '\n'; } });
      py.setStderr({ batched: function (line) { out.textContent += line + '\n'; } });
      return py.runPythonAsync(code);
    }).then(function () {
      document.body.dataset.hbRuntime = 'ok';
    }).catch(fail);
  };
  script.onerror = function () { fail('Could not load Pyodide from jsDelivr.'); };
  document.head.appendChild(script);
})();
