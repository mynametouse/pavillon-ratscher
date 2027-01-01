#!/usr/bin/env node
// ===================== what an expert asks of all gardens of one plot together, in numbers (no browser): the second half of gutachten.py =====================
//   node --no-warnings tools/planer/gutachten_zahlen.mjs [hang800-ab25 steil…]      plots of the test field (viz3/extra/entwurf/gelaende.mjs; a part of the name is enough), default: all on a slope
//     --baeume     puts three old trees into the garden (invented, at the same places for all): is the ground beneath their crowns left alone?
//     --aus FILE   one line of JSON for each garden as well
// For each garden: is its main piece there (the first corner of the template), how far from the terrace, is it seen from there (no house between, not behind one's back); how many square metres are levelled
// for lawn, how much water there is; old trees whose roots are cut or buried (more than 15 cm under the crown). For each plot: how alike the gardens are – the share of the ground that carries the same thing in two of them (lawn, place, bed for
// vegetables, water, way), on average over all pairs. Level ground shows what is normal: compare a slope with „land3000“ or „eben1800“.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const VIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../viz3'),
  A = process.argv.slice(2),
  mitBaum = A.includes('--baeume'),
  datei = A.includes('--aus') ? A[A.indexOf('--aus') + 1] : null,
  wahl = A.filter((a, i) => !a.startsWith('--') && A[i - 1] !== '--aus'),
  Z = fs.mkdtempSync(path.join(os.tmpdir(), 'gutachten-'));
process.on('exit', () => fs.rmSync(Z, { recursive: true, force: true }));
// the modules as the planner's page has them (as testfeld.mjs does it)
execFileSync('python3', [path.join(VIZ, 'test/planer_entwuerfe_kopie.py'), Z]);
fs.writeFileSync(path.join(Z, 'package.json'), '{"type":"module"}');
fs.symlinkSync(path.join(VIZ, 'node_modules'), path.join(Z, 'node_modules'));
fs.cpSync(path.join(VIZ, 'extra/entwurf'), path.join(Z, 'extra/entwurf'), { recursive: true });
const lade = p => import(pathToFileURL(path.join(Z, p)));
await lade('src/gbau/gb_innen.js');
await lade('src/gbau/gb_mehr.js');
const [{ FELD, BODEN }, { ENTWURF }, { ENTVORLAGEN }, { ENTWMOTOR }, { ENTWSTUFEN }, { GPMODEL }, { ENTRELIEF }] = await Promise.all(
    ['extra/entwurf/gelaende.mjs', 'src/entwurf/entwurf.js', 'src/entwurf/entwurf_vorlagen.js', 'src/grund/entwuerfe/entw_motor.js', 'src/grund/entwuerfe/entw_stufen.js', 'src/gplan/gplan_model.js', 'src/entwurf/entwurf_relief.js'].map(lade) // prettier-ignore
  ),
  J = f => JSON.parse(fs.readFileSync(path.join(VIZ, 'extra/pflanzen/dist/gartenplaner', f), 'utf8')),
  DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') }),
  orte = Object.keys(FELD).filter(o => (wahl.length ? wahl.some(w => o === w || o.includes(w)) : /^(hang|kuppe|mulde|terrassen|tal|huegel)/.test(o))), // prettier-ignore
  KLASSE = { rasen: 'R', platz: 'P', spiel: 'P', hof: 'P', stell: 'P', kueche: 'K', wasser: 'T', weg: 'w' },
  r1 = v => Math.round(v * 10) / 10;

