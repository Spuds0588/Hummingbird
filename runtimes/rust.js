// Hummingbird lazy Rust runtime. Loads the Weblings rustc WASM compiler and its
// wasm32-wasip1 sysroot only when a Rust project runs. The download is about 159 MB
// the first time. Attribution: AngelOnFira/weblings and AngelOnFira/wasm-rustc (MIT).
(function () {
  'use strict';
  var out = document.getElementById('hb-out');
  var sourceEl = document.getElementById('hb-source');
  if (!out || !sourceEl) return;
  var RUSTC_URL = 'https://weblings.forest-anderson.ca/rustc/rustc.wasm';
  var SYSROOT_URL = 'https://weblings.forest-anderson.ca/rustc/sysroot-wasip1.bundle';
  var SHIM_URL = 'https://cdn.jsdelivr.net/npm/@bjorn3/browser_wasi_shim@0.4.2/+esm';
  function fail(error) {
    out.textContent = 'ERROR: ' + (error && (error.message || error) || 'unknown error') + '\n';
    document.body.dataset.hbRuntime = 'error';
  }
  function stripAnsi(text) { return String(text || '').replace(/\x1b\[[0-9;]*m/g, ''); }
  (async function () {
    try {
      var decoder = new TextDecoder();
      var shim = await import(SHIM_URL);
      out.textContent = 'LOADING RUSTC WASM + SYSROOT (159 MB, FIRST RUN)...\n';
      var pair = await Promise.all([
        fetch(RUSTC_URL).then(function (r) { if (!r.ok) throw new Error('rustc.wasm HTTP ' + r.status); return r.arrayBuffer(); }),
        fetch(SYSROOT_URL).then(function (r) { if (!r.ok) throw new Error('sysroot HTTP ' + r.status); return r.arrayBuffer(); })
      ]);
      out.textContent = 'COMPILING RUSTC MODULE...\n';
      var rustcModule = await WebAssembly.compile(pair[0]);
      var bytes = new Uint8Array(pair[1]);
      if (decoder.decode(bytes.subarray(0, 6)) !== 'RIWB1\n') throw new Error('BAD SYSROOT BUNDLE');
      var indexLength = new DataView(bytes.buffer, bytes.byteOffset + 6, 4).getUint32(0, true);
      var index = JSON.parse(decoder.decode(bytes.subarray(10, 10 + indexLength)));
      var base = 10 + indexLength;
      var root = new Map();
      function dirFor(segments) {
        var map = root;
        segments.forEach(function (segment) {
          if (!map.has(segment)) map.set(segment, new Map());
          map = map.get(segment);
        });
        return map;
      }
      index.files.forEach(function (file) {
        if (file.p === 'manifest.json') return;
        var segments = file.p.split('/');
        var name = segments.pop();
        dirFor(segments).set(name, new shim.File(bytes.slice(base + file.o, base + file.o + file.l)));
      });
      function toDirectory(map) {
        return new shim.Directory(Array.from(map.entries()).map(function (entry) {
          return [entry[0], entry[1] instanceof Map ? toDirectory(entry[1]) : entry[1]];
        }));
      }
      var sysroot = new shim.PreopenDirectory('/sysroot', Array.from(root.entries()).map(function (entry) {
        return [entry[0], entry[1] instanceof Map ? toDirectory(entry[1]) : entry[1]];
      }));

      out.textContent = 'COMPILING main.rs...\n';
      var compileLog = '';
      class Cap extends shim.Fd {
        fd_write(data) {
          compileLog += decoder.decode(data, { stream: true });
          return { ret: 0, nwritten: data.byteLength };
        }
      }
      var source = sourceEl.textContent.replace(new RegExp('<\\\\/script', 'gi'), '</script');
      var work = new shim.PreopenDirectory('/work', [
        ['prog.rs', new shim.File(new TextEncoder().encode(source))]
      ]);
      var args = [
        'rustc', '/work/prog.rs', '--sysroot', '/sysroot', '-Zunstable-options',
        '--target', 'wasm32-wasip1', '--edition', '2024', '-O', '-Cpanic=abort',
        '--error-format=json', '--json=diagnostic-rendered-ansi', '-o', '/work/prog.wasm'
      ];
      var fds = [
        new Cap(), new Cap(), new Cap(),
        new shim.PreopenDirectory('/tmp', []), sysroot, work
      ];
      var wasi = new shim.WASI(args, ['CLIF2WASM_OBJECT=1', 'RIWL_TIMINGS=1'], fds, { debug: false });
      var instance = await WebAssembly.instantiate(rustcModule, { wasi_snapshot_preview1: wasi.wasiImport });
      try { wasi.start(instance); } catch (error) {
        if (!compileLog.trim()) compileLog += String(error && error.message || error);
      }
      var output = work.dir.contents.get('prog.wasm');
      if (!output || !output.data || !output.data.length) {
        var diagnostics = compileLog.split('\n').map(function (line) {
          try {
            var item = JSON.parse(line);
            if (item.$message_type === 'diagnostic' && (item.level === 'error' || item.level === 'warning')) {
              return stripAnsi(item.rendered || item.message || '').trim();
            }
          } catch (error) {}
          return '';
        }).filter(Boolean);
        throw new Error('RUST COMPILE FAILED\n' + (diagnostics.join('\n') || stripAnsi(compileLog).trim().slice(0, 3000)));
      }

      out.textContent = 'RUNNING...\n';
      var text = '';
      function writeOut(data) { text += decoder.decode(data, { stream: true }); }
      var runFds = [
        new shim.OpenFile(new shim.File(new Uint8Array())),
        new shim.ConsoleStdout(writeOut),
        new shim.ConsoleStdout(writeOut)
      ];
      var runWasi = new shim.WASI(['prog'], [], runFds);
      var runInstance = await WebAssembly.instantiate(output.data, { wasi_snapshot_preview1: runWasi.wasiImport });
      var exitCode = 0;
      var runError = '';
      try {
        exitCode = runWasi.start(runInstance.instance || runInstance);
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
