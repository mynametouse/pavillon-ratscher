// ===================== v25-pflege 8: ways to less work (PFWEGE, pure) =====================
// To every large work two to four ways, in this order: nature joins in (a meadow, dense planting, mulch, a hedge that may grow, the neighbour's goats) – a clever
// small thing (a flush edging, a wax cylinder that opens a window) – a device. How much a way saves is never a fixed number: the garden is reckoned
// as it would be with it (pf_aufwand.js) and as it is, the difference is what one reads. „Einbauen“ sets what the way needs into the draft.
//   PFWEGE.liste(E, R, K)        → [{ id, zu: the work, auch: [works], art: 'natur' | 'klein' | 'technik', name, satz, braucht, h: hours a year less, woche, preis:
//                                    [from, to], wh, liter, tun: O, an }]          E: what stands (as PFAUF.rechne takes it), R: its reckoning
//   O = { weg: [ids], dazu: [{ typ, x, y, az, o, statt? }], gewohnt: 'mulch', ruf: a step of „Versorgung“ }     what a click does
//   PFWEGE.suche(E, R, K)        the same as a generator, one way a step
//   PFWEGE.eins(id, E, R, K)     one of them, or null
//   PFWEGE.nach(E, O, K)         → E as it would be
//   PFWEGE.leiter(E, R, K)       → [{ w, woche, h, preis }] ways one after the other, the cheapest hour first: every step reckoned with those before it
//   PFWEGE.fuer(leiter, E, K, ziel) → { L: the ways that are enough for ziel hours a week, woche, preis, reicht }
//   K: pflege/pf_kit.js PFKIT.neu
import { PFAUF } from './pf_aufwand.js';
import { PFGERAET } from './pf_geraete.js';
import { PFPLAN } from './pf_plan.js';
import { PFORT } from './pf_ort.js';
export const PFWEGE = (() => {
  const RANG = { natur: 0, klein: 1, technik: 2 };
  const m2 = (R, k) => (R.ctx.m2 && R.ctx.m2[k]) || 0,
    std = (R, k) => (R.ctx.h && R.ctx.h[k]) || 0,
    rund = (v, q) => Math.round(v / q) * q;
  const kopie = (it, o) => ({
    typ: it.typ,
    x: it.x,
    y: it.y,
    az: it.az,
    o: Object.assign({}, it.eigen || it.o, o),
    statt: true,
  });
  // the same things with other options: out with the old, in with the new, in one step
  const tausch = (L, f) => ({ weg: L.map(it => it.id), dazu: L.map(f) });
  const HART = new Set(['klinker', 'stein']),
    MISCHBAR = new Set(['stauden', 'bauern', 'weiss']);

  const WEGE = [
    // ---------------- mowing ----------------
    {
      id: 'wiese',
      zu: 'rasen',
      auch: ['kanten'],
      art: 'natur',
      name: 'Blumenwiese statt Rasen',
      satz: x =>
        `Rund ${PFAUF.zahl(rund(x.m2, 10))} m², auf die keiner tritt, mähst du nur noch zweimal im Jahr. Wege und Sitzplätze behalten kurzes Gras.`,
      braucht: 'Im ersten Sommer zwei- bis dreimal kürzen, dann blüht sie im zweiten.',
      ops(E, R, K) {
        if ((E.heute ? E.heute.gras : 0) < 150) return null;
        const W = PFORT.wiesen(K.raster(), 0.6, 3);
        return W.length
          ? {
              dazu: W.map(w => ({
                typ: 'wiese-frei',
                x: w.x,
                y: w.y,
                az: w.az,
                o: Object.assign({ wiese: 'bunt' }, w.o),
              })),
              x: { m2: W.reduce((s, w) => s + w.m2, 0) },
            }
          : null;
      },
    },
    {
      id: 'seltener',
      zu: 'rasen',
      art: 'natur',
      name: 'Den Rasen länger lassen',
      satz: () => 'Klee und Gänseblümchen dürfen mit. Gemäht wird alle drei Wochen, und nicht kürzer als 8 cm.',
      ops: (E, R) => (std(R, 'rasen') > 1 ? { gewohnt: 'seltener' } : null),
    },
    // ---------------- edges ----------------
    {
      id: 'maehkante',
      zu: 'kanten',
      art: 'klein',
      name: 'Klinker als Mähkante',
      satz: x =>
        `Der Mäher rollt mit einem Rad darauf, das Nachschneiden fällt weg. Für ${x.n} ${x.n === 1 ? 'Beet oder Weg' : 'Beete und Wege'}.`,
      braucht: 'Bündig mit dem Rasen setzen, auf Splitt.',
      ops(E, R, K) {
        const L = E.items.filter(
          it =>
            /^(beet-frei|weg-frei|platz-frei)$/.test(it.typ) &&
            it.o.rand !== undefined &&
            !HART.has(it.o.rand) &&
            it.o.belag !== 'gras' &&
            it.o.belag !== 'tritt' &&
            it.o.belag !== 'mulch'
        );
        return L.length && m2(R, 'rasen') > 20
          ? Object.assign(
              tausch(L, it => kopie(it, { rand: 'klinker' })),
              { x: { n: L.length } }
            )
          : null;
      },
    },
    {
      id: 'saum',
      zu: 'kanten',
      art: 'natur',
      name: 'Am Zaun bleibt ein Saum stehen',
      satz: () =>
        'Ein halber Meter darf hoch werden. Dort wohnen Falter und Eidechsen, und du schneidest nur noch, wo man hinsieht.',
      ops: (E, R) => (std(R, 'kanten') > 0.7 ? { gewohnt: 'saum' } : null),
    },
    // ---------------- meadow ----------------
    {
      id: 'ziegen',
      zu: 'wiese',
      art: 'natur',
      name: 'Die Ziegen vom Nachbarn',
      satz: () =>
        'Zweimal im Jahr weiden sie die Wiese ab, hinter einem Netz auf Pfählen. Das Heu musst du dann nicht rechen.',
      braucht: 'Ein Gespräch am Zaun, Wasser und jemand, der täglich hinsieht. Junge Bäume einzäunen.',
      preis: () => [0, 200],
      ops: (E, R) => (std(R, 'wiese') > 1.5 ? { gewohnt: 'ziegen' } : null),
    },
    // ---------------- beds ----------------
    {
      id: 'dicht',
      zu: 'stauden',
      auch: ['teilen'],
      art: 'natur',
      name: 'Dicht pflanzen',
      satz: x =>
        `Gräser und Stauden schließen den Boden, da kommt wenig Unkraut durch. ${x.n === 1 ? 'Ein Beet wird' : x.n + ' Beete werden'} neu bepflanzt.`,
      braucht: 'Zwei Sommer lang jäten, bis alles geschlossen ist.',
      ops(E, R, K) {
        const L = E.items.filter(it => it.typ === 'beet-frei' && MISCHBAR.has(it.o.pflanzung || 'stauden'));
        return L.length
          ? Object.assign(
              tausch(L, it => kopie(it, { pflanzung: K.sonnig(it.x, it.y) ? 'praerie' : 'schatten' })),
              { x: { n: L.length } }
            )
          : null;
      },
    },
    {
      id: 'mulch',
      zu: 'stauden',
      auch: ['gemuese', 'giessen'],
      art: 'natur',
      name: 'Fünf Zentimeter Mulch',
      satz: () =>
        'Häcksel, Laub oder Rasenschnitt auf alle Beete. Es keimt weniger, und die Erde bleibt länger feucht.',
      braucht: 'Jeden Frühling nachlegen. Rasenschnitt nur dünn, sonst fault er.',
      preis: R => [0, rund(2 * (m2(R, 'stauden') + m2(R, 'gemuese')), 10)],
      ops: (E, R) => (std(R, 'stauden') + std(R, 'gemuese') > 1.5 ? { gewohnt: 'mulch' } : null),
    },
    // ---------------- hedges and shrubs ----------------
    {
      id: 'wild',
      zu: 'hecke',
      auch: ['wildhecke'],
      art: 'natur',
      name: 'Die Hecke wachsen lassen',
      satz: x =>
        `Aus ${x.n === 1 ? 'der Schnitthecke' : x.n + ' Schnitthecken'} wird eine Hecke aus Hasel, Schlehe und Holunder: Blüten, Beeren, Vögel, kein Schnitt im Juni.`,
      braucht: 'Sie wird 1,6 m breit statt 70 cm.',
      ops(E) {
        const L = E.items.filter(
          it =>
            it.typ === 'hecke' || (it.typ === 'hecke-frei' && /^(schnitt|wolke|buchs)$/.test(it.o.hecke || 'schnitt'))
        );
        return L.length
          ? Object.assign(
              tausch(L, it =>
                it.typ === 'hecke'
                  ? {
                      typ: 'wildhecke',
                      x: it.x,
                      y: it.y,
                      az: it.az,
                      o: { w: it.o.w, h: Math.max(1.8, it.o.h) },
                      statt: true,
                    }
                  : kopie(it, { hecke: 'wild' })
              ),
              { x: { n: L.length } }
            )
          : null;
      },
    },
    {
      id: 'einmal',
      zu: 'hecke',
      art: 'klein',
      name: 'Nur einmal im Jahr schneiden',
      satz: () => 'Ende Juni, wenn die Vögel ausgeflogen sind. Der zweite Schnitt im August fällt weg.',
      ops: (E, R) => (std(R, 'hecke') > 0.8 ? { gewohnt: 'einmal' } : null),
    },
    {
      id: 'drittel',
      zu: 'wildhecke',
      art: 'natur',
      name: 'Jedes Jahr nur ein Stück',
      satz: () =>
        'Im Winter ein Drittel der Sträucher auslichten, der Rest hat zwei Jahre Ruhe. So bleibt immer ein Versteck.',
      ops: (E, R) => (std(R, 'wildhecke') > 1 ? { gewohnt: 'drittel' } : null),
    },
    // ---------------- leaves, gutters ----------------
    {
      id: 'laub',
      zu: 'laub',
      art: 'natur',
      name: 'Laub unter den Sträuchern lassen',
      satz: () =>
        'Nur Rasen und Wege werden frei. Der Rest kommt als Haufen in eine ruhige Ecke, dort überwintert der Igel.',
      ops(E, R, K) {
        if (std(R, 'laub') < 0.8) return null;
        const O = { gewohnt: 'laub' };
        if (!E.items.some(it => it.typ === 'laubhaufen')) {
          const e = PFORT.ecke(K.raster(), 1.8, 1.4);
          if (e) O.dazu = [{ typ: 'laubhaufen', x: e.x, y: e.y, az: e.az, o: { w: 1.8, d: 1.4, h: 0.7 } }];
        }
        return O;
      },
    },
    {
      id: 'gitter',
      zu: 'rinne',
      art: 'klein',
      name: 'Gitter in die Dachrinnen',
      satz: () => 'Das Laub rutscht darüber hinweg. Einmal im Jahr abfegen reicht.',
      preis: (R, E) => {
        const m = (E.heute ? E.heute.rinne : 0) + E.items.reduce((s, it) => s + (it.rinne || 0), 0);
        return [rund(3 * m, 10), rund(8 * m, 10)];
      },
      ops: (E, R) => (std(R, 'rinne') > 0.5 ? { gewohnt: 'gitter' } : null),
    },
    // ---------------- fruit, compost, glass, wood ----------------
    {
      id: 'zweijahr',
      zu: 'obstbaum',
      art: 'natur',
      name: 'Alte Bäume alle zwei Jahre schneiden',
      satz: () =>
        'Ein alter Apfel braucht nur ab und zu Licht in der Krone. Im Juni Wassertriebe reißen, das spart den Winterschnitt.',
      ops: (E, R) => (std(R, 'obstbaum') > 1 ? { gewohnt: 'zweijahr' } : null),
    },
    {
      id: 'haufen',
      zu: 'kompost',
      art: 'natur',
      name: 'Kompost einfach liegen lassen',
      satz: () => 'Ohne Umsetzen dauert es ein Jahr länger, dafür arbeiten die Würmer allein.',
      ops: (E, R) => (std(R, 'kompost') > 0.8 ? { gewohnt: 'haufen' } : null),
    },
    {
      id: 'oeffner',
      zu: 'lueften',
      art: 'klein',
      name: 'Fensteröffner ohne Strom',
      satz: () =>
        'Ein Zylinder mit Wachs drückt das Dachfenster auf, sobald es warm wird, und lässt es abends wieder zu.',
      preis: R => [30 * Math.max(1, R.ctx.n.glashaus || 1), 80 * Math.max(1, R.ctx.n.glashaus || 1)],
      ops(E, R, K) {
        if (std(R, 'lueften') < 0.5) return null;
        // a planned glasshouse gets sashes that open by themselves, one sees them do it; today's gets the opener as well
        const G =
          K.kann && K.kann('gewaechshaus', 'klima', 'wachs')
            ? E.items.filter(it => it.typ === 'gewaechshaus' && it.o.klima !== 'wachs')
            : [];
        const O = {},
          heute = !G.length || (E.heute && E.heute.glas),
          P = (PFGERAET.glashausluft || {}).preis || [30, 80];
        if (heute) O.gewohnt = 'oeffner';
        if (G.length) {
          O.setz = G.map(it => ({ id: it.id, k: 'klima', v: 'wachs' }));
          O.preis = [P[0] * G.length + (heute ? 30 : 0), P[1] * G.length + (heute ? 80 : 0)];
        }
        return O;
      },
    },
    {
      id: 'grau',
      zu: 'holz',
      art: 'natur',
      name: 'Lärche, die grau werden darf',
      satz: x =>
        `${x.n === 1 ? 'Das geplante Haus bekommt' : x.n + ' geplante Häuser bekommen'} Bretter aus Lärche ohne Farbe. Sie werden silbern und halten ohne Anstrich.`,
      ops(E, R, K) {
        const L = E.items.filter(it => it.wand > 0 && it.streicht && it.o.wand !== 'glas');
        return L.length
          ? Object.assign(
              tausch(L, it => kopie(it, { farbe: 'natur', qHolz: 'laerche' })),
              { x: { n: L.length } }
            )
          : null;
      },
    },
    // ---------------- devices of „Versorgung“ ----------------
    {
      id: 'maeher',
      zu: 'rasen',
      art: 'technik',
      name: 'Mähroboter',
      satz: x =>
        `Fährt werktags von 10 bis 15 Uhr${x.teil ? ` und schafft ${x.fl} von rund ${PFAUF.zahl(x.m2)} m²` : ''}. In der Dämmerung schläft er, dann sind die Igel unterwegs.`,
      braucht: 'Strom an der Station und eine ebene Kante am Beet.',
      preis: R => (m2(R, 'rasen') > 260 ? [900, 1100] : [350, 700]),
      wh: R => (m2(R, 'rasen') > 260 ? 230 : 70),
      ops(E, R, K) {
        if (m2(R, 'rasen') < 60 || E.items.some(it => it.typ === 'vs-maeher') || !K.kennt('vs-maeher')) return null;
        const g = m2(R, 'rasen'),
          fl = g > 260 ? 500 : 250;
        return {
          ruf: 'maeher',
          schein: [{ typ: 'vs-maeher', o: { produkt: fl > 250 ? 'frei' : 'draht' } }],
          x: { fl, m2: rund(g, 10), teil: g > fl * 1.1 },
        };
      },
    },
    {
      id: 'tropf',
      zu: 'giessen',
      art: 'technik',
      name: 'Tropfrohr mit Uhr',
      satz: x =>
        `Jeden Morgen bekommt jede Wurzel ihr Wasser, auch wenn keiner da ist. Für ${x.n} ${x.n === 1 ? 'Beet' : 'Beete'}, mit Fühler in der Erde.`,
      braucht: 'Wasser mit Druck, von selbst über eine Druckstation. Vor dem Frost leeren.',
      liter: x => x.liter,
      ops(E, R, K) {
        if (!K.kennt('vs-tropf')) return null;
        const da = E.items.filter(it => it.typ === 'vs-tropf'),
          B = E.items.filter(
            it =>
              /^(gemuese|hochbeet|fruehbeet|gewaechshaus)$/.test(it.typ) ||
              (it.typ === 'beet-frei' && it.o.pflanzung === 'gemuese')
          ),
          // (today's greenhouse has beds too)
          g = E.heute && E.heute.glas ? E.heute.glasOrt : null,
          L = B.concat(g ? [{ x: g.x, y: g.y, az: g.az, o: { w: g.w, d: g.d } }] : []).filter(
            b => !da.some(t => Math.hypot(t.x - b.x, t.y - b.y) < 1)
          );
        if (!L.length) return null;
        const dazu = L.map(b => ({
          typ: 'vs-tropf',
          x: b.x,
          y: b.y,
          az: b.az,
          o: { w: Math.min(10, Math.max(1, b.o.w - 0.3)), d: Math.min(4, Math.max(0.4, b.o.d - 0.3)) },
          statt: true,
        }));
        if (!E.items.some(it => it.typ === 'vs-zapfstelle' && it.o.bauart === 'uhr')) {
          // (in the middle of them: the ways of the hose are shortest from there)
          const mx = L.reduce((s, q) => s + q.x, 0) / L.length,
            my = L.reduce((s, q) => s + q.y, 0) / L.length,
            b = L.slice().sort((p, q) => Math.hypot(p.x - mx, p.y - my) - Math.hypot(q.x - mx, q.y - my))[0],
            e = PFORT.ecke(K.raster(), 0.9, 0.9, { nah: [b.x, b.y] });
          if (e) dazu.push({ typ: 'vs-zapfstelle', x: e.x, y: e.y, az: e.az, o: { bauart: 'uhr' }, statt: true });
        }
        return { dazu, x: { n: L.length, liter: Math.round(L.reduce((s, b) => s + b.o.w * b.o.d * 2, 0)) } };
      },
    },
  ];
  // (micro sprinklers do what „Tropfrohr mit Uhr“ does, only wetter; a glasshouse's own sashes are an option of that house – the opener is offered for it)
  const EIGEN = new Set(['maehroboter', 'giessuhr', 'tropfrohr', 'sprenger', 'mikrosprueher', 'glashausluft']),
    // some are of use only beside others
    ERST = {
      ventilkasten: E => E.items.filter(it => /^(vs-tropf|vs-regner|pf-mikro)$/.test(it.typ)).length >= 3,
      fuehlermast: E => (E.geraete || []).some(e => PFPLAN.UHR.has(e.key)),
    },
    ZU = {
      rasen: 'rasen',
      giessen: 'giessen',
      steuern: 'giessen',
      messen: 'giessen',
      jaeten: 'gemuese',
      ernten: 'ernten',
      laub: 'laub',
      lueften: 'lueften',
      tiere: 'gemuese',
    };
  // … offered by itself: a row may say satz, zu (the work), art, ort ('beet' on every vegetable bed, 'glashaus', 'baum' under the largest fruit tree, 'ecke'), braucheText
  function vomRoboter(E, R, K) {
    const out = [];
    for (const [key, g] of Object.entries(PFGERAET)) {
      const typ = [].concat(g.typ)[0];
      if (EIGEN.has(key) || !K.kennt(typ) || g.anbieten === false || (ERST[key] && !ERST[key](E))) continue;
      const zu = g.zu || ZU[g.tut[0]] || 'gemuese';
      if (!(std(R, zu) > 0.4)) continue;
      out.push({
        id: 'g:' + key,
        zu,
        art: g.art || (g.braucht && g.braucht.includes('strom') ? 'technik' : 'klein'),
        name: g.name,
        satz: () => g.satz || SATZ[key] || g.grenze,
        braucht: g.satz || SATZ[key] ? g.grenze : '',
        preis: () => g.preis,
        wh: () => (typeof g.wh === 'function' ? g.wh({}) : g.wh || 0),
        liter: () => (typeof g.liter === 'function' ? g.liter({}) : g.liter || 0),
        stand: g.stand,
        ops() {
          if (E.items.some(it => [].concat(g.typ).includes(it.typ))) return null;
          // it brings its own bed: that takes the place of one there is, as long as it was
          const bett = PFAUF.flaeche({ typ, o: K.ding(typ, g.o || {}).o });
          if (bett && bett.art === 'gemuese') {
            const B = E.items
              .filter(it => /^(gemuese|hochbeet)$/.test(it.typ))
              .map(it => [Math.abs(PFAUF.flaeche(it).m2 - bett.m2), it])
              .sort((a, b) => a[0] - b[0])[0];
            if (!B) return null;
            const it = B[1],
              w = Math.max(2.2, Math.min(6, +it.o.w || 3.4));
            return {
              weg: [it.id],
              dazu: [{ typ, x: it.x, y: it.y, az: it.az, o: Object.assign({}, g.o, { w }), statt: true }],
              x: { n: 1 },
            };
          }
          const L = orte(g.ort || ORT[key], E, K, K.ding(typ, g.o || {}).o);
          return L.length
            ? {
                dazu: L.map(p => ({ typ, x: p.x, y: p.y, az: p.az, o: Object.assign({}, g.o, p.o), statt: true })),
                x: { n: L.length },
              }
            : null;
        },
      });
    }
    return out;
  }
  // (a sentence for those that do not bring one)
  const ORT = { erntenetz: 'baum' },
    SATZ = {
      beetroboter: 'Nimmt den Platz eines Beets ein und sät, gießt und hackt dort von morgens bis abends.',
      ventilkasten: 'Öffnet am Morgen einen Kreis nach dem anderen, damit der Druck für jeden reicht.',
      fuehlermast: 'Meldet der Uhr, wann die Erde trocken ist. Nach Regen bleibt das Wasser zu.',
      erntenetz: 'Was fällt, rollt in die Kiste. Bücken muss sich keiner mehr.',
    };
  function orte(ort, E, K, o = {}) {
    const beete = E.items.filter(it => /^(gemuese|hochbeet)$/.test(it.typ)),
      glas = E.items.filter(it => it.typ === 'gewaechshaus' || it.typ === 'orangerie');
    if (ort === 'beet') return beete.map(b => ({ x: b.x, y: b.y, az: b.az, o: { w: b.o.w, d: b.o.d } }));
    if (ort === 'glashaus') {
      // (today's greenhouse too)
      const g = E.heute && E.heute.glas ? E.heute.glasOrt : null;
      return glas.concat(g ? [g] : []).map(b => ({ x: b.x, y: b.y, az: b.az, o: {} }));
    }
    if (ort === 'baum') {
      const T = (E.plants || [])
          .filter(e => e.p.darstellung && e.p.darstellung.typ === 'obstbaum')
          .map(e => [e.x, e.y]),
        H = (E.obst || []).concat(T);
      return H.length ? [{ x: H[0][0], y: H[0][1], az: 90, o: {} }] : [];
    }
    const e = PFORT.ecke(K.raster(), (+o.w || 2) + 0.4, (+o.d || 2) + 0.4, { sonne: true });
    return e ? [{ x: e.x, y: e.y, az: e.az, o: {} }] : [];
  }

  // ---------------- as it would be ----------------
  function nach(E, O, K) {
    const weg = new Set(O.weg || []),
      items = E.items
        .filter(it => !weg.has(it.id))
        .map(it => {
          const s = (O.setz || []).filter(q => q.id === it.id);
          return s.length
            ? s.reduce((e, q) => Object.assign(e, { o: Object.assign({}, e.o, { [q.k]: q.v }) }), Object.assign({}, it))
            : it;
        }),
      heute = E.heute ? Object.assign({}, E.heute) : null,
      gewohnt = new Set(E.gewohnt || []);
    let id = items.reduce((m, it) => Math.max(m, it.id || 0), 0) + 1e5;
    for (const d of (O.dazu || []).concat(O.schein || [])) {
      const e = Object.assign({ id: id++, x: d.x, y: d.y, az: d.az, eigen: d.o }, K.ding(d.typ, d.o || {})),
        f = PFAUF.flaeche(e);
      if (heute && f && !d.statt) heute.gras = Math.max(0, heute.gras - f.m2);
      items.push(e);
    }
    if (O.gewohnt) gewohnt.add(O.gewohnt);
    return Object.assign({}, E, { items, heute, gewohnt: [...gewohnt], geraete: K.team(items) });
  }
  function kosten(w, O, E, R, K) {
    if (O.preis) return O.preis;
    if (w.preis) return w.preis(R, E);
    if (!O.dazu) return [0, 0];
    // free forms by the square metre and the metre (their sample is quickly built), everything else as it stands in the list
    const eur = (typ, o) => {
        // (a device costs the same whatever the size of its bed: one model is enough for the price of all)
        if (/^(vs|pf)-/.test(typ)) {
          const q = {};
          for (const k of ['bauart', 'produkt']) if (o && o[k] !== undefined) q[k] = o[k];
          return K.preis(typ, q);
        }
        if (!o || !o.f) return K.preis(typ, o || {});
        const g = K.groesse(typ, o);
        return K.je(typ, o) * (o.f.zu ? g.m2 : g.len);
      },
      alt = (O.weg || []).reduce((s, id) => {
        const it = E.items.find(q => q.id === id);
        return s + (it ? eur(it.typ, it.eigen || it.o) : 0);
      }, 0),
      // (a tap gets its line from the pump: rund 90 euros, as the supply reckons it)
      neu = O.dazu.reduce((s, d) => s + eur(d.typ, d.o) + (d.typ === 'vs-zapfstelle' ? 90 : 0), 0),
      v = Math.max(0, neu - alt);
    return [rund(v * 0.85, 10), rund(v * 1.2, 10)];
  }
  // in small steps: one way after the other, so that nothing stands still while the garden is reckoned twenty times
  function* suche(E, R, K) {
    const out = [];
    for (const w of WEGE.concat(vomRoboter(E, R, K))) {
      yield w.id;
      const q = einer(w, E, R, K);
      if (q) out.push(q);
    }
    return out.sort((a, b) => RANG[a.art] - RANG[b.art] || b.h - a.h);
  }
  // one way for this garden: what it does here, what it saves here – or null when there is nothing for it to do
  // immer: also when it saves hardly any hours (in the holiday test it is about the bed, not about time)
  function einer(w, E, R, K, immer) {
    const kopf = { id: w.id, zu: w.zu, auch: w.auch || [], art: w.art, name: w.name };
    // (done already: it may be taken back)
    if ((E.gewohnt || []).includes(w.id))
      return Object.assign(kopf, { satz: '', h: 0, woche: 0, preis: [0, 0], an: true, tun: { gewohnt: w.id } });
    let O = null;
    try {
      O = w.ops(E, R, K);
    } catch (e) {
      if (typeof console !== 'undefined') console.warn('pf_wege', w.id, e);
    }
    if (!O) return null;
    const R2 = PFAUF.rechne(nach(E, O, K)),
      x = O.x || {},
      h = R.h - R2.h;
    if (h < 0.4 && !immer) return null;
    return Object.assign(kopf, {
      satz: w.satz(x),
      braucht: w.braucht || '',
      h,
      woche: R.woche - R2.woche,
      preis: kosten(w, O, E, R, K),
      wh: w.wh ? w.wh(R) : 0,
      liter: w.liter ? w.liter(x) : 0,
      stand: w.stand || 'kaufbar',
      tun: O,
      an: false,
    });
  }
  const eins = (id, E, R, K, immer) => {
    const w = WEGE.concat(vomRoboter(E, R, K)).find(q => q.id === id);
    return w ? einer(w, E, R, K, immer) : null;
  };
  const liste = (E, R, K) => {
    const S = suche(E, R, K);
    let q = S.next();
    while (!q.done) q = S.next();
    return q.value;
  };

  // ---------------- „So viel Zeit haben wir“ ----------------
  // one way after the other, the cheapest hour first (what costs nothing leads, among it nature before a device); every step reckoned with those before it
  const leiter = (E, R, K, L0) => {
    const S = leiterSchritte(E, R, K, L0);
    for (;;) {
      const q = S.next();
      if (q.done) return q.value;
    }
  };
  // (the same in small steps: a reckoning each)
  function* leiterSchritte(E, R, K, L0) {
    const offen = (L0 || liste(E, R, K)).filter(w => !w.an && w.stand !== 'zukunft' && w.stand !== 'versuch'),
      out = [];
    const wert = w => ((w.preis[0] + w.preis[1]) / 2 + 15 + RANG[w.art] * 10) / Math.max(0.1, w.h);
    offen.sort((a, b) => wert(a) - wert(b));
    let E1 = E,
      R1 = R,
      preis = [0, 0];
    for (const w of offen) {
      yield w.id;
      const E2 = nach(E1, w.tun, K),
        R2 = PFAUF.rechne(E2);
      // (another way has done it already; or it only shifts the work into the weeks that are full: a meadow is cut in June, once a machine mows the rest)
      if (R1.h - R2.h < 0.3 || R2.woche > R1.woche + 1e-9) continue;
      preis = [preis[0] + w.preis[0], preis[1] + w.preis[1]];
      out.push({ w, woche: R2.woche, h: R2.h, plus: R1.h - R2.h, preis: preis.slice() });
      E1 = E2;
      R1 = R2;
    }
    return out;
  }
  // the ways that are enough: from the ladder until it reaches, then what is not needed any more is left out, the dearest first
  function fuer(T, E, R, K, ziel) {
    if (R.woche <= ziel + 0.02) return { L: [], woche: R.woche, h: R.h, preis: [0, 0], reicht: true };
    let n = T.findIndex(e => e.woche <= ziel + 0.02);
    const reicht = n >= 0;
    if (!reicht) n = T.length - 1;
    // (not enough even with all of them: those that are felt in summer)
    let L = T.slice(0, n + 1)
      .filter((e, i) => reicht || (i ? T[i - 1].woche : R.woche) - e.woche > 0.015)
      .map(e => e.w);
    const rechne = M => PFAUF.rechne(M.reduce((e, w) => nach(e, w.tun, K), E));
    if (reicht)
      for (const w of L.slice().sort((a, b) => b.preis[1] - a.preis[1])) {
        const M = L.filter(q => q !== w);
        if (M.length && rechne(M).woche <= ziel + 0.02) L = M;
      }
    const Z = L.length ? rechne(L) : R;
    return {
      L,
      woche: Z.woche,
      h: Z.h,
      R: Z,
      preis: L.reduce((s, w) => [s[0] + w.preis[0], s[1] + w.preis[1]], [0, 0]),
      reicht: Z.woche <= ziel + 0.02,
    };
  }
  return { WEGE, suche, liste, eins, nach, leiter, leiterSchritte, fuer, RANG };
})();
if (typeof window !== 'undefined') window.PFWEGE = PFWEGE;
