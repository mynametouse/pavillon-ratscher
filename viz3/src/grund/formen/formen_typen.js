// ===================== planer: earthworks as things of a draft (ERDE, pure) =====================
// A level area, a hollow and the steps of a way are planned like a bed: drawn with the mouse, moved, copied, undone, each draft its own (gbau/gb_mehr.js gathers this file). They have no
// body: the ground itself takes their shape (formen_rein.js, formen_boden.js), only a retaining wall stands there as one (formen_mauer.js). What that moves on this very land is not known here; formen_boden.js writes it into the
// thing before it is built (o.erd = miss(…)), so the list, the costs and the walls follow from the options alone, like everything else of a thing.
//   ERDE.typen, .klein               for gb_mehr.js
//   ERDE.miss(chain, i, thing)       what work i of a chain (formen_rein.js) comes to: { ab, auf (m³), tief, hoch (m), m2, z (m over the land in the middle), wasser (m³), endlos,
//                                    mauer: [{ seite, zu, hoch, lang, p: [[x, y, foot, top] …] }] in the thing's own frame, heights from its own level;
//                                    of steps in a way: laeufe: [[a, b, n, z, u, f] …] its flights (formen_weg.js), frei: [[x, y, w, n, l, z, u] …] those before a wall: where they
//                                    begin, the way they look (degrees), n steps l deep from the height z down to u, eng: too steep somewhere for an easy stair }
//   ERDE.rein(erd)                   the same read from a plan: numbers only, or undefined
import { GBFORM } from '../../gbau/gb_form.js';
import { GBFLPLATZ } from '../../gbau/gb_flaeche_platz.js';
import { FORMENGELAENDER } from './formen_gelaender.js';
import { FORMENMAUER } from './formen_mauer.js';
import { FORMENSTUFEN } from './formen_stufen.js';
export const ERDE = (() => {
  const { max, round, abs, atan2, hypot, ceil, PI } = Math,
    r2 = v => round(v * 100) / 100 || 0,
    // small amounts to ten litres, large ones to a hundred
    rm = v => (abs(v) < 3 ? r2(v) : round(v * 10) / 10),
    LOCKER = 1.25; // dug soil takes a quarter more room (gbau/gb_gelaende.js MASS.AUF)
  // a run of points [x, y, foot, top] without those the straight way between their neighbours passes within a centimetre anyway: a plan is sent as a link
  function schlank(P, e = 0.012) {
    const L = [0],
      weg = (a, b) => {
        const [A, B] = [P[a], P[b]],
          l2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2 || 1;
        let k = 0,
          w = e;
        for (let i = a + 1; i < b; i++) {
          const t = ((P[i][0] - A[0]) * (B[0] - A[0]) + (P[i][1] - A[1]) * (B[1] - A[1])) / l2,
            d = max(...A.map((v, c) => abs(v + (B[c] - v) * t - P[i][c])));
          if (d > w) [k, w] = [i, d];
        }
        if (k) {
          weg(a, k);
          weg(k, b);
        } else L.push(b);
      };
    // (a ring starts and ends at the same place: halves of it first)
    const m = P.length >> 1;
    if (P.length < 4) return P;
    weg(0, m);
    weg(m, P.length - 1);
    return L.map(i => P[i]);
  }
  // ---------------- the measures ----------------
  function miss(K, i, it, wehren = [], gehbar) {
    const W = K.werke[i],
      B = K.bilanz(i),
      e = { ab: rm(B.ab), auf: rm(B.auf), tief: r2(B.tief), hoch: r2(B.hoch), m2: round(B.flaeche), mauer: [] };
    if (W.art === 'mulde') e.wasser = rm(B.wasser);
    if (W.endlos) e.endlos = true;
    if (W.art === 'eben' || W.art === 'stufen') {
      const z = W.stand(it.x, it.y);
      e.z = r2(z - K.grund(it.x, it.y));
      if (W.art === 'stufen') {
        e.laeufe = W.laeufe.map(l => [r2(l.a), r2(l.b), l.n, r2(l.z - z), r2(l.u - z), round(l.f * 1000) / 1000]);
        // (a stair that stands free before a wall: where it begins, which way it looks, in the thing's own frame)
        if (W.frei.length)
          e.frei = W.frei.map(q => {
            const [a, b] = GBFORM.eigen(it, [[q.x, q.y], [q.x + q.u[0], q.y + q.u[1]]]); // prettier-ignore
            return [r2(a[0]), r2(a[1]), rm((atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI), q.n, round(q.l * 1000) / 1000, r2(q.z - z), r2(q.fuss - z)]; // prettier-ignore
          });
        if (W.eng) e.eng = true;
      }
      e.mauer = K.mauern(i).map(M => ({
        seite: M.seite,
        zu: M.zu,
        hoch: r2(M.hoch),
        lang: r2(M.lang),
        p: GBFORM.eigen(it, schlank(M.p)).map(([x, y, a, b]) => [r2(x), r2(y), r2(a - z), r2(b - z)]),
      }));
      // hedges and the like along a high wall: no railing there (formen_gelaender.js)
      const hoch = K.mauern(i).filter(M => M.hoch > 0.5),
        nah = (a, b) => hoch.some(M => M.p.some(q => zurStrecke(q, a, b) < 1.4));
      const wehr = hoch.length ? wehren.flatMap(L => L.slice(1).map((b, j) => [L[j], b])).filter(([a, b]) => nah(a, b)) : []; // prettier-ignore
      // … nor along the edge of one that holds the hill where nothing one walks on comes near it
      if (gehbar)
        for (const M of hoch)
          if (M.seite === 'berg') wehr.push(...einsam({ zu: M.zu, p: schlank(M.p) }, gehbar, K.hoehe));
      if (wehr.length) e.wehr = wehr.slice(0, 120).map(s => GBFORM.eigen(it, s).flatMap(([x, y]) => [r2(x), r2(y)]));
    }
    return e;
  }
  // the pieces of a wall's edge that nobody comes to: nothing of what one walks on (gehbar, outlines) lies within a good step behind it, on the side where the land is higher
  function einsam(M, gehbar, hoehe) {
    const P = M.p.map(q => [q[0], q[1]]),
      aus = [];
    if (M.zu) P.push(P[0]);
    for (let j = 1; j < P.length; j++) {
      const [a, b] = [P[j - 1], P[j]],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.02) continue;
      const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        v = hoehe(m[0] - u[1] * 0.6, m[1] + u[0] * 0.6) > hoehe(m[0] + u[1] * 0.6, m[1] - u[0] * 0.6) ? 1 : -1,
        n = max(1, ceil(l / 0.4)),
        da = Array.from({ length: n + 1 }, (_, i) =>
          [0.5, 0.9, 1.3].some(t => {
            const p = [a[0] + (u[0] * l * i) / n - u[1] * v * t, a[1] + (u[1] * l * i) / n + u[0] * v * t];
            return gehbar.some(A => GBFORM.drin(A, p[0], p[1]));
          })
        );
      for (let i = 0; i < n; i++) {
        if (da[i] || da[i + 1]) continue;
        let k = i;
        while (k + 1 < n && !da[k + 2]) k++;
        // (a railing stands behind the wall, so at a corner it goes on past the end of the edge: as far does this)
        const mehr = (0.6 * n) / l,
          [r0, r1] = [i ? i : -mehr, k + 1 < n ? k + 1 : n + mehr],
          an = t => [a[0] + (u[0] * l * t) / n, a[1] + (u[1] * l * t) / n],
          z = aus[aus.length - 1];
        // (one that goes straight on makes the one before it longer)
        if (z && !i && z[2] === j - 1 && abs((z[1][0] - z[0][0]) * u[1] - (z[1][1] - z[0][1]) * u[0]) < 0.1)
          [z[1], z[2]] = [an(r1), k + 1 < n ? 0 : j]; // prettier-ignore
        else aus.push([an(r0), an(r1), k + 1 < n ? 0 : j]);
        i = k;
      }
    }
    return aus.map(q => q.slice(0, 2));
  }
  const zurStrecke = (q, a, b) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]);
  };
  const zahl = (v, m = 1e4) => Number.isFinite(v) && abs(v) <= m;
  function rein(e) {
    if (!e || typeof e !== 'object' || !['ab', 'auf', 'tief', 'hoch', 'm2'].every(k => zahl(e[k]))) return undefined;
    const r = { ab: e.ab, auf: e.auf, tief: e.tief, hoch: e.hoch, m2: e.m2, mauer: [] };
    if (zahl(e.wasser)) r.wasser = e.wasser;
    if (zahl(e.z)) r.z = e.z;
    if (e.endlos === true) r.endlos = true;
    if (e.eng === true) r.eng = true;
    if (Array.isArray(e.laeufe))
      r.laeufe = e.laeufe
        .filter(l => Array.isArray(l) && l.length === 6 && l.every(v => zahl(v, 400)) && l[2] >= 1 && l[2] % 1 === 0)
        .slice(0, 60);
    if (Array.isArray(e.frei))
      r.frei = e.frei
        .filter(l => Array.isArray(l) && l.length === 7 && l.every(v => zahl(v, 400)) && l[3] >= 1 && l[3] % 1 === 0 && l[4] > 0)
        .slice(0, 20); // prettier-ignore
    if (Array.isArray(e.wehr)) r.wehr = e.wehr.filter(l => Array.isArray(l) && l.length === 4 && l.every(v => zahl(v, 400))).slice(0, 120); // prettier-ignore
    for (const M of Array.isArray(e.mauer) ? e.mauer.slice(0, 40) : []) {
      if (!M || (M.seite !== 'tal' && M.seite !== 'berg') || !Array.isArray(M.p)) continue;
      const p = M.p.filter(q => Array.isArray(q) && q.length === 4 && q.every(v => zahl(v, 200))).slice(0, 600);
      if (p.length > 1)
        r.mauer.push({
          seite: M.seite,
          zu: M.zu === true,
          hoch: zahl(M.hoch) ? M.hoch : 0,
          lang: zahl(M.lang) ? M.lang : 0,
          p,
        });
    }
    return r;
  }

  // ---------------- the catalogue ----------------
  const opt = (id, name, text) => ({ id, name, text }),
    wahl = (k, name, def, L, mehr) => Object.assign({ k, name, def, opt: L }, mehr);
  const RAND = [
      opt('boeschung', 'Böschung', 'ringsum sanft geneigt, das Gras läuft darüber'),
      opt('mauer-unten', 'Mauer unten', 'Stützmauer zum Tal, zum Hang eine Böschung'),
      opt('mauer-oben', 'Mauer oben', 'in den Hang gegraben, eine Mauer hält ihn'),
      opt('mauer', 'Mauer rundum', 'wo eine Stufe entsteht, steht eine Mauer'),
    ],
    STUFE = [
      opt('aus', 'Ausgleich', 'oben abtragen, unten auffüllen: nichts muss weg, nichts muss her'),
      opt('oben', 'Wie oben', 'so hoch wie der höchste Boden darunter, nur auffüllen'),
      opt('unten', 'Wie unten', 'so tief wie der tiefste Boden darunter, nur abtragen'),
    ],
    MAUER = Object.entries(FORMENMAUER.ARTEN).map(([id, { name, text }]) => opt(id, name, text)),
    GEL = Object.entries(FORMENGELAENDER.ARTEN).map(([id, { name, text }]) => opt(id, name, text)),
    HAND = [
      opt('aus', 'Keiner', 'für wenige Stufen'),
      opt('stahl', 'Stahl', 'runder Handlauf auf schlanken Pfosten'),
      opt('holz', 'Holz', 'Handlauf und Pfosten aus Lärche, warm in der Hand'),
    ],
    SEITE = [
      opt('rechts', 'rechts', 'rechts, wenn man hinuntergeht'),
      opt('links', 'links', 'links, wenn man hinuntergeht'),
      opt('beide', 'beide', 'auf beiden Seiten, am sichersten'),
    ],
    BOESCH = [
      opt('steil', '1 : 1,5', 'steil, nur bepflanzt'),
      opt('mittel', '1 : 2', 'hält mit Gras, Mähen ist mühsam'),
      opt('flach', '1 : 3', 'flach, gut zu mähen'),
    ],
    FALL = [
      opt('null', 'Waagerecht', 'wie eine Tischplatte'),
      opt('zwei', '2 % Gefälle', 'das Regenwasser läuft zum Tal ab'),
      opt('hang', 'Wie der Hang', 'die Neigung bleibt, nur Buckel und Löcher gehen'),
    ],
    // the lawn, or what a place to sit is paved with (gbau/gb_flaeche_platz.js)
    BELAG = [opt('gras', 'Rasen', 'der Boden bleibt grün'), ...GBFLPLATZ.BELAEGE],
    SOHLE = [
      opt('eben', 'Waagerecht', 'das Regenwasser steht überall gleich hoch'),
      opt('weich', 'Wie der Hang', 'sanft vertieft, die Neigung bleibt'),
    ];
  const ecken = (w, d) => ({ p: [[-w / 2, -d / 2, 1], [w / 2, -d / 2, 1], [w / 2, d / 2, 1], [-w / 2, d / 2, 1]].map(q => [r2(q[0]), r2(q[1]), 1]), zu: true }); // prettier-ignore
  const typen = (H, KLEIN) =>
    [
      {
        id: 'boden-eben',
        name: 'Ebene Fläche',
        text: 'Macht den Hang eben: oben wird abgetragen, unten aufgefüllt. Terrasse, Laube oder Wiese stehen danach gerade. Der Rand läuft als Böschung aus oder steht als Stützmauer.',
        w: 6,
        d: 4,
        h: 0,
        lim: { w: [1, 60], d: [1, 60], h: [-3, 3] },
        hteile: 100, // (kept to the centimetre: two that meet lie on one height)
        hWort: 'Höher / tiefer',
        form: r => ecken(r.w, r.d),
        wahl: [
          wahl('rand', 'Rand', 'boeschung', RAND),
          wahl('belag', 'Belag', 'gras', BELAG),
          wahl('stufe', 'Höhe', 'aus', STUFE),
          wahl('mauer', 'Mauer', 'trocken', MAUER, { wenn: o => o.rand !== 'boeschung' }),
          wahl('gel', 'Geländer', 'stahl', GEL, { wenn: o => o.rand !== 'boeschung' }), // (it stands only where the drop asks for one)
          wahl('boesch', 'Böschung', 'mittel', BOESCH, { wenn: o => o.rand !== 'mauer' }),
          wahl('fall', 'Fläche', 'null', FALL, { wenn: o => o.belag === 'gras' }), // paving lies level
        ],
        karten: [
          ['boeschung', 'Ebene Fläche mit Böschung', { rand: 'boeschung' }],
          ['mauer-unten', 'Ebene Fläche mit Mauer zum Tal', { rand: 'mauer-unten' }],
          ['mauer-oben', 'Ebene Fläche, in den Hang gegraben', { rand: 'mauer-oben' }],
          ['mauer', 'Ebene Fläche mit Mauer rundum', { rand: 'mauer' }],
          ['terrasse', 'Terrasse im Hang', { rand: 'mauer', belag: 'platten' }],
          ['terrasse-holz', 'Holzterrasse im Hang', { rand: 'mauer', belag: 'holz' }],
          ['terrasse-kies', 'Kiesplatz im Hang', { rand: 'mauer', belag: 'kies' }],
        ].map(([id, name, o]) => ({
          id,
          name,
          text: (o.belag ? BELAG.find(e => e.id === o.belag) : RAND.find(e => e.id === id)).text,
          // (what the card says for a price: walls cost what the slope makes of them, so „0 €/m²“ of the level sample would mislead)
          ...(o.belag ? { ab: true } : { zeile: id === 'boeschung' ? 'nur Erdarbeit' : 'Preis je nach Hang' }),
          o: { belag: 'gras', ...o },
        })),
        zeichen: { fuell: '#c9d6a4' },
      },
      {
        id: 'boden-mulde',
        name: 'Mulde',
        text: 'Eine flache Senke, über die man noch gehen kann. Als Regenmulde sammelt sie das Wasser vom Dach und lässt es versickern.',
        w: 5,
        d: 3,
        h: 0.3,
        lim: { w: [1.5, 40], d: [1.5, 40], h: [0.1, 1.5] },
        hWort: 'Tiefe',
        form: (r, saat = 0) => ({ p: GBFORM.rund(r.w, r.d, 21 + saat, { wellig: 0.1 }), zu: true }),
        wahl: [wahl('sohle', 'Sohle', 'eben', SOHLE), wahl('boesch', 'Rand', 'flach', BOESCH)],
        karten: [
          { id: 'eben', name: 'Regenmulde', text: 'Regenwasser vom Dach versickert hier', o: { sohle: 'eben' } },
          { id: 'weich', name: 'Sanfte Mulde', text: 'bringt Bewegung in den Rasen', o: { sohle: 'weich' } },
        ].map(k => ({ ...k, zeile: 'nur Erdarbeit' })),
        zeichen: { fuell: '#b7c9a0' },
      },
      {
        id: 'boden-stufen',
        name: 'Stufen',
        text: 'Wo ein Weg zu steil zum Gehen ist: Stufen im Schrittmaß, so viele wie der Hang braucht. Entlang des Weges gezeichnet, flache Stücke bleiben Weg.',
        frei: 'linie',
        breit: [0.6, 1.2, 3],
        w: 5,
        d: 1.2,
        h: 0.1,
        lim: { w: [0.6, 160], d: [0.6, 160], h: [0.1, 0.1] },
        form: () => ({ p: [[-2.5, 0], [2.5, 0]], b: 1.2 }), // prettier-ignore
        wahl: [
          wahl('art', 'Stufen', 'stein', Object.entries(FORMENSTUFEN.ARTEN).map(([id, { name, text }]) => opt(id, name, text))), // prettier-ignore
          wahl('rand', 'Seiten', 'boeschung', [
            opt('boeschung', 'Böschung', 'der Boden daneben läuft sanft an'),
            opt('mauer', 'Mauern', 'niedrige Mauern halten den Boden, wo er abfällt'),
          ]),
          wahl('mauer', 'Mauer', 'trocken', MAUER, { wenn: o => o.rand === 'mauer' }),
          wahl('gel', 'Handlauf', 'aus', HAND),
          wahl('seite', 'Seite', 'rechts', SEITE, { wenn: o => o.gel !== 'aus' }),
        ],
        karten: [
          { id: 'stein', name: 'Stufen aus Naturstein', text: 'Blockstufen im Hang', o: { art: 'stein', rand: 'boeschung' } }, // prettier-ignore
          { id: 'beton', name: 'Stufen aus Beton', text: 'glatt und günstiger', o: { art: 'beton', rand: 'boeschung' } }, // prettier-ignore
          { id: 'holz', name: 'Stufen aus Holz und Kies', text: 'natürlich, am günstigsten', o: { art: 'holz', rand: 'boeschung' } }, // prettier-ignore
          { id: 'mauer', name: 'Treppe zwischen Mauern', text: 'wo sie aus einer Terrasse hinunterführt', o: { art: 'stein', rand: 'mauer' } }, // prettier-ignore
        ].map(k => ({ ...k, zeile: 'Preis je nach Hang' })),
        zeichen: { fuell: '#cfc4ad' },
      },
    ].map(E => ({
      id: E.id,
      name: E.name,
      gruppe: 'Gelände',
      kind: 'klein',
      fl: true,
      frei: E.frei || 'flaeche',
      ...(E.breit && { breit: E.breit }),
      erde: true,
      text: E.text,
      hWort: E.hWort,
      ...(E.hteile && { hteile: E.hteile }),
      def: Object.assign(
        H({ w: E.w, d: E.d, h: E.h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: E.id, regen: false }),
        Object.fromEntries(E.wahl.map(e => [e.k, e.def]))
      ),
      gr: [],
      lim: E.lim,
      fest: KLEIN,
      wahl: E.wahl,
      karten: E.karten,
      zeichen: E.zeichen,
      form: E.form,
      passe(r, o) {
        const e = rein(o.erd);
        if (e) r.erd = e;
        else delete r.erd;
        // the thing it was made for (formen_rein.js folge)
        const F = o.fuer;
        if (F && typeof F.typ === 'string' && [F.id, F.x, F.y, F.az].every(v => zahl(v, 1e6)))
          r.fuer = { id: F.id, typ: F.typ.slice(0, 40), x: F.x, y: F.y, az: F.az, ...(zahl(F.b, 80) && { b: F.b }), ...(zahl(F.d, 0.12) && F.d > 0 && { d: F.d }) }; // prettier-ignore
        else delete r.fuer;
      },
    }));

  // ---------------- what the list says; the ground is formen_boden.js's ----------------
  function erdliste(K, e) {
    const uebrig = rm(e.ab - e.auf);
    if (e.ab > 0.02) K.fl('Garten', 'Boden abtragen und seitlich lagern, den Mutterboden getrennt', e.ab, 'm³');
    if (e.auf > 0.02) K.fl('Garten', 'Boden in Lagen von 20 cm auffüllen und verdichten', e.auf, 'm³');
    // a tenth more or less settles by itself
    if (uebrig > max(0.1, 0.1 * e.ab)) K.fl('Garten', 'Boden abfahren (lose gemessen)', rm(uebrig * LOCKER), 'm³');
    if (-uebrig > max(0.1, 0.1 * e.auf))
      K.fl('Garten', 'Füllboden anliefern (lose gemessen)', rm(-uebrig * LOCKER), 'm³');
  }
  // the edging each paving gets where the area ends; a wall is edge enough, there a band of steel only keeps the gravel together
  const KANTE = { platten: 'weich', kies: 'stein', splitt: 'stahl', holz: 'weich' };
  function belegt(K, o, B) {
    const b = GBFLPLATZ.platz(
      K,
      { name: 'Terrasse' },
      { ...o, rand: o.rand !== 'boeschung' && KANTE[o.belag] === 'stein' ? 'stahl' : KANTE[o.belag] },
      {}
    );
    B.terrasse = b.terrasse;
    B.name = o.rand === 'boeschung' ? 'Terrasse' : 'Terrasse im Hang';
  }
  function eben(K, T0, o, B) {
    const e = o.erd,
      gras = !KANTE[o.belag];
    if (e) erdliste(K, e);
    if (e) {
      FORMENMAUER.baue(K, o, e.mauer, B);
      FORMENGELAENDER.wand(K, o, e.mauer, (FORMENMAUER.ARTEN[o.mauer] || FORMENMAUER.ARTEN.trocken).dick, B);
    }
    B.name = {
      boeschung: 'Ebene Fläche',
      'mauer-unten': 'Ebene Fläche mit Mauer',
      'mauer-oben': 'Ebene Fläche im Hang',
      mauer: 'Ebene Fläche mit Mauern',
    }[o.rand];
    if (gras) B.bare = false;
    else belegt(K, o, B);
    B.top = 0.3;
    // (eigenhoch: the top of a wall and of a step lies where it is drawn, gb_weg3d.js does not lift it with the ground below)
    B.info = { erd: e || null, eigenhoch: true, mauer: B.mauer || null, gelaender: B.gelaender || null };
    return B;
  }
  function mulde(K, T0, o, B) {
    const e = o.erd;
    if (e) erdliste(K, e);
    B.name = o.sohle === 'eben' ? 'Regenmulde' : 'Mulde';
    B.bare = false;
    B.top = 0.3;
    B.info = { erd: e || null };
    return B;
  }
  function stufen(K, T0, o, B) {
    const e = o.erd;
    if (e) erdliste(K, e);
    FORMENSTUFEN.baue(K, o, B);
    const n = B.stufen ? B.stufen.n : 0;
    B.name = n ? `${n} ${n === 1 ? 'Stufe' : 'Stufen'} aus ${{ stein: 'Naturstein', beton: 'Beton', holz: 'Holz und Kies' }[o.art]}` : e ? 'Weg ohne Stufen' : 'Stufen'; // prettier-ignore
    B.top = 0.3;
    B.info = { erd: e || null, eigenhoch: true, mauer: B.mauer || null, stufen: B.stufen || null, gelaender: B.gelaender || null, handlauf: B.handlauf || null }; // prettier-ignore
    return B;
  }
  return {
    typen,
    klein: { 'boden-eben': eben, 'boden-mulde': mulde, 'boden-stufen': stufen },
    miss,
    rein,
    LOCKER,
  };
})();
