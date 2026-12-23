// Kann das so stehen, laufen, wachsen? Goes through every planned thing of the catalogue, every loose thing, the ready-made corners, the ten gardens and eight
// styles without a browser and lists what cannot be: parts that float, hot pipes on wood, gutters without a downpipe, doors that hit something, ways into walls …
//   node tools/pruef/sinn.mjs                       everything (about a minute)
//   node tools/pruef/sinn.mjs --nur bau,ding        only: bau | ding | raum | ecke | garten
//   node tools/pruef/sinn.mjs --nur wahl --typ laube  a building in every size, roof, door … one can choose (long for all of them, not part of a plain run)
//   node tools/pruef/sinn.mjs --typ sauna,hecke     only these things
//   node tools/pruef/sinn.mjs --bis 2               down to this severity (1 disturbs at once, 2 one notices, 3 a trifle; default 3)
//   node tools/pruef/sinn.mjs --json liste.json     the findings as a file as well
//   node tools/pruef/sinn.mjs --seeds 3             so many mixtures of every garden (default 1)
//   PAV_ROOT=/other/copy node tools/pruef/sinn.mjs --neu   another working copy, there only what this one does not have yet
// Ends with 1 as soon as there is a finding of severity 1 that BEKANNT does not explain.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { drei, pruefeDing } from './ding.mjs';
import { pruefeGarten } from './garten.mjs';
import { pruefeBau } from './stueck.mjs';
import { WURZEL, welt } from './welt.mjs';
// what looks wrong to the tool and is right: [type, kind of finding, part of the text, why]
export const BEKANNT = [
  ['platz-frei', 'schwebt', 'boden hält an nichts', 'ein Holzdeck auf Stelzlagern: ringsum bleibt eine Schattenfuge'],
];
const V = new URL('viz3/', WURZEL),
  lies = f => JSON.parse(fs.readFileSync(new URL(f, V), 'utf8'));
// what a module takes from the page's window without importing it (in the page everything is loaded): its module is loaded here as well
async function fenster(W, f) {
  const O = 'src/gbau/',
    s = fs.readFileSync(new URL('src/' + f, V), 'utf8'),
    N = [...new Set(s.match(/\bGB[A-Z0-9]{3,}\b/g))].filter(
      n => !(n in globalThis) && !new RegExp(`^import \\{[^}]*\\b${n}\\b|export const ${n}\\b`, 'm').test(s)
    );
  if (N.length)
    for (const d of fs.readdirSync(new URL(O, V)).filter(d => d.endsWith('.js'))) {
      const q = fs.readFileSync(new URL(O + d, V), 'utf8');
      if (N.some(n => q.includes(`window.${n} = ${n};`)))
        await W.hol('gbau/' + d).catch(e => console.error(`${d}: ${e.message}`));
    }
}
let M = null;
// the program's modules, once
export async function module() {
  if (M) return M;
  const W = await welt(),
    { GBBAU } = await W.hol('gbau/gb_bau.js'),
    { GBKAT } = await W.hol('gbau/gb_katalog.js'),
    { GB3D } = await W.hol('gbau/gb_3d.js'),
    { GBFORM } = await W.hol('gbau/gb_form.js'),
    { GBREGELN } = await W.hol('gbau/gb_regeln.js'),
    { GGDATEN } = await W.hol('gg/gg_dinge_daten.js'),
    { GBSZENEN } = await W.hol('gbau/gb_szenen.js'),
    { GBIDEEN } = await W.hol('gbau/gb_ideen.js'),
    { GPMODEL } = await W.hol('gplan/gplan_model.js'),
    { GPSUN } = await W.hol('gplan/gplan_sun.js');
  const { GBINNEN } = await W.hol('gbau/gb_innen.js');
  await fenster(W, 'gbau/gb_3d.js');
  GBIDEEN.dinge = GGDATEN;
  const P = 'extra/pflanzen/dist/gartenplaner/',
    DB = GPMODEL.index({
      pflanzen: lies(P + 'pflanzen.json'),
      regeln: lies(P + 'regeln.json'),
      gilden: lies(P + 'gilden.json'),
    });
  return (M = {
    GBBAU,
    GBKAT,
    GB3D,
    GBFORM,
    GBREGELN,
    GGDATEN,
    GBSZENEN,
    GBIDEEN,
    GPMODEL,
    GPSUN,
    GBINNEN,
    DB,
    K3: await drei(),
    site: lies('test/unit/fixtures/garten_site_echt.json'),
  });
}
const bekannt = f =>
  BEKANNT.find(b => (b[0] === '*' || b[0] === f.was.split('/')[0]) && b[1] === f.k && f.text.includes(b[2]));
