// entwurf (src/entwurf/): whole gardens for any plot. Fourteen invented plots and random ones (entwurf_muster.js), every idea on every plot: the whole ground has a use, nothing lies over
// the border or in a house, every room can be reached; answers, signs on the plan and ready-made corners do what they say; what comes out as things of the 3D garden is known to the
// program, and its advisers have nothing serious against it. Run: node --test viz3/test/unit/entwurf.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { ENTLAGE } from '../../src/entwurf/entwurf_lage.js';
import { ENTKONZEPT } from '../../src/entwurf/entwurf_konzept.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
import { ENTFRAGEN } from '../../src/entwurf/entwurf_fragen.js';
import { ENTECKEN } from '../../src/entwurf/entwurf_ecken.js';
import { ENTPFLANZ } from '../../src/entwurf/entwurf_pflanzung.js';
import { ENTDINGE } from '../../src/entwurf/entwurf_dinge.js';
import { ENTBILD } from '../../src/entwurf/entwurf_bild.js';
import { ENTWORTE } from '../../src/entwurf/entwurf_worte.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBSZDATEN } from '../../src/gbau/gb_szenen_daten.js';
import { GBSZENEN } from '../../src/gbau/gb_szenen.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gg/gg_alltag_dinge.js'; // (bins, bicycles, letterbox: both pages have them)
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';

const PF = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../extra/pflanzen/dist/gartenplaner/'),
  J = f => JSON.parse(fs.readFileSync(path.join(PF, f), 'utf8')),
  // (the plants as the page has them: with those of grund/klima/arten_neu.js, gplan/gplan.js)
  PFL = J('pflanzen.json'),
  DB = GPMODEL.index({
    pflanzen: { ...PFL, arten: [...PFL.arten, ...ARTENNEU.arten] },
    regeln: J('regeln.json'),
    gilden: J('gilden.json'),
  }),
  K = id => ENTKONZEPT.KONZEPTE.find(k => k.id === id),
  alle = f => ENTKONZEPT.KONZEPTE.map(f),
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  zeichne = (site, id, a = {}, o = {}, info) => ENTWURF.zeichne(ENTWURF.lies(site, info), K(id), a, { streng: true, versuche: 1, ...o }); // prettier-ignore
GBIDEEN.dinge = GGDATEN;

// what must hold for every design on every plot
function pruefe(D, wo) {
  const { L } = D,
    site = L.site,
    bd = site.boundary,
    z = D.guete.teile;
  // the whole plot
  const ganz = z.find(t => t.id === 'ganz');
  assert.ok(ganz.wert > 0.4, `${wo}: ${ganz.satz}`);
  // no figure over the border or in a house (a hand's breadth is the raster)
  for (const f of [...D.flaechen, ...D.beete]) {
    if (!f.P || f.bestand) continue;
    const P = f.P.some(p => !p[2]) ? GBFORM.kurve(f.P, true, 0.4) : f.P;
    for (const p of P) {
      assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]), `${wo}: ${f.id} hat keine Zahl`);
      assert.ok(GBFORM.abstand(bd, p[0], p[1]) > -0.75, `${wo}: ${f.name} ragt ${(-GBFORM.abstand(bd, p[0], p[1])).toFixed(2)} m über die Grenze`); // prettier-ignore
    }
    const m = P.filter(p => site.buildings.some(b => GBFORM.abstand(b.foot, p[0], p[1]) > 0.75)).length;
    assert.ok(m === 0, `${wo}: ${f.name} liegt in einem Haus (${m} Punkte)`);
  }
  // trees: trunk on the plot, never in a house, as far from the border as the careful rule asks
  for (const b of D.baeume) {
    assert.ok(GBFORM.abstand(bd, b.x, b.y) > ENTPFLANZ.abstandAllgemein(b.h) - 0.45, `${wo}: ${b.name} steht ${GBFORM.abstand(bd, b.x, b.y).toFixed(2)} m von der Grenze`); // prettier-ignore
    assert.ok(!site.buildings.some(q => GBFORM.abstand(q.foot, b.x, b.y) > -b.r * 0.9), `${wo}: ${b.name} wächst ins Haus`); // prettier-ignore
  }
  for (const s of D.straeucher) assert.ok(GBFORM.abstand(bd, s.x, s.y) > 0.2, `${wo}: ${s.name} steht auf der Grenze`);
  // huts stand on the plot and in no other house
  for (const b of D.bauten) for (const p of b.P) assert.ok(GBFORM.abstand(bd, p[0], p[1]) > 0.2 && !site.buildings.some(q => GBFORM.drin(q.foot, p[0], p[1])), `${wo}: ${b.name}`); // prettier-ignore
  // the big rooms have a way
  assert.ok(!D.guete.maengel.some(m => /führt kein Weg/.test(m)), `${wo}: ${D.guete.maengel.join(' ')}`);
  // a reason names the same square metres as the line above it
  for (const w of D.text.warum) {
    const m = w.m2 && /(\d+) m²/.exec(w.satz);
    if (m) assert.equal(+m[1], w.m2, `${wo}: ${w.was}: ${w.satz}`);
  }
  // the picture has no holes in its numbers
  const svg = ENTBILD.plan(D, { b: 400 });
  assert.ok(/^<svg/.test(svg) && !/NaN|undefined|Infinity/.test(svg), `${wo}: im Plan steht keine Zahl`);
}

