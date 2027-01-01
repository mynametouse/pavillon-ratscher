// the printed sheet „Das Grundstück“ (grund/karte/lage_*.js, lageplan.js, gg/gg_papier_grund.js): are the hours of sun, the narrowest place and the square metres right, does it say the
// right things in every state, abroad and in a colony of allotments, and do the words on the map keep out of each other's way? With the real typefaces: viz3/test/planer_grundblatt.py
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const S = '../../src/';
const { GRUND } = await import(S + 'grund/grund_schema.js');
const { ENTWMUSTER } = await import(S + 'grund/entwuerfe/entw_muster.js');
const { KLIMA } = await import(S + 'grund/klima/klima.js');
const { LAGEBLATT } = await import(S + 'grund/karte/lage_blatt.js');
const { LAGEPLAN } = await import(S + 'grund/karte/lageplan.js');
const { LAGESONNE } = await import(S + 'grund/karte/lage_sonne.js');
const { LAGEWORTE } = await import(S + 'grund/karte/lage_worte.js');
const { LAGEZUGANG } = await import(S + 'grund/karte/lage_zugang.js');
const { LAND } = await import(S + 'grund/karte/laender.js');
const { GBFORM } = await import(S + 'gbau/gb_form.js');
const { GGPAPIERREIN: R } = await import(S + 'gg/gg_papier_rein.js');
const { GGPAPIERGRUND: G } = await import(S + 'gg/gg_papier_grund.js');
const { GGPAPIERBLATT } = await import(S + 'gg/gg_papier_blatt.js');

const { abs, cos, hypot, max, min, round, sin, PI } = Math,
  Q = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], // prettier-ignore
  nah = (a, b, t, was) => assert.ok(abs(a - b) <= t, `${was || ''} ${a} statt ${b}`),
  haus = (P, hoehe = 8, o = {}) => ({ id: 'haus-1', typ: 'haus', grundriss: P, traufe: hoehe, first: hoehe, dach: 'flach', funktion: 'wohnhaus', ...o }); // prettier-ignore
// 20 × 40 metres, level, the street in the north
function paket(o = {}, h = () => 0) {
  const z = [];
  for (let j = 0; j < 71; j++) for (let i = 0; i < 71; i++) z.push(round(100 * h(i - 35, j - 35)));
  return {
    v: 1, id: 'test-muster', name: 'Mustergarten', ort: { lat: 52.5, lon: 13.4, land: 'DE', bundesland: 'BE', hoehe: 0 }, grenze: Q(-10, -20, 20, 40),
    gelaende: { x0: -35, y0: -35, schritt: 1, nx: 71, ny: 71, z }, bestand: [], quellen: [],
    umgebung: { haeuser: [], wege: [{ typ: 'weg', linie: [[-60, 24], [60, 24]], breite: 6 }], baeume: [], linien: [], wasser: [], flaechen: [] }, ...o,
  }; // prettier-ignore
}
const grund = (p, o = {}) => LAGEBLATT.aus(p, { klima: KLIMA.schaetze(p.ort), boden: null, ...o }),
  blatt = (p, o) => ((g) => ({ ...G.blatt({ grenze: p.grenze, grund: g }), grund: g }))(grund(p, o)), // prettier-ignore
  teil = (g, id) => Object.fromEntries((g.worte[id] || { zeilen: [] }).zeilen.map(z => [z.wer || z.was, z.text || z.was])); // prettier-ignore

