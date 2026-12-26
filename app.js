(function () {
  'use strict';
  var M = window.Mark, $ = function (id) { return document.getElementById(id); }, photos = [], cur = 0, logo = null, pos = 'br', KEY = 'watermark-v1';
  var ids = ['type', 'text', 'color', 'size', 'opacity', 'angle', 'margin', 'tile', 'shadow'];
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) { ids.forEach(function (k) { if (s[k] != null) { if ($(k).type === 'checkbox') $(k).checked = s[k]; else $(k).value = s[k]; } }); pos = s.pos || pos; } } catch (e) {}
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  M.POS.forEach(function (p) { var b = el('button', null, '•'); b.type = 'button'; b.dataset.p = p; b.setAttribute('aria-label', 'Position ' + p); b.onclick = function () { pos = p; render(); }; $('pos').appendChild(b); });
  function opts() { return { type: $('type').value, text: $('text').value, logo: logo, color: $('color').value, opacity: +$('opacity').value, sizePct: +$('size').value, pos: pos, marginPct: +$('margin').value, angle: +$('angle').value, tile: $('tile').checked, shadow: $('shadow').checked }; }
  function paint(canvas, img, maxSide) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, s = maxSide ? Math.min(1, maxSide / Math.max(w, h)) : 1;
    canvas.width = Math.round(w * s); canvas.height = Math.round(h * s);
    var ctx = canvas.getContext('2d'); if (ctx) M.draw(ctx, img, opts());
  }
  function render() {
    var st = {}; ids.forEach(function (k) { st[k] = $(k).type === 'checkbox' ? $(k).checked : $(k).value; }); st.pos = pos; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    $('sizeOut').textContent = $('size').value;
    Array.prototype.forEach.call($('pos').children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === pos)); b.disabled = $('tile').checked; });
    if (photos[cur]) paint($('prev'), photos[cur].img, 1400);
    $('zip').disabled = $('one').disabled = !photos.length;
  }
  function thumbs() {
    var box = $('thumbs'); box.textContent = '';
    photos.forEach(function (p, i) { var b = el('button'), im = el('img'); im.src = p.url; im.alt = p.name; b.type = 'button'; b.setAttribute('aria-current', String(i === cur)); b.onclick = function () { cur = i; thumbs(); render(); }; b.appendChild(im); box.appendChild(b); });
  }
  function add(list) {
    var jobs = Array.prototype.filter.call(list, function (f) { return /^image\//.test(f.type); }).map(function (f) {
      return new Promise(function (res) { var url = URL.createObjectURL(f), img = new Image(); img.onload = function () { res({ name: f.name, url: url, img: img, type: f.type }); }; img.onerror = function () { res(null); }; img.src = url; });
    });
    Promise.all(jobs).then(function (r) { photos = photos.concat(r.filter(Boolean)); thumbs(); render(); $('status').textContent = photos.length + ' photo(s)'; });
  }
  function blobOf(p) { var c = document.createElement('canvas'); paint(c, p.img, 0); var t = p.type === 'image/png' ? 'image/png' : 'image/jpeg'; return new Promise(function (res) { c.toBlob(function (b) { res({ blob: b, name: M.fileName(p.name, t === 'image/png' ? 'png' : 'jpg') }); }, t, 0.92); }); }
  function save(blob, name) { var a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); }
  $('one').onclick = function () { if (photos[cur]) blobOf(photos[cur]).then(function (r) { save(r.blob, r.name); }); };
  $('zip').onclick = function () {
    $('status').textContent = 'Working…';
    photos.reduce(function (p, ph) { return p.then(function (acc) { return blobOf(ph).then(function (r) { return r.blob.arrayBuffer().then(function (a) { acc.push({ name: r.name, data: new Uint8Array(a) }); return acc; }); }); }); }, Promise.resolve([]))
      .then(function (files) { save(new Blob([window.Zip.zip(files)], { type: 'application/zip' }), 'watermarked-photos.zip'); $('status').textContent = files.length + ' photos in watermarked-photos.zip'; });
  };
  $('logo').addEventListener('change', function () { var f = $('logo').files[0]; if (!f) return; var i = new Image(); i.onload = function () { logo = i; $('type').value = 'logo'; render(); }; i.src = URL.createObjectURL(f); });
  $('files').addEventListener('change', function () { add($('files').files); $('files').value = ''; });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); }); $('drop').addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer) add(e.dataTransfer.files); });
  ids.forEach(function (k) { $(k).addEventListener('input', render); $(k).addEventListener('change', render); });
  render();
})();
