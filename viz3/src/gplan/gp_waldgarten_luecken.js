// ===================== v27-netz 6: what is missing in a garden, what fills it, and where that goes best (GPWALDLUECKEN, pure) =====================
// A gap is only named when something can be done about it, and what is proposed has a reason that can be checked. The places are reckoned when somebody asks:
// a metre grid of what is free, the sun there now and in ten years, room for the grown plant, who is near that needs it; the plants' adviser
// (gplan_rules.js) looks at every place before it is offered.
//   GPWALDLUECKEN.finde(Z, G, R)        → [{ id, wichtig, titel, satz, keys?, fuellt: [{ id, name, n, warum, platz: null, o? }] }]
//   GPWALDLUECKEN.mehr(Z)               → [{ satz, id, n }]  what would bring most food, and how many of it to begin with
//   GPWALDLUECKEN.platz(Z, id, inn, o)  → { x, y, sonne_h, satz } | null       o: { nahe: [x, y], ohne: [[x, y] …] places already given }
//   GPWALDLUECKEN.plaetze(Z, id, n, inn, o)   → [{ x, y }] for many at once: what covers the ground under the trees, what wants the sun together on a bright spot
import { GPMODEL as M } from './gplan_model.js';
import { GPRULES } from './gplan_rules.js';
import { GPWALDWORT as T } from './gp_waldgarten_worte.js';
import { GPWALDLICHT as L } from './gp_waldgarten_licht.js';
import { GPWALDESSEN as EB } from './gp_waldgarten_essen.js';
import { GPWALDTIERE as TI } from './gp_waldgarten_tiere.js';
export const GPWALDLUECKEN = (() => {
  const { min, max, hypot, PI, round } = Math;
  // ---------------- which plants suit this ground at all ----------------
  function taugt(p) {
    const b = p.boden || {},
      f = p.funktionen || [],
      ort = typeof window !== 'undefined' && window.STANDORT, // (what knows the ground and climate of this garden; without it the loam of the first one)
      u = ort && ort.urteil(p);
    if (u) return { ja: 1, knapp: 0.4, nein: 0 }[u.passt];
    if (!(b.art || []).some(k => /lehm/.test(k))) return 0;
    if (b.ph && (b.ph[0] > 6.6 || b.ph[1] < 5.5)) return 0;
    if (b.feuchte && b.feuchte.length === 1 && b.feuchte[0] === 'trocken') return 0;
    if (p.frosthaerte_c > -18 && p.form !== 'einjaehrig') return 0;
    if (p.bluete && p.bluete.spaetfrost === 'hoch' && f.includes('ertrag') && p.schicht !== 'strauch') return 0.3;
    return 1;
  }
  // (what waldgarten.json knows is eaten or not; a basket willow bears rods)
  const essbar = (p, w) =>
    w.geschaetzt ? (p.funktionen || []).includes('ertrag') || !!p.ernte : !!(w.isst && w.isst.length);
  // how gladly one eats of it: fruit from the hand before what has to be cooked, a pinch of herbs not at all; and how much there is of it
  function tisch(p, w) {
    const s = w.isst && w.isst[0];
    if (!s || EB.gruppe(p, w, s) === 'kraut') return 0;
    const kg = s.kg_reif ? (s.kg_reif[0] + s.kg_reif[1]) / 2 : M.kgFull(p);
    return (
      (/^frisch/.test(s.wie || '') ? 0.8 : 0.4) +
      min(0.8, kg / (p.schicht === 'baum' ? 20 : p.schicht === 'strauch' ? 5 : 1.5))
    );
  }
  // does it need somebody for its fruit who does not grow here?
  const einsam = (p, G) => {
    const b = p.befruchtung,
      B = (b && b.befruchter) || [];
    return (
      !!b && b.selbstfruchtbar === 'nein' && !G.K.some(k => k.p && (k.heute ? k.p.art === p.art : B.includes(k.p.id)))
    );
  };
  // the plants of the list that do what is asked, the best first
  function suche(Z, G, was, note, n = 3) {
    const hier = new Map();
    for (const k of G.K) if (k.p) hier.set(k.p.id, (hier.get(k.p.id) || 0) + 1);
    const A = [];
    for (const p of Z.D.db.list) {
      const w = Z.D.W(p.id),
        t = taugt(p);
      // („Nicht pflanzen“ says waldgarten.json of ground elder)
      if (!t || /nicht pflanzen/i.test(w.satz || '') || !was(p, w)) continue;
      A.push([
        p,
        w,
        t *
          ((note ? note(p, w) : 0) -
            (p.form === 'einjaehrig' ? 0.4 : 0) +
            (essbar(p, w) ? 1 : 0) -
            // (what bears only with a second kind is two purchases)
            (einsam(p, G) ? 0.6 : 0) -
            min(1.5, (hier.get(p.id) || 0) * 0.3)),
      ]);
    }
    A.sort((a, b) => b[2] - a[2]);
    // three kinds, not three sorts of one
    const out = [];
    for (const q of A)
      if (out.length < n && !out.some(z => z[0].art === q[0].art || z[0].name === q[0].name)) out.push(q);
    return out;
  }
  const N = { krone: 1, unterkrone: 1, strauch: 2, staude: 5, boden: 9, wurzel: 9, kletter: 1, pilz: 2 };
  const vorschlag = (p, w, warum, n) => ({
    id: p.id,
    name: M.fullName(p),
    // (two rhubarbs feed two people, five chives make a tuft)
    n: n ?? (w.stockwerk === 'staude' && (p.breite_m[0] + p.breite_m[1]) / 2 >= 0.8 ? 2 : N[w.stockwerk]) ?? 3,
    warum,
    platz: null,
  });
  const bau = (typ, name, warum, o) =>
    Object.assign({ id: 'bau:' + typ, name, n: 1, warum, platz: null }, o ? { o } : {});
  // „Junge Hülsen, gekocht“ → „junge Hülsen“
  const teil = s =>
    s.teil
      .split(/,| mit | \(/)[0]
      .trim()
      .replace(/^([A-ZÄÖÜ])(?=[a-zäöü]+e \S)/, c => c.toLowerCase());
  // a small thing of the library: 'ding:<name>' (gg/gg_szenen_dinge.js)
  const ding = (d, name, warum) => ({ id: 'ding:' + d, name, n: 1, warum, platz: null });
  // what a plant is good for besides, in a few words
  function auch(p, w, ohne) {
    const A = [],
      f = p.funktionen || [],
      s = w.isst && w.isst[0];
    if (s && ohne !== 'essen') A.push(/^Kraut\b/.test(s.teil) ? 'ist ein Gewürz' : `gibt ${teil(s)}`);
    else if (!s && w.geschaetzt && f.includes('ertrag') && ohne !== 'essen') A.push('ist essbar');
    if (ohne !== 'stickstoff' && w.gibt && w.gibt.stickstoff_g_m2) A.push('sammelt Stickstoff');
    if (ohne !== 'bienen' && w.bienen && (w.bienen.pollen || 0) + (w.bienen.nektar || 0) >= 5 && p.bluete)
      A.push(`nährt Bienen (${M.monthRange(p.bluete.monate)})`);
    if (ohne !== 'voegel' && w.voegel && (w.voegel.futter || []).some(m => m >= 11 || m <= 2))
      A.push('füttert Vögel im Winter');
    if (ohne !== 'schatten' && w.licht && w.licht.vertraegt_schatten >= 2)
      A.push(w.licht.vertraegt_schatten >= 3 ? 'wächst auch im Schatten' : 'verträgt Halbschatten');
    return A;
  }
  const grund = (p, w, vorn, ohne) => {
    const A = [vorn, ...auch(p, w, ohne)].filter(Boolean).slice(0, 3);
    return T.gross(T.liste(A)) + '.';
  };
  const bienen = w => ((w.bienen && w.bienen.pollen) || 0) + ((w.bienen && w.bienen.nektar) || 0);
  const blueht = (p, m) => !!(p.bluete && M.inMonths(m, p.bluete.monate));
  // for months without blossoms: what blooms in most of them, as many as it takes to fill them (SOLL: square metres of good forage; wert: what is there, by month)
  const SOLL = 1.5;
  const fuerMonate = (Z, G, bl, wert, n = 3) => {
    const da = new Set(G.K.filter(k => k.p && bl.some(m => blueht(k.p, m))).map(k => k.p.name)),
      deckt = p => bl.filter(m => blueht(p, m)),
      // so many of them, so far do they reach
      anzahl = (p, w) => {
        const eine = (PI * (M.finalSize(p).w / 2) ** 2 * bienen(w)) / 6,
          fehlt = max(...deckt(p).map(m => SOLL - wert[m - 1]), 0.1),
          z = min({ baum: 1, strauch: 3 }[p.schicht] || 24, max(1, Math.ceil((fehlt * 1.1) / eine)));
        return [z, min(1, (z * eine) / fehlt)];
      };
    return suche(
      Z,
      G,
      (p, w) => bienen(w) >= 3 && deckt(p).length > 0 && !da.has(p.name),
      // (two dozen marigolds a year are work)
      (p, w) =>
        (bienen(w) / 8 + (1.6 * deckt(p).length) / bl.length) * anzahl(p, w)[1] - (anzahl(p, w)[0] > 12 ? 0.8 : 0),
      n
    ).map(([p, w]) =>
      vorschlag(
        p,
        w,
        grund(p, w, `blüht ${T.im(deckt(p))}`, 'bienen'),
        p.schicht === 'baum' ? 1 : max(anzahl(p, w)[0], N[w.stockwerk] || 1)
      )
    );
  };
  function finde(Z, G, R) {
    const out = [],
      K = G.K.slice(0, G.nP),
      H = TI.merkmale(Z, G),
      // what bears only with a second one says so
      zuzweit = f => {
        const p = Z.D.db.byId.get(f.id),
          b = p && p.befruchtung;
        if (!b || !einsam(p, G)) return f;
        const q = (b.befruchter || []).map(id => Z.D.db.byId.get(id)).find(Boolean);
        return q
          ? Object.assign({}, f, {
              warum: `${f.warum} Trägt nur, wenn ${q.id === p.id ? 'eine zweite' : M.fullName(q)} in der Nähe steht.`,
            })
          : f;
      },
      dazu = (id, wichtig, titel, satz, fuellt, x = {}) => {
        const F = fuellt.filter(Boolean).map(zuzweit);
        if (F.length) out.push(Object.assign({ id, wichtig, titel, satz, fuellt: F }, x));
      };
    if (!K.length) {
      // a tree that bears here (by itself, or one of the old trees is its partner) and whose fruit keeps; two shrubs one eats from
      const baum = (p, w) =>
          p.darstellung &&
          p.darstellung.typ === 'obstbaum' &&
          M.isTree(p) &&
          essbar(p, w) &&
          ((p.befruchtung || {}).selbstfruchtbar === 'ja' || G.K.some(k => k.p && k.p.art === p.art)),
        kilo = p => min(1.5, M.kgFull(p) / 15),
        lang = w => (((w.isst || [])[0] || {}).lagert_monate >= 4 ? 0.8 : 0),
        B = suche(Z, G, baum, (p, w) => kilo(p) + lang(w), 1),
        S = suche(
          Z,
          G,
          // (berries one picks and eats, not sloes)
          (p, w) => {
            const s = (w.isst || [])[0];
            return w.stockwerk === 'strauch' && !!p.ernte && !!s && /^frisch/.test(s.wie || '') && s.kcal_100g < 100;
          },
          (p, w) => kilo(p) * 3 + bienen(w) * 0.05,
          2
        );
      dazu(
        'anfang',
        3,
        'Der Anfang',
        'Noch wächst hier nichts Neues. Ein Obstbaum, zwei Beerensträucher und ein Teppich aus Bodendeckern sind ein guter Anfang.',
        [
          ...B.map(([p, w]) => vorschlag(p, w, grund(p, w, lang(w) ? 'trägt viel und hält im Keller' : 'trägt viel'))),
          ...S.map(([p, w]) => vorschlag(p, w, grund(p, w, `trägt schon im ${M.bearingAge(p)}. Jahr`), 1)),
        ]
      );
    }
    // fruit without a partner: the tree stands for nothing
    const allein = new Map();
    for (const k of K)
      if (k.partner && !k.partner.wer && k.partner.muss)
        (allein.get(k.p.id) || allein.set(k.p.id, []).get(k.p.id)).push(k);
    for (const L2 of allein.values()) {
      const p = L2[0].p,
        n = M.fullName(p),
        B = (p.befruchtung.befruchter || []).map(id => Z.D.db.byId.get(id)).filter(q => q && taugt(q)),
        F = B.length ? B : Z.D.db.list.filter(q => q.art === p.art && (q.id !== p.id || !p.sorte));
      dazu(
        'befruchter:' + p.id,
        3,
        'Ein Befruchter fehlt',
        `${T.gross(T.der(n))} trägt allein fast nichts: Es fehlt eine zweite ${p.sorte ? 'Sorte' : 'Pflanze'} in höchstens 30 m.`,
        F.slice(0, 3).map(q => vorschlag(q, Z.D.W(q.id), `Blüht gleichzeitig und befruchtet ${T.den(n)}.`, 1)),
        { keys: L2.map(k => k.key) }
      );
    }
    // hungry plants: compost for the high feeders, legumes for the others
    // (strawberries that starve in the grass want the grass gone, not compost)
    const hung = K.filter(k => k.naehr === 'hungert' && ((k.w.zehrt ?? 1) >= 2 || k.wieGras / k.teilt < 0.4)),
      arm = K.filter(k => k.naehr !== 'satt'),
      starkBeet = G.bed.some(b => b.m2 > 2 && b.bekommt < 10.5);
    if ((hung.length || starkBeet) && !H.zahl.kompost && !Z.X.some(e => e.typ === 'pf-trommel')) {
      const W = [...new Set(hung.map(k => k.e.name))].slice(0, 3);
      dazu(
        'kompost',
        3,
        'Kompost fehlt',
        `${W.length ? T.gross(T.liste(W.map(T.der))) + (W.length > 1 ? ' brauchen' : ' braucht') : 'Die Gemüsebeete brauchen'} mehr, als der Boden von selbst hergibt. Kompost aus dem eigenen Garten gleicht das aus.`,
        [
          bau('kompost', 'Kompost', 'Eine Kammer gibt im Jahr rund 350 Liter: drei Liter je m² für gut 100 m² Beet.'),
          bau(
            'pf-huehner',
            'Hühnerstall',
            'Ihr Mist bringt den Stickstoff, der dem Kompost fehlt, und Eier gibt es dazu; Futter muss man zukaufen.'
          ),
        ],
        { keys: hung.map(k => k.key) }
      );
    }
    // legumes: how much of what trees and berries need they bring today
    const zehr = K.filter(k => (k.w.zehrt ?? 1) >= 2 && k.holz),
      not = zehr.reduce((s, k) => s + k.bedarf, 0),
      bringt = zehr.reduce((s, k) => s + k.von.reduce((z, q) => z + (q[1] === 'stickstoff' ? q[2] : 0), 0), 0),
      durst = arm.filter(k => k.holz);
    if (zehr.length >= 3 && bringt < 0.06 * not) {
      const da = K.filter(k => k.w.gibt && k.w.gibt.stickstoff_g_m2 > 0),
        namen = [...new Set(da.map(k => k.e.name))];
      dazu(
        'stickstoff',
        durst.length >= 3 ? 3 : durst.length ? 2 : 1,
        da.length ? 'Zu wenige Stickstoffsammler' : 'Stickstoffsammler fehlen',
        `${bringt > 0.005 * not ? `Die Stickstoffsammler decken erst ${T.prozent(bringt / not)} dessen, was Bäume und Beeren brauchen` : da.length ? `${T.gross(T.liste(namen.slice(0, 2).map(T.der)))} ${namen.length > 1 ? 'stehen' : 'steht'} zu weit weg von den Bäumen und Beeren` : 'Keine Pflanze holt hier Stickstoff aus der Luft'}. ${durst.length ? `${durst.length === 1 ? 'Ein Baum oder Strauch ist' : T.gross(T.anzahl(durst.length)) + ' Bäume und Sträucher sind'} knapp versorgt. ` : ''}Stickstoffsammler düngen ihre Nachbarn, Jahr für Jahr und von selbst.`,
        suche(
          Z,
          G,
          (p, w) => w.gibt && w.gibt.stickstoff_g_m2 > 0 && p.form !== 'einjaehrig' && w.stockwerk !== 'krone',
          // (what so many of them bring in a year, g: a shrub feeds a tree, a clover its own foot)
          (p, w) => min(1.5, (w.gibt.stickstoff_g_m2 * PI * (M.finalSize(p).w / 2) ** 2 * (N[w.stockwerk] || 2)) / 60)
        ).map(([p, w]) => vorschlag(p, w, grund(p, w, 'holt Stickstoff aus der Luft', 'stickstoff'))),
        { keys: durst.map(k => k.key) }
      );
    }
    // blossoms: March to October
    const bl = R.bluete.luecken;
    if (bl.length && K.length) {
      const m = bl[0],
        F = fuerMonate(
          Z,
          G,
          bl,
          R.bluete.monate.map(q => q.wert)
        ),
        da = R.bluete.monate[m - 1].wer;
      // (a whole summer without blossoms: a bed made for it does more than one plant)
      if (bl.filter(q => q >= 6).length > 2)
        F.splice(
          2,
          1,
          bau('beet-frei', 'Falterbeet', 'Sonnenhut, Phlox, Astern, Lavendel und Thymian: blüht von Mai bis Oktober.', {
            pflanzung: 'falter',
          })
        );
      dazu(
        'bluete:' + m,
        bl.length > 2 || m <= 4 ? 3 : 2,
        `Blüten ${T.im(bl)}`,
        `${T.gross(T.im(bl))} blüht ${da.length ? `fast nur ${T.der(da[0])}` : 'an Bäumen, Sträuchern und Beeten nichts'}. Hummeln und Bienen finden dann zu wenig.`,
        F
      );
    }
    // storeys, where there are trees or shrubs at all
    const S = Object.fromEntries(R.schichten.map(s => [s.id, s.stand]));
    if (K.some(k => k.baum || k.w.stockwerk === 'strauch')) {
      if (R.boden.bedeckt !== null && R.boden.bedeckt < 0.55 && R.boden.offen_m2 > 4) {
        const offenK = K.filter(k => k.offen > 0.4),
          // a carpet all summer (wild garlic is gone in June), one for each purpose: to eat, for nitrogen, for the deep shade
          deckt = p => (p.funktionen || []).includes('bodendecker') && p.form !== 'einjaehrig' && p.form !== 'zwiebel',
          teppich = [
            [
              (p, w) => essbar(p, w) && (p.funktionen || []).includes('ertrag'),
              'schließt den Boden mit Ausläufern',
              '',
            ],
            [(p, w) => w.gibt && w.gibt.stickstoff_g_m2 > 0, 'deckt den Boden', ''],
            [(p, w) => w.licht && w.licht.vertraegt_schatten >= 3, 'wächst auch im tiefen Schatten', 'schatten'],
          ],
          gewaehlt = new Set();
        const leidet = offenK.filter(k => k.naehr !== 'satt' && k.wieGras / k.teilt > 0.4).length,
          obst = offenK.filter(k => (k.p.funktionen || []).includes('ertrag')).length;
        dazu(
          'boden',
          leidet > 2 ? 3 : leidet || obst > 2 ? 2 : 1,
          'Nur Gras unter den Bäumen',
          R.boden.satz,
          teppich.flatMap(([was, wort, ohne]) =>
            suche(
              Z,
              G,
              (p, w) => deckt(p) && was(p, w) && !gewaehlt.has(p.id),
              (p, w) => (w.stockwerk === 'boden' ? 0.5 : 0),
              1
            ).map(([p, w]) => {
              gewaehlt.add(p.id);
              return vorschlag(p, w, grund(p, w, wort, ohne), max(6, min(20, round(R.boden.offen_m2 / 1.5))));
            })
          ),
          { keys: offenK.map(k => k.key) }
        );
      }
      const schicht = (id, w0, titel, satz, note) => {
        if (S[id] !== 'fehlt') return;
        dazu(
          'schicht:' + id,
          w0,
          titel,
          satz,
          suche(Z, G, (p, w) => w.stockwerk === id && p.form !== 'einjaehrig', note).map(([p, w]) =>
            vorschlag(p, w, grund(p, w, ''))
          )
        );
      };
      schicht(
        'strauch',
        3,
        'Sträucher fehlen',
        'Zwischen Bäumen und Boden fehlt das Stockwerk der Sträucher: Beeren, Nüsse und Verstecke für Vögel.',
        (p, w) => tisch(p, w) + bienen(w) * 0.08
      );
      schicht(
        'unterkrone',
        2,
        'Kleine Bäume fehlen',
        'Es fehlen kleine Obstbäume: Sie tragen am meisten, und man erntet sie ohne lange Leiter.',
        tisch
      );
      if (S.staude !== 'da')
        schicht(
          'staude',
          2,
          'Stauden fehlen',
          'Mehrjährige Kräuter und Dauergemüse fehlen: einmal gepflanzt, jedes Jahr geerntet.',
          (p, w) => tisch(p, w) + bienen(w) * 0.05
        );
      schicht(
        'kletter',
        1,
        'Nichts klettert',
        'An Wänden, Zäunen und alten Bäumen ist noch Platz nach oben: Trauben oder Kiwibeeren brauchen dort kaum Boden.',
        tisch
      );
      if (S.pilz === 'fehlt')
        dazu(
          'schicht:pilz',
          1,
          'Keine Pilze',
          'Ein beimpfter Stamm im Schatten trägt drei bis fünf Jahre Pilze, danach leben Käfer darin.',
          [
            ding(
              'sz-pilzstaemme',
              'Stämme mit Pilzen',
              'Shiitake und Austernseitlinge auf eigenem Holz, die ersten im zweiten Herbst.'
            ),
          ]
        );
    }
    // more to eat: how much of it the garden gives when it bears (in ten years), and what would bring most
    const E10 = R.essen.verlauf[9];
    if (K.length && E10.energie < 0.1) {
      const NAME = { 'bau:pf-huehner': 'Hühnerstall' };
      dazu(
        'essen',
        E10.energie < 0.05 ? 2 : 1,
        'Mehr zu essen',
        `In zehn Jahren deckt der Garten ${T.prozent(E10.energie)} der Energie und ${T.prozent(E10.vitc)} des Vitamin C für zwei. Am meisten bringen Nüsse, Beeren, Obstbäume und Wurzelgemüse.`,
        (Z.mehrNeu || R.essen.mehr).slice(0, 3).map(q => {
          const p = Z.D.db.byId.get(q.id);
          return { id: q.id, name: p ? M.fullName(p) : NAME[q.id] || q.id, n: q.n, warum: q.satz, platz: null };
        })
      );
    }
    // winter food, homes, water, dead wood
    if (!(H.beerenMonate || []).some(m => m === 12 || m <= 2))
      dazu(
        'winterfutter',
        2,
        'Futter im Winter',
        'Von Dezember bis Februar hängt hier keine Beere mehr: Amseln und Drosseln finden nichts.',
        suche(
          Z,
          G,
          (p, w) => w.voegel && (w.voegel.futter || []).some(m => m === 12 || m <= 2),
          (p, w) => (w.voegel.nest ? 0.5 : 0)
        ).map(([p, w]) => vorschlag(p, w, grund(p, w, 'trägt bis in den Winter Früchte', 'voegel'), 1))
      );
    if (!H.totholz)
      dazu(
        'totholz',
        2,
        'Totholz',
        'Es fehlt altes Holz: Käfer, Wildbienen und Kröten leben darin. Und was man schneidet, wird so nicht zu Abfall.',
        [
          bau(
            'hecke-frei',
            'Benjeshecke',
            'Schnittgut zwischen Pfosten geschichtet: in einem Nachmittag fertig, bald voller Leben.',
            { hecke: 'benjes' }
          ),
          ding('sz-totholz', 'Totholz', 'Ein alter Stamm, der liegen bleiben darf, am besten im Halbschatten.'),
        ]
      );
    if (!H.stengel)
      dazu(
        'stengel',
        1,
        'Nisthöhlen für Wildbienen',
        'Mauerbienen bestäuben die Obstblüte, finden hier aber keine hohlen Stängel.',
        [bau('insektenhotel', 'Insektenhotel', 'Bohrungen in Hartholz, sonnig und vor Regen geschützt.')]
      );
    if (!H.laub && !H.igelhaus)
      dazu(
        'laub',
        1,
        'Laub, das liegen bleibt',
        'Igel und Blindschleichen brauchen einen Haufen Laub, den bis April niemand anrührt.',
        [
          bau('laubhaufen', 'Laubhaufen', 'Das Laub vom Rasen, in einer ruhigen Ecke aufgeschüttet.'),
          bau('igelhaus', 'Igelhaus', 'Hält Laub trocken und Katzen fern.'),
        ]
      );
    if (!H.nistkasten)
      dazu(
        'nisten',
        1,
        'Nisthöhlen',
        'Meisen holen im Mai viele tausend Raupen aus den Obstbäumen, finden hier aber keine Höhle.',
        [bau('nistkasten', 'Nistkasten', 'Loch 32 mm für Kohlmeisen, 2 bis 3 m hoch, nach Osten.')]
      );
    if (!H['offene-erde'])
      dazu(
        'erde',
        1,
        'Offene Erde',
        'Drei von vier Wildbienenarten nisten im Boden und finden hier keine offene Erde. Ein Quadratmeter Sand in der Sonne genügt.',
        [bau('steinhaufen', 'Steinhaufen mit Sand', 'Sandbett davor für Wildbienen, warme Steine für Eidechsen.')]
      );
    if (!H.wasser)
      dazu('wasser', 2, 'Wasser', 'Es gibt kein flaches Wasser zum Trinken und Baden.', [
        bau('teich-frei', 'Naturteich', 'Ein flaches Ufer genügt: Frösche, Libellen und Vögel kommen von selbst.'),
      ]);
    // a vegetable bed in the shade bears little: what grows there instead
    const db = G.bed.filter(b => (G.bettH.get(b.e.key) ?? 9) < 4.6).sort((a, b) => b.m2 - a.m2)[0],
      dh = db ? G.bettH.get(db.e.key) : 0;
    if (db)
      dazu(
        'beet-dunkel',
        2,
        'Gemüse im Schatten',
        `Ein Gemüsebeet hat im Juni nur ${T.stunden(dh)} Sonne am Tag, sechs sollten es sein. An einem hellen Platz trägt es ${dh < 4 ? 'mehr als' : 'fast'} doppelt so viel; hier wächst besser, was Schatten mag.`,
        suche(
          Z,
          G,
          (p, w) =>
            essbar(p, w) &&
            w.stockwerk !== 'strauch' &&
            w.stockwerk !== 'krone' &&
            (w.licht || {}).vertraegt_schatten >= 2 &&
            p.form !== 'einjaehrig',
          null,
          2
        ).map(([p, w]) => vorschlag(p, w, grund(p, w, '', ''))),
        { keys: [db.e.key] }
      );
    // those that stand in the dark: no gap to fill, but the first thing to put right
    const dkl = K.filter(k => k.licht === 'dunkel');
    if (dkl.length) {
      const W = [...new Set(dkl.map(k => k.e.name))];
      out.push({
        id: 'dunkel',
        wichtig: dkl.length > 2 ? 3 : 2,
        titel: 'Zu dunkel',
        satz: `${T.gross(T.liste(W.slice(0, 3).map(T.der)))}${W.length > 3 ? ` und ${W.length - 3} weitere` : ''} ${W.length > 1 ? 'stehen' : 'steht'} zu dunkel. An einem helleren Platz ${W.length > 1 ? 'tragen sie' : 'trägt ' + T.er(W[0])}, hier wächst besser, was Schatten mag.`,
        keys: dkl.map(k => k.key),
        fuellt: suche(
          Z,
          G,
          (p, w) => w.licht && w.licht.braucht_h && w.licht.braucht_h[0] <= 1.5 && p.form !== 'einjaehrig',
          null,
          2
        ).map(([p, w]) => vorschlag(p, w, grund(p, w, 'wächst auch dort', 'schatten'))),
      });
    }
    return out.sort((a, b) => b.wichtig - a.wichtig);
  }
  // ---------------- what would bring most on the table ----------------
  function mehr(Z) {
    if (Z.mehr) return Z.mehr;
    const A = [],
      da = new Map();
    for (const e of Z.P) da.set(e.p.id, (da.get(e.p.id) || 0) + 1);
    for (const p of Z.D.db.list) {
      const w = Z.D.W(p.id),
        s = w.isst && w.isst[0];
      if (!s || !s.kcal_100g || !taugt(p)) continue;
      const kg = s.kg_reif ? (s.kg_reif[0] + s.kg_reif[1]) / 2 : M.kgFull(p),
        e = kg * (s.essbar ?? 1) * 10,
        breit = (p.breite_m[0] + p.breite_m[1]) / 2,
        // (small plants stand in rows: a square each)
        m2 = max(0.09, breit < 1.2 ? breit * breit : (PI * breit * breit) / 4);
      A.push({
        p,
        w,
        s,
        kg,
        m2,
        kcal: e * s.kcal_100g,
        ei: e * (s.eiweiss_100g || 0),
        vc: e * (s.vitc_mg || 0),
        lang: (s.lagert_monate || 0) >= 4,
        neu: 1 / (1 + (da.get(p.id) || 0) / (M.isTree(p) ? 1 : m2 > 1.5 ? 4 : 20)),
      });
    }
    const out = [],
      nimm = (Q, f, satz, n) => {
        // (what grows here several times already comes after something new)
        const q = Q.filter(z => !out.some(o => o.art === z.p.art)).sort((a, b) => f(b) * b.neu - f(a) * a.neu)[0];
        if (q) out.push({ art: q.p.art, id: q.p.id, satz: satz(q), n: n(q) });
      },
      flaeche = q => max(1, round(10 / q.m2)),
      reihe = q => min(24, flaeche(q)),
      stueck = q => (M.isTree(q.p) ? 1 : 3),
      tage = kcal => T.zahl(kcal / EB.BEDARF.energie, kcal / EB.BEDARF.energie < 3 ? 1 : 0),
      klein = q => q.m2 < 1.5;
    const nahr = q => EB.gruppe(q.p, q.w, q.s) !== 'kraut' && (q.p.funktionen || []).includes('ertrag'),
      winter = q => (q.s.monate || []).some(m => m >= 11 || m <= 2),
      viele = q => {
        const m = T.viele(2, q.p.name).replace(/^zwei /, '');
        return q.s.teil.startsWith(q.p.name) ? q.s.teil.split(',')[0] : /^Pflanzen /.test(m) ? q.p.name : m;
      };
    // energy: trees or shrubs whose fruit keeps, a bed that fills; protein; vitamin C for the winter
    nimm(
      A.filter(q => !klein(q) && q.lang && q.s.kcal_100g > 400),
      q => q.kcal / q.m2,
      q => {
        const n = stueck(q);
        return `${n > 1 ? 'Drei Sträucher' : 'Eine ausgewachsene'} ${q.p.name} ${n > 1 ? 'bringen ausgewachsen' : 'bringt'} rund ${T.kg(q.kg * n)} ${teil(q.s)} im Jahr: Energie für zwei Menschen für ${tage(q.kcal * n)} Tage, bei wenig Arbeit.`;
      },
      stueck
    );
    // … berries one eats from the bush: little work, a harvest after two or three years
    nimm(
      A.filter(q => q.p.schicht === 'strauch' && nahr(q) && q.s.vitc_mg >= 25 && /^frisch/.test(q.s.wie || '')),
      q => q.vc / q.m2,
      q =>
        `Drei Sträucher ${q.p.name} bringen rund ${T.kg(q.kg * 3)} ${teil(q.s)} im Jahr: Vitamin C für zwei Menschen für ${T.zahl((q.vc * 3) / EB.BEDARF.vitc, 0)} Tage, die ersten Beeren im ${M.bearingAge(q.p)}. Jahr.`,
      stueck
    );
    nimm(
      A.filter(q => klein(q) && nahr(q) && q.lang && q.s.kcal_100g > 55 && q.s.kcal_100g < 220),
      q => q.kcal / q.m2,
      q =>
        `10 m² ${viele(q)} (${flaeche(q)} Pflanzen) geben rund ${T.kg(q.kg * flaeche(q))}: Energie für zwei Menschen für ${tage(q.kcal * flaeche(q))} Tage, und sie lagern ${T.zahl(q.s.lagert_monate, 0)} Monate.`,
      reihe
    );
    nimm(
      A.filter(q => nahr(q) && q.s.eiweiss_100g >= 2 && q.s.kcal_100g < 450 && q.ei / q.m2 > 15),
      q => q.ei / q.m2,
      q =>
        `10 m² ${viele(q)} (${flaeche(q)} Pflanzen) geben rund ${T.kg(q.kg * flaeche(q))} mit ${T.zahl((q.ei * flaeche(q)) / 1000, 1)} kg Eiweiß: So viel brauchen zwei Menschen in ${T.zahl((q.ei * flaeche(q)) / EB.BEDARF.eiweiss, 0)} Tagen.`,
      reihe
    );
    nimm(
      A.filter(q => q.s.vitc_mg >= 30 && (q.lang || winter(q)) && nahr(q)),
      q => (q.vc / q.m2) * (winter(q) ? 2 : 1),
      q =>
        `Vitamin C im Winter: ${T.der(q.p.name)}, ${T.zahl(q.s.vitc_mg, 0)} mg in 100 g${winter(q) ? ', frisch geerntet ' + T.im(q.s.monate) : ', eingemacht oder getrocknet'}.`,
      q => (klein(q) ? 6 : 1)
    );
    if (!Z.X.some(e => e.typ === 'pf-huehner')) {
      const E2 = EB.eier(4),
        kg = E2.reduce((s, q) => s + q.kg, 0),
        ei = E2.reduce((s, q) => s + q.kg * q.essbar * 10 * q.eiweiss, 0);
      out.splice(3, 0, {
        id: 'bau:pf-huehner',
        n: 1,
        satz: `Vier Hühner legen rund ${T.zahl(round((kg * 1000) / EB.EI.g / 50) * 50, 0)} Eier im Jahr: ${T.prozent(ei / (EB.BEDARF.eiweiss * 365))} des Eiweißes für zwei Menschen. Rund ${T.zahl(EB.EI.futter_kg * 4, 0)} kg Futter muss man zukaufen.`,
      });
    }
    Z.mehr = out.map(({ id, satz, n }) => ({ id, satz, n }));
    // for the gap: first what the garden has nothing of yet – nuts, berries, roots
    const viel = f => Z.P.filter(e => f(e.p, e.w, (e.w.isst || [])[0] || {})).length > 2,
      schon = {
        nuss: viel((p, w, q) => q.kcal_100g > 400),
        beere: viel((p, w, q) => p.schicht === 'strauch' && q.vitc_mg >= 25 && /^frisch/.test(q.wie || '')),
        wurzel: viel((p, w) => w.stockwerk === 'wurzel') || Z.X.some(e => e.g && e.g.art === 'gemuese'),
      },
      hat = q => {
        const p = Z.D.db.byId.get(q.id),
          e = p && (Z.D.W(q.id).isst || [])[0];
        return p ? (p.schicht === 'wurzel' ? schon.wurzel : e && e.kcal_100g > 400 ? schon.nuss : schon.beere) : false;
      };
    Z.mehrNeu = [...Z.mehr.filter(q => !hat(q)), ...Z.mehr.filter(hat)];
    return Z.mehr;
  }
  // ---------------- places ----------------
  // the site as the adviser takes it (a site that came through the worker has the brook as a line)
  function berater(S) {
    if (S.brook || !S.bach) return Object.assign({ paths: [], pathW: 0.6 }, S);
    const line = S.bach.line || [];
    return Object.assign({ paths: [], pathW: 0.6 }, S, {
      brook: line.length > 1 ? (x, y) => GPRULES.lineDist(x, y, line) : null,
      ditch: S.bach.ditch || 2.25,
      wet: S.bach.wet || 6,
      buildings: [...(S.buildings || []), ...(S.reserve || [])],
    });
  }
  // the free cells of the plot, a metre each: distances, and the sun at three heights now and in ten years
  function felder(Z, inn) {
    if (Z.felder && Z.felder.S === Z.S) return Z.felder;
    const S = berater(Z.S),
      B = S.boundary || [],
      C = [];
    if (B.length < 3) return (Z.felder = { S: Z.S, B: S, C, licht: new Map() });
    const x = B.map(p => p[0]),
      y = B.map(p => p[1]),
      zu = Z.X.filter(e => e.P && !(e.g && (e.g.art === 'rasen' || e.g.art === 'wiese'))),
      offen = Z.X.filter(e => !e.P && !(e.g && (e.g.art === 'rasen' || e.g.art === 'wiese')) && Number.isFinite(e.x)),
      beet = e => !!(e.g && e.g.art === 'stauden');
    for (let j = Math.floor(min(...y)); j <= max(...y); j++)
      for (let i = Math.floor(min(...x)); i <= max(...x); i++) {
        const px = i + 0.5,
          py = j + 0.5;
        if (!GPRULES.inPoly(px, py, B)) continue;
        const dg = GPRULES.edgeDist(px, py, B);
        if (dg < 0.4) continue;
        let dh = 99,
          dw = 99;
        for (const b of S.buildings || [])
          dh = min(dh, GPRULES.inPoly(px, py, b.foot) ? 0 : GPRULES.edgeDist(px, py, b.foot));
        if (dh < 0.5) continue;
        for (const w of S.paths || []) dw = min(dw, GPRULES.lineDist(px, py, w));
        if (dw < (S.pathW || 0.6) + 0.3) continue;
        const da = S.brook ? S.brook(px, py) : 99;
        if (da !== null && da < (S.ditch || 2.25) + 0.3) continue;
        let db = 99,
          imBeet = false;
        for (const e of zu) {
          const d = GPRULES.inPoly(px, py, e.P) ? 0 : GPRULES.edgeDist(px, py, e.P);
          if (d === 0 && beet(e)) imBeet = true;
          else db = min(db, d);
        }
        if (db < 0.5) continue;
        if (offen.some(e => hypot(e.x - px, e.y - py) < max(e.o.w || 1, e.o.d || 1) / 2 + 0.5)) continue;
        if (Z.B.some(t => hypot(t.x - px, t.y - py) < 0.9)) continue;
        C.push({ x: px, y: py, dg, dh, dw, da: da ?? 99, db, imBeet });
      }
    const licht = new Map();
    const sonne = (z, t) => {
      const k = z + ':' + t;
      if (!licht.has(k))
        licht.set(
          k,
          L.stunden(
            C.map(c => ({ x: c.x, y: c.y, z })),
            inn.jahrgang(Z, t).kron,
            Z.kisten,
            L.lauf(Z.nord, 40)
          ).h
        );
      return licht.get(k);
    };
    return (Z.felder = { S: Z.S, B: S, C, sonne });
  }
  function platz(Z, id, inn, o = {}) {
    if (/^(bau|ding):/.test(id)) return platzDing(Z, id.replace(/^\w+:/, ''), inn, o);
    const p = Z.D.db.byId.get(id);
    if (!p) return null;
    const w = Z.D.W(id),
      F = felder(Z, inn),
      gross = M.sizeAt(p, 999, null),
      R = gross.w / 2,
      baum = M.isTree(p),
      holz = baum || p.schicht === 'strauch',
      z = baum ? 2.5 : p.schicht === 'strauch' ? 1 : 0.25,
      h1 = F.C.length ? F.sonne(z, 1) : [],
      h10 = F.C.length ? F.sonne(z, 10) : [],
      [mind, gut] = (w.licht && w.licht.braucht_h) || [0, 0],
      nurSch = !(p.licht || []).some(l => l === 'sonne'),
      recht = (Z.D.db.legal.get(p.nachbarrecht) || {}).abstand_m || 0,
      b = p.boden || {},
      nassOk = (b.feuchte || []).some(f => f === 'feucht' || f === 'nass'),
      G1 = inn.jahrgang(Z, 1),
      K = G1.K.map(k => ({
        k,
        x: k.x,
        y: k.y,
        heute: k.heute,
        p: k.p,
        R: k.heute ? k.R : M.sizeAt(k.p, 999, k.e.seed).w / 2,
        holz: k.heute || k.baum || (k.p && k.p.schicht === 'strauch'),
        baum: k.heute || k.baum,
        offen: k.offen ?? 1,
      })),
      fix = w.gibt && w.gibt.stickstoff_g_m2 > 0,
      arm = K.filter(q => !q.heute && (q.k.w.zehrt ?? 1) >= 2),
      partner = K.filter(
        q =>
          q.p &&
          (q.heute
            ? p.befruchtung && p.befruchtung.selbstfruchtbar !== 'ja' && q.p.art === p.art
            : q.p.id !== id &&
              ((q.p.befruchtung && (q.p.befruchtung.befruchter || []).includes(id)) ||
                (p.befruchtung && (p.befruchtung.befruchter || []).includes(q.p.id))))
      ),
      decke = w.stockwerk === 'boden' || w.stockwerk === 'staude',
      klettert = p.schicht === 'kletter',
      sonnenkind = gut >= 6 && !((w.licht || {}).vertraegt_schatten >= 2),
      frostig = !!(p.bluete && /hoch|mittel/.test(p.bluete.spaetfrost || '')),
      // who would stand in the shade of this one when it is grown: lower plants that want the sun, vegetable beds
      hoch = klettert ? 0 : gross.h,
      weit = hoch * 0.9 + R,
      sonnig = [
        ...K.filter(
          q =>
            !q.heute && ((q.k.w.licht && q.k.w.licht.braucht_h) || [0, 0])[1] >= 4 && M.sizeAt(q.p, 999).h < hoch * 0.8
        ).map(q => ({ x: q.x, y: q.y, g: q.holz ? 1 : 0.7 })),
        ...G1.bed.map(e => ({ ...inn.mitte(e.e), g: 1.5 })),
      ],
      schattet = (c, q) => {
        const dx = q.x - c.x,
          dy = q.y - c.y,
          d = hypot(dx, dy);
        // (under the crown, or north of it as far as the shade falls, a little on every side: morning and evening; Z.nord: how the plan lies)
        return d > weit
          ? 0
          : d < R + 0.2
            ? 1
            : max(0.2, Math.cos(Math.atan2(dx, dy) - (Z.nord * PI) / 180)) * (1 - d / weit);
      },
      A = [];
    F.C.forEach((c, i) => {
      if (c.dg < max(recht + 0.05, holz ? min(R, 1.5) : 0.4)) return;
      if (holz ? c.dh < R + 0.15 : !klettert && c.dh < 0.7) return;
      if (baum && c.dw < (F.B.pathW || 0.6) + R) return;
      if (c.da < (F.B.wet || 6) && (b.staunaesse === 'nein' || !nassOk)) return;
      if (holz && c.db < min(R, 1.2)) return;
      if ((o.ohne || []).some(q => hypot(q[0] - c.x, q[1] - c.y) < (holz ? R * 1.72 : max(0.6, R)))) return;
      const hell = min(h1[i], h10[i]);
      if (hell < mind) return;
      if (nurSch && h1[i] > max(6, gut * 2)) return;
      let s = gut > 0 ? min(1, hell / gut) * 2 + (nurSch ? 0 : 0.02 * hell) : 1.5;
      if (nurSch) s += max(0, 1 - Math.abs(h1[i] - gut) / 6);
      // a crown over the fence belongs to the neighbour; what one harvests stands not too far from a path, a great tree away from the houses; by the brook
      // the cold air lies in May
      if (holz) s -= 0.7 * max(0, 1 - c.dg / (R + 0.5));
      if (R > 3.5) s += 0.4 * min(1, c.dh / 12);
      else if (essbar(p, w)) s += 0.4 * max(0, 1 - c.dw / 25);
      if (frostig && baum) s += 0.3 * min(1, c.da / 30);
      // grapes and kiwis want a wall behind them
      if (klettert) s += c.dh < 1.6 ? 1.5 : c.dg < 1.2 ? 0.4 : 0;
      let eng = false;
      for (const q of K) {
        const d = hypot(q.x - c.x, q.y - c.y);
        if (holz && q.holz) {
          // (a shrub at a tree's foot keeps two metres off its trunk)
          const soll = q.baum === baum ? (q.R + R) * 0.86 : max(1.8, max(q.R, R) * 0.45 + min(q.R, R) * 0.7);
          if (d < soll) {
            eng = true;
            break;
          }
        } else if (d < (q.holz || holz ? 0.55 : (q.R + R) * 0.85)) {
          eng = true;
          break;
        }
        // (under a tree: good for what bears the shade, a dead end for lavender)
        if (!holz && q.holz && !q.heute && d < q.R + 0.4) {
          if (sonnenkind) s -= 1.2;
          else if (decke && q.offen > 0.3) s += 0.7 * q.offen;
        }
      }
      if (eng) return;
      if (hoch > 1.2)
        s -= min(
          2.5,
          sonnig.reduce((m, q) => m + q.g * schattet(c, q), 0)
        );
      if (fix) for (const q of arm) s += 0.5 * max(0, 1 - hypot(q.x - c.x, q.y - c.y) / (R * 1.5 + 1 + q.R));
      for (const q of partner) {
        const d = hypot(q.x - c.x, q.y - c.y);
        s += d <= 25 ? 1 : d <= 40 ? 0.3 : 0;
      }
      if (c.imBeet) s += holz ? -0.5 : 0.4;
      // near what is there already: an island, not a plant alone in the meadow
      const nah = K.reduce((m, q) => (q.heute ? m : min(m, hypot(q.x - c.x, q.y - c.y))), 99);
      s += nah < 6 ? 0.5 : nah < 12 ? 0.2 : 0;
      if (o.nahe) s += 1.5 * max(0, 1 - hypot(o.nahe[0] - c.x, o.nahe[1] - c.y) / 12);
      A.push([s, c, i]);
    });
    A.sort((a, b2) => b2[0] - a[0]);
    const jahr = Z.ein.jahr0 || 2026,
      M0 = Z.P.map(q => ({ id: q.p.id, x: q.x, y: q.y, jahr }));
    let n = 0;
    const nicht = [];
    for (const [, c, i] of A) {
      // (where the adviser has said no once, it says no a step further on as well)
      if (nicht.some(q => hypot(q.x - c.x, q.y - c.y) < 1.5)) continue;
      if (n++ > 14) break;
      const nahe = M0.filter(q => hypot(q.x - c.x, q.y - c.y) < 13),
        W = GPRULES.check({ items: [...nahe, { id, x: c.x, y: c.y, jahr }] }, Z.D.db, F.B, { year: jahr, age: 5 }),
        mein = W.filter(
          q =>
            q.items.includes(nahe.length) &&
            (q.level === 'warn' ? q.key !== 'frost' && q.key !== 'befruchter' : /krone|weg|bau|nass|licht/.test(q.key))
        );
      if (mein.length) {
        nicht.push(c);
        continue;
      }
      const wen = fix ? arm.filter(q => hypot(q.x - c.x, q.y - c.y) < R * 1.5 + 1 + q.R).map(q => q.k.e.name) : [],
        partn = partner.filter(q => hypot(q.x - c.x, q.y - c.y) <= 30).map(q => q.k.e.name);
      return {
        x: c.x,
        y: c.y,
        sonne_h: Math.round(h1[i] * 10) / 10,
        satz: `${T.gross(T.stunden(h1[i]))} Sonne im Juni${h1[i] - h10[i] > 1 ? `, in zehn Jahren noch ${T.stunden(h10[i])}` : ''}, Platz bis ausgewachsen${wen.length ? `, nah genug für ${T.liste([...new Set(wen)].slice(0, 2).map(T.den))}` : partn.length ? `, in Flugweite für ${T.liste([...new Set(partn)].slice(0, 1).map(T.den))}` : ''}.`,
      };
    }
    return null;
  }
  // room for many of a kind at once: small plants go under the trees and shrubs whose ground is open, as they would spread – not in rows; trees and shrubs
  // one after the other. → [{ x, y }], as many as find a good place (at most n)
  function plaetze(Z, id, n, inn, o = {}) {
    const p = Z.D.db.byId.get(id);
    if (!p || n < 1) return [];
    if (n === 1 || M.isTree(p) || p.schicht === 'strauch' || p.schicht === 'kletter') {
      const L1 = [];
      for (let i = 0; i < n; i++) {
        const q = platz(Z, id, inn, Object.assign({}, o, { ohne: [...(o.ohne || []), ...L1.map(e => [e.x, e.y])] }));
        if (!q) break;
        L1.push({ x: q.x, y: q.y });
      }
      return L1;
    }
    const F = felder(Z, inn),
      S = F.B,
      w = Z.D.W(id),
      [mind, gut] = (w.licht && w.licht.braucht_h) || [0, 0],
      nurSch = !(p.licht || []).some(l => l === 'sonne'),
      r = M.finalSize(p).w / 2,
      G1 = inn.jahrgang(Z, 1),
      G10 = inn.jahrgang(Z, 10),
      gross10 = new Map(G10.K.map(k => [k.key, k.R])),
      klein = G1.K.filter(k => !k.heute && !k.holz).map(k => [k.x, k.y, M.sizeAt(k.p, 99, k.e.seed).w / 2]),
      zu = Z.X.filter(e => e.P && !(e.g && (e.g.art === 'rasen' || e.g.art === 'wiese'))).map(e => e.P),
      frei = (x, y) =>
        GPRULES.inPoly(x, y, S.boundary) &&
        GPRULES.edgeDist(x, y, S.boundary) > 0.4 &&
        (S.buildings || []).every(b => !GPRULES.inPoly(x, y, b.foot) && GPRULES.edgeDist(x, y, b.foot) > 0.5) &&
        (S.paths || []).every(q => GPRULES.lineDist(x, y, q) > (S.pathW || 0.6) + 0.25) &&
        (!S.brook || S.brook(x, y) > (S.ditch || 2.25) + 0.3) &&
        !zu.some(P => GPRULES.inPoly(x, y, P)) &&
        G1.K.every(k => !k.holz || hypot(k.x - x, k.y - y) > (k.heute ? 0.6 : 0.4));
    if (!S.boundary || S.boundary.length < 3) return [];
    // the trees and shrubs in question: the nearest to what is meant, else those with most open ground
    const T0 = G1.K.filter(k => k.holz && (!k.heute || (k.p && k.h < 9)))
      .map(k => ({
        k,
        R: max(1, (gross10.get(k.key) || k.R) * 0.95),
        v: o.nahe ? -hypot(k.x - o.nahe[0], k.y - o.nahe[1]) : (k.heute ? 0 : 1) * (gross10.get(k.key) || k.R),
      }))
      .sort((a, b) => b.v - a.v);
    const K = [];
    // what wants the sun stands together on a bright spot instead
    const mitte =
      p.form === 'einjaehrig' || (gut >= 5 && !(p.funktionen || []).includes('bodendecker'))
        ? platz(Z, id, inn, o)
        : null;
    if (mitte)
      for (let i = 0; i < n * 3; i++) {
        const q = r * 1.8 * 0.56 * Math.sqrt(i),
          x = Math.round((mitte.x + Math.cos(i * 2.39996) * q) * 100) / 100,
          y = Math.round((mitte.y + Math.sin(i * 2.39996) * q) * 100) / 100;
        if (frei(x, y)) K.push([x, y]);
      }
    for (const { k, R } of mitte ? [] : T0) {
      if (K.length > n * 6) break;
      const d = r * 1.75,
        m = min(60, Math.ceil((R * R) / (d * d)));
      for (let i = 0; i < m; i++) {
        // (a spiral with a little of its own mind: M.hash01 of the place)
        const q = Math.sqrt((i + 0.7) / m) * R,
          a = i * 2.39996 + M.hash01(k.key + i) * 0.5,
          x = Math.round((k.x + Math.cos(a) * q) * 100) / 100,
          y = Math.round((k.y + Math.sin(a) * q) * 100) / 100;
        if (frei(x, y)) K.push([x, y]);
      }
    }
    if (!K.length) return [];
    const orte = K.map(q => ({ x: q[0], y: q[1], z: 0.2 })),
      sonne = G => L.stunden(orte, G.kron, Z.kisten, L.lauf(Z.nord, 40)).h,
      h1 = sonne(G1),
      h10 = sonne(G10),
      out = [];
    K.forEach(([x, y], i) => {
      if (out.length >= n || min(h1[i], h10[i]) < mind || (nurSch && h10[i] > max(6, gut * 2))) return;
      if (klein.some(q => hypot(q[0] - x, q[1] - y) < (q[2] + r) * 0.85)) return;
      if (out.some(q => hypot(q.x - x, q.y - y) < r * 1.7)) return;
      out.push({ x, y });
    });
    // the plants' adviser looks at all of them together
    const jahr = Z.ein.jahr0 || 2026,
      M0 = Z.P.map(q => ({ id: q.p.id, x: q.x, y: q.y, jahr })),
      W = GPRULES.check({ items: [...M0, ...out.map(q => ({ id, x: q.x, y: q.y, jahr }))] }, Z.D.db, S, {
        year: jahr,
        age: 5,
        light: false,
      }),
      weg = new Set(W.filter(q => q.level === 'warn' && !/frost|befruchter/.test(q.key)).flatMap(q => q.items));
    return out.filter((_, i) => !weg.has(M0.length + i));
  }
  // a small thing: a quiet corner away from the ways, in the sun or under a tree as it needs (what is built beyond that asks gbau's own advisers)
  const SONNIG = /steinhaufen|insektenhotel|teich/,
    RUHIG = /laubhaufen|igelhaus|kompost|hecke|totholz|pilz/;
  function platzDing(Z, typ, inn, o) {
    const F = felder(Z, inn);
    if (!F.C.length) return null;
    const h = F.sonne(0.25, 1);
    let best = null,
      bs = -1e9;
    F.C.forEach((c, i) => {
      if (c.imBeet || c.dg < 1 || c.dh < 1.2 || c.da < 5) return;
      let s = SONNIG.test(typ) ? min(9, h[i]) * 0.4 : RUHIG.test(typ) ? -Math.abs(h[i] - 3.5) * 0.3 : 0;
      s += min(5, c.dw) * (RUHIG.test(typ) ? 0.25 : 0.05) - (RUHIG.test(typ) ? c.dg * 0.12 : 0);
      if (typ === 'nistkasten') s += Z.B.some(t => hypot(t.x - c.x, t.y - c.y) < 3) ? 1.5 : 0;
      const nah = min(...Z.P.map(q => hypot(q.x - c.x, q.y - c.y)), 99);
      if (nah < 1.2) return;
      if (o.nahe) s += 2 * max(0, 1 - hypot(o.nahe[0] - c.x, o.nahe[1] - c.y) / 12);
      if (s > bs) [best, bs] = [[c, i], s];
    });
    return (
      best && {
        x: best[0].x,
        y: best[0].y,
        sonne_h: Math.round(h[best[1]] * 10) / 10,
        satz: SONNIG.test(typ)
          ? 'Ein sonniger, freier Fleck.'
          : RUHIG.test(typ)
            ? 'Eine ruhige Ecke, in die selten jemand kommt.'
            : 'Hier ist Platz.',
      }
    );
  }
  function mitPlatz(Z, R, inn) {
    for (const l of R.luecken)
      for (const f of l.fuellt) {
        const nahe = l.keys && l.keys.length ? Z.P.find(q => q.key === l.keys[0]) : null;
        f.platz = platz(Z, f.id, inn, nahe ? { nahe: [nahe.x, nahe.y] } : {});
      }
    return R.luecken;
  }
  return { finde, mehr, platz, plaetze, mitPlatz, taugt, felder, berater, SOLL };
})();
