// natur-klang: listening without the game – the garden at an hour, in a weather, as a WAV file: the same rules and voices as in the app (audio/klang_*.js), birds
// at random places round the ear, steps on a ground, rain on a roof, wind in the crowns, a small reverb. Prints the level, writes nothing but the file.
//   node viz3/extra/natur-klang/quellen/hoerprobe.mjs OUT.wav [doy=140] [min=300] [auf=315] [unter=1263] [sek=40] [regen=0] [dach=blech] [wind=1.5] [krone=laubwind] [schritt=kies]
import fs from 'node:fs';
import { KLANGREIN as K } from '../../../src/audio/klang_rein.js';
import { KLANGVOGEL as V } from '../../../src/audio/klang_voegel.js';
import { KLANGSCHRITT as F } from '../../../src/audio/klang_schritte.js';
import { KLANGWETTER as R } from '../../../src/audio/klang_wetter.js';
const [aus, ...rest] = process.argv.slice(2),
  o = Object.assign({ doy: 140, min: 300, auf: 315, unter: 1263, sek: 40, regen: 0, dach: '', wind: 1.5, krone: '', schritt: '', seed: 1 }, Object.fromEntries(rest.map(q => q.split('=')).map(([k, v]) => [k, isNaN(+v) ? v : +v]))),
  SR = V.SR,
  n = Math.round(o.sek * SR),
  L = new Float32Array(n),
  Rr = new Float32Array(n),
  H = new Float32Array(n),
  zuf = V.zufall(o.seed * 77 + 5),
  db = v => Math.pow(10, v / 20),
  zw = (a, b) => a + (b - a) * zuf();
// one sound at t seconds, v loud, from the side pan, with its share of reverb; dull above lp (one pole is enough here)
function hin(x, t, v, pan, lp, hall) {
  const i0 = Math.round(t * SR),
    a = ((pan + 1) * Math.PI) / 4,
    gl = Math.cos(a) * 1.414 * v,
    gr = Math.sin(a) * 1.414 * v,
    k = 1 - Math.exp((-6.2832 * lp) / SR);
  let y = 0;
  for (let i = 0; i < x.length && i0 + i < n; i++) {
    y += (x[i] - y) * k;
    L[i0 + i] += y * gl;
    Rr[i0 + i] += y * gr;
    H[i0 + i] += y * hall * v;
  }
}
const Z = { doy: o.doy, min: o.min, auf: o.auf, unter: o.unter },
  wer = K.stunde(Z, { regen: o.regen, wind: o.wind }),
  liste = [];
for (const e of wer) {
  if (e.art === 'kranich') continue;
  const D = K.VOEGEL[e.art],
    N = Math.ceil(D.n * Math.min(1, e.v * 1.4 + (e.ruf > 0.1 ? 0.35 : 0)));
  for (let i = 0; i < N; i++) {
    const weit = { fern: [125, 320], wald: [30, 230], rand: [22, 125], feld: [22, 125], himmel: [70, 140] }[D.wo] || [7, 90],
      d = weit[0] * Math.pow(weit[1] / weit[0], zuf()),
      pan = zw(-0.8, 0.8),
      b = V.vogel(e.art, 1 + Math.floor(zuf() * 1e6));
    let t = zw(0.2, 7) / Math.max(0.15, e.v);
    while (t < o.sek) {
      const ruf = zuf() > e.v / (e.v + 0.45 * e.ruf + 1e-6),
        lage = ruf ? 'ruf' : e.lage,
        P = V.strophe(b, zuf, { lage }),
        x = V.ganz(P),
        g = K.gehoer(d, { laub: Math.max(0, (d - 14) * 0.09) });
      hin(x, t, db(-21 + V.ARTEN[e.art].db - P.laut) * g.v, pan, g.lp, g.hall / Math.max(1e-3, g.v));
      liste.push([+t.toFixed(1), e.art, lage, Math.round(d) + ' m']);
      t += P.dauer + V.pause(e.art, lage, zuf) / Math.max(0.1, ruf ? e.ruf * 1.2 : e.v);
    }
  }
}
const schleife = (x, v) => {
  for (let i = 0; i < n; i++) {
    const y = x[i % x.length] * v;
    L[i] += y;
    Rr[(i + 4000) % n] += y;
  }
};
if (o.regen && o.dach) {
  const r = K.regen(o.regen);
  r.w.forEach((w, k) => w > 0.05 && schleife(R.ganz(o.dach, k), w * r.v));
}
if (o.krone) schleife(R.ganz(o.krone), db(K.windLaut(o.wind) + 22));
if (o.schritt)
  for (let t = 1; t < o.sek - 1; t += 0.42) hin(F.schritt(o.schritt, zuf, { nass: o.regen ? 1 : 0 }), t, zw(0.86, 1.06), (Math.round(t / 0.42) % 2) * 0.26 - 0.13, 16000, 0);
// the reverb: a few late, dull answers in a loop – only for this listening test
for (const [ms, g, S] of [[43, 0.42, L], [61, 0.4, Rr], [97, 0.38, L], [113, 0.36, Rr], [151, 0.33, L], [173, 0.31, Rr]]) {
  const d = Math.round((ms / 1000) * SR),
    b = new Float32Array(n);
  let y = 0;
  for (let i = d; i < n; i++) {
    y += (H[i - d] + b[i - d] * 0.72 - y) * 0.4;
    b[i] = y;
    S[i] += y * g * 2.2;
  }
}
let e = 0,
  pk = 0;
for (let i = 0; i < n; i++) {
  e += L[i] * L[i] + Rr[i] * Rr[i];
  pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i]));
}
const B = Buffer.alloc(44 + n * 4);
B.write('RIFF', 0);
B.writeUInt32LE(36 + n * 4, 4);
B.write('WAVEfmt ', 8);
B.writeUInt32LE(16, 16);
B.writeUInt16LE(1, 20);
B.writeUInt16LE(2, 22);
B.writeUInt32LE(SR, 24);
B.writeUInt32LE(SR * 4, 28);
B.writeUInt16LE(4, 32);
B.writeUInt16LE(16, 34);
B.write('data', 36);
B.writeUInt32LE(n * 4, 40);
for (let i = 0; i < n; i++) {
  B.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
  B.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rr[i])) * 32767), 46 + i * 4);
}
fs.writeFileSync(aus, B);
console.log(aus, o.sek + ' s, mean ' + (10 * Math.log10(e / n / 2)).toFixed(1) + ' dB, peak ' + pk.toFixed(2) + (pk > 1 ? ' – TOO LOUD' : ''));
console.log(liste.sort((a, b) => a[0] - b[0]).map(q => q.join(' ')).join(' · ').slice(0, 1500));
