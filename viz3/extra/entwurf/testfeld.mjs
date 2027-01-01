#!/usr/bin/env node
// ===================== every garden of the library on every ground: one command before anything goes live =====================
//   node viz3/extra/entwurf/testfeld.mjs                    all 15 gardens on all plots (some minutes on four cores): table, objections, a sheet of all plans
//     --schnell            each plot with three gardens, each garden on many plots: about a minute
//     --orte a,b   --ideen a,b   --boden sand,ton,nass     only these (a part of a plot's name is enough: --orte hang)
//     --klein              the small plots instead (klein.mjs): terraced houses, front gardens, allotments, corners, yards; --alles: both fields
//     --aus DIR            where it writes (default: viz3/out/testfeld): tabelle.tsv, bildbogen.html, plaene/*.svg
//     --antworten '{"wofuer":["essen"]}'      --ohne3d (no walls, steps and costs)   --bilder (sheets as PNG, one for each plot, with Playwright)
// It ends with 1 when a design has a fault nobody should see („schwer“). What the columns and the objections mean: messen.mjs; the plots: gelaende.mjs; docs/features/entwurf.md
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const HIER = path.dirname(fileURLToPath(import.meta.url)),
  WURZEL = path.join(HIER, '../..'),
  r2 = v => Math.round(v * 100) / 100;
// the modules as the planner's page has them, with its seams (test/planer_entwuerfe_kopie.py): only there the ground can be shaped, and walls, steps and costs are the real ones
function kopie() {
  const Z = fs.mkdtempSync(path.join(os.tmpdir(), 'testfeld-'));
  execFileSync('python3', [path.join(WURZEL, 'test/planer_entwuerfe_kopie.py'), Z]);
  fs.writeFileSync(path.join(Z, 'package.json'), '{"type":"module"}');
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(Z, 'node_modules'));
  fs.cpSync(HIER, path.join(Z, 'extra/entwurf'), { recursive: true });
  process.on('exit', () => fs.rmSync(Z, { recursive: true, force: true }));
  return Z;
}

if (isMainThread) await haupt();
else await arbeiter();

