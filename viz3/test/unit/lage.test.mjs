// lage (22.12.2026): the turn of the garden to its real place (core/gartenrahmen.js): there and back, headings, boxes, the matrix
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = async (such, host) => {
  globalThis.location = host === undefined ? { search: such } : { search: such, hostname: host };
  globalThis.window = globalThis.window || {};
  const src = readFileSync(new URL('../../src/core/gartenrahmen.js', import.meta.url), 'utf8');
  const three = new URL('../../node_modules/three/build/three.module.js', import.meta.url).href;
  const m = await import('data:text/javascript,' + encodeURIComponent(src.replace("from 'three'", `from '${three}'`) + '\n// ' + such + ' ' + host));
  return { L: m.LAGE, THREE: await import(three) };
};

test('off: everything comes back as it was given', async () => {
  const { L } = await load('');
  assert.equal(L.an, false);
  assert.deepEqual(L.nach(7, -3), [7, -3]);
  assert.deepEqual(L.zurueck(7, -3), [7, -3]);
  assert.equal(L.az(117), 117);
});

test('on: there and back, distances kept, clockwise, the slab where the tin garage stands', async () => {
  const { L, THREE } = await load('?gg&lage=echt');
  for (const [x, y] of [[0, 0], [2, 2], [14, -40], [-9.5, 33]]) {
    const [a, b] = L.zurueck(...L.nach(x, y));
    assert.ok(Math.hypot(a - x, b - y) < 1e-9);
  }
  const [cx, cy] = L.nach(2, 2);
  assert.ok(Math.abs(cx - 1.401) < 1e-9 && Math.abs(cy - 0.262) < 1e-9);
  const p = L.nach(2, 12), d = Math.atan2(p[0] - cx, p[1] - cy) * 180 / Math.PI; // what lay north of the slab: 23.5° east of north
  assert.ok(Math.abs(d - 23.457) < 1e-9 && Math.abs(Math.hypot(p[0] - cx, p[1] - cy) - 10) < 1e-9);
  assert.ok(Math.abs(L.az(0) - 23.457) < 1e-9 && Math.abs(L.az(350) - 13.457) < 1e-9);
  const v = new THREE.Vector3(14, 1.5, 40).applyMatrix4(L.M), q = L.nach(14, -40);
  assert.ok(Math.abs(v.x - q[0]) < 1e-9 && Math.abs(-v.z - q[1]) < 1e-9 && v.y === 1.5);
  const k = L.kasten([0, 4, 0, 4]);
  assert.ok(Math.abs(k.c[0] - 1.401) < 1e-9 && k.hx === 2 && Math.abs(k.az - 113.457) < 1e-9);
});

test('the switch: on for everybody, off on the test server and in Node, ?lage=… says it either way', async () => {
  const an = async (such, host) => (await load(such, host)).L.an;
  for (const host of ['example.org', '']) { // the site; a page opened from a file
    assert.equal(await an('', host), true);
    assert.equal(await an('?modus=garten&luftbild=1', host), true);
    assert.equal(await an('?lage=echt', host), true);
    assert.equal(await an('?lage=alt', host), false);
    assert.equal(await an('?gg&lage=zeichnung', host), false);
  }
  for (const host of ['localhost', '127.0.0.1', undefined]) {
    assert.equal(await an('?gg', host), false);
    assert.equal(await an('?gg&lage=alt', host), false);
    assert.equal(await an('?gg&lage=echt', host), true);
  }
  assert.equal((await load('?lage=alt', 'example.org')).L.normal, true); // what the button of the aerial photo goes back to
  assert.equal((await load('?lage=echt', 'localhost')).L.normal, false);
});

test('the button of the aerial photo: „Alte Lage“ sets lage=alt, „Am echten Platz zeigen“ takes it away (on the test server it sets lage=echt)', async () => {
  const src = readFileSync(new URL('../../src/gg/gg_luftbild.js', import.meta.url), 'utf8').match(/\n {2}function neuLaden\(echt\) \{[\s\S]*?\n {2}\}/)[0];
  const druck = async (such, host) => {
    const { L } = await load(such, host);
    let hin = null;
    const w = { location: { href: `https://${host}/p/index.html${such}#x`, assign: u => (hin = u) } };
    new Function('LAGE', 'window', 'SITEPLAN', src + '; neuLaden(!LAGE.an);')(L, w, {});
    const u = new URL(hin, w.location.href);
    assert.deepEqual([u.pathname, u.hash, u.searchParams.get('modus'), u.searchParams.get('luftbild')], ['/p/index.html', '#x', 'garten', '1']);
    assert.equal((await load(u.search, host)).L.an, !L.an, 'the page it leads to shows the other state');
    return u.searchParams.get('lage');
  };
  assert.equal(await druck('', 'example.org'), 'alt');
  assert.equal(await druck('?lage=echt', 'example.org'), 'alt');
  assert.equal(await druck('?gg&lage=alt', 'example.org'), null);
  assert.equal(await druck('?lage=zeichnung', 'example.org'), null);
  assert.equal(await druck('?lage=echt', 'localhost'), 'alt');
  assert.equal(await druck('?gg', 'localhost'), 'echt');
});