test('the sun: all day on open land, early and late behind a row of houses, the other way round in the south', () => {
  const frei = LAGESONNE.karte(paket());
  // (20 May in Berlin the sun is higher than four degrees for a little less than fifteen hours)
  nah(LAGESONNE.wert(frei, 0, 0), 14.8, 0.4, 'offenes Land');
  nah(frei.m2.sonne, 800, 12, 'Fläche');
  assert.deepEqual([frei.m2.halb, frei.m2.schatten], [0, 0]);
  // a row of houses from west to east, fourteen metres high, and a place one metre off its wall: counted here minute by minute without a grid. One sees the sun where it stands on one's own
  // side, or where its ray is higher than the wall when it gets there
  const soll = (lat, nord) => {
    const [a, d] = [(lat * PI) / 180, ((lat < 0 ? -20 : 20) * PI) / 180];
    let n = 0;
    for (let t = 0; t < 1440; t++) {
      const H = ((t - 720) * PI) / 720,
        n1 = sin(d) * cos(a) - cos(d) * sin(a) * cos(H), // towards the north
        z = sin(d) * sin(a) + cos(d) * cos(a) * cos(H);
      if (z > sin((4 * PI) / 180) && (n1 * nord > 0 || z / abs(n1) > 14)) n++;
    }
    return n / 60;
  };
  const reihe = { bestand: [haus(Q(-10, -5, 20, 10), 14)] },
    neben = { ...paket().umgebung, haeuser: [haus(Q(-60, -5, 50, 10), 14), haus(Q(10, -5, 50, 10), 14)] },
    N = LAGESONNE.karte(paket({ ...reihe, umgebung: neben })),
    s = LAGESONNE.karte(paket({ ...reihe, umgebung: neben, ort: { lat: -33.9, lon: 18.4, land: 'ZA', hoehe: 0 } }));
  for (const [wo, K, lat] of [['Berlin', N, 52.5], ['Kapstadt', s, -33.9]])
    for (const nord of [1, -1]) nah(LAGESONNE.wert(K, 0, 6 * nord), soll(lat, nord), 0.4, `${wo}, ${nord > 0 ? 'nördlich' : 'südlich'} am Haus`);
  assert.ok(soll(52.5, 1) < 5.5 && soll(52.5, -1) > 9 && soll(-33.9, -1) < soll(-33.9, 1), 'im Mai liegt der Schatten auf der Seite des Pols');
  // (noon reaches the ground again where the shadow of fourteen metres ends: the sun stands 57.5 degrees high, nine metres away)
  assert.ok(LAGESONNE.wert(N, 0, 16) > 10, 'weit weg vom Haus');
  nah(N.m2.sonne + N.m2.halb + N.m2.schatten, 600, 15, 'ohne das Haus');
  // lines round what gets less: closed, and the later the class the less it holds
  const m2 = N.stufen.map(q => q.L.reduce((a, P) => a + abs(GRUND.inhalt(P)), 0));
  assert.ok(N.stufen.map(q => q.unter).join() === '12,9,6,3' && m2[0] >= m2[1] && m2[1] >= m2[2] && m2[2] > 60, j(m2)); // prettier-ignore
});
const j = v => JSON.stringify(v);

test('where the sun rises and sets in June and December', () => {
  const B = LAGESONNE.rand(52.5).map(q => [q.monat, round(q.az)]);
  assert.deepEqual(B, [[6, 48], [6, 312], [12, 129], [12, 231]]); // prettier-ignore
  assert.deepEqual(LAGESONNE.rand(69.6), []);
  // south of the equator June is the short day, and the sun still rises in the east
  const K = LAGESONNE.rand(-33.9);
  assert.ok(K[0].az > 55 && K[0].az < 65 && K[2].az > 115 && K[2].az < 125, j(K));
});

test('the way in: as wide as its narrowest place, none round a house from border to border', () => {
  const weg = (B, o) => LAGEZUGANG.weg(paket({ bestand: B, ...o }), [0, 0]);
  const links = weg([haus(Q(-8.7, 5, 18.2, 10))]);
  nah(links.m, 1.3, 0.05, 'links am Haus vorbei');
  assert.ok([links.a, links.b].some(p => abs(p[0] + 10) < 0.05) && [links.a, links.b].some(p => abs(p[0] + 8.7) < 0.05), j(links)); // prettier-ignore
  assert.deepEqual(weg([haus(Q(-10, 5, 20, 10))]), { m: 0 });
  // a wall with a gap behind the house is what counts, a hedge along the border has a gate somewhere
  const wand = (a, b) => ({ typ: 'mauer', linie: [[a, 0], [b, 0]], breite: 0.3, hoehe: 2 }); // prettier-ignore
  nah(LAGEZUGANG.weg(paket({ bestand: [wand(-10, -1), wand(1.2, 10)] }), [0, -10]).m, 2.2, 0.35, 'Lücke in der Mauer');
  assert.ok(weg([{ typ: 'hecke', linie: [[-10, 19.6], [10, 19.6]], breite: 0.8, hoehe: 1.6 }]).m > 8); // prettier-ignore
  // nobody knows where the street is
  assert.equal(weg([], { umgebung: {} }), null);
});

test('what gets through there, in words', () => {
  const sagt = m => LAGEWORTE.hinein(m === null ? null : { m }),
    L = [0, 0.7, 1, 1.3, 2.3, 3.4, 6].map(sagt);
  assert.equal(new Set(L).size, L.length);
  for (const [i, w] of [[0, 'durchs Haus'], [1, 'Schubkarre'], [2, 'kleinste Bagger'], [3, 'Minibagger'], [4, 'Radlader'], [5, 'Lastwagen'], [6, 'jede Maschine']]) assert.ok(L[i].includes(w), L[i]); // prettier-ignore
  assert.ok(sagt(null).startsWith('Miss die engste Stelle'));
  assert.deepEqual([null, { m: 0 }, { m: 1.26 }, { m: 7 }].map(LAGEWORTE.breite), ['', '', '1,3 m breit', '']);
});

