// How good are the net and the finder (docs/planer/auge.md)? On the windows zurueck.py keeps back from the lesson, whose plots are squares of 34 m round a home.
//   AUGE=/tmp/auge/ node tools/planer/auge/messen.mjs karten viz3/planer/netz/auge [every n-th] → messen.bin: per window and mode the six maps and R, G, B as bytes (192²)
//   AUGE=/tmp/auge/ node tools/planer/auge/messen.mjs zahlen [modes] → of the surely paved ground how much is laid, how much of what is laid is surely something else, of the hidden sheds how many are found
//   modes: 0 everything known, all houses of the map; 1 … its small ones hidden; 2 photo and map alone; 3 … the small ones hidden
import { readFileSync, writeFileSync, openSync, readSync } from 'node:fs';
const V = new URL('../../../viz3/src/', import.meta.url).href, [was, ...rest] = process.argv.slice(2), A = process.env.AUGE || '/tmp/auge/', ziel = A + 'messen';
const { NETZBILD } = await import(V + 'grund/karte/netz_bild.js'), { AUGE } = await import(V + 'grund/baeume/auge.js'), { BODENFUND } = await import(V + 'grund/baeume/boden_fund.js'), { GBFORM } = await import(V + 'gbau/gb_form.js');
async function karten() {
  const [netz, jedes = '2'] = rest, J = JSON.parse(readFileSync(A + 'pruef.json')), fd = openSync(A + 'pruef.bin'), m = 192, n = 384, lang = n * n * 3 + 5 * m * m, holen = async p => new Response(readFileSync(netz + p.slice(p.lastIndexOf('.'))));
  const teile = [], wer = [], t = performance.now();
  for (let i = 0; i < J.length; i += +jedes) {
    const roh = Buffer.alloc(lang); readSync(fd, roh, 0, lang, i * lang);
    const data = new Uint8ClampedArray(n * n * 4).fill(255); for (let q = 0; q < n * n; q++) for (let c = 0; c < 3; c++) data[q * 4 + c] = roh[q * 3 + c];
    const bild = { data: { data, width: n, height: n }, x0: -48, y0: 48, mProPx: 0.25 }, k = roh.subarray(n * n * 3), G = NETZBILD.gitter(bild), g = J[i];
    for (const modus of [0, 1, 2, 3]) {
      const haeuser = g.haeuser.filter((_, h) => !(modus % 2) || !g.klein.includes(h)).map(grundriss => ({ grundriss })), S = AUGE.sinne(G, { haeuser });
      if (modus < 2) for (let q = 0; q < m * m; q++) { const r = k[m * m + q], h = k[2 * m * m + q]; if (r < 255) ((S[1][q] = Math.max(-2, Math.min(3, (r - 100) / 20))), (S[2][q] = 1)); if (h < 255) ((S[3][q] = Math.max(-0.25, Math.min(2.5, (h - 20) / 40))), (S[4][q] = 1)); }
      const K = await NETZBILD.lies(bild, { ordner: 'x/auge', holen, karten: S }), b = Buffer.alloc(9 * m * m);
      [...K.aus, K.R, K.G, K.B].forEach((F, c) => { for (let q = 0; q < m * m; q++) b[c * m * m + q] = c < 6 ? Math.round(F[q] * 255) : Math.round(F[q]); });
      teile.push(b);
    }
    wer.push(i);
  }
  writeFileSync(ziel + '.bin', Buffer.concat(teile)); writeFileSync(ziel + '.json', JSON.stringify(wer)); console.log(wer.length, 'windows', Math.round((performance.now() - t) / 1000), 's');
}
function zahlen() {
  const [modi = '0,1,2,3'] = rest, J = JSON.parse(readFileSync(A + 'pruef.json')), W = JSON.parse(readFileSync(ziel + '.json')), B = readFileSync(ziel + '.bin'), fd = openSync(A + 'pruef.bin'), m = 192, n = 384, lang = n * n * 3 + 5 * m * m, je = 9 * m * m;
  const drin = (P, F, wert = 1) => { const k = GBFORM.kasten(P); for (let j = Math.max(0, Math.floor((48 - k[3]) * 2)); j <= Math.min(m - 1, (48 - k[2]) * 2); j++) for (let i = Math.max(0, Math.floor((k[0] + 48) * 2)); i <= Math.min(m - 1, (k[1] + 48) * 2); i++) if (GBFORM.drin(P, -48 + (i + 0.5) / 2, 48 - (j + 0.5) / 2)) F[j * m + i] = wert; return F; };
  for (const modus of modi.split(',').map(Number)) {
    let [soll, da, gelegt, falsch, flaechen, ecken, lauben, gefunden, bauten, erfunden, kreuz] = Array(11).fill(0), t = 0; const schlecht = [], winkel = []; let [gerade, rundum, grob] = [0, 0, 0];
    W.forEach((i, w) => {
      const g = J[i], roh = Buffer.alloc(2 * m * m); readSync(fd, roh, 0, roh.length, i * lang + n * n * 3 + 3 * m * m); const Y = roh.subarray(0, m * m), S = roh.subarray(m * m), o = (w * 4 + modus) * je;
      const F = Array.from({ length: 9 }, (_, c) => Float32Array.from({ length: m * m }, (_, q) => B[o + c * m * m + q] / (c < 6 ? 255 : 1))), K = { aus: F.slice(0, 6), R: F[6], G: F[7], B: F[8], b: m, h: m, m: 0.5, x0: -48, y0: 48, rot: modus < 2, hoch: modus < 2 };
      const ab = +(process.env.AB || 0); const haeuser = g.haeuser.filter((_, h) => !(modus % 2) || !g.klein.includes(h)).map(grundriss => ({ typ: 'haus', grundriss })), t0 = performance.now(), L = BODENFUND.finde(K, { grenze: g.grenze, haeuser, wege: [] }).filter(d => !d.umriss || d.sicher >= ab); t += performance.now() - t0;
      const P = drin(g.grenze, new Uint8Array(m * m)), T = new Uint8Array(m * m); let [s, d, f, a] = [0, 0, 0, 0];
      const richt = [g.grenze, ...haeuser.map(d => d.grundriss)].flatMap(Q => Q.map((p, k) => { const q = Q[(k + 1) % Q.length]; return [Math.hypot(q[0] - p[0], q[1] - p[1]), Math.atan2(q[1] - p[1], q[0] - p[0])]; })).filter(r => r[0] > 2.5).map(r => r[1]);
      for (const x of L) if (x.umriss) x.umriss.forEach((p, k, Q) => { const q = Q[(k + 1) % Q.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]); rundum += l; if (richt.some(r => { const d = Math.abs(r - a) % (Math.PI / 2); return Math.min(d, Math.PI / 2 - d) < 0.035; })) gerade += l; });
      for (const x of L) if (x.umriss) { drin(x.umriss, T); flaechen++; ecken += x.umriss.length; if (GBFORM.kreuzt(x.umriss)) kreuz++; }
      for (let q = 0; q < m * m; q++) { if (!P[q] || S[q]) continue; if (Y[q] === 1) (s++, T[q] && d++); if (T[q]) (a++, Y[q] && !(Y[q] & 1) && f++); }
      soll += s; da += d; gelegt += a; falsch += f; schlecht.push([f / 4, i, g.id, Math.round(s / 4), Math.round(d / 4)]);
      const H = L.filter(x => x.grundriss), mitte = Q => GBFORM.mitte ? GBFORM.mitte(Q) : [0, 1].map(c => Q.reduce((z, p) => z + p[c], 0) / Q.length);
      if (modus % 2) for (const k of g.klein) { lauben++; const Q = g.haeuser[k], c = mitte(Q); if (H.some(x => Math.hypot(mitte(x.grundriss)[0] - c[0], mitte(x.grundriss)[1] - c[1]) < 2.2)) gefunden++; }
      for (const x of H) { bauten++; const D = drin(x.grundriss, new Uint8Array(m * m)); let [z, nein] = [0, 0]; for (let q = 0; q < m * m; q++) if (D[q]) (z++, Y[q] && !(Y[q] & 2) && nein++); if (nein > 0.5 * z) erfunden++; }
    });
    const pz = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : '–') + ' %';
    console.log(['all sensors', 'all sensors, sheds hidden', 'photo and map', 'photo and map, sheds hidden'][modus].padEnd(28), `paved: ${pz(da, soll)} of it laid, ${pz(falsch, gelegt)} of what is laid is false, ${flaechen} areas, ${(ecken / flaechen).toFixed(1)} corners, ${kreuz} crossed, ${pz(gerade, rundum)} of the sides run with a wall · sheds: ${modus % 2 ? gefunden + ' of ' + lauben + ' found' : ''} ${bauten} drawn, ${erfunden} surely none · ${(t / W.length).toFixed(0)} ms`);
    if (process.env.SCHLECHT) console.log(schlecht.sort((a, b) => b[0] - a[0]).slice(0, +process.env.SCHLECHT).map(s => s.join(' ')).join(' | '));
  }
}
await { karten, zahlen }[was]();
