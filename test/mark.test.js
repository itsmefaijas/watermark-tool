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