export const bauten = (m, nur) =>
  m.GBKAT.TYPEN.filter(T => !nur || nur.includes(T.id)).flatMap(T =>
    pruefeBau(m.GBBAU.build(T.id, {}), m.GB3D.geoOf).map(f => ({ art: 'bau', was: T.id, ...f }))
  );
// … and what one can choose for it: every roof with every ridge in three sizes, every door, window, wall, covering, footing, and the choices of its own
export function varianten(m, T) {
  const D = T.def || {},
    L = [],
    haus = T.kind === 'haus' || T.id === 'sitzpavillon' || !!T.dachwahl,
    G = T.lim || {},
    gross = {
      klein: G.w ? { w: G.w[0], d: G.d[0], h: G.h[0] } : null,
      '': {},
      groß: G.w ? { w: G.w[1], d: G.d[1], h: G.h[1] } : null,
    },
    dazu = (n, o) => L.push([n, o]);
  for (const [n, g] of Object.entries(gross)) {
    if (!g) continue;
    if (n) dazu(n, g);
    if (haus && !(T.fest || []).includes('dach'))
      for (const dach of ['sattel', 'pult', 'flach'])
        for (const first of dach === 'flach' ? ['giebel'] : ['giebel', 'traufe'])
          dazu(`${dach} ${first} ${n}`.trim(), { ...g, dach, first });
  }
  if (haus) {
    for (const [k, W] of [
      ['tuer', m.GBKAT.TUEREN],
      ['fenster', m.GBKAT.FENSTER],
      ['wand', m.GBKAT.WAENDE],
      ['deck', m.GBKAT.DECKUNG],
      ['fund', m.GBKAT.FUNDAMENTE],
    ])
      for (const e of W || []) if (e.id !== D[k] && !(T.fest || []).includes(k)) dazu(`${k} ${e.id}`, { [k]: e.id });
    for (const tuerpos of ['links', 'rechts']) dazu(`tuerpos ${tuerpos}`, { tuerpos });
    for (const veranda of [1.2, 2]) dazu(`veranda ${veranda}`, { veranda });
    dazu('ohne Rinne', { regen: false });
  }
  for (const e of T.wahl || [])
    for (const q of e.opt || []) if (q.id !== D[e.k]) dazu(`${e.k} ${q.id}`, { [e.k]: q.id });
  // what the type does not take is what it was: once is enough
  const da = new Set([JSON.stringify(m.GBKAT.opts(T.id, {}))]);
  return L.filter(([, o]) => {
    const k = JSON.stringify(m.GBKAT.opts(T.id, o));
    return da.has(k) ? false : (da.add(k), true);
  });
}
export const wahlen = (m, nur, welche = /./) =>
  m.GBKAT.TYPEN.filter(T => !nur || nur.includes(T.id)).flatMap(T =>
    varianten(m, T).flatMap(([n, o]) => {
      if (!welche.test(n)) return [];
      try {
        return pruefeBau(m.GBBAU.build(T.id, o), m.GB3D.geoOf).map(f => ({ art: 'wahl', was: `${T.id}/${n}`, ...f }));
      } catch (e) {
        return [{ art: 'wahl', was: `${T.id}/${n}`, k: 'bricht', lv: 1, text: e.message, wo: [0, 0, 0], mass: 1 }];
      }
    })
  );
export const dinge = (m, nur) =>
  m.GGDATEN.DINGE.filter(d => (d.bau || !d.modell) && (!nur || nur.includes(d.id))).flatMap(d =>
    pruefeDing(m.GGDATEN, m.K3, d).map(f => ({ art: 'ding', was: d.id, ...f }))
  );
export const ecken = (m, nur, G = [0, 1, 2], K = [0, 1]) =>
  m.GBSZENEN.LISTE.filter(z => !nur || nur.includes(z.id)).flatMap(z =>
    G.flatMap(g =>
      K.flatMap(k => {
        const E = m.GBSZENEN.setze(m.GBSZENEN.baue(z.id, { g, k }), { x: 0, y: 0, az: 90 }, {}, {});
        return E.items
          ? pruefeGarten({ items: E.items, pflanzen: E.pflanzen || [] }, null, m).map(f => ({
              art: 'ecke',
              was: `${z.id}/${'kmg'[g]}${k}`,
              ...f,
            }))
          : [];
      })
    )
  );