test('fourteen plots, every idea: whole, inside, reachable – and every plot gets gardens to choose from', () => {
  for (const o of ENTMUSTER.ORTE) {
    const site = ENTMUSTER.ort(o.id),
      L = ENTWURF.lies(site),
      D = alle(k => ENTWURF.zeichne(L, k, {}, { streng: true, versuche: 1 }));
    // (only the axis may say: there is no room for me here)
    D.forEach((d, i) =>
      assert.ok(d || ENTKONZEPT.KONZEPTE[i].id === 'achse', `${o.id}: ${ENTKONZEPT.KONZEPTE[i].id} fehlt`)
    );
    const G = D.filter(Boolean);
    assert.ok(G.length >= 6 && Math.max(...G.map(d => d.guete.punkte)) >= 80, `${o.id}: ${G.map(d => d.guete.punkte)}`);
    for (const d of G) pruefe(d, `${o.id}/${d.K.id}`);
    assert.ok(L.befund.length >= 2 && L.befund.every(b => b.satz.endsWith('.') && b.folge.endsWith('.')), o.id);
  }
});

// (the whole field: ENTW_ZUFALL=300 node --test viz3/test/unit/entwurf.test.mjs – every idea on three hundred plots, some minutes)
const VIEL = +(process.env.ENTW_ZUFALL || 0);
test('plots by chance, any direction, slope and latitude', () => {
  for (let n = 100; n < 100 + (VIEL || 22); n++) {
    const site = ENTMUSTER.zufall(n),
      L = ENTWURF.lies(site),
      A = ENTWURF.liste(L).slice(0, VIEL ? 7 : 2);
    for (const a of A) {
      const D = ENTWURF.zeichne(L, a.K, {}, { streng: true, versuche: 1 });
      if (D) pruefe(D, `Zufall ${n}/${a.K.id}`);
      else assert.equal(a.K.id, 'achse');
    }
  }
});

test('the same plot and the same answers give the same garden, another version another one', () => {
  const s = () => ENTMUSTER.ort('siedlung'),
    j = D => JSON.stringify([D.flaechen.map(f => [f.id, f.P, f.linie]), D.baeume, D.straeucher, D.bauten]);
  const a = j(zeichne(s(), 'fluss'));
  assert.equal(a, j(zeichne(s(), 'fluss')));
  assert.notEqual(a, j(zeichne(s(), 'fluss', {}, { variante: { spiegel: true, rand: 0.75 } })));
  // … and one idea looks different on another plot
  assert.notEqual(a, j(zeichne(ENTMUSTER.ort('hang'), 'fluss')));
});

