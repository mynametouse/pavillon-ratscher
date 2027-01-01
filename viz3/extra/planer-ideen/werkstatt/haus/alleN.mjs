// all the outlines that were tried, with their marks: node alleN.mjs part parts out
import fs from 'node:fs';
const [teil, teile, aus] = process.argv.slice(2), R0 = '/home/user/pavillon-ratscher/viz3/';
globalThis.self = globalThis; const W = new Map(); globalThis.postMessage = m => m.nr && W.get(m.nr)?.(m);
globalThis.fetch = async u => new Response(fs.readFileSync(new URL(String(u).split('?')[0])));
const { IDGANZ } = await import(R0 + 'src/grund/ideen/id_ganz.js'); await import(R0 + 'src/grund/lazy/ideen.js');
let V = null; const alt = IDGANZ.finde; IDGANZ.finde = async q => (V = await alt(q));
self.onmessage({ data: { op: 'start', ort: 'file://' + R0 + 'node_modules/onnxruntime-web/dist/', blick: 'file://' + R0 + 'planer/blick/', lager: 'x', still: false } });
let nr = 0; const frag = q => new Promise(g => { const n = ++nr; W.set(n, g); self.onmessage({ data: { ...q, nr: n } }); });
const A = JSON.parse(fs.readFileSync('/tmp/haeuser/roh.json')), E = {}; let i = 0;
for (const n of Object.keys(A)) {
  if (i++ % +teile !== +teil) continue;
  const { b, h, X } = A[n], px = new Uint8Array(fs.readFileSync(`/tmp/haeuser/emb/${n}.rgba`));
  for (const [j, p] of X.entries()) {
    const r = await frag({ op: 'ganz', bild: n, px: px.slice().buffer, b, h, punkt: p });
    E[`${n},${j}`] = V.map(o => ({ wie: o.wie, s: +o.s.toFixed(3), gut: +o.gut.toFixed(3), b: o.b, h: o.h, k: o.k, fest: o.fest, drin: o.drin, p: Buffer.from(Uint8Array.from(o.p, v => (v > 0.5 ? 49 : 48))).toString('latin1') }));
  }
  fs.writeFileSync(aus.replace('.json', `.${teil}.json`), JSON.stringify(E));
}
process.exit(0);
