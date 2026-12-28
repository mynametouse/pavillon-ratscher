// ===================== planer-pruefer: what stands there already (GBDA, pure) =====================
// Most people have a garden before they plan one: a terrace, a pond, a trampoline, a bed of roses. No map knows these things. One takes them from the library, puts them where they stand
// and says „Steht schon da“ in their properties: o.stand 'da', beside 'idee', 'geplant' and 'gebaut' (gbau/gb_projekte.js: built since, in a year and for money). From then on such a thing
// costs nothing (gb_liste.js summe), is in no list of what to buy, is seen under „Heute“ too, goes along into every new draft, and whoever draws whole gardens plans round it.
//   GBDA.da(q)                does it stand there already?     q: a thing of a draft, or its construction (its o says the same)
//   GBDA.steht(q)             … or has it been built since?
//   GBDA.kann(typ)            can one say so of this type?
//   GBDA.gattung(typ, facts)  'haus', 'platz', 'weg', 'beet', 'wiese', 'wasser', 'hecke', 'mauer', 'zaun' or 'ding' – '' for what no plan shows (shaped ground, a gate, a pipe)
//   GBDA.mit(items, L, o)     a new draft's things and what stands there already (L), each once
//                             o: { wiese: false (a drawn garden has its own lawn), ohne: [keys] (what a design takes away: idee.weicht) }
//   GBDA.wort(L)              the same things at the same places: the same word – a garden drawn round them need not be drawn again
//   GBDA.ort(site, L, o)      the plot as the design engine reads it (gg/gg_ideen.js site0, grund/grund_ideen.js ideenOrt) with these things on it; the same object where there are none
//                             o: { bau(it) → its construction, hin(x, y) → from the place of a thing to the plot's own coordinates }
//                             site.da: [{ key: 'da:' + what and where, art: 'terrasse', 'platz', 'weg', 'wasser', 'haus', 'hecke', 'mauer', 'zaun', 'beet' or 'ding', name, P, wozu: 'spiel', 'kueche', 'feuer' or nothing }]
//   GBDA.namen(names, T)      „Terrasse, Teich und 2 × Hochbeet“
import { GBFORM } from './gb_form.js';
export const GBDA = (() => {
  const STAND = 'da',
    r2 = v => Math.round(v * 100) / 100,
    da = q => !!q && !!q.o && q.o.stand === STAND,
    steht = q => da(q) || (!!q && !!q.o && q.o.stand === 'gebaut');
  // a lawn or a meadow of today is the ground a new garden is drawn on, paving and ways are what it may keep or not
  const WIESE = /^(rasen|wiese)(-frei)?$/,
    PLATZ = /^(kies|platten|holzdeck|platz-frei|hirnplatz)$/,
    WEG = /^(weg-frei|mulchweg|trittsteine|holzsteg)$/,
    TEICH = /^(teich|wasserlauf|quellstein|staustufe)/,
    BEET = /^(beet-frei|stauden|gemuese|hochbeet|fruehbeet|huegel-frei|ufer-|vs-schilfbeet|pf-beetroboter|laubhaufen|steinhaufen)/, // prettier-ignore
    HECKE = /^(hecke|wildhecke|hecke-frei)$/,
    MAUER = /^(mauer-frei|trockenmauer)$/,
    // what a design need not bring along once more: a place to play, vegetables, a fire (entwurf/entwurf_lage.js L.hat)
    WOZU = [
      [
        'spiel',
        /^(sandkasten|schaukel|riesenschaukel|baumhaus|ding:al-(trampolin|spielturm|spielhaus|rutsche|wippe|kletterkuppel))/,
      ],
      ['kueche', /^(hochbeet|gemuese|pf-beetroboter)/],
      ['feuer', /^(feuerstelle|ding:feuerschale)/],
    ],
    // a gate is where one goes through, a pipe lies in the ground, shaped ground is the ground
    LEER = /^(gartentor|einfahrtstor|leitung|boden-|stufen-|hangterrasse)/;
  // what kind of thing it is for a plan     f: the facts of its construction
  const gattung = (typ, f) =>
    LEER.test(typ) ? '' : WIESE.test(typ) ? 'wiese' : WEG.test(typ) ? 'weg' : PLATZ.test(typ) ? 'platz' : TEICH.test(typ) ? 'wasser'
    : HECKE.test(typ) ? 'hecke' : MAUER.test(typ) ? 'mauer' : f.linie ? 'zaun' : f.geschlossen ? 'haus' : BEET.test(typ) ? 'beet' : 'ding'; // prettier-ignore
  // (a cable is no thing one has, but a way to one)
  const kann = typ => typ !== 'leitung';
  const wer = it => it.typ + (it.typ === 'ding' && it.o.moebel && it.o.moebel[0] ? ':' + it.o.moebel[0].d : ''),
    kopie = it => ({ ...it, o: JSON.parse(JSON.stringify(it.o || {})) });
  function mit(items, L, o = {}) {
    const neu = items || [],
      ohne = o.ohne || [],
      alt = (L || []).filter(
        a =>
          !(o.wiese === false && WIESE.test(a.typ)) &&
          !ohne.includes(key(a)) &&
          !neu.some(b => wer(a) === wer(b) && Math.hypot(a.x - b.x, a.y - b.y) < 0.4)
      );
    // (what was there first lies under what comes; built since is there now, whatever year it was)
    return [...alt.map(a => ((a = kopie(a)), (a.o.stand = STAND), delete a.o.jahr, a)), ...neu];
  }
  // (its number is another one in every draft, its state and year change nothing)
  const key = it => `da:${it.typ}@${r2(it.x)},${r2(it.y)}`,
    wort = L =>
      (L || [])
        .map(it => key(it) + '/' + Math.round(it.az || 0) + JSON.stringify({ ...it.o, stand: 0, jahr: 0 }))
        .sort()
        .join(';');
  const rechteck = f => [[-f.hx, -f.hy], [f.hx, -f.hy], [f.hx, f.hy + (f.ver || 0)], [-f.hx, f.hy + (f.ver || 0)]]; // prettier-ignore
  // boxes that cover an outline: the engine knows an obstacle as one (grund/grund_ideen.js things)
  function kaesten(P, typ, s = 0.5) {
    const [x0, x1, y0, y1] = GBFORM.kasten(P),
      A = [],
      nx = Math.max(1, Math.ceil((x1 - x0) / s)),
      ny = Math.max(1, Math.ceil((y1 - y0) / s)),
      a = (x1 - x0) / nx,
      b = (y1 - y0) / ny;
    for (let j = 0; j < ny; j++)
      for (let i = 0, von = -1; i <= nx; i++) {
        const x = x0 + (i + 0.5) * a,
          y = y0 + (j + 0.5) * b,
          drin = i < nx && GBFORM.abstand(P, x, y) > -0.35 * s;
        // (a row of them side by side is one box)
        if (drin && von < 0) von = i;
        if (!drin && von >= 0) {
          A.push([r2(x0 + von * a), r2(x0 + i * a), r2(y0 + j * b), r2(y0 + (j + 1) * b), typ]);
          von = -1;
        }
      }
    return A;
  }
  // the middle line of a way or a hedge, and how wide it is
  function linie(it, B) {
    const f = it.o.f;
    if (f && f.p && !f.zu) return { L: GBFORM.welt(it, GBFORM.kurve(f.p, false, 0.8)), b: f.b || 1 };
    const { hx, hy } = B.foot,
      quer = hy > hx;
    return { L: GBFORM.welt(it, quer ? [[0, -hy], [0, hy]] : [[-hx, 0], [hx, 0]]), b: 2 * Math.min(hx, hy) }; // prettier-ignore
  }
  function ort(site, L, { bau, hin = (x, y) => [x, y] }) {
    const n = { buildings: [], doors: [], reserve: [], things: [], linien: [], klein: [], belag: [], wege: [], da: [] },
      bd = site.boundary,
      weg = q => hin(q[0], q[1]).map(r2);
    for (const it of L || []) {
      const B = bau(it),
        f = B && B.facts;
      let art = B ? gattung(it.typ, f) : '';
      if (!art || art === 'wiese') continue;
      const k = key(it),
        name = f.name,
        P = GBFORM.welt(it, B.foot.form || rechteck(B.foot)).map(weg);
      if (art === 'weg') {
        const q = linie(it, B);
        n.wege.push({ id: k, L: q.L.map(weg), b: r2(q.b), belag: it.o.belag || '', name });
      } else if (art === 'platz') {
        // a place at the wall of the house is its terrace, whatever it is paved with (set by eye it may lie a step away from it)
        const nah = (Q, p) => GBFORM.abstand(Q, p[0], p[1]) > -1.5,
          haus = (site.buildings || []).some(b => b.foot.some(p => nah(P, p)) || P.some(p => nah(b.foot, p)));
        if (haus) art = 'terrasse';
        n.belag.push({ id: k, art, P, name });
      } else if (art === 'wasser') {
        n.reserve.push({ key: k, name, g: 'm', h: 0.05, foot: P });
      } else if (art === 'hecke' || art === 'mauer' || art === 'zaun') {
        const q = linie(it, B),
          W = q.L.map(weg),
          b = Math.max(0.3, q.b / 2 + 0.1),
          l = GBFORM.laenge(W, false),
          m = Math.max(1, Math.ceil(l / Math.min(0.8, 1.4 * b)));
        // (in pieces as grund_ideen.js cuts them; a fence only where it runs through the garden)
        for (let i = 0, j = 1, bis = 0, vor = 0; i < m; i++) {
          const s = ((i + 0.5) / m) * l;
          for (; j < W.length; j++) {
            bis = vor + Math.hypot(W[j][0] - W[j - 1][0], W[j][1] - W[j - 1][1]);
            if (bis >= s || j === W.length - 1) break;
            vor = bis;
          }
          const t = Math.min(1, (s - vor) / (bis - vor || 1)),
            x = W[j - 1][0] + (W[j][0] - W[j - 1][0]) * t,
            y = W[j - 1][1] + (W[j][1] - W[j - 1][1]) * t;
          if (art === 'zaun' ? GBFORM.abstand(bd, x, y) > 0.8 : GBFORM.drin(bd, x, y))
            n.things.push([r2(x - b), r2(x + b), r2(y - b), r2(y + b), art]);
        }
        n.linien.push({ id: k, typ: art, L: W, b: r2(q.b), h: it.o.h || f.first || 1.2 });
      } else if (art === 'haus') {
        n.buildings.push({ key: k, name, g: 'n', h: r2(f.first || 2.6), foot: P });
        const t = B.foot.door ? (B.foot.door[0] + B.foot.door[1]) / 2 : 0,
          y = B.foot.hy + (B.foot.ver || 0),
          [a, b] = GBFORM.welt(it, [[t, y], [t, y + 1.3]]).map(weg), // prettier-ignore
          az = r2(((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360);
        n.doors.push({ key: k, name, x: a[0], y: a[1], ax: b[0], ay: b[1], az, art: 'tuer' });
      } else if (art === 'beet') n.things.push(...kaesten(P, art));
      else n.klein.push({ key: k, name, P });
      n.da.push({ key: k, art, name, P, wozu: (WOZU.find(w => w[1].test(wer(it))) || [])[0] });
    }
    if (!n.da.length) return site;
    const S = { ...site };
    for (const [w, A] of Object.entries(n)) if (A.length) S[w] = [...(site[w] || []), ...A];
    return S;
  }
  // N: names, some of them more than once     T: the language of the page
  function namen(N, T = (s, w) => s.replace(/\{(\w+)\}/g, (m, k) => w[k])) {
    const M = new Map();
    for (const n of N) M.set(n, (M.get(n) || 0) + 1);
    const A = [...M].map(([n, k]) => (k > 1 ? k + ' × ' : '') + T(n, {}));
    return A.length > 1 ? T('{a} und {b}', { a: A.slice(0, -1).join(', '), b: A[A.length - 1] }) : A[0] || '';
  }
  return { STAND, da, steht, kann, gattung, mit, wort, ort, namen };
})();
if (typeof window !== 'undefined') window.GBDA = GBDA;