test('what somebody asks for is there', () => {
  const D = zeichne(ENTMUSTER.ort('siedlung'), 'klar', { wer: ['kinder', 'gaeste'], wofuer: ['gemuese', 'feuer', 'obst'], haus: 'sauna' }, { versuche: 4 }); // prettier-ignore
  assert.ok(D.raum.spiel && D.raum.kueche && D.raum.haeuschen && (D.raum.feuer || D.raum.ziel.feuerschale), Object.keys(D.raum).join(' ')); // prettier-ignore
  assert.ok(
    D.baeume.some(b => b.wozu === 'obst'),
    'Obst'
  );
  assert.ok(!D.raum.wasser, 'kein Teich, wo kleine Kinder sind');
  // a sauna keeps three metres to the border
  const h = D.bauten.find(b => b.typ === 'saunahaus');
  assert.ok(
    Math.min(...h.P.map(p => GBFORM.abstand(D.L.site.boundary, p[0], p[1]))) > 2.6,
    'Sauna zu nah an der Grenze'
  );
  // little time: less lawn, less work
  const wenig = zeichne(ENTMUSTER.ort('siedlung'), 'klar', { pflege: 'wenig' }),
    viel = zeichne(ENTMUSTER.ort('siedlung'), 'klar', { pflege: 'viel' });
  assert.ok(wenig.guete.zahlen.stundenJahr < viel.guete.zahlen.stundenJahr * 0.85, `${wenig.guete.zahlen.stundenJahr} gegen ${viel.guete.zahlen.stundenJahr}`); // prettier-ignore
  // no steps, firm ground, wide enough
  const alt = zeichne(ENTMUSTER.ort('siedlung'), 'fluss', { wer: ['alt'] });
  for (const f of alt.flaechen.filter(x => x.art === 'weg' && x.wart !== 'tritt')) assert.ok(f.b >= 1.3 && f.belag === 'platten', `${f.name} ${f.b} ${f.belag}`); // prettier-ignore
  // a dog: a fence all round, open at the gate
  const hund = zeichne(ENTMUSTER.ort('siedlung'), 'klar', { wer: ['hund'] }),
    lang = hund.zaun.reduce((s, Z) => s + GBFORM.laenge(Z), 0),
    um = GBFORM.laenge([...hund.L.site.boundary, hund.L.site.boundary[0]]);
  assert.ok(lang > um * 0.9 && lang < um - 1, `${lang.toFixed(1)} von ${um.toFixed(1)} m`);
  // ways and terrace of today may go
  const neu = zeichne(ENTMUSTER.ort('siedlung'), 'klar', { bestand: 'wege' });
  assert.ok(
    !neu.flaechen.some(f => f.bestand) &&
      neu.L.rueckbau.terrasse === 1 &&
      neu.text.warum.some(w => w.was === 'Kommt weg')
  );
  // every answer of every question is accepted, on every kind of plot
  for (const f of ENTFRAGEN.FRAGEN) for (const q of f.opt) for (const o of ['reihenhaus', 'schrebergarten']) pruefe(zeichne(ENTMUSTER.ort(o), 'klar', { [f.id]: f.viele ? [q.id] : q.id }), `${o} ${f.id}=${q.id}`); // prettier-ignore
});

