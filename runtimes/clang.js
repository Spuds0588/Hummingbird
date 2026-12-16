// Hummingbird lazy C/C++ runtime. Loads Clang and LLD compiled to WebAssembly
// (browsercc) plus a WASI shim only when a C or C++ project runs.
(function () {
  'use strict';
  var out = document.getElementById('hb-out');
  var sourceEl = document.getElementById('hb-source');
  if (!out || !sourceEl) return;
  var CC_BASE = 'https://cdn.jsdelivr.net/npm/browsercc@0.1.1/dist/';
  var SHIM_URL = 'https://cdn.jsdelivr.net/npm/@bjorn3/browser_wasi_shim@0.4.2/+esm';
  var current = document.currentScript;
  var lang = (current && current.dataset.lang) || 'c';
  if (lang !== 'cpp') lang = 'c';
  function fail(error) {
    out.textContent = 'ERROR: ' + (error && (error.message || error) || 'unknown error') + '\n';
    document.body.dataset.hbRuntime = 'error';
  }
  function stripAnsi(text) { return String(text || '').replace(/\x1b\[[0-9;]*m/g, ''); }
  function getArgs(stderr, key) {
    var lines = stderr.split('\n');
    var line = lines.filter(function (item) { return item.indexOf(key) !== -1; })[0] || '';
    var matches = line.match(/"([^"]*)"/g) || [];
    var args = matches.map(function (item) { return item.slice(1, -1); }).slice(1);
    var at = args.indexOf('-o');
    return { args: args, outputFileName: at === -1 ? '' : args[at + 1] };
  }
  (async function () {
    try {
      var fileName = lang === 'cpp' ? 'main.cpp' : 'main.c';
      var driver = lang === 'cpp' ? 'clang++' : 'clang';
      var flags = lang === 'cpp' ? ['-std=c++20', '-fno-exceptions', '-O0'] : ['-std=c17', '-O0'];
      var source = sourceEl.textContent.replace(new RegExp('<\\\\/script', 'gi'), '</script');
      out.textContent = 'LOADING CLANG WASM...\n';
      var cc = await import(CC_BASE + 'index.min.js');
      var shim = await import(SHIM_URL);

      // Ask the driver for its cc1 and wasm-ld arguments. A fresh Clang runs with
      // the right driver name so .c compiles as C and .cpp compiles as C++.
      var driverErr = '';
      var driverModule = await cc.Clang({ thisProgram: driver, printErr: function (d) { driverErr += d + '\n'; } });
      driverModule.FS.writeFile(fileName, source);
      driverModule.FS.mkdirTree('/lib/wasm32-wasi');
      driverModule.FS.mkdirTree('/include/c++/v1');
      driverModule.FS.writeFile('/lib/wasm32-wasi/crt1-command.o', new Uint8Array(0));
      driverModule.FS.writeFile('/lib/wasm32-wasi/crt1-reactor.o', new Uint8Array(0));
      if (driverModule.callMain([fileName].concat(flags, ['-###'])) !== 0) {
        throw new Error('CLANG DRIVER FAILED\n' + stripAnsi(driverErr).trim());
      }
      var cc1 = getArgs(driverErr, '-cc1');
      var link = getArgs(driverErr, 'wasm-ld');
      if (!cc1.args.length || !link.args.length) throw new Error('CLANG DRIVER RETURNED NO LINK COMMAND');

      out.textContent = 'COMPILING ' + fileName + '...\n';
      var sysroot = await (await fetch(CC_BASE + 'sysroot.tar')).arrayBuffer();
      var compileErr = '';
      var clang = await cc.Clang({ thisProgram: driver, printErr: function (d) { compileErr += d + '\n'; } });
      clang.FS.writeFile(fileName, source);
      cc.setUpSysroot(clang, sysroot, {});
      if (clang.callMain(cc1.args) !== 0) throw new Error('COMPILE FAILED\n' + stripAnsi(compileErr).trim());
      var binary = clang.FS.readFile(cc1.outputFileName, { encoding: 'binary' });

      var linkErr = '';
      var lld = await cc.LLD({ thisProgram: 'wasm-ld', printErr: function (d) { linkErr += d + '\n'; } });
      lld.FS.writeFile(cc1.outputFileName, binary);
      cc.setUpSysroot(lld, sysroot, {});
      if (lld.callMain(link.args) !== 0) throw new Error('LINK FAILED\n' + stripAnsi(linkErr).trim());
      var wasmBytes = lld.FS.readFile(link.outputFileName, { encoding: 'binary' });

      out.textContent = 'RUNNING...\n';
      var text = '';
      var decoder = new TextDecoder();
      var writeOut = function (data) { text += decoder.decode(data, { stream: true }); };
      var fds = [
        new shim.OpenFile(new shim.File(new Uint8Array())),
        new shim.ConsoleStdout(writeOut),
        new shim.ConsoleStdout(writeOut)
      ];
      var wasi = new shim.WASI([], [], fds);
      var wasm = await WebAssembly.compile(wasmBytes);
      var instance = await WebAssembly.instantiate(wasm, { wasi_snapshot_preview1: wasi.wasiImport });
      var exitCode = 0;
      var runError = '';
      try {
        exitCode = wasi.start(instance);
      } catch (error) {
        runError = (error && error.message) || String(error);
      }
      out.textContent = text + (runError ? 'ERROR: ' + runError + '\n' : '');
      if (exitCode) out.textContent += 'EXIT CODE ' + exitCode + '\n';
      document.body.dataset.hbRuntime = (runError || exitCode) ? 'error' : 'ok';
    } catch (error) {
      fail(error);
    }
  })();
})();
