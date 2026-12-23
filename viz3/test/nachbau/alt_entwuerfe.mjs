// v25-haerte: plans as an older version saved them (viz3/test/unit/fixtures/entwuerfe_alt.json) – made by that version's own code, so that „an old plan still
// opens“ is tried on what really lies in Falko's browser. Once per version, with its sources unpacked somewhere:
//   git archive <commit> viz3/src viz3/test/unit viz3/extra/pflanzen viz3/site.json | tar -x -C /tmp/alt/V22h
//   ln -s $PWD/viz3/node_modules /tmp/alt/V22h/viz3/node_modules
//   node viz3/test/nachbau/alt_entwuerfe.mjs /tmp/alt/V22h V22h ba8cd5a
// A plan of a version: draft A one of every type it had – as it comes, then with every choice made otherwise –, drafts B and C two gardens it drew itself,
// the garden of today changed (a building moved, one taken away, one painted, trees felled), names, plants. Exactly what GBAU.save wrote: only options that
// differ from the type's own.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [dir, name, commit = ''] = process.argv.slice(2),
  R = path.resolve(dir) + '/viz3/',
  ZIEL = fileURLToPath(new URL('../unit/fixtures/entwuerfe_alt.json', import.meta.url)),
  hol = async p => import('file://' + R + 'src/' + p),
  { GBKAT } = await hol('gbau/gb_katalog.js'),
  { GBIDEEN } = await hol('gbau/gb_ideen.js'),
  { GPMODEL } = await hol('gplan/gplan_model.js'),
  J = f => JSON.parse(fs.readFileSync(R + f, 'utf8')),
  SITE = J('test/unit/fixtures/garten_site0.json'),
  DB = GPMODEL.index({
    pflanzen: J('extra/pflanzen/dist/gartenplaner/pflanzen.json'),
    regeln: J('extra/pflanzen/dist/gartenplaner/regeln.json'),
    gilden: J('extra/pflanzen/dist/gartenplaner/gilden.json'),
  });
let a = 20261223;
const zufall = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  aus = L => L[Math.floor(zufall() * L.length)],
  r1 = v => Math.round(v * 10) / 10;
// what an older GBAU kept of a thing's options
const sparsam = (typ, o) => {
  const full = GBKAT.opts(typ, o),
    def = GBKAT.typ(typ).def,
    r = {};
  for (const k of Object.keys(full)) if (full[k] !== def[k]) r[k] = full[k];
  return r;
};
function anders(T) {
  const fest = new Set(T.fest || []),
    o = {},
    ids = L => L.map(e => e.id),
    nimm = (k, L) => {
      if (!fest.has(k)) o[k] = aus(L.filter(v => v !== T.def[k]));
    };
  for (const k of ['w', 'd', 'h']) o[k] = r1(T.lim[k][0] + (T.lim[k][1] - T.lim[k][0]) * zufall());
  if (T.kind === 'haus') nimm('dach', ids(GBKAT.DACH));
  nimm('farbe', ids(GBKAT.FARBEN));
  nimm('deck', ids(GBKAT.DECKUNG));
  nimm('wand', ids(GBKAT.WAENDE));
  nimm('tuer', ids(GBKAT.TUEREN));
  nimm('tuerpos', ['links', 'mitte', 'rechts']);
  nimm('fenster', ids(GBKAT.FENSTER));
  nimm('veranda', [0, 1.2, 1.8, 2.4]);
  nimm('fund', ids(GBKAT.FUNDAMENTE).slice(0, 4));
  nimm('regen', [true, false]);
  if (T.kind === 'haus' || T.kind === 'offen') o.alter = aus(['grau', 'moos']);
  for (const e of T.wahl || []) o[e.k] = aus(e.opt).id;
  if (zufall() < 0.3) o.jahr = 2027 + Math.floor(zufall() * 4);
  if (zufall() < 0.3) o.stand = aus(['idee', 'geplant', 'gebaut']);
  if (T.kind === 'haus' && zufall() < 0.4)
    o.moebel = [
      { d: 'stuhl', x: 0.4, y: 0.2, az: 90 },
      { d: 'tisch', x: -0.3, y: 0.2, az: 0 },
    ];
  return o;
}
const items = [];
let id = 1,
  n = 0;