test('what somebody points at is heard', () => {
  const site = ENTMUSTER.ort('siedlung'),
    bei = (D, r) => D.raum[r] && D.L.R.welt(...D.raum[r].m);
  // wet ground: there the pond goes
  const N = [5, -30],
    nass = zeichne(site, 'fluss', { wofuer: ['wasser'] }, { versuche: 3 }, { nass: [N] });
  assert.ok(
    weit(bei(nass, 'wasser'), N) < 4.5,
    `Teich ${weit(bei(nass, 'wasser'), N).toFixed(1)} m von der nassen Stelle`
  );
  // free ground: nothing stands on it, nothing taller than a hand grows there
  const F = [-3, -27],
    frei = zeichne(site, 'wild', {}, { versuche: 2 }, { frei: [F] });
  assert.ok(
    ![...frei.baeume, ...frei.straeucher].some(b => weit([b.x, b.y], F) < 2.2) && frei.flaechen.some(f => f.frei)
  );
  // a view: no crown between terrace and view
  const B = [0, -40],
    blick = zeichne(site, 'fluss', {}, { versuche: 2 }, { blick: [B] }),
    t = GBFORM.mitte(blick.terrasse.P);
  for (const b of blick.baeume) {
    const l = weit(t, B),
      s = Math.max(0, Math.min(1, ((b.x - t[0]) * (B[0] - t[0]) + (b.y - t[1]) * (B[1] - t[1])) / (l * l)));
    assert.ok(
      weit([b.x, b.y], [t[0] + s * (B[0] - t[0]), t[1] + s * (B[1] - t[1])]) > b.r * 0.7,
      `${b.name} steht im Blick`
    );
  }
  // somebody looks in: something stands between
  const ein = zeichne(site, 'klar', {}, { versuche: 2 }, { einblick: [[11, -22]] });
  assert.ok(ein.baeume.some(b => b.wozu === 'schutz'));
  // the kitchen: the vegetables come nearer to it
  const K1 = [7, -12],
    a = zeichne(site, 'klar', { wofuer: ['gemuese'] }, { variante: {} }, { kueche: [K1] });
  assert.ok(weit(bei(a, 'kueche'), K1) < 14);
});

test('ready-made corners: known, with reasons, in and out again, nothing else moves', () => {
  const da = new Set(GBSZDATEN.SZENEN.map(s => s.id));
  for (const e of ENTECKEN.LISTE) assert.ok(da.has(e.id), `Ecke ${e.id} gibt es nicht`);
  const D = zeichne(ENTMUSTER.ort('siedlung'), 'fluss', {}, { versuche: 2 }),
    P = ENTWURF.ecken(D, 12);
  // (the quietest spot of this plot is the fire's by now: what looks for calm and evening sun finds no second one as good)
  assert.ok(P.length >= 4 && P.every(p => p.satz.endsWith('.') && p.wert > 0.4), P.map(p => p.E.id).join(' '));
  const E = ENTWURF.mitEcke(D, P[0].E.id, P[0].ort),
    e = E.raum['ecke-' + P[0].E.id];
  assert.ok(e && weit(e.ort, P[0].ort) < 2.5);
  pruefe(E, 'mit Ecke');
  assert.deepEqual(E.raum.mitte.P, D.raum.mitte.P);
  const O = ENTWURF.ohneEcke(E, P[0].E.id);
  assert.equal(JSON.stringify(O.flaechen.map(f => f.P)), JSON.stringify(D.flaechen.map(f => f.P)));
  assert.ok(ENTDINGE.idee(E).ecken.length === 1 && !ENTDINGE.idee(E).items.some(i => /^ent-ecke/.test(i.st)));
  // … as things of the 3D garden: with the program's own corners, each with all that makes it one, inside the plot, on the place it was given
  for (const o of ['siedlung', 'altbestand', 'hang'])
    for (const G of [
      zeichne(ENTMUSTER.ort(o), 'fluss', {}, { versuche: 1 }),
      zeichne(ENTMUSTER.ort(o), 'klar', {}, { versuche: 1 }),
    ])
      for (const p of ENTWURF.ecken(G, 30)) {
        const X = ENTWURF.mitEcke(G, p.E.id, p.ort);
        if (!X) continue;
        const I = ENTDINGE.idee(X, { kat: GBKAT.typ, szenen: GBSZENEN }),
          c = I.ecken[0],
          l = GBSZENEN.baue(c.id, { g: c.g, k: 0 }),
          da = I.items.filter(i => i.st === 'ent-ecke-' + c.id),
          wo = `${o}/${p.E.id}`;
        for (const t of l.teile.filter(x => x.kern))
          assert.ok(
            da.some(i => i.typ === t.typ),
            `${wo}: ohne ${t.name}`
          );
        assert.ok(
          da.length >= l.teile.length * 0.7,
          `${wo}: ${da.length} von ${l.teile.length} Teilen, es fehlt ${c.fehlt}`
        );
        for (const i of [...da, ...I.pflanzen.filter(q => q.st === 'ent-ecke-' + c.id)]) assert.ok(GBFORM.drin(G.L.site.boundary, i.x, i.y) && weit([i.x, i.y], c.x != null ? [c.x, c.y] : c.ort) < l.r + c.r, `${wo}: ${i.typ || i.id} liegt abseits`); // prettier-ignore
      }
});

