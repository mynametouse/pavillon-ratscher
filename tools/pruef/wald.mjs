// v27-netz: the ready-made gardens and styles of the shelf, reckoned through as a forest garden (gplan/gp_waldgarten.js) – without a browser.
//   node tools/pruef/wald.mjs                    a line for every garden and style
//   node tools/pruef/wald.mjs abendgarten        one of them in full: every plant that is not well off, gaps, food, animals, sentences
//   options: jahr=5  seed=4  alle (every plant)  saetze (all pairs)  json (the result as it is)  wald=<file> pflanzen=<file>
import fs from 'node:fs';
import { GBIDEEN } from '../../viz3/src/gbau/gb_ideen.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
import { GBFORM } from '../../viz3/src/gbau/gb_form.js';
import { GBREGELN } from '../../viz3/src/gbau/gb_regeln.js';
import { GPKUECHE } from '../../viz3/src/gplan/gp_ernte_arten.js';
import { GPWALD } from '../../viz3/src/gplan/gp_waldgarten.js';
import { GGDATEN } from '../../viz3/src/gg/gg_dinge_daten.js';
import '../../viz3/src/gbau/gb_innen.js';
GBIDEEN.dinge = GGDATEN;
const lies = f =>
    JSON.parse(fs.readFileSync(typeof f === 'string' && f.startsWith('/') ? f : new URL(f, import.meta.url), 'utf8')),
  A = process.argv.slice(2),
  opt = Object.fromEntries(A.filter(a => a.includes('=')).map(a => a.split('='))),
  hat = w => A.includes(w),
  PF = '../../viz3/extra/pflanzen/dist/gartenplaner/',
  WALD = '../../viz3/extra/waldgarten/dist/gartenplaner/waldgarten.json',
  da = f => fs.existsSync(new URL(f, import.meta.url));
