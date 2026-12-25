// a summer morning out of the planner's own bird voices (viz3/src/audio/klang_voegel.js) for the introduction film: 20 s, stereo → <argument>.wav (tools/film/schnitt.py)
import fs from 'node:fs';
const { KLANGVOGEL: K } = await import('../../viz3/src/audio/klang_voegel.js');
const SR = K.SR, D = 20, n = Math.round(D * SR), L = new Float32Array(n), Rr = new Float32Array(n);
let a = 4711; const zuf = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
console.log(SR, Object.keys(K.ARTEN).join(' '));
const CHOR = [ // kind, seed, first strophe (s), loudness, pan −1…1, how far (0 near … 1)
  ['amsel', 3, 0.5, 0.8, -0.45, 0.15], ['rotkehlchen', 8, 2.6, 0.5, 0.55, 0.3], ['kohlmeise', 5, 1.4, 0.45, 0.2, 0.35], ['buchfink', 2, 4.2, 0.5, -0.7, 0.4],
  ['amsel', 11, 6.0, 0.35, 0.75, 0.8], ['zilpzalp', 4, 3.2, 0.3, 0.05, 0.5], ['ringeltaube', 6, 5.5, 0.35, -0.2, 0.8],
];
for (const [art, seed, ab, laut, pan, fern] of CHOR) {
  if (!K.ARTEN[art]) { console.log('kein', art); continue; }
  const v = K.vogel(art, seed); let t = ab;
  while (t < D - 1) {
    const p = K.strophe(v, zuf, { lage: 'morgen' }), x = K.ganz(p); let m = 1e-9; for (const q of x) m = Math.max(m, Math.abs(q));
    const g = laut / m, i0 = Math.round(t * SR), l = g * Math.sqrt((1 - pan) / 2), r = g * Math.sqrt((1 + pan) / 2); let y = 0; const k = 1 - 0.75 * fern;
    for (let i = 0; i < x.length && i0 + i < n; i++) { y += (x[i] - y) * k; L[i0 + i] += y * l; Rr[i0 + i] += y * r; }
    t += x.length / SR + 1.2 + 3.2 * zuf();
  }
}
// a little of the wood behind: three soft echoes
for (const X of [L, Rr]) for (const [ms, g] of [[83, 0.22], [151, 0.15], [263, 0.09]]) { const d = Math.round((ms * SR) / 1000); for (let i = n - 1; i >= d; i--) X[i] += g * X[i - d]; }
let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(Rr[i]));
const b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round((L[i] / m) * 26000), 44 + i * 4); b.writeInt16LE(Math.round((Rr[i] / m) * 26000), 46 + i * 4); }
fs.writeFileSync(process.argv[2] || 'vogel.wav', b); console.log('ok', m.toFixed(2));