test('plants: known to the database, as big as there, apples and pears never alone', () => {
  for (const T of [ENTPFLANZ.BAEUME, ENTPFLANZ.STRAUCH, { karg: ENTPFLANZ.KARG }])
    for (const [g, L] of Object.entries(T))
      for (const [id, , b, h] of L) {
        const p = DB.byId.get(id);
        assert.ok(p, `${g}: ${id} fehlt in der Datenbank`);
        assert.ok(b >= p.breite_m[0] * 0.95 && b <= p.breite_m[1] * 1.05 && h >= p.hoehe_m[0] * 0.95 && h <= p.hoehe_m[1] * 1.05, `${id}: ${b} × ${h}, Datenbank ${p.breite_m} × ${p.hoehe_m}`); // prettier-ignore
      }
  for (let n = 1; n < 15; n++)
    for (let s = 0; s < 4; s++) {
      const S = ENTPFLANZ.sorten(n, s).map(w => w[0]);
      assert.equal(S.length, n);
      for (const id of S) {
        const b = DB.byId.get(id).befruchtung;
        // (the database names a partner by its id or by its variety)
        if (b.selbstfruchtbar === 'nein') assert.ok(S.some(x => x !== id && (b.befruchter.includes(x) || b.befruchter.includes(DB.byId.get(x).sorte))), `${n} Bäume: ${id} bleibt ohne Befruchter`); // prettier-ignore
      }
    }
  // a plant the place forbids is passed over
  const D = zeichne(ENTMUSTER.ort('altbestand'), 'wild', {}, { darf: id => id !== 'hasel' && id !== 'kornelkirsche' });
  assert.ok(![...D.baeume, ...D.straeucher].some(p => p.id === 'hasel' || p.id === 'kornelkirsche'));
  // … and the law of a place is asked with height, kind and plant
  const gefragt = new Set();
  for (const o of ['altbestand', 'hang']) zeichne(ENTMUSTER.ort(o), 'wild', {}, { abstand: (h, art, id) => (gefragt.add(art + (id ? '!' : '')), h > 3 ? 2 : 0.5) }); // prettier-ignore
  assert.ok(gefragt.has('baum!') && gefragt.has('strauch!') && gefragt.has('hecke'), [...gefragt].join(' '));
  // a state that wants a hedge a metre and a half away gets it there
  for (const o of ['altbestand', 'siedlung', 'dreieck']) {
    const H = zeichne(ENTMUSTER.ort(o), 'klar', {}, { versuche: 1, abstand: (h, art) => (art === 'hecke' ? 1.5 : ENTPFLANZ.abstandAllgemein(h)) }); // prettier-ignore
    for (const h of H.hecken.filter(x => x.art !== 'buchs')) for (const p of h.L) assert.ok(GBFORM.abstand(H.L.site.boundary, p[0], p[1]) > 1.4, `${o}: Hecke ${GBFORM.abstand(H.L.site.boundary, p[0], p[1]).toFixed(2)} m von der Grenze`); // prettier-ignore
  }
});

