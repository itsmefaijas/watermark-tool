/* Tiny uncompressed ZIP writer (store method, UTF-8 names). Browser: window.Zip. Node: require('./zip.js'). MIT, Faijas Thacharakkal. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Zip = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var T = (function () { var t = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xffffffff; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function u16(v) { return [v & 255, (v >> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function concat(parts) { var n = 0; parts.forEach(function (p) { n += p.length; }); var out = new Uint8Array(n), o = 0; parts.forEach(function (p) { out.set(p, o); o += p.length; }); return out; }
  /** files = [{name, data: Uint8Array|string}] -> Uint8Array */
  function zip(files) {
    var enc = new TextEncoder(), locals = [], central = [], off = 0, dosDate = (2026 - 1980) << 9 | 1 << 5 | 1, used = {};
    files.forEach(function (f) {
      var nm = f.name, base = nm, k = 1; while (used[nm]) { var dot = base.lastIndexOf('.'); nm = dot > 0 ? base.slice(0, dot) + '-' + (++k) + base.slice(dot) : base + '-' + (++k); } used[nm] = 1;
      var name = enc.encode(nm), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var lh = new Uint8Array([0x50, 0x4b, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0)));
      locals.push(lh, name, data);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), name);
      off += lh.length + name.length + data.length;
    });
    var cd = concat(central), end = new Uint8Array([0x50, 0x4b, 5, 6].concat(u16(0), u16(0), u16(files.length), u16(files.length), u32(cd.length), u32(off), u16(0)));
    return concat(locals.concat([cd, end]));
  }
  return { zip: zip, crc32: crc32 };
});
