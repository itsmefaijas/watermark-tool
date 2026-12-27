(function () {
  'use strict';
  var M = window.Mark, $ = function (id) { return document.getElementById(id); }, photos = [], cur = 0, logo = null, pos = 'br', KEY = 'watermark-v1';
  var ids = ['type', 'text', 'color', 'size', 'opacity', 'angle', 'margin', 'tile', 'shadow', 'font', 'auto', 'badge', 'badgeColor', 'maxSide'];
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) { ids.forEach(function (k) { if (s[k] != null) { if ($(k).type === 'checkbox') $(k).checked = s[k]; else $(k).value = s[k]; } }); pos = s.pos || pos; } } catch (e) {}
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  M.POS.forEach(function (p) { var b = el('button', null, '•'); b.type = 'button'; b.dataset.p = p; b.setAttribute('aria-label', 'Position ' + p); b.onclick = function () { pos = p; render(); }; $('pos').appendChild(b); });
  function opts(ph) { return { type: $('type').value, text: M.template($('text').value, { name: ph ? ph.name : 'photo', n: ph ? photos.indexOf(ph) + 1 : 1 }), logo: logo, font: $('font').value, autoColor: $('auto').checked, badge: $('badge').checked, badgeColor: $('badgeColor').value, color: $('color').value, opacity: +$('opacity').value, sizePct: +$('size').value, pos: pos, marginPct: +$('margin').value, angle: +$('angle').value, tile: $('tile').checked, shadow: $('shadow').checked }; }
  function paint(canvas, ph, maxSide) {
    var img = ph.img, o = M.outSize(img.naturalWidth || img.width, img.naturalHeight || img.height, maxSide);
    canvas.width = o.w; canvas.height = o.h;
    var ctx = canvas.getContext('2d'); if (ctx) M.draw(ctx, img, opts(ph));
  }
  function render() {
    var st = {}; ids.forEach(function (k) { st[k] = $(k).type === 'checkbox' ? $(k).checked : $(k).value; }); st.pos = pos; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    $('sizeOut').textContent = $('size').value;
    Array.prototype.forEach.call($('pos').children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === pos)); b.disabled = $('tile').checked; });
    if (photos[cur]) paint($('prev'), photos[cur], 1400);
    $('remove').disabled = !photos.length; $('badgeColor').disabled = !$('badge').checked; $('color').disabled = $('auto').checked;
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
  function blobOf(p) { var c = document.createElement('canvas'); paint(c, p, +$('maxSide').value || 0); var t = p.type === 'image/png' ? 'image/png' : 'image/jpeg'; return new Promise(function (res) { c.toBlob(function (b) { res({ blob: b, name: M.fileName(p.name, t === 'image/png' ? 'png' : 'jpg') }); }, t, 0.92); }); }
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
  $('remove').onclick = function () { if (!photos[cur]) return; URL.revokeObjectURL(photos[cur].url); photos.splice(cur, 1); cur = Math.max(0, Math.min(cur, photos.length - 1)); thumbs(); render(); $('status').textContent = photos.length + ' photo(s)'; if (!photos.length) { var c = $('prev').getContext('2d'); if (c) c.clearRect(0, 0, $('prev').width, $('prev').height); } };
  var styles = {}; try { styles = JSON.parse(localStorage.getItem(KEY + '-styles')) || {}; } catch (e) {}
  function styleList() { var s = $('styles'); s.length = 1; Object.keys(styles).forEach(function (k) { var o = el('option', null, k); o.value = k; s.appendChild(o); }); }
  $('saveStyle').onclick = function () {
    var nm = (window.prompt ? window.prompt('Name for this style', 'My shop') : '') || ''; nm = nm.trim(); if (!nm) return;
    var st = {}; ids.forEach(function (k) { st[k] = $(k).type === 'checkbox' ? $(k).checked : $(k).value; }); st.pos = pos; styles[nm] = st;
    try { localStorage.setItem(KEY + '-styles', JSON.stringify(styles)); } catch (e) {} styleList(); $('styles').value = nm;
  };
  $('styles').addEventListener('change', function () { var st = styles[$('styles').value]; if (!st) return; ids.forEach(function (k) { if (st[k] == null) return; if ($(k).type === 'checkbox') $(k).checked = st[k]; else $(k).value = st[k]; }); pos = st.pos || pos; render(); });
  $('delStyle').onclick = function () { var k = $('styles').value; if (!k) return; delete styles[k]; try { localStorage.setItem(KEY + '-styles', JSON.stringify(styles)); } catch (e) {} styleList(); };
  styleList();
  render();
})();
