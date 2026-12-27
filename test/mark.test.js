const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../mark.js');

test('placement on the nine spots', () => {
  assert.deepEqual(M.place(1000, 500, 100, 50, 'tl', 10), { x: 50, y: 50 });
  assert.deepEqual(M.place(1000, 500, 100, 50, 'mc', 10), { x: 450, y: 225 });
  assert.deepEqual(M.place(1000, 500, 100, 50, 'br', 10), { x: 850, y: 400 });
  assert.deepEqual(M.place(1000, 500, 100, 50, 'bogus', 0), { x: 900, y: 450 });
});

test('tiles cover the rotated image', () => {
  const t = M.tiles(1200, 800, 200, 40, 50), diag = Math.hypot(1200, 800) / 2;
  const maxX = Math.max(...t.map(p => p.x)), minY = Math.min(...t.map(p => p.y));
  assert.ok(maxX >= diag && -minY >= diag);
});

test('helpers and draw', () => {
  assert.equal(M.markWidth(2000, 25), 500);
  assert.equal(M.fileName('IMG.JPG'), 'IMG-watermarked.jpg');
  const calls = []; const canvas = { width: 1000, height: 600 };
  const ctx = new Proxy({ canvas, measureText: t => ({ width: t.length * 50 }) }, { get: (o, k) => k in o ? o[k] : (...a) => calls.push([k, ...a]), set: (o, k, v) => { o[k] = v; return true; } });
  const r = M.draw(ctx, {}, { type: 'text', text: '© Shop', sizePct: 30, pos: 'br', opacity: 0.4 });
  assert.ok(Math.abs(r.mw - 300) < 1e-6); assert.ok(calls.some(c => c[0] === 'fillText'));
  calls.length = 0; M.draw(ctx, {}, { type: 'text', text: 'x', tile: true });
  assert.ok(calls.filter(c => c[0] === 'fillText').length > 20);
});

test('text templates', () => {
  const now = new Date(2026, 11, 5);
  assert.equal(M.template('© {year} Sample Garage · {name} #{n}', { name: 'IMG_44.jpg', n: 3, now }), '© 2026 Sample Garage · IMG_44 #3');
  assert.equal(M.template('{date}', { now }), '2026-12-05');
  assert.equal(M.template('plain'), 'plain');
});

test('auto colour, badge, output size', () => {
  const white = new Uint8ClampedArray(64).fill(250), dark = new Uint8ClampedArray(64).fill(20);
  assert.equal(M.autoColor(white), '#111111'); assert.equal(M.autoColor(dark), '#ffffff');
  const b = M.badgeRect(200, 40, 30); assert.deepEqual([b.x, b.w], [-112, 224]); assert.ok(b.h > 40);
  assert.deepEqual(M.outSize(4000, 3000, 2000), { w: 2000, h: 1500 }); assert.deepEqual(M.outSize(800, 600, 2000), { w: 800, h: 600 }); assert.deepEqual(M.outSize(800, 600, 0), { w: 800, h: 600 });
});

test('draw picks colour and font', () => {
  const calls = [], ctx = new Proxy({ canvas: { width: 1000, height: 600 }, measureText: t => ({ width: t.length * 50 }), getImageData: () => ({ data: new Uint8ClampedArray(64).fill(240) }) }, { get: (o, k) => k in o ? o[k] : (...a) => calls.push([k, ...a]), set: (o, k, v) => { o[k] = v; calls.push(['set', k, v]); return true; } });
  const r = M.draw(ctx, {}, { type: 'text', text: 'Shop', sizePct: 20, autoColor: true, font: 'serif', badge: true });
  assert.equal(r.color, '#111111'); assert.ok(calls.some(c => c[0] === 'set' && c[1] === 'font' && /Georgia/.test(c[2])));
  assert.ok(calls.some(c => c[0] === 'fill'));
});