test('the map: contour lines only where it falls, ten at most; what stands there with its words', () => {
  assert.deepEqual(LAGEPLAN.aus(paket()).hoehen, []);
  for (const p of [0.03, 0.08, 0.3, 0.9]) {
    const H = LAGEPLAN.aus(paket({}, (x, y) => p * y)).hoehen,
      z = [...new Set(H.map(q => q.z))];
    assert.ok(z.length >= 3 && z.filter(v => abs(v) <= p * 20).length <= 11, `${p}: ${z.length} Linien`);
  }
  const L = LAGEPLAN.aus(
    paket({
      bestand: [
        haus(Q(-5, 5, 10, 8), 8, { dach: 'sattel', traufe: 5, first: 9, tueren: [{ x: 0, y: 5, art: 'terrasse' }, { x: 2, y: 13, art: 'haus', weg: true }] }),
        { typ: 'baum', x: 0, y: -10, krone: 6, hoehe: 8.4, art: 'apfel' },
        { typ: 'hecke', linie: [[-9, -19], [9, -19]], breite: 0.8, hoehe: 1.8 },
      ],
    }), // prettier-ignore
    d => (d.linie ? LAGEWORTE.linie(d) : LAGEWORTE.baum(d))
  );
  assert.deepEqual([L.baeume[0].wort, L.linien[0].wort, L.haeuser[0].name], ['Apfelbaum, 8 m', 'Hecke, 1,8 m hoch', 'Haus']); // prettier-ignore
  // the door looks out of its wall; one that was taken away is not drawn; of a gabled roof the side to the north-west is the brighter one
  assert.deepEqual(L.tueren.map(t => [t.x, t.y, ...t.n.map(v => round(v))]), [[0, 5, 0, -1]]); // prettier-ignore
  assert.equal(L.haeuser[0].D.length, 2);
  const [a, b] = L.haeuser[0].D.map(([P, hell]) => [GBFORM.mitte(P)[1], hell]).sort((p, q) => q[0] - p[0]);
  assert.ok(a[1] > b[1], j([a, b]));
});

test('the square metres in sun and shade add up to what is left for the garden', () => {
  for (const P of [paket({ bestand: [haus(Q(-9, -5, 18, 10))] }), ...Object.values(ENTWMUSTER.ORTE).map(o => o.paket())]) { // prettier-ignore
    const g = grund(P),
      zahl = t => +t.replace(/[^\d,]/g, '').replace(',', '.'),
      frei = zahl(/bleiben ([\d.]+) m²/.exec(teil(g, 'gelaende')['Größe'])[1]),
      teich = P.bestand.reduce((s, d) => s + (d.typ === 'wasser' && d.umriss ? abs(GRUND.inhalt(d.umriss)) : 0), 0);
    nah(g.worte.sonne.klassen.reduce((s, z) => s + zahl(z.m2.replace('m²', '')), 0) + teich, frei, 0.5 + (teich ? 0.5 : 0), P.name); // prettier-ignore
  }
});

test('in every state: its own distances with their law, and whom to ask', () => {
  const alle = Object.keys(LAND.NAME);
  assert.equal(alle.length, 16);
  for (const land of alle) {
    const p = paket({ ort: { lat: 51, lon: 10, land: 'DE', bundesland: land, hoehe: 0 }, bestand: [haus(Q(-5, 5, 10, 8))] }),
      { worte: W } = grund(p),
      alles = j(W);
    assert.ok(!/NaN|undefined|null m|\{\w+\}/.test(alles), land + ': ' + alles.slice(0, 300));
    assert.ok(W.abstand.titel.startsWith('Abstand zur Grenze i'), land + ' ' + W.abstand.titel);
    assert.ok(/(BO|BauO|HBauO|BbgBO)/.test(W.abstand.gesetz) && W.abstand.fuss === 'Ein Hinweis, keine Zusage.', land + ' ' + W.abstand.gesetz); // prettier-ignore
    assert.ok(W.abstand.zeilen.some(z => z.was === 'Garage, Gartenhaus'), land);
    assert.equal(W.fragen.zeilen.length, 6);
    // (Bavaria keeps no list of encumbrances)
    assert.equal(W.fragen.zeilen[0].was.includes('Baulasten'), land !== 'BY', land);
  }
});