async function haupt() {
  const A = process.argv.slice(2),
    wert = n => (A.includes(n) ? A[A.indexOf(n) + 1] : null),
    liste = n => (wert(n) || '').split(',').filter(Boolean),
    { FELD: GROSS, BODEN } = await import('./gelaende.mjs'),
    { KLEIN } = await import('./klein.mjs'),
    FELD = A.includes('--klein') ? KLEIN : A.includes('--alles') ? { ...GROSS, ...KLEIN } : GROSS,
    { ENTVORLAGEN } = await import('../../src/entwurf/entwurf_vorlagen.js'),
    aus = path.resolve(wert('--aus') || path.join(WURZEL, 'out/testfeld')),
    trifft = (id, S) => !S.length || S.some(s => (id === s ? true : id.includes(s) && !(S.includes(id) && s !== id))),
    orte = Object.keys(FELD).filter(o => trifft(o, liste('--orte'))),
    themen = ENTVORLAGEN.LISTE.map(k => k.id),
    ideen = liste('--ideen').length ? themen.filter(t => liste('--ideen').includes(t)) : themen,
    boeden = liste('--boden').length ? liste('--boden') : Object.keys(BODEN),
    schnell = A.includes('--schnell'),
    Q = [];
  // the soils go round: every garden meets every soil, every plot too
  orte.forEach((ort, i) =>
    ideen.forEach((idee, j) => {
      if (schnell && (j + i * 4) % 5) return;
      Q.push({ ort, idee, boden: boeden[(i * 5 + j) % boeden.length] });
    })
  );
  fs.mkdirSync(path.join(aus, 'plaene'), { recursive: true });
  const t0 = Date.now(),
    Z0 = kopie(),
    n = Math.max(1, Math.min(+(wert('--kerne') || 0) || os.availableParallelism(), Q.length)),
    Z = [];
  console.log(
    `${Q.length} Gärten: ${orte.length} Grundstücke, ${ideen.length} Vorlagen, Böden ${boeden.join(', ')}; ${n} zugleich`
  );
  // (the large ones first, so that no core ends up alone with them)
  const gross = o => +(/\d+$/.exec(o.replace(/-.*$/, '')) || [0])[0];
  Q.sort((a, b) => gross(b.ort) - gross(a.ort));
  await Promise.all(
    Array.from({ length: n }, () => new Promise((fertig, fehler) => {
      const w = new Worker(path.join(Z0, 'extra/entwurf/testfeld.mjs'), { workerData: { aus, daten: path.join(WURZEL, 'extra/pflanzen/dist/gartenplaner'), antworten: JSON.parse(wert('--antworten') || '{}'), ohne3d: A.includes('--ohne3d') } }), // prettier-ignore
        weiter = () => (Q.length ? w.postMessage(Q.shift()) : w.terminate().then(fertig));
      w.on('message', m => {
        if (m.bereit) return weiter();
        if (!m.ohne) Z.push(m);
        if (process.stdout.isTTY) process.stdout.write(`\r${Z.length}  `);
        weiter();
      });
      w.on('error', fehler);
    })) // prettier-ignore
  );
  Z.sort((a, b) => orte.indexOf(a.ort) - orte.indexOf(b.ort) || themen.indexOf(a.idee) - themen.indexOf(b.idee));
  const S = [['ort', 'Grundstück', 15], ['idee', 'Vorlage', 15], ['boden', 'Boden', 5], ['m2', 'm²', 6], ['punkte', 'Pkt', 4], ['gruen', 'grün%', 6], ['leer', 'leer%', 6], ['loch', 'Loch', 5], ['ziele', 'Ziele', 6], ['dichte', '/1000', 6], ['steil', 'Weg%', 5], ['stufen', 'Stuf.', 6], ['mauer', 'Mauer', 6], ['erde', 'm³', 5], ['wasserHub', 'Teich', 6], ['falsch', 'falsch', 7], ['knapp', 'knapp', 6], ['eurM2', '€/m²', 6], ['minM2', 'min/m²', 7], ['ms', 'ms', 6], ['schritt', 'Schritt', 8]]; // prettier-ignore
  const T = [S.map(s => s[1]).join('\t'), ...Z.map(z => S.map(s => z[s[0]] ?? '').join('\t'))];
  fs.writeFileSync(path.join(aus, 'tabelle.tsv'), T.join('\n') + '\n');
  const zeile = z => S.map(([k, , b], i) => (i < 3 ? String(z[k] ?? '').padEnd(b) : String(z[k] ?? '–').padStart(b))).join(' '); // prettier-ignore
  console.log(S.map(([, n1, b], i) => (i < 3 ? n1.padEnd(b) : n1.padStart(b))).join(' '));
  for (const z of Z) console.log(zeile(z));
  // the objections, the frequent ones first
  const E = new Map();
  for (const z of Z) for (const e of z.einwand || []) (E.get(e.k) || E.set(e.k, []).get(e.k)).push({ ...e, wo: `${z.ort}/${z.idee}/${z.boden}` }); // prettier-ignore
  console.log('\nEinwände:');
  for (const [k, L] of [...E].sort(
    (a, b) => b[1].filter(e => e.schwer).length - a[1].filter(e => e.schwer).length || b[1].length - a[1].length
  )) {
    console.log(
      `  ${k.padEnd(13)} ${String(L.length).padStart(4)}  davon schwer ${String(L.filter(e => e.schwer).length).padStart(3)}`
    );
    for (const e of L.sort((a, b) => b.schwer - a.schwer).slice(0, +(wert('--zeig') || 3))) console.log(`       ${e.schwer ? '✗' : '·'} ${e.wo}: ${e.text}`); // prettier-ignore
  }
  fs.writeFileSync(path.join(aus, 'einwaende.json'), JSON.stringify(Object.fromEntries(E), null, 1));
  // how far apart the plans of one small plot are: the same plan with other flowers is one idea, not eighteen
  const { anders } = await import('./messen.mjs'),
    W = orte.map(o => {
      const L = Z.filter(z => z.ort === o && z.muster),
        P = L.flatMap((a, i) => L.slice(i + 1).map(b => ({ a: a.idee, b: b.idee, w: anders(a.muster, b.muster) }))).sort((a, b) => a.w - b.w); // prettier-ignore
      return P.length > 5 && { o, mittel: P.reduce((s, q) => s + q.w, 0) / P.length, P };
    }).filter(Boolean); // prettier-ignore
  if (W.length) {
    console.log('\nWie verschieden sind die Pläne eines Grundstücks (Anteil der Fläche, auf dem etwas anderes liegt)?');
    for (const { o, mittel, P } of W) console.log(`  ${o.padEnd(16)} im Mittel ${Math.round(100 * mittel)} %, am ähnlichsten ${P.slice(0, 3).map(q => `${q.a}/${q.b} ${Math.round(100 * q.w)} %`).join(', ')}`); // prettier-ignore
    console.log(`  ${'zusammen'.padEnd(16)} im Mittel ${Math.round((100 * W.reduce((s, w) => s + w.mittel, 0)) / W.length)} %, Paare unter 12 %: ${W.reduce((s, w) => s + w.P.filter(q => q.w < 0.12).length, 0)} von ${W.reduce((s, w) => s + w.P.length, 0)}`); // prettier-ignore
  }
  bogen(aus, Z, orte);
  if (A.includes('--bilder')) await bilder(aus, orte);
  const schwer = Z.filter(z => z.fehler || (z.einwand || []).some(e => e.schwer)).length;
  console.log(`\n${Z.length} Gärten in ${Math.round((Date.now() - t0) / 1000)} s, ${schwer} mit einem schweren Fehler. Bildbogen: ${path.join(aus, 'bildbogen.html')}`); // prettier-ignore
  process.exitCode = schwer ? 1 : 0;
}

