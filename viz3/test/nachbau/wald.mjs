// v27-netz: the forest garden's reckoning inside the whole program, without a browser – the plot as the page knows it (GPLAN.site(), the trees of today, what is
// put right), real data, ready-made gardens from the page's own generator.
//   node viz3/test/nachbau/wald.mjs [garden …]        without names: abendgarten waldrandgarten selbstversorger        (after python3 viz3/build.py --fast)
import { starte } from './lauf.mjs';
const T = await starte({ suche: '?modus=garten&gg=1&bauphase=0' }),
  E = T.E,
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null'),
  namen = process.argv.slice(2).length ? process.argv.slice(2) : ['abendgarten', 'waldrandgarten', 'selbstversorger'],
  FUND = [];
if (!E('!!window.GPWALD')) FUND.push('GPWALD fehlt in der Seite');
await E('GPLAN.loadData()');
E('window.WALDJSON = null; 0');
await E(
  `fetch(new URL('gartenplaner/waldgarten.json', document.baseURI)).then(r => r.ok ? r.json() : null).then(j => { window.WALDJSON = j; }).catch(() => {})`
);
console.log('waldgarten.json', E('window.WALDJSON ? Object.keys(WALDJSON.arten).length + " Arten" : "nicht da"'));
E(`window.WD = GPWALD.daten({ db: GPLAN.data.db, wald: WALDJSON }); 0`);
const zeile = (n, R, ms) => {
  const K = Object.values(R.je).filter(k => !k.heute);
  console.log(
    `${n}: ${K.length} Pflanzen, ${Object.values(R.je).length - K.length} Bäume von heute, ${R.paare.length} Paare, ${Math.round(R.essen.kg)} kg, ${R.tiere.filter(t => t.stand === 'wohnt').length} Tiere, ${ms.toFixed(0)} ms\n   ${R.saetze.kurz}`
  );
  for (const k of K) if (k.saetze.some(s => /undefined|NaN/.test(s))) FUND.push(n + ': ' + k.saetze.join(' '));
  for (const v of R.essen.vorsicht) console.log('   Vorsicht: ' + v.was);
};
const rechne = (n, plan) => {
  E(`window.WE = { daten: WD, site: GPLAN.site(), jahr: 5, pflanzen: ${plan}.pflanzen.map((q, i) => ({ key: 'p' + i, id: q.id, x: q.x, y: q.y })),
    bauten: ${plan}.items.map((it, i) => ({ key: 'bau:' + i, typ: it.typ, name: it.name, x: it.x, y: it.y, az: it.az, o: it.o,
      P: it.o && it.o.f ? GBFORM.welt(it, GBFORM.umriss(it.o.f)).map(p => [p[0], p[1]]) : null,
      arten: window.GGBLUETE && GGBLUETE.arten && /beet|gewaechshaus/.test(it.typ) ? GGBLUETE.arten(GBAU.built(it)) : null })) }; 0`);
  const t = performance.now();
  E('window.WR = GPWALD.rechne(WE); 0');
  const ms = performance.now() - t;
  zeile(n, J('WR'), ms);
  const t2 = performance.now(),
    p = J(`GPWALD.platz(WE, 'goumi')`);
  console.log(
    `   Goumi: ${p ? `${p.x}/${p.y} – ${p.satz}` : 'kein Platz'} (${(performance.now() - t2).toFixed(0)} ms)`
  );
};
rechne('Heute', '({ pflanzen: [], items: [] })');
for (const n of namen) {
  E(
    `window.WI = GBIDEEN.erzeuge(Object.assign({ gestalt: '${n}', zeit: 1e9, seed: ((GBIDEEN.D.GAERTEN.find(g => g.id === '${n}') || {}).beste || [1])[0] }, GBIDEEN.quelle())); 0`
  );
  if (!E('!!window.WI')) FUND.push(n + ': kein Garten');
  else rechne(n, 'WI');
}
for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 300));
for (const f of FUND) console.log('FUND ' + f);
console.log('ENDE ' + JSON.stringify({ funde: FUND.length }));
process.exit(FUND.length ? 1 : 0);