for (const T of GBKAT.TYPEN)
  for (const o of [{}, anders(T)]) {
    // side by side over the plot; where exactly does not matter for opening it
    items.push({
      id: id++,
      typ: T.id,
      x: r1(-10 + (n % 11) * 2.3),
      y: r1(-42 + Math.floor(n / 11) * 6.1),
      az: [270, 0, 90, 180, 15][n % 5],
      o: sparsam(T.id, o),
    });
    n++;
  }
// cables and pipes between the devices, as that version's own tool laid them (since V24): of every net the first three pairs that fit
const KERN = path.join(R, 'src/vs/vs_kern.js');
let leitungen = 0;
if (fs.existsSync(KERN)) {
  const { VSKERN } = await hol('vs/vs_kern.js'),
    N = VSKERN.netz(items, SITE),
    A = [...N.knoten.values()].flatMap(k => (k.anschl || []).map(q => ({ id: k.id, q }))),
    je = {};
  for (const v of A.filter(e => !e.q.ein))
    for (const z of A.filter(e => e.q.ein && e.q.netz === v.q.netz && e.id !== v.id)) {
      if ((je[v.q.netz] = je[v.q.netz] || new Set()).size >= 3 || je[v.q.netz].has(z.id)) continue;
      const L = VSKERN.leitung(N, v.q.netz, [v.id, v.q.id], [z.id, z.q.id]);
      if (!L) continue;
      je[v.q.netz].add(z.id);
      items.push({ id: id++, typ: L.typ, x: L.x, y: L.y, az: L.az, o: L.o });
      leitungen++;
    }
}
const garten = (thema, saat) => {
  const e = GBIDEEN.erzeuge({ site: SITE, db: DB, thema, seed: saat, dichte: 0.5, zeit: 1e9 });
  return {
    name: e.name,
    items: e.items.map((it, i) => ({
      id: i + 1,
      typ: it.typ,
      x: r1(it.x),
      y: r1(it.y),
      az: it.az,
      o: sparsam(it.typ, it.o),
    })),
    pfl: e.pflanzen.map(p => ({ id: p.id, x: p.x, y: p.y, jahr: 2026 })),
  };
};
const TH = GBIDEEN.THEMEN.map(t => t.id),
  B = garten(TH[0], 3),
  C = garten(TH[TH.length - 1], 5),
  best = {
    garage: { weg: true },
    holzhaus: { dx: 0.6, dy: -0.4, da: 0 },
    umbau: { bungalow: { farbe: 'rot' } },
    baeume: [3, 7],
  },
  plan = {
    v: 1,
    nid: id,
    items,
    best,
    entw: {
      cur: 'A',
      rest: {
        B: { items: B.items, nid: B.items.length + 1, best: {}, pfl: B.pfl },
        C: { items: C.items, nid: C.items.length + 1, best: {}, pfl: C.pfl },
      },
      namen: { A: 'Alles aus ' + name, B: B.name, C: C.name },
    },
  };
const alt = fs.existsSync(ZIEL) ? JSON.parse(fs.readFileSync(ZIEL, 'utf8')) : {};
alt[name] = { commit, typen: GBKAT.TYPEN.length, plan };
fs.writeFileSync(
  ZIEL,
  JSON.stringify(alt)
    .replace(/"(V\d+\w)":\{"commit"/g, '\n"$1":{"commit"')
    .replace(/\{"id":/g, '\n{"id":') + '\n'
);
console.log(
  name,
  'Typen',
  GBKAT.TYPEN.length,
  'Dinge',
  items.length,
  'davon Leitungen',
  leitungen,
  'Gärten',
  B.name,
  B.items.length,
  '/',
  C.name,
  C.items.length,
  'KB',
  Math.round(fs.statSync(ZIEL).size / 1024)
);