// all plans on one page, what is wrong with each under it
function bogen(aus, Z, orte) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    karte = z => `<figure class="${z.fehler || (z.einwand || []).some(e => e.schwer) ? 'rot' : ''}"><figcaption><b>${z.idee}</b> ${z.boden || ''} · ${z.punkte ?? '–'} Punkte · ${z.ziele ?? '–'} Ziele</figcaption>${z.svg ? fs.readFileSync(path.join(aus, z.svg), 'utf8') : ''}<ul>${(z.einwand || []).map(e => `<li class="${e.schwer ? 's' : ''}">${esc(e.text)}</li>`).join('')}${z.fehler ? `<li class="s">${esc(z.fehler)}</li>` : ''}</ul></figure>`; // prettier-ignore
  fs.writeFileSync(
    path.join(aus, 'bildbogen.html'),
    `<!doctype html><html lang="de"><meta charset="utf-8"><title>Prüffeld der Gartenentwürfe</title><style>body{font:13px/1.35 system-ui,sans-serif;margin:16px;background:#f3f4ee;color:#23301d}section>div{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}figure{margin:0;padding:6px;background:#fff;border:1px solid #d8dccf}figure.rot{border:2px solid #b0402f}figure svg{width:100%;height:auto;display:block}ul{margin:4px 0 0;padding-left:16px}li.s{color:#b0402f;font-weight:600}h2{margin:18px 0 6px}</style>` +
      orte
        .map(o => {
          const L = Z.filter(z => z.ort === o);
          const form = L.find(z => z.form)?.form ?? 1,
            spalten = form > 2.1 ? 3 : form > 1.35 ? 4 : 5;
          return L.length ? `<section id="${o}"><h2>${o}, ${L.find(z => z.m2)?.m2 ?? '?'} m² Garten</h2><div style="grid-template-columns:repeat(${spalten},1fr)">${L.map(karte).join('')}</div></section>` : ''; // prettier-ignore
        })
        .join('') +
      '</html>'
  );
}
async function bilder(aus, orte) {
  const { createRequire } = await import('node:module'),
    { chromium } = createRequire(import.meta.url)('playwright'),
    b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 1900, height: 1000 } });
  await p.goto('file://' + path.join(aus, 'bildbogen.html'));
  for (const o of orte) {
    const e = await p.$(`section[id="${o}"]`);
    if (e) await e.screenshot({ path: path.join(aus, `bogen-${o}.png`) });
  }
  await b.close();
}