test('south of the equator the noon sun stands in the north, and the greenhouse looks there', () => {
  assert.ok(Math.abs(ENTLAGE.sonnenstand(51, 20, 12).az - 180) < 1);
  const s = ENTLAGE.sonnenstand(-34, -20, 12).az;
  assert.ok(s < 1 || s > 359, String(s));
  for (const [o, az] of [
    ['sued', 0],
    ['siedlung', 180],
  ]) {
    // prettier-ignore
    const D = zeichne(ENTMUSTER.ort(o), 'klar', { haus: 'gewaechs' }),
      g = D.bauten.find(b => b.typ === 'gewaechshaus'),
      vorn = (g.az + 270) % 360; // (a thing looks towards its az less a right angle)
    assert.ok(Math.min(Math.abs(vorn - az), 360 - Math.abs(vorn - az)) < 46 && g.w > g.d, `${o}: ${vorn}`);
  }
});

test('drawn step by step, so that a page stays awake', () => {
  const g = ENTWURF.schritte(ENTWURF.lies(ENTMUSTER.ort('reihenhaus')), K('klar'), {}, { versuche: 3 });
  let n = 0,
    s = g.next();
  while (!s.done) {
    n++;
    s = g.next();
  }
  assert.ok(n >= 3 && s.value.guete.punkte > 60);
});

test('as things of the 3D garden: known types, no numbers missing, and the advisers have nothing serious against it', () => {
  const typen = new Set(GBKAT.TYPEN.map(t => t.id)),
    // the law by the plant's own category, as a page should ask it
    recht = (h, art, id) => (id && DB.legal.get(DB.byId.get(id).nachbarrecht) ? DB.legal.get(DB.byId.get(id).nachbarrecht).abstand_m : ENTPFLANZ.abstandAllgemein(h)); // prettier-ignore
  for (const o of ['siedlung', 'doppelhaus', 'schrebergarten', 'breit', 'ecke'])
    for (const id of ['klar', 'fluss', 'kreise', 'ernte', 'diagonal']) {
      const site = ENTMUSTER.ort(o),
        D = zeichne(site, id, {}, { versuche: 2, abstand: recht }),
        I = ENTDINGE.idee(D);
      assert.ok(I.items.length > 20, `${o}/${id}: nur ${I.items.length} Dinge`);
      assert.ok(!/null|NaN/.test(JSON.stringify([I.items, I.pflanzen])), `${o}/${id}: eine Zahl fehlt`);
      for (const it of I.items) {
        assert.ok(it.typ === 'ding' || typen.has(it.typ), `${o}/${id}: ${it.typ} kennt das Programm nicht`);
        if (it.typ === 'ding') assert.ok(it.o.moebel.every(m => GGDATEN.byId.has(m.d)), `${o}/${id}: ${JSON.stringify(it.o.moebel)}`); // prettier-ignore
        // what is clearly longer one way lies the way its outline says (two sun loungers lay across each other)
        if (it.typ === 'ding' && it.o.moebel.length === 1) {
          const [w, , d] = GGDATEN.byId.get(it.o.moebel[0].d).mass;
          if (Math.max(w, d) > 1.3 * Math.min(w, d)) assert.equal(it.o.w > it.o.d, w > d, `${o}/${id}: ${it.o.moebel[0].d} ${it.o.w} × ${it.o.d}, itself ${w} × ${d}`); // prettier-ignore
        }
        if (it.o.f) assert.ok(it.o.f.p.length <= 80, `${o}/${id}: ${it.typ} hat ${it.o.f.p.length} Punkte`);
      }
      // (a round line must not swing out over the border)
      for (const it of I.items) {
        const B = GBIDEEN.bau(it.typ, it.o),
          P = !B ? [] : B.facts.flaeche || it.o.f ? GBREGELN.grundriss(it, B) : GBREGELN.corners(it, [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy]); // prettier-ignore
        for (const p of P) assert.ok(GBFORM.abstand(site.boundary, p[0], p[1]) > -0.02, `${o}/${id}: ${it.typ} ${it.st} ragt über die Grenze`); // prettier-ignore
      }
      const W = GBIDEEN.pruefe(I, site, DB, {}).filter(m => m.lvl === 'warn' && !m.ok);
      assert.ok(W.length === 0, `${o}/${id}: ${W.map(w => w.text).join(' | ')}`);
    }
});