for (const ort of orte) {
  let site = FELD[ort]();
  site = { ...site, land: 'BY', formen: true, ort: { ...site.ort, bundesland: 'BY', boden: BODEN.lehm } };
  // (three old trees behind the house: left, right and in the middle further down, seen from the terrace)
  if (mitBaum) {
    const B = site.boundary.map(p => p.slice(0, 2)),
      [x0, x1] = [Math.min(...B.map(p => p[0])), Math.max(...B.map(p => p[0]))],
      [y0, y1] = [Math.min(...B.map(p => p[1])), Math.max(...B.map(p => p[1]))],
      s = Math.abs(y0) > Math.abs(y1) ? -1 : 1,
      tief = s < 0 ? y0 : y1;
    site.trees = [...(site.trees || []), [x0 + 0.17 * (x1 - x0), tief * 0.55, 3.2, 8], [x0 + 0.82 * (x1 - x0), tief * 0.66, 3.6, 10], [x0 + 0.42 * (x1 - x0), tief * 0.84, 3.4, 9]]; // prettier-ignore
  }
  globalThis.GRUNDSTUECK = { id: 'pruef-feld', ort: { land: 'DE', bundesland: 'BY' }, grenze: site.boundary };
  const L = ENTWURF.lies(site, {}),
    R = L.R,
    q2 = R.q * R.q,
    haken = ENTWMOTOR.haken(site, DB),
    heute = ENTRELIEF.hoehe(site),
    alle = [];
  for (const { K } of ENTVORLAGEN.fuer(L, {})) {
    let D = null;
    const g = ENTWURF.schritte(L, K, {}, { ...haken, versuche: 1, streng: true });
    for (let s = g.next(); ; s = g.next())
      if (s.done) {
        D = s.value;
        break;
      }
    if (!D) continue;
    const I = ENTWMOTOR.idee(D, site),
      neu = ENTWSTUFEN.boden(I.eben || [], site, I.items),
      art = new Array(R.n).fill('');
    let rasen = 0;
    for (let k = 0; k < R.n; k++) {
      const f = D.art[k] && D.flaechen[D.art[k] - 1];
      if (!f || !L.innen[k] || L.bau[k]) continue;
      art[k] = KLASSE[f.art] || '';
      if (f.eben && f.art === 'rasen') rasen += q2;
    }
    // the main piece of the template: what it is named after
    const soll = (K.ecken[0] || [])[0],
      T = D.terrasse || D.flaechen.find(f => f.art === 'terrasse'),
      E = D.flaechen.filter(f => f.ecke),
      H = E.find(f => (f.ecke.id || f.ecke) === soll),
      mitte = f => {
        let [x, y, n] = [0, 0, 0];
        for (let k = 0; k < R.n; k++) if (D.art[k] && D.flaechen[D.art[k] - 1] === f) [x, y, n] = [x + R.ort(k)[0], y + R.ort(k)[1], n + 1]; // prettier-ignore
        return [x / n, y / n];
      },
      weit = (a, b) => r1(Math.hypot(a[0] - b[0], a[1] - b[1])),
      // is it seen from the terrace: no house between them, and not behind one's back
      sicht = f => {
        const [a, b] = [mitte(T), mitte(f)],
          n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4);
        if (b[1] < a[1] - 1) return false;
        for (let i = 0; i <= n; i++) {
          const k = R.zelle(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
          if (k >= 0 && L.bau[k] && D.art[k] !== D.flaechen.indexOf(T) + 1) return false;
        }
        return true;
      },
      wasser = D.flaechen.filter(f => f.art === 'wasser' || (f.ecke && /^teich/.test(f.ecke.id || f.ecke))).reduce((s, f) => s + f.m2, 0), // prettier-ignore
      // the ground beneath each old crown: how much is taken away or put on it, and on how much of it
      wurzel = (site.trees || []).map(t => {
        let [n, b, m] = [0, 0, 0];
        for (let x = -t[2]; x <= t[2]; x += 0.4)
          for (let y = -t[2]; y <= t[2]; y += 0.4) {
            if (Math.hypot(x, y) > t[2]) continue;
            const d = heute ? neu(t[0] + x, t[1] + y) - heute(t[0] + x, t[1] + y) : 0;
            n++;
            if (Math.abs(d) > 0.15) b++;
            if (Math.abs(d) > Math.abs(m)) m = d;
          }
        return { teil: b / n, m };
      }),
      z = {
        ort, vorlage: K.id, soll, da: !!H, weit: H && T ? weit(mitte(H), mitte(T)) : null, m2: H ? Math.round(H.m2) : null, sicht: H && T ? sicht(H) : null, wasser: Math.round(wasser), // prettier-ignore
        ecken: E.map(f => f.ecke.id || f.ecke), rasen: Math.round(rasen), punkte: D.guete.punkte, // prettier-ignore
        wurzel: wurzel.map(w => [Math.round(100 * w.teil), r1(w.m)]),
      };
    alle.push({ z, art });
    if (datei) fs.appendFileSync(datei, JSON.stringify(z) + '\n');
  }
  // how alike: of the ground that carries something in at least one of two gardens, the share that carries the same in both
  const gleich = (a, b) => {
      let [s, n] = [0, 0];
      for (let k = 0; k < R.n; k++) {
        if (!a[k] && !b[k]) continue;
        n++;
        if (a[k] === b[k]) s++;
      }
      return n ? s / n : 0;
    },
    paar = alle.map((a, i) => alle.filter((_, j) => j !== i).map(b => gleich(a.art, b.art))),
    mittel = P => P.reduce((s, v) => s + v, 0) / (P.length || 1);
  console.log(
    `\n${ort}: ${alle.length} gardens, alike ${Math.round(100 * mittel(paar.flat()))} % (closest pair ${Math.round(100 * Math.max(0, ...paar.flat()))} %), main piece in ${alle.filter(a => a.z.da).length} (seen from the terrace: ${alle.filter(a => a.z.sicht).length}), levelled for lawn ${Math.round(mittel(alle.map(a => a.z.rasen)))} m²` // prettier-ignore
  );
  alle.forEach(({ z }, i) =>
    console.log(
      `  ${z.vorlage.padEnd(15)} ${String(z.punkte).padStart(3)} P  alike ${String(Math.round(100 * mittel(paar[i]))).padStart(3)} %  ${(z.soll || '–').padEnd(16)} ${z.da ? `${z.sicht ? 'seen' : 'UNSEEN'} ${z.weit} m away, ${z.m2} m²` : 'MISSING'}`.padEnd(82) + // prettier-ignore
        ` lawn ${String(z.rasen).padStart(3)} m²  water ${String(z.wasser).padStart(3)} m²  roots ${z.wurzel.map(w => (w[0] > 5 ? `${w[0]} % (${w[1]} m)` : 'ok')).join(', ') || '–'}  [${z.ecken.join(' ')}]` // prettier-ignore
    )
  );
}
