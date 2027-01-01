// the program beside the page, run without a page: node ganzN.mjs part parts out [op]
import fs from 'node:fs';
const [teil, teile, aus, op = 'ganz', nur = ''] = process.argv.slice(2), R0 = '/home/user/pavillon-ratscher/viz3/';
globalThis.self = globalThis; const W = new Map(); globalThis.postMessage = m => m.nr && W.get(m.nr)?.(m);
const F0 = globalThis.fetch; globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(fs.readFileSync(new URL(String(u).split('?')[0]))) : F0(u));
await import(R0 + 'src/grund/lazy/ideen.js');
self.onmessage({ data: { op: 'start', ort: 'file://' + R0 + 'node_modules/onnxruntime-web/dist/', blick: 'file://' + R0 + 'planer/blick/', lager: 'x', still: false } });
let nr = 0; const frag = q => new Promise(g => { const n = ++nr; W.set(n, g); self.onmessage({ data: { ...q, nr: n } }); });
const A = JSON.parse(fs.readFileSync('/tmp/haeuser/roh.json')), E = {}, N = Object.keys(A).filter(n => !nur || nur.split(',').includes(n)); let i = 0;
for (const n of N) {
  if (i++ % +teile !== +teil) continue;
  const { b, h, X } = A[n], px = new Uint8Array(fs.readFileSync(`/tmp/haeuser/emb/${n}.rgba`));
  for (const [j, p] of X.entries()) {
    const t = performance.now(), q = op === 'ganz' ? { op, bild: n, px: px.slice().buffer, b, h, punkt: p } : { op, bild: n, px: px.slice().buffer, b, h, punkte: [p] }, r = await frag(q);
    if (r.fehler) { console.log(n, j, r.fehler); continue; }
    const U = r.U ? r.U[r.U.length - 1] : r; E[`${n},${j}`] = U.m ? { b: U.b, h: U.h, ganz: r.ganz, bau: r.bau, gut: U.gut, passt: r.passt, kasten: r.kasten, ms: r.ms, s: Math.round(performance.now() - t), m: Buffer.from(Uint8Array.from({ length: U.m.length }, (_, i) => (U.m[i] > 127 ? 1 : 0))).toString('latin1').replace(/\0/g, '0').replace(/\x01/g, '1') } : null;
  }
  fs.writeFileSync(aus.replace('.json', `.${teil}.json`), JSON.stringify(E));
}
console.log(teil, Object.keys(E).length, 'fertig', Math.round(performance.now() / 1000), 's'); process.exit(0);