test('every sentence is whole, goes through one translator with its numbers apart, and has its English', () => {
  const S = new Set(),
    falsch = [];
  ENTWORTE.sprache((satz, werte) => {
    S.add(satz);
    // (a finished number inside a fixed text would be a new sentence for every plot)
    if (/\d{2,}/.test(satz.replace(/1,20 m|45 Grad/, ''))) falsch.push(satz);
    return satz.replace(/\{(\w+)\}/g, (g, k) =>
      werte && werte[k] !== undefined ? werte[k] : (falsch.push(satz + ' ohne ' + k), g)
    );
  });
  try {
    const zeichen = { kueche: [[2, -2]], eingang: [[0, 8]], blick: [[3, -28]], einblick: [[9, -20]], nass: [[-6, -20]], laut: [[9, 4]], frei: [[0, -22]] }; // prettier-ignore
    for (const o of ['siedlung', 'hang', 'reihenhaus', 'schrebergarten', 'sued', 'altbestand', 'bauernhof', 'hinten'])
      for (const k of ['klar', 'fluss', 'kreise', 'achse', 'ernte', 'diagonal', 'wild']) {
        const D = zeichne(ENTMUSTER.ort(o), k, { wer: ['kinder', 'hund'], wofuer: ['feuer', 'obst'], bestand: 'wege' }, {}, { einblick: [[9, -20]], frei: [[0, -22]] }); // prettier-ignore
        if (!D) continue;
        ENTWURF.ecken(D, 6);
        ENTBILD.plan(D, { zeichen });
        for (const w of [...D.text.warum.map(x => x.satz), ...D.guete.teile.map(x => x.satz), ...D.guete.maengel, ...D.L.befund.flatMap(b => [b.satz, b.folge]), D.text.idee]) assert.ok(/[.!?]$/.test(w) && !/undefined|NaN|\{/.test(w), `${o}/${k}: ${w}`); // prettier-ignore
      }
  } finally {
    ENTWORTE.sprache();
  }
  assert.deepEqual([...new Set(falsch)], []);
  assert.ok(S.size > 90, String(S.size));
  assert.equal(ENTWORTE.T('{a} m und {b} m²', { a: 1.25, b: 1200 }), '1,3 m und 1.200 m²');
  // what stands in tables, and what the window says by itself
  for (const f of ENTFRAGEN.FRAGEN) [f.frage, f.warum, ...f.opt.map(q => q.name)].forEach(x => S.add(x));
  for (const z of ENTFRAGEN.ZEIGEN) [z.name, z.satz].forEach(x => S.add(x));
  for (const e of ENTECKEN.LISTE) [e.name, e.kurz].forEach(x => S.add(x));
  for (const v of ENTVORLAGEN.LISTE) [v.name, v.amBach, v.idee, v.mitte && v.mitte.name].forEach(x => x && S.add(x));
  const ordner = new URL('../../src/entwurf/', import.meta.url);
  // (why a template suits a plot better or worse than its lines alone: [1.12, 'sentence'])
  for (const m of fs.readFileSync(new URL('entwurf_vorlagen.js', ordner), 'utf8').matchAll(/\[\d(?:\.\d+)?, '([^']+[.!])'\]/g)) S.add(m[1]); // prettier-ignore
  for (const f of fs.readdirSync(ordner))
    for (const m of fs.readFileSync(new URL(f, ordner), 'utf8').replace(/^\s*\/\/.*$/gm, '').matchAll(/\bT\(\s*'([^'\\]+)'/g)) S.add(m[1]); // prettier-ignore
  const EN = JSON.parse(fs.readFileSync(new URL('../../extra/entwurf/englisch.json', import.meta.url), 'utf8')),
    luecken = x => [...x.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join(); // prettier-ignore
  assert.deepEqual([...S].filter(x => !EN[x]), [], 'without English'); // prettier-ignore
  assert.deepEqual(Object.keys(EN).filter(x => luecken(x) !== luecken(EN[x])), [], 'other places than the German'); // prettier-ignore
});