export const SITE = lies('../../viz3/test/unit/fixtures/garten_site_echt.json');
export const DATEN = GPWALD.daten({
  pflanzen: lies(opt.pflanzen || PF + 'pflanzen.json'),
  regeln: lies(PF + 'regeln.json'),
  gilden: lies(PF + 'gilden.json'),
  wald: opt.wald ? lies(opt.wald) : da(WALD) ? lies(WALD) : null,
});
// the kinds a bed is made of, by their number (as gg/gg_bluete.js counts them in the page)
function zaehle(B) {
  const z = {};
  for (const p of B.parts || [])
    for (const q of p.t === 'pflanze' ? [p] : /^(gruen|bausatz|halme)$/.test(p.t) ? p.liste || [] : [])
      if (q.art) z[q.art] = (z[q.art] || 0) + 1;
  return z;
}
// a drawn garden → what GPWALD takes: outlines, and what grows in the beds
export function eingabe(idee, jahr = 5) {
  const bauten = idee.items.map((it, i) => {
    let P = null,
      arten = null;
    try {
      if (it.o && it.o.f) P = GBFORM.welt(it, GBFORM.umriss(it.o.f)).map(p => [p[0], p[1]]);
      const kueche = /gemuese|hochbeet|gewaechshaus|fruehbeet/.test(it.typ) || (it.o && it.o.pflanzung === 'gemuese'),
        kraut = !!(it.o && /^(kraeuter|essbar|waldboden)$/.test(it.o.pflanzung)),
        B = !P || kueche || kraut ? GBBAU.build(it.typ, it.o) : null;
      if (B && !P) P = GBREGELN.grundriss(it, B);
      if (B && kraut && !kueche) arten = zaehle(B);
      if (B && kueche) {
        arten = {};
        for (const q of GPKUECHE.pflanzen(B)) arten[q.art] = (arten[q.art] || 0) + 1;
      }
    } catch (e) {
      P = null;
    }
    return {
      key: 'bau:' + i,
      typ: it.typ,
      name: it.name || it.typ,
      x: it.x,
      y: it.y,
      az: it.az,
      o: it.o,
      P,
      arten,
    };
  });
  return {
    daten: DATEN,
    site: SITE,
    jahr,
    bauten,
    pflanzen: idee.pflanzen.map((q, i) => ({
      key: 'p' + i,
      id: q.id,
      x: q.x,
      y: q.y,
    })),
  };
}
export const ALLE = [
  ...GBIDEEN.D.GAERTEN.map(g => ({
    id: g.id,
    name: g.name,
    seed: g.beste[0],
    art: 'Garten',
  })),
  ...GBIDEEN.D.GESTALT.map(g => ({
    id: g.id,
    name: g.name,
    seed: (g.beste || [1])[0],
    art: 'Stil',
  })),
];
export const zeichne = (id, seed) => GBIDEEN.erzeuge({ site: SITE, db: DATEN.db, gestalt: id, seed, zeit: 1e9 });
const pro = v => Math.round(v * 100) + ' %';
if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  const eins = A.find(a => !a.includes('=') && !['alle', 'saetze', 'json'].includes(a)),
    jahr = +(opt.jahr || 5);
  if (!eins) {
    for (const g of ALLE) {
      const t0 = performance.now(),
        I = zeichne(g.id, +(opt.seed || g.seed)),
        t1 = performance.now(),
        E = eingabe(I, jahr);
      if (!E.pflanzen.length && !E.bauten.length) {
        console.log(`${g.name}: leer`);
        continue;
      }
      const t2 = performance.now(),
        R = GPWALD.rechne(E),
        ms = performance.now() - t2,
        J = Object.values(R.je).filter(k => !k.heute),
        n = (f, v) => J.filter(k => k[f] === v).length;
      console.log(
        `${(g.art + ' ' + g.name).padEnd(30)} ${String(J.length).padStart(3)} Pflanzen  dunkel ${n('licht', 'dunkel')}  hungert ${n('naehr', 'hungert')}  knapp ${n('naehr', 'knapp')}  zu hell ${J.filter(k => k.zuhell).length}  Blütenlücken [${R.bluete.luecken}]  Boden ${R.boden.bedeckt === null ? '–' : pro(R.boden.bedeckt)}  Essen ${Math.round(R.essen.kg)} kg ${pro(R.essen.anteil.energie)}/${pro(R.essen.anteil.eiweiss)}/${pro(R.essen.anteil.vitc)}  Tiere ${R.tiere.filter(q => q.stand === 'wohnt').length}/${R.tiere.length}  Paare ${R.paare.length}  ${R.arbeit.std_jahr} Std.  ${ms.toFixed(0)} ms (gezeichnet ${(t1 - t0).toFixed(0)})`
      );
      console.log(
        `      fehlt: ${R.luecken
          .slice(0, 4)
          .map(l => l.id)
          .join(', ')}`
      );
    }
  } else {
    const g = ALLE.find(q => q.id === eins || q.name.toLowerCase() === eins.toLowerCase());
    if (!g) {
      console.log(`Kein Garten „${eins}“. Es gibt: ${ALLE.map(q => q.id).join(', ')}`);
      process.exit(1);
    }
    const E = eingabe(zeichne(g.id, +(opt.seed || g.seed)), jahr),
      R = GPWALD.rechne(E);
    if (hat('json')) console.log(JSON.stringify(R, null, 1));
    else {
      console.log(R.saetze.gut.map(s => '+ ' + s.satz).join('\n'));
      console.log(R.saetze.fehlt.map(s => '– ' + s.satz).join('\n'));
      console.log('\nPflanzen');
      for (const [k, v] of Object.entries(R.je))
        if (!v.heute && (hat('alle') || v.licht !== 'gut' || v.naehr !== 'satt' || v.zuhell))
          console.log(
            `  ${k} ${v.name}: ${v.sonne_h} h (in zehn Jahren ${v.sonne_h_10}), ${v.naehr}\n      ${v.saetze.join('\n      ')}`
          );
      console.log('\nSchichten');
      for (const s of R.schichten) console.log(`  ${s.stand.padEnd(6)} ${s.name}: ${s.satz}`);
      console.log('\nLücken');
      for (const l of R.luecken)
        console.log(
          `  ${l.wichtig} ${l.titel}: ${l.satz}\n      ${l.fuellt.map(f => `${f.n} × ${f.name} – ${f.warum}`).join('\n      ')}`
        );
      console.log('\nTiere');
      for (const t of R.tiere) console.log(`  ${t.stand.padEnd(6)} ${t.name}: ${t.satz}`);
      console.log('\nEssen\n  ' + R.essen.satz);
      for (const m of R.essen.mehr) console.log('  mehr: ' + m.satz);
      console.log(
        '  ' +
          R.essen.verlauf
            .filter(v => [1, 3, 5, 10, 20].includes(v.jahr))
            .map(v => `Jahr ${v.jahr}: ${v.kg} kg, ${pro(v.energie)} / ${pro(v.eiweiss)} / ${pro(v.vitc)}`)
            .join('\n  ')
      );
      console.log('\nBoden: ' + R.boden.satz + '\nArbeit: ' + R.arbeit.satz + `\n${R.ms} ms`);
      if (hat('saetze'))
        for (const p of R.paare)
          console.log(
            `  ${p.staerke.toFixed(2)} ${p.wirkung} ${p.wodurch}${p.zaehlt ? '' : ' (zählt nicht)'}: ${p.satz}`
          );
    }
  }
}