test('what a map has answered is not asked for again; a plan and an area that hold stand there with their names', () => {
  const p = paket({
      schutz: { stand: '2026-12-28', gebiete: [{ art: 'lsg', name: 'Musteraue', anteil: 1 }], fehlt: [] },
      bplan: { stand: '2026-12-28', plaene: [{ art: 'voll', nr: '12', name: 'Am Anger', jahr: 1998, anteil: 1 }] },
      nass: { jahre: 100, stand: '2026-12-28', flaechen: [{ ab: 0.1, umriss: Q(-4, -12, 8, 6) }, { ab: 0.3, umriss: Q(-2, -10, 3, 2) }] },
    }), // prettier-ignore
    g = grund(p),
    F = teil(g, 'fragen');
  assert.ok(F.Bauamt.startsWith('Bebauungsplan 12 „Am Anger“, '), F.Bauamt);
  assert.equal(F['Landkreis oder Stadt'], 'Landschaftsschutzgebiet „Musteraue“, Altlasten');
  assert.equal(g.worte.fragen.fertig, 'Schon in amtlichen Karten nachgesehen: kein Überschwemmungsgebiet, kein Wasserschutzgebiet.'); // prettier-ignore
  assert.equal(teil(g, 'gelaende').Wasser, 'Bei Starkregen stehen 48 m² unter Wasser (blau gestreift), an der tiefsten Stelle 30 bis 50 cm. Dorthin passt ein Teich oder eine Mulde.'); // prettier-ignore
  assert.deepEqual([g.nass.length, abs(GRUND.inhalt(g.nass[0].umriss))], [1, 48]);
  // nothing wet, and a file that brings nonsense
  assert.equal(teil(grund(paket({ nass: { flaechen: [] } })), 'gelaende').Wasser, 'Bei Starkregen steht nirgends mehr als 10 cm Wasser.'); // prettier-ignore
  for (const nass of [{ flaechen: 'x' }, { flaechen: [null, 5, { ab: 0.1 }, { ab: 0.1, umriss: [[0, 0]] }] }, 7]) assert.ok(!/NaN|undefined/.test(blatt(paket({ nass })).html)); // prettier-ignore
});

test('in a colony of allotments its own law and the club, not the distances of the state', () => {
  const p = paket({ kleingarten: { name: 'Morgentau', stand: '2026-12-30' }, bestand: [haus(Q(-3, 5, 5, 4), 3, { funktion: 'laube' })] }),
    { worte: W } = grund(p);
  assert.equal(W.abstand.titel, 'Im Schrebergarten');
  assert.ok(/24 m².*Heute stehen hier 20 m²/.test(W.abstand.zeilen[0].text) && W.abstand.zeilen[1].text.includes('267 m²'), j(W.abstand)); // prettier-ignore
  assert.equal(W.abstand.gesetz, '§\u00a03 BKleingG, BGH III ZR 281/03');
  assert.deepEqual(W.fragen.zeilen.map(z => z.wer), ['Verein', 'Landkreis oder Stadt', 'Nachbarn']); // prettier-ignore
  // a parcel of one's own in it: the usual law
  assert.equal(grund({ ...p, kleingarten: { ...p.kleingarten, eigen: true } }).worte.abstand.titel, 'Abstand zur Grenze in Berlin'); // prettier-ignore
});

test('abroad nothing is said of a law nobody looked up, and without climate, soil, streets and heights the sheet still stands', () => {
  const p = paket({ ort: { lat: -33.9, lon: 18.4, land: 'ZA', hoehe: 0 }, umgebung: {} }),
    { grund: g, html, m } = blatt(p, { klima: null });
  delete p.gelaende;
  assert.equal(g.worte.abstand, null);
  assert.deepEqual(g.worte.fragen.zeilen.map(z => z.wer), ['Gemeinde', 'Netzbetreiber', 'Nachbarn']); // prettier-ignore
  assert.ok(g.worte.sonne.wie.startsWith('Klarer Tag im November'));
  assert.ok(m >= 100 && !/NaN|undefined/.test(html));
  assert.ok(!/NaN|undefined/.test(blatt(p, { klima: null }).html));
});

// ---------------- the sheet ----------------
const FELD = {
  ...Object.fromEntries(Object.entries(ENTWMUSTER.ORTE).map(([k, o]) => [k, o.paket()])),
  leer: paket(),
  hang: paket({ bestand: [haus(Q(-5, 5, 10, 8)), { typ: 'baum', x: 0, y: -10, krone: 6, hoehe: 8, art: 'apfel' }] }, (x, y) => 0.2 * y),
  schmal: paket({ bestand: [haus(Q(-8.7, 5, 18.2, 10))] }),
  winzig: paket({ grenze: Q(-3, -4, 6, 8) }),
  weit: paket({ grenze: [[-30, -8], [31, -9], [30, 9], [-30, 8]] }),
  riesig: paket({ grenze: Q(-140, -120, 300, 260) }),
}; // prettier-ignore

