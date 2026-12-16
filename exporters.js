// Hummingbird lazy exporters: zip and MHTML. Loaded from the site only when an
// export needs it, so none of this code sits in the bookmarklet.
(function () {
  'use strict';

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n += 1) {
      var c = n;
      for (var k = 0; k < 8; k += 1) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i += 1) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  // A stored zip. Netlify unzips it on its side, so deflate is not needed: local
  // headers, then the central directory, then the end record.
  function zipStore(files) {
    var encoder = new TextEncoder();
    var parts = [];
    var central = [];
    var offset = 0;
    files.forEach(function (file) {
      var name = encoder.encode(String(file.path).replace(/^\/+/, ''));
      var data = encoder.encode(String(file.text == null ? '' : file.text));
      var sum = crc32(data);
      var local = new Uint8Array(30 + name.length);
      var lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(12, 0x0021, true);
      lv.setUint32(14, sum, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      local.set(name, 30);
      parts.push(local, data);
      var entry = new Uint8Array(46 + name.length);
      var cv = new DataView(entry.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(14, 0x0021, true);
      cv.setUint32(16, sum, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      entry.set(name, 46);
      central.push(entry);
      offset += local.length + data.length;
    });
    var directorySize = central.reduce(function (total, entry) { return total + entry.length; }, 0);
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, directorySize, true);
    ev.setUint32(16, offset, true);
    var all = parts.concat(central, [end]);
    var out = new Uint8Array(all.reduce(function (total, part) { return total + part.length; }, 0));
    var at = 0;
    all.forEach(function (part) { out.set(part, at); at += part.length; });
    return out;
  }

  function mimeFor(path) {
    var ext = String(path).split('.').pop().toLowerCase();
    if (ext === 'html' || ext === 'htm') return 'text/html; charset=utf-8';
    if (ext === 'css') return 'text/css; charset=utf-8';
    if (ext === 'js' || ext === 'mjs' || ext === 'cjs' || ext === 'jsx' || ext === 'ts' || ext === 'tsx') return 'application/javascript; charset=utf-8';
    if (ext === 'json') return 'application/json; charset=utf-8';
    if (ext === 'svg') return 'image/svg+xml; charset=utf-8';
    if (ext === 'xml') return 'application/xml; charset=utf-8';
    if (ext === 'md' || ext === 'markdown' || ext === 'txt') return 'text/plain; charset=utf-8';
    return 'application/octet-stream';
  }

  function encodeQpLine(text) {
    var bytes = new TextEncoder().encode(text);
    var out = '';
    for (var i = 0; i < bytes.length; i += 1) {
      var b = bytes[i];
      var token;
      if (b === 61 || b < 32 || b > 126 || (i === bytes.length - 1 && (b === 32 || b === 9))) {
        token = '=' + (b < 16 ? '0' : '') + b.toString(16).toUpperCase();
      } else {
        token = String.fromCharCode(b);
      }
      if (out.length + token.length > 75) out += '=\r\n';
      out += token;
    }
    return out;
  }

  function quotedPrintable(text) {
    return String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n').map(encodeQpLine).join('\r\n');
  }

  // MHTML stores the page and its resources in one MIME archive. Chromium opens
  // MHTML as a static snapshot and disables script, so this is a snapshot export.
  function buildMhtml(files) {
    var boundary = '----MultipartBoundary--hummingbird';
    var base = 'https://hummingbird.local/';
    var ordered = files.slice().sort(function (a, b) {
      if (a.path === 'index.html') return -1;
      if (b.path === 'index.html') return 1;
      return String(a.path).localeCompare(String(b.path));
    });
    var parts = ordered.map(function (file) {
      var path = String(file.path).replace(/^\/+/, '');
      var loc = base + path.split('/').map(encodeURIComponent).join('/');
      return '--' + boundary + '\r\n' +
        'Content-Type: ' + mimeFor(path) + '\r\n' +
        'Content-Transfer-Encoding: quoted-printable\r\n' +
        'Content-Location: ' + loc + '\r\n\r\n' +
        quotedPrintable(file.text);
    });
    return 'From: <Saved by Hummingbird>\r\n' +
      'Snapshot-Content-Location: ' + base + 'index.html\r\n' +
      'Subject: Hummingbird project archive\r\n' +
      'MIME-Version: 1.0\r\n' +
      'Content-Type: multipart/related; type="text/html"; boundary="' + boundary + '"\r\n\r\n' +
      parts.join('\r\n') + '\r\n--' + boundary + '--\r\n';
  }

  window.HB_EXPORTERS = {
    crc32: crc32,
    zipStore: zipStore,
    buildMhtml: buildMhtml
  };
})();