async function arbeiter() {
  await import('../../src/gbau/gb_innen.js');
  await import('../../src/gbau/gb_mehr.js');
  const { KLEIN } = await import('./klein.mjs');
  const [{ FELD: GROSS, BODEN, nass }, { messe, urteile, muster }, { ENTWURF }, { ENTVORLAGEN }, { ENTBILD }, { ENTWMOTOR }, { PASST }, { GPMODEL }, { GBLISTE }, { GBBAU }, { GBKAT }, { GBIDEEN }, { ENTWPRUEF }, { ENTWLAGE }, { ENTWSTUFEN }, { GGDATEN }] = await Promise.all([
    './gelaende.mjs', './messen.mjs', '../../src/entwurf/entwurf.js', '../../src/entwurf/entwurf_vorlagen.js', '../../src/entwurf/entwurf_bild.js', '../../src/grund/entwuerfe/entw_motor.js',
    '../../src/grund/klima/passt.js', '../../src/gplan/gplan_model.js', '../../src/gbau/gb_liste.js', '../../src/gbau/gb_bau.js', '../../src/gbau/gb_katalog.js',
    '../../src/gbau/gb_ideen.js', '../../src/grund/entwuerfe/entw_pruef.js', '../../src/grund/entwuerfe/entw_lage.js', '../../src/grund/entwuerfe/entw_stufen.js', '../../src/gg/gg_dinge_daten.js'].map(f => import(f))), // prettier-ignore
    { ARTENNEU } = await import('../../src/grund/klima/arten_neu.js'),
    J = f => JSON.parse(fs.readFileSync(path.join(workerData.daten, f), 'utf8')),
    // (the plants as the page has them, with the sixty of grund/klima/arten_neu.js: a maple the data do not know would be planted in the deepest shade)
    PFL = J('pflanzen.json'),
    DB = GPMODEL.index({ pflanzen: { ...PFL, arten: [...PFL.arten, ...ARTENNEU.arten.filter(a => !PFL.arten.some(b => b.id === a.id))] }, regeln: J('regeln.json'), gilden: J('gilden.json') }), // prettier-ignore
    arten = id => DB.byId.get(id) || null,
    { aus, antworten, ohne3d } = workerData;
  // (the ground is shaped only where the planner's seams are in: without them every slope would pass as if it needed no wall)
  for (const t of ['boden-eben', 'boden-stufen'])
    if (!ohne3d && !GBKAT.typ(t))
      throw new Error(`Der Katalog kennt „${t}“ nicht: Mauern und Stufen würden still fehlen`);
  GBIDEEN.dinge = GGDATEN;
  // what the program's own advisers and its judge of whole gardens (grund/entwuerfe/entw_pruef.js) say about the things as they stand in 3D
  // (what the law allows is no objection, and beds as low as these get sun whichever way they lie)
  const ERLAUBT = new Set(['hecke-grenze', 'grenze-ok', 'beet-sonne']),
    pruefer = (I, site) => {
      const recht = ENTWLAGE.recht(DB, site.land),
        berater = GBIDEEN.pruefe(I, site, recht, {}),
        hoehe = ENTWSTUFEN.boden(I.eben || [], site, I.items),
        // (a yard without a gate of its own is entered through the house)
        F = ENTWPRUEF.pruefe(I, site.gate ? site : { ...site, gate: site.doors[0] ? [site.doors[0].ax, site.doors[0].ay] : site.boundary[0] }, { bau: GBIDEEN.bau, db: recht, dinge: GGDATEN, L: GBIDEEN.lies(site), hoehe, berater }).fehler; // prettier-ignore
      return [
        // (the adviser takes a sample for every free form: how high this very hill gets is measured on itself)
        ...berater
          .filter(
            w =>
              !w.ok &&
              !ERLAUBT.has(w.k) &&
              !(
                w.k === 'huegel-schmal' &&
                GBBAU.build(I.items[w.i].typ, I.items[w.i].o).extra.hoch > I.items[w.i].o.h - 0.07
              )
          )
          .map(w => ({ k: '3D ' + w.k, schwer: false, text: w.text })),
        ...F.filter(q => q.art !== 'berater').map(q => ({ k: '3D ' + q.art, schwer: false, text: q.text })),
      ];
    };
  let da = { key: null };
  parentPort.on('message', ({ ort, idee, boden }) => {
    const z = { ort, idee, boden };
    try {
      if (da.key !== ort + boden) {
        let site = (GROSS[ort] || KLEIN[ort])();
        site = { ...site, formen: true, land: 'BY', ort: { ...site.ort, bundesland: 'BY', boden: BODEN[boden] } };
        if (BODEN[boden].nass) site = nass(site);
        // (the law is asked for the state of the packet, as in the planner)
        globalThis.GRUNDSTUECK = { id: 'pruef-feld', ort: { land: 'DE', bundesland: 'BY' }, grenze: site.boundary };
        const L = ENTWURF.lies(site, {}),
          haken = ENTWMOTOR.haken(site, DB),
          passt = new Map(),
          urteil = id => {
            if (!passt.has(id)) passt.set(id, arten(id) ? PASST.pflanze(arten(id), { boden: BODEN[boden] }).passt : '');
            return passt.get(id);
          };
        haken.darf = id => urteil(id) !== 'nein';
        haken.gern = id => (urteil(id) ? urteil(id) === 'ja' : null);
        da = { key: ort + boden, site, L, haken, K: ENTVORLAGEN.fuer(L, antworten) };
      }
      const { site, L, haken } = da;
      // (some templates are made for some plots only, and nobody is offered them elsewhere)
      if (!da.K.some(a => a.K.id === idee)) return parentPort.postMessage({ ...z, ohne: true });
      const K = da.K.find(a => a.K.id === idee)?.K,
        t0 = performance.now(),
        g = ENTWURF.schritte(L, K, antworten, { ...haken, versuche: 1, streng: true });
      let [D, lang, t] = [null, 0, t0];
      for (;;) {
        const s = g.next(),
          t1 = performance.now();
        lang = Math.max(lang, t1 - t);
        t = t1;
        if (s.done) {
          D = s.value;
          break;
        }
      }
      if (!D) throw new Error('kein Entwurf');
      z.ms = Math.round(t - t0);
      z.schritt = Math.round(lang);
      z.svg = `plaene/${ort}-${idee}.svg`;
      // (a long narrow plot lies on its side, north on the left, as in the window)
      const X = site.boundary.map(p => p[0]),
        Y = site.boundary.map(p => p[1]),
        [bx, by] = [Math.max(...X) - Math.min(...X) + 4, Math.max(...Y) - Math.min(...Y) + 4],
        quer = by > 1.2 * bx;
      z.form = r2(quer ? by / bx : bx / by);
      fs.writeFileSync(path.join(aus, z.svg), ENTBILD.plan(D, { b: 700, umfeld: 2, dreh: quer ? 90 : 0, fragment: `${ort}-${idee}-` })); // prettier-ignore
      let I = null;
      if (!ohne3d) {
        const t2 = performance.now();
        I = ENTWMOTOR.idee(D, site);
        z.ms3d = Math.round(performance.now() - t2);
        // (a thing the catalogue does not know would be left out in silence: no wall, no steps, and nobody notices)
        for (const it of I.items) if (!GBKAT.typ(it.typ)) throw new Error(`Der Katalog kennt „${it.typ}“ nicht`);
        let eur = 0;
        for (const it of I.items) eur += GBLISTE.summe(GBBAU.build(it.typ, it.o)).alles;
        z.eur = Math.round(eur);
        const t3 = performance.now();
        z.pruefer = pruefer(I, site);
        z.msPruefer = Math.round(performance.now() - t3);
      }
      const M = messe(D, site, { I, arten, passt: PASST });
      Object.assign(z, M, {
        eurM2: z.eur ? Math.round(z.eur / M.m2) : undefined,
        // (before a front door nobody needs a terrace or the evening sun)
        einwand: [...urteile(M, D, site), ...(z.pruefer || []).filter(q => !(D.nurVorn && /^3D (abend|terrasse)$/.test(q.k)))], // prettier-ignore
      });
      delete z.pruefer;
      if (M.m2 < 700) z.muster = muster(D);
    } catch (e) {
      z.fehler = String(e.stack || e).split('\n').slice(0, 4).join(' | '); // prettier-ignore
      z.einwand = [{ k: 'absturz', schwer: true, text: z.fehler }];
    }
    parentPort.postMessage(z);
  });
  parentPort.postMessage({ bereit: true });
}