test('the map: the whole property with room for its lengths, at a scale one can measure with', () => {
  for (const [k, p] of Object.entries(FELD)) {
    const { m, html, wo } = blatt(p),
      [, w, h] = /class="gp-lage" viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(html).map(Number),
      ecken = [...html.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)" r=".75"/g)].map(q => [+q[1], +q[2]]);
    assert.ok(R.BILD.includes(m) || m >= 1000, `${k} 1:${m}`);
    assert.ok(w <= 186 && h <= 246 && h > 60, `${k} ${wo} ${w} × ${h}`);
    assert.ok(ecken.length >= 3 && ecken.every(([x, y]) => x > 6 && y > 6 && x < w - 6 && y < h - 6), `${k} ${j(ecken)}`);
    // the lengths at its sides are those of the sides
    const L = [...html.matchAll(/font-size="2.9"[^>]*>([\d.,]+)\sm</g)].map(q => +q[1].replace('.', '').replace(',', '.')), // prettier-ignore
      seiten = p.grenze.map((a, i) => ((b) => hypot(a[0] - b[0], a[1] - b[1]))(p.grenze[(i + 1) % p.grenze.length])); // prettier-ignore
    assert.ok(L.length >= 2 && L.every(l => seiten.some(s => abs(s - l) < 0.51)), `${k} ${j([L, seiten])}`);
  }
});

test('the words on the map do not lie on each other, and all of them on the map', () => {
  for (const [k, p] of Object.entries(FELD)) {
    const { html } = blatt(p),
      svg = /<svg[^>]*class="gp-lage"[\s\S]*?<\/svg>/.exec(html)[0],
      [, w, h] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg).map(Number);
    const L = [...svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"(?: transform="rotate\(([-\d.]+)[^"]*")?[^>]*font-size="([\d.]+)"([^>]*)>([^<]+)</g)].map(q => {
      const [x, y, gr, a] = [+q[1], +q[2], +q[4], ((+q[3] || 0) * PI) / 180],
        [b, c] = [(G.breit(q[6], /600/.test(q[5])) * gr) / 2, gr * 0.36],
        [u, v] = [abs(Math.cos(a)) * b + abs(Math.sin(a)) * c, abs(Math.sin(a)) * b + abs(Math.cos(a)) * c];
      return { t: q[6], k: [x - u, y - v, x + u, y + v] };
    }); // prettier-ignore
    assert.ok(L.length >= 4, `${k}: ${L.map(q => q.t)}`);
    L.forEach((a, i) => {
      assert.ok(a.k[0] > 0 && a.k[1] > 0 && a.k[2] < w && a.k[3] < h, `${k}: „${a.t}“ steht über den Rand`);
      for (const b of L.slice(i + 1)) {
        const f = max(0, min(a.k[2], b.k[2]) - max(a.k[0], b.k[0])) * max(0, min(a.k[3], b.k[3]) - max(a.k[1], b.k[1]));
        assert.ok(f < 0.3, `${k}: „${a.t}“ und „${b.t}“ liegen aufeinander (${f.toFixed(2)} mm²)`);
      }
    });
  }
});

test('in the folder: between the pictures and the work, and none where nobody knows the property', () => {
  const p = FELD.schmal,
    D = {
      name: 'Muster', entwurf: 'A', titel: '', tag: '2026-12-31', grenze: p.grenze, haus: [], alt: { flaechen: [], wege: [], linien: [] }, baeume: [], dinge: [], gehoelze: [], arten: {},
      einkauf: { eur: 0, fracht: '', gruppen: [] }, bestellen: {}, jahre: [], umbau: [], heute: 2026, leute: 2, summe: { eur: 0, eigen: 0, std: 0 }, hinweise: [], hoehen: [], quellen: [], boden: null,
    }, // prettier-ignore
    heft = D => GGPAPIERBLATT.heft(D, GGPAPIERBLATT.entwurf(D, { ohne: true }), {}, {}),
    titel = h => [...h.matchAll(/<h2[^>]*>([^<]+)/g)].map(q => q[1]);
  assert.deepEqual(titel(heft({ ...D, grund: grund(p) })), ['Der Plan', 'Das Grundstück', 'Zum Einzeichnen']);
  assert.deepEqual(titel(heft(D)), ['Der Plan', 'Zum Einzeichnen']);
  assert.ok(!heft(D).includes('.gp-lage'));
});
