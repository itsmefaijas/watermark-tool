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
      var size = 100; font = function (s) { return '700 ' + s + 'px ' + (o.font || 'system-ui, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", "Noto Sans Malayalam", sans-serif'); };
      ctx.font = font(size); var tw = ctx.measureText(o.text || '').width || 1; size = size * markWidth(iw, o.sizePct) / tw; ctx.font = font(size);
      mw = ctx.measureText(o.text || '').width; mh = size;
    }
    function one(x, y) { // x,y = top-left
      ctx.save(); ctx.translate(x + mw / 2, y + mh / 2); ctx.rotate((o.angle || 0) * Math.PI / 180);
      if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = Math.max(2, mh * 0.08); }
      if (o.type === 'logo' && o.logo) ctx.drawImage(o.logo, -mw / 2, -mh / 2, mw, mh);
      else { ctx.fillStyle = o.color || '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.text || '', 0, 0); }
      ctx.restore();
    }
    if (o.tile) tiles(iw, ih, mw, mh, o.gapPct).forEach(function (t) { one(iw / 2 + t.x - mw / 2, ih / 2 + t.y - mh / 2); });
    else { var p = place(iw, ih, mw, mh, o.pos || 'br', o.marginPct == null ? 3 : o.marginPct); one(p.x, p.y); }
    ctx.restore();
    return { mw: mw, mh: mh };
  }
  return { POS: POS, place: place, tiles: tiles, markWidth: markWidth, fileName: fileName, draw: draw };
});
