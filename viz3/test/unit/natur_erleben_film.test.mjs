// natur-erleben „Als Film sichern“: the MP4 file the walk is written into (gg/gg_film_rein.js), read back box by box – the index in front, every picture where the
// index says it is, the times adding up. (Checked once with real H.264 pictures against ffprobe and ffmpeg, 23.12.2026.)
// Run: node --test viz3/test/unit/natur_erleben_film.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGFILMREIN as F } from '../../src/gg/gg_film_rein.js';
const ORDNER = new Set(['moov', 'trak', 'mdia', 'minf', 'dinf', 'stbl']);
function lies(b, von = 0, bis = b.length) {
  const L = [],
    d = new DataView(b.buffer, b.byteOffset);
  for (let p = von; p < bis;) {
    const n = d.getUint32(p),
      name = String.fromCharCode(...b.subarray(p + 4, p + 8));
    assert.ok(n >= 8 && p + n <= bis, `${name}: ${n} at ${p}`);
    L.push({ name, von: p + 8, bis: p + n, in: ORDNER.has(name) ? lies(b, p + 8, p + n) : null });
    p += n;
  }
  return L;
}
const finde = (L, ...weg) => weg.reduce((o, n) => (Array.isArray(o) ? o : o.in).find(q => q.name === n), L);
function pruefe(n, art) {
  const bilder = Array.from({ length: n }, (_, i) => ({
      daten: Uint8Array.from({ length: 40 + ((i * 37) % 90) }, () => i % 251),
      ganz: i % 60 === 0,
      ms: i % 9 === 4 ? 50 : 1000 / 30,
    })),
    T = F.mp4({
      w: 1280,
      h: 632,
      art,
      conf: art === 'avc1' ? Uint8Array.from([1, 100, 0, 31, 255]) : [0, 40, 8],
      bilder,
    }),
    b = new Uint8Array(T.reduce((s, t) => s + t.length, 0));
  let o = 0;
  for (const t of T) {
    b.set(t, o);
    o += t.length;
  }
  const L = lies(b),
    d = new DataView(b.buffer);
  assert.deepEqual(
    L.map(q => q.name),
    ['ftyp', 'moov', 'mdat'],
    'the index stands in front'
  );
  const S = finde(L, 'moov', 'trak', 'mdia', 'minf', 'stbl'),
    tab = name => finde(S, name);
  // every picture lies where the index says it lies
  const wo = tab('stco'),
    gr = tab('stsz'),
    st = tab('stsc'),
    stuecke = d.getUint32(wo.von + 4),
    ab = i => d.getUint32(wo.von + 8 + i * 4);
  assert.equal(d.getUint32(gr.von + 8), n);
  const je = [];
  for (let i = 0; i < d.getUint32(st.von + 4); i++)
    je.push([d.getUint32(st.von + 8 + i * 12), d.getUint32(st.von + 12 + i * 12)]);
  let k = 0;
  for (let c = 0; c < stuecke; c++) {
    let p = ab(c);
    const m = je.filter(q => q[0] <= c + 1).pop()[1];
    for (let i = 0; i < m; i++, k++) {
      const l = d.getUint32(gr.von + 12 + k * 4);
      assert.equal(l, bilder[k].daten.length);
      assert.equal(b[p], k % 251, `picture ${k}`);
      assert.equal(b[p + l - 1], k % 251, `picture ${k}, its end`);
      p += l;
    }
  }
  assert.equal(k, n, 'all of them');
  // the times add up, the key pictures are named
  const z = tab('stts');
  let m = 0,
    dauer = 0;
  for (let i = 0; i < d.getUint32(z.von + 4); i++) {
    m += d.getUint32(z.von + 8 + i * 8);
    dauer += d.getUint32(z.von + 8 + i * 8) * d.getUint32(z.von + 12 + i * 8);
  }
  assert.equal(m, n);
  assert.ok(Math.abs(dauer / 90000 - bilder.reduce((s, q) => s + q.ms, 0) / 1000) < 0.05);
  assert.equal(d.getUint32(tab('stss').von + 4), bilder.filter(q => q.ganz).length);
  assert.equal(String.fromCharCode(...b.subarray(tab('stsd').von + 12, tab('stsd').von + 16)), art);
}
test('an MP4 file whose index is right: H.264 and VP9, one picture, a full chunk, many', () => {
  for (const art of ['avc1', 'vp09']) for (const n of [1, 24, 25, 26, 50, 431]) pruefe(n, art);
});
test('the level asked for holds the picture', () => {
  assert.equal(F.stufe(1280, 632, 30)[0], 'avc1.64001f');
  assert.equal(F.stufe(1920, 948, 30)[0], 'avc1.640028');
  assert.deepEqual(F.stufe(9000, 9000, 30), []);
});
// V48: with sound (AAC): both tracks where their index says, sound and picture of the same time beside each other
test('with sound: every frame lies where the index says, never far from its pictures', () => {
  for (const [n, m] of [
    [1, 3],
    [25, 39],
    [431, 674],
    [431, 200],
  ]) {
    const bilder = Array.from({ length: n }, (_, i) => ({
        daten: new Uint8Array(50 + (i % 40)).fill(i % 200),
        ganz: i % 60 === 0,
        ms: 1000 / 30,
      })),
      stuecke = Array.from({ length: m }, (_, i) => new Uint8Array(20 + (i % 30)).fill(200 + (i % 50))),
      conf = Uint8Array.from([0x11, 0x90]),
      T = F.mp4({
        w: 1280,
        h: 678,
        art: 'avc1',
        conf: Uint8Array.from([1, 100, 0, 31, 255]),
        bilder,
        ton: { conf, rate: 48000, kanaele: 2, stuecke, bps: 128000 },
      }),
      b = new Uint8Array(T.reduce((s, t) => s + t.length, 0));
    let o = 0;
    for (const t of T) {
      b.set(t, o);
      o += t.length;
    }
    const L = lies(b),
      d = new DataView(b.buffer),
      spuren = finde(L, 'moov').in.filter(q => q.name === 'trak');
    assert.equal(spuren.length, 2);
    const orte = spuren.map((s, nr) => {
      const S = finde(s.in, 'mdia', 'minf', 'stbl'),
        tab = name => S.in.find(q => q.name === name),
        [wo, gr, st] = ['stco', 'stsz', 'stsc'].map(tab),
        je = Array.from({ length: d.getUint32(st.von + 4) }, (_, i) => [
          d.getUint32(st.von + 8 + i * 12),
          d.getUint32(st.von + 12 + i * 12),
        ]),
        D = nr ? stuecke : bilder.map(q => q.daten),
        ort = [];
      let k = 0;
      for (let c = 0; c < d.getUint32(wo.von + 4); c++) {
        let p = d.getUint32(wo.von + 8 + c * 4);
        for (let i = 0; i < je.filter(q => q[0] <= c + 1).pop()[1]; i++, k++) {
          assert.equal(d.getUint32(gr.von + 12 + k * 4), D[k].length);
          assert.deepEqual([b[p], b[p + D[k].length - 1]], [D[k][0], D[k][0]], `track ${nr}, piece ${k}`);
          ort.push(p);
          p += D[k].length;
        }
      }
      assert.equal(k, D.length);
      return ort;
    });
    // no more than two chunks of pictures between a sound and the picture of its moment
    orte[1].forEach((p, i) => {
      const bild = Math.min(n - 1, Math.floor(((i * 1024) / 48000) * 30));
      if ((i * 1024) / 48000 < n / 30) assert.ok(Math.abs(p - orte[0][bild]) < 25 * 90 * 2 + 40 * 50 * 2);
    });
    const e = finde(spuren[1].in, 'mdia', 'minf', 'stbl', 'stsd');
    assert.equal(String.fromCharCode(...b.subarray(e.von + 12, e.von + 16)), 'mp4a');
    const roh = Buffer.from(b.subarray(e.von, e.bis));
    assert.ok(roh.indexOf(Buffer.from([5, 2, 0x11, 0x90])) > 0, 'the encoder’s word about its sound is in it');
  }
});