export function garten(m, id, seed) {
  const S = [...m.GBIDEEN.D.GAERTEN, ...m.GBIDEEN.D.GESTALT].find(s => s.id === id);
  return m.GBIDEEN.erzeuge({ site: m.site, db: m.DB, gestalt: id, seed: seed ?? (S.beste || [1])[0], zeit: 1e9 });
}
export const gaerten = (m, nur, n = 1) =>
  [...m.GBIDEEN.D.GAERTEN, ...m.GBIDEEN.D.GESTALT]
    .filter(s => !nur || nur.includes(s.id))
    .flatMap(s =>
      (s.beste || [1])
        .slice(0, n)
        .flatMap(seed =>
          pruefeGarten(garten(m, s.id, seed), m.site, m).map(f => ({ art: 'garten', was: `${s.id}/${seed}`, ...f }))
        )
    );
// the furnished rooms: every building with every set of furniture, by the room adviser's own rules (gbau/gb_innen.js) – what he warns of must not be set
export const raeume = (m, nur) =>
  m.GBKAT.TYPEN.filter(T => !nur || nur.includes(T.id)).flatMap(T => {
    const R = (m.GBBAU.build(T.id, {}).innen || {}).raum;
    if (!R || !R.kind) return [];
    const S = new Set([
      ...Object.keys(m.GBINNEN.SAETZE[R.kind] || {}),
      ...(m.GBINNEN.raeume(T.id) || []).map(r => r.id),
    ]);
    return [...S].flatMap(einr => {
      const L = m.GBBAU.build(T.id, { einr }).innen.liste || [];
      return m.GBINNEN.pruefe(T.id, { einr }, L)
        .filter(w => w.lvl === 'warn')
        .map(w => ({
          art: 'raum',
          was: `${T.id}/${einr}`,
          k: 'raum',
          lv: 1,
          text: w.text,
          wo: w.i != null && L[w.i] ? [L[w.i].x, L[w.i].y] : [0, 0],
          mass: 1,
        }));
    });
  });
export const ordne = L =>
  L.map(f => ({ ...f, ok: (bekannt(f) || [])[3] })).sort(
    (a, b) =>
      !!a.ok - !!b.ok ||
      a.lv - b.lv ||
      a.art.localeCompare(b.art) ||
      a.k.localeCompare(b.k) ||
      a.was.localeCompare(b.was)
  );
async function start() {
  const A = process.argv.slice(2),
    w = n => (A.includes(n) ? A[A.indexOf(n) + 1] : null),
    nur = (w('--nur') || 'bau,ding,raum,ecke,garten').split(','),
    typ = w('--typ') ? w('--typ').split(',') : null,
    bis = +(w('--bis') || 3),
    m = await module(),
    t0 = performance.now(),
    T = {
      bau: 'Bauten',
      wahl: 'Bauten in jeder Wahl',
      ding: 'Dinge',
      raum: 'Eingerichtete Räume',
      ecke: 'Fertige Ecken',
      garten: 'Gärten und Stile',
    },
    L = [];
  for (const a of nur) {
    const t = performance.now(),
      R =
        a === 'bau'
          ? bauten(m, typ)
          : a === 'wahl'
            ? wahlen(m, typ)
            : a === 'ding'
              ? dinge(m, typ)
              : a === 'raum'
                ? raeume(m, typ)
                : a === 'ecke'
                  ? ecken(m, typ)
                  : gaerten(m, typ, +(w('--seeds') || 1));
    L.push(...R);
    console.log(
      `${T[a]}: ${R.length} Funde, davon ${R.filter(f => f.lv === 1).length} schwer (${((performance.now() - t) / 1000).toFixed(0)} s)`
    );
  }
  const O = ordne(L);
  for (const f of O)
    if (f.lv <= bis && !f.ok)
      console.log(`${f.lv}  ${f.k.padEnd(12)}${f.was.padEnd(20)}${f.text}  [${f.wo.join(' ')}]`);
  const E = O.filter(f => f.ok);
  if (E.length) console.log(`${E.length} geklärt (steht in BEKANNT).`);
  if (w('--json')) fs.writeFileSync(w('--json'), JSON.stringify(O, null, 1));
  const s = O.filter(f => f.lv === 1 && !f.ok).length;
  console.log(`${O.length} Funde in ${((performance.now() - t0) / 1000).toFixed(0)} s, ${s} schwer`);
  process.exit(s ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) start();
