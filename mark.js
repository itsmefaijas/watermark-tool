/* Watermark placement maths + drawing. Browser: window.Mark. Node: require('./mark.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Mark = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var POS = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];
  /** top-left corner for a mark of mw×mh on an iw×ih image; margin as % of the shorter side */
  function place(iw, ih, mw, mh, pos, marginPct) {
    var m = Math.min(iw, ih) * (marginPct || 0) / 100, col = POS.indexOf(pos) % 3, row = Math.floor(POS.indexOf(pos < 0 ? 'br' : pos) / 3);
    if (POS.indexOf(pos) < 0) { col = 2; row = 2; }
    var x = col === 0 ? m : col === 1 ? (iw - mw) / 2 : iw - mw - m, y = row === 0 ? m : row === 1 ? (ih - mh) / 2 : ih - mh - m;
    return { x: x, y: y };
  }
  /** centres for a tiled pattern covering the image even when rotated */
  function tiles(iw, ih, mw, mh, gapPct) {
    var gx = mw * (1 + (gapPct || 50) / 100), gy = mh * (2 + (gapPct || 50) / 50), diag = Math.sqrt(iw * iw + ih * ih), out = [];
    var cols = Math.ceil(diag / gx) + 1, rows = Math.ceil(diag / gy) + 1;
    for (var r = -rows; r <= rows; r++) for (var c = -cols; c <= cols; c++) out.push({ x: c * gx + (r % 2 ? gx / 2 : 0), y: r * gy });
    return out; // relative to the image centre
  }
  /** mark width in px from a % of the image width */
  function markWidth(iw, pct) { return Math.max(8, iw * (pct || 20) / 100); }
  function fileName(name, ext) { return String(name || 'photo').replace(/\.[^.]+$/, '') + '-watermarked.' + (ext || 'jpg'); }
  /** draw on ctx (canvas already sized to image). o: {type:'text'|'logo', text, logo, color, opacity, sizePct, pos, marginPct, angle, tile, gapPct, shadow, font} */
  function draw(ctx, img, o) {
    var iw = ctx.canvas.width, ih = ctx.canvas.height, mw, mh, font;
    ctx.drawImage(img, 0, 0, iw, ih);
    ctx.save(); ctx.globalAlpha = o.opacity == null ? 0.5 : o.opacity;
    if (o.type === 'logo' && o.logo) { mw = markWidth(iw, o.sizePct); mh = mw * (o.logo.height / o.logo.width || 1); }
    else {
      var size = 100, fam = FONTS[o.font] || o.font || FONTS.sans; font = function (s) { return (o.weight || 700) + ' ' + s + 'px ' + fam; };
      ctx.font = font(size); var tw = ctx.measureText(o.text || '').width || 1; size = size * markWidth(iw, o.sizePct) / tw; ctx.font = font(size);
      mw = ctx.measureText(o.text || '').width; mh = size;
    }
    var color = o.color || '#ffffff';
    if (o.autoColor && !o.tile && ctx.getImageData) { try { var pp = place(iw, ih, mw, mh, o.pos || 'br', o.marginPct == null ? 3 : o.marginPct); color = autoColor(ctx.getImageData(Math.max(0, pp.x), Math.max(0, pp.y), Math.max(1, Math.round(mw)), Math.max(1, Math.round(mh))).data); } catch (e) {} }
    function one(x, y) { // x,y = top-left
      ctx.save(); ctx.translate(x + mw / 2, y + mh / 2); ctx.rotate((o.angle || 0) * Math.PI / 180);
      if (o.badge) { var b = badgeRect(mw, mh, 30), a = ctx.globalAlpha; ctx.globalAlpha = a * 0.75; ctx.fillStyle = o.badgeColor || '#000000'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, b.r); else ctx.rect(b.x, b.y, b.w, b.h); ctx.fill(); ctx.globalAlpha = a; }
      if (o.shadow && !o.badge) { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = Math.max(2, mh * 0.08); }
      if (o.type === 'logo' && o.logo) ctx.drawImage(o.logo, -mw / 2, -mh / 2, mw, mh);
      else { ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.text || '', 0, 0); }
      ctx.restore();
    }
    if (o.tile) tiles(iw, ih, mw, mh, o.gapPct).forEach(function (t) { one(iw / 2 + t.x - mw / 2, ih / 2 + t.y - mh / 2); });
    else { var p = place(iw, ih, mw, mh, o.pos || 'br', o.marginPct == null ? 3 : o.marginPct); one(p.x, p.y); }
    ctx.restore();
    return { mw: mw, mh: mh, color: color };
  }

  /** Fill {name} {n} {date} {year} in the watermark text. */
  function template(text, v) {
    v = v || {}; var d = v.now || new Date(), pad = function (x) { return (x < 10 ? '0' : '') + x; };
    return String(text || '').replace(/\{(name|n|date|year)\}/g, function (m, k) {
      if (k === 'name') return String(v.name || 'photo').replace(/\.[^.]+$/, '');
      if (k === 'n') return String(v.n || 1);
      if (k === 'year') return String(d.getFullYear());
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    });
  }
  /** Average brightness 0–255 of RGBA pixels; picks a mark colour that stands out. */
  function luma(data) { var s = 0, n = 0; for (var i = 0; i < data.length; i += 16) { s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; n++; } return n ? s / n : 128; }
  function autoColor(data) { return luma(data) > 140 ? '#111111' : '#ffffff'; }
  /** Rounded box behind the mark, padding as % of its height. */
  function badgeRect(mw, mh, padPct) { var p = mh * (padPct == null ? 30 : padPct) / 100; return { x: -mw / 2 - p, y: -mh / 2 - p * 0.6, w: mw + 2 * p, h: mh + 1.2 * p, r: Math.min(mh, p * 2) / 2 }; }
  /** Output size that fits inside maxSide (0 = keep). */
  function outSize(w, h, maxSide) { var s = maxSide ? Math.min(1, maxSide / Math.max(w, h)) : 1; return { w: Math.round(w * s), h: Math.round(h * s) }; }
  var FONTS = {
    sans: 'system-ui, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", "Noto Sans Malayalam", sans-serif',
    serif: 'Georgia, "Times New Roman", "Noto Serif", "Noto Naskh Arabic", serif',
    mono: 'ui-monospace, Menlo, Consolas, monospace',
    script: '"Segoe Script", "Brush Script MT", "Snell Roundhand", cursive'
  };

  return { template: template, luma: luma, autoColor: autoColor, badgeRect: badgeRect, outSize: outSize, FONTS: FONTS, POS: POS, place: place, tiles: tiles, markWidth: markWidth, fileName: fileName, draw: draw };
});
