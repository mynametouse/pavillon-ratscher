// ===================== echt-bauen heft: the building booklet to take along – what stands in it (GBHEFT, pure) =====================
// Falko, 22.12.2026: „… Ich möchte dass es mir als Laien hilft … Stück für Stück gut dokumentiert.“ There is no power and no net in his
// garden, so the plan of a building (WERKPLAN, docs/plans/auftraege/echt-bauen.md) becomes a booklet on paper. This module works out what it
// says; gbau/gb_heft_seiten.js lays it out as pages, gbau/gb_heft_bild.js draws the pictures, gg/gg_heft.js opens and saves it.
//   GBHEFT.positionen(W)      equal pieces share one number: the same in the cutting list, in the pictures and in the steps
//   GBHEFT.saege(P)           from which 4, 5 and 6 m timbers every piece is cut – each piece exactly once, 4 mm for the blade
//   GBHEFT.werkzeug(W)        the tools of all steps put together        GBHEFT.einkauf(B, W, P, SP)   what to buy, by trade
//   GBHEFT.ablauf(W, E)       the phases with their hours and waiting (E: with this crew, GBTRUPP.plan)   GBHEFT.messen(B, W)   what to measure first
//   GBHEFT.pflege(B, W)       the care through the year                  GBHEFT.haus(B)                the house behind, as parts to draw
//   GBHEFT.stand(W, nr)       what stands after step nr, what is new, what goes
// Works with every plan that keeps the contract, whatever its building. Nothing here is a structural calculation.
import { GBLISTE } from './gb_liste.js';
import { GBKAUF } from './gb_kauf.js'; // v25-praxis
export const GBHEFT = (() => {
  const de = (v, n = 1) => {
      const s = (+v).toFixed(n);
      return (n ? s.replace(/0+$/, '').replace(/\.$/, '') : s).replace('.', ',');
    },
    cm = mm => de(mm / 10, 1), // millimetres → „163,6“
    eur = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.') + ' €';
  // ---------------------------------------------------------------- one piece: its size from its shape ----------------------------------------------------------------
  // the box round some parts: [x0, x1, y0, y1, z0, z1]
  function kiste(parts) {
    const k = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9],
      auf = (x, y, z, r = 0) =>
        [x, y, z].forEach((v, i) => {
          k[2 * i] = Math.min(k[2 * i], v - r);
          k[2 * i + 1] = Math.max(k[2 * i + 1], v + r);
        });
    for (const p of parts || []) {
      // (natur-hirnholz: a piece of a trunk brings its box along; natur-wasser: a turned or bent shape by its box)
      if (p.t === 'box' || p.vsw || p.mw || (p.t === 'netz' && p.a)) {
        auf(p.a[0], p.a[2], p.a[4]);
        auf(p.a[1], p.a[3], p.a[5]);
      } else if (p.t === 'prism') {
        for (const [b, z] of p.poly) for (const v of [p.a0, p.a1]) p.ax === 'x' ? auf(v, b, z) : auf(b, v, z);
      } else if (p.t === 'stab') {
        auf(...p.von, Math.min(...p.q) / 2);
        auf(...p.bis, Math.min(...p.q) / 2);
      } else if (p.t === 'pipe') {
        const l = p.len / 2,
          q = Math.max(p.r, p.r2 || 0),
          h = p.scheibe ? [q, q, 0] : p.ax === 'x' ? [l, q, q] : p.ax === 'y' ? [q, l, q] : [q, q, l];
        auf(p.c[0] - h[0], p.c[1] - h[1], p.c[2] - h[2]);
        auf(p.c[0] + h[0], p.c[1] + h[1], p.c[2] + h[2]);
      } else if (p.t === 'ball') auf(...p.c, p.r * Math.max(1, ...(p.s || [])));
      else if (p.t === 'plane') {
        auf(p.a[0], p.a[2], p.z);
        auf(p.a[1], p.a[3], p.z);
      }
    }
    return k;
  }
  // a timber or a board: cross-section in cm (small, large), length in mm (the longest edge), its slanted ends in degrees
  // → { q: [b, h], l, enden: [°, °], kurz: mm } | null
  function stab(p) {
    if (!p) return null;
    if (p.t === 'box') {
      const d = [p.a[1] - p.a[0], p.a[3] - p.a[2], p.a[5] - p.a[4]],
        i = 'xyz'.includes(p.g || '-') ? 'xyz'.indexOf(p.g) : d.indexOf(Math.max(...d)),
        q = d.filter((_, j) => j !== i).sort((a, b) => a - b);
      return { q: q.map(v => v * 100), l: d[i] * 1000, enden: [0, 0], kurz: d[i] * 1000 };
    }
    if (p.t === 'stab') {
      const l = Math.hypot(p.von[0] - p.bis[0], p.von[1] - p.bis[1], p.von[2] - p.bis[2]) * 1000;
      return { q: [...p.q].sort((a, b) => a - b).map(v => v * 100), l, enden: [0, 0], kurz: l };
    }
    if (p.t === 'prism') {
      const P = p.poly,
        dick = p.a1 - p.a0;
      // the direction of the longest edge is the timber's, if the shape is not simply drawn out along its axis
      let best = [0, 1, 0];
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l > best[0]) best = [l, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
      });
      const [, ux, uz] = best,
        laengs = P.map(q => q[0] * ux + q[1] * uz),
        quer = P.map(q => -q[0] * uz + q[1] * ux),
        l = Math.max(...laengs) - Math.min(...laengs),
        h = Math.max(...quer) - Math.min(...quer);
      if (dick > l)
        return { q: [l, h].sort((a, b) => a - b).map(v => v * 100), l: dick * 1000, enden: [0, 0], kurz: dick * 1000 };
      const q = [dick, h].sort((a, b) => a - b).map(v => v * 100);
      let enden = [0, 0],
        kurz = l;
      if (P.length === 4 && h > 1e-4) {
        // the two long edges: how far their ends are apart
        const mitte = (Math.max(...quer) + Math.min(...quer)) / 2,
          u = laengs.filter((_, i) => quer[i] < mitte),
          o = laengs.filter((_, i) => quer[i] >= mitte);
        if (u.length === 2 && o.length === 2) {
          const a = Math.min(...o) - Math.min(...u),
            b = Math.max(...o) - Math.max(...u),
            w = v => (Math.atan(v / h) * 180) / Math.PI;
          enden = [w(a), w(b)].map(v => (Math.abs(v) < 0.3 ? 0 : v));
          kurz = Math.min(Math.max(...o), Math.max(...u)) - Math.max(Math.min(...o), Math.min(...u));
        }
      }
      return { q, l: l * 1000, enden, kurz: kurz * 1000 };
    }
    return null;
  }
  const rund1 = v => Math.round(v * 10) / 10;
  // what a piece measures: { art: 'stab', q, l, enden, kurz } | { art: 'platte', d: [l, b, dick] cm } | { art: 'stueck', d }
  function masse(t) {
    const p = t.p && t.p[0],
      M = t.mass;
    if (t.lager === 'holz' || t.lager === 'bretter') {
      const s = stab(p),
        passt = s && M && Math.abs(s.l / 10 - M[2]) <= 1.05;
      if (s && (t.hilf || !M || passt)) {
        // the plan's cross-section, where the drawn one agrees to 2.5 mm (a slope's millimetres are rounded: 12.1 is a timber of 12);
        // a board's drawn width counts, the plan's includes the joint; far apart: the plan
        const MQ = passt && !t.hilf ? [M[0], M[1]].sort((a, b) => a - b) : null,
          ab = MQ ? Math.max(...MQ.map((v, k) => Math.abs(v - s.q[k]))) : 0,
          q = MQ && (ab <= 0.25 || ab > 1.05) ? MQ : s.q;
        return {
          art: 'stab',
          q: q.map(rund1).sort((a, b) => a - b),
          l: Math.round(s.l),
          enden: s.enden.map(rund1),
          kurz: Math.round(s.kurz),
        };
      }
      if (M)
        return { art: 'stab', q: [M[0], M[1]].sort((a, b) => a - b), l: M[2] * 10, enden: [0, 0], kurz: M[2] * 10 };
    }
    if (M) return { art: 'platte', d: [...M].sort((a, b) => b - a), bh: [M[0], M[2]] };
    // sheet metal along its slope; a pipe, a barrel by its diameter
    if (p && p.t === 'pipe' && !p.scheibe && t.lager !== 'schuett') {
      const l = Math.round(p.len * 1000) / 10,
        r = Math.round(Math.max(p.r, p.r2 || 0) * 2000) / 10;
      return { art: 'stueck', d: [Math.max(l, r), Math.min(l, r), 0], rohr: [r, l] };
    }
    if (p && t.lager === 'blech' && p.t === 'prism') {
      const s = stab(p);
      return {
        art: 'stueck',
        d: [rund1(s.l / 10), rund1(s.q[1]), rund1(s.q[0])],
        blech: [rund1(s.l / 10), rund1(s.q[1])],
      };
    }
    const k = kiste(t.p),
      d = [k[1] - k[0], k[3] - k[2], k[5] - k[4]].map(v => (v > 0 && v < 1e6 ? Math.round(v * 1000) / 10 : 0));
    return { art: 'stueck', d: d.sort((a, b) => b - a) };
  }
  // what is sawn from timber: beams and boards, not logs, ashes or a barrel that lie in the same stack
  const HOLZ = new Set([
      'holz',
      'schal',
      'fassV',
      'fassH',
      'moebel',
      'boden',
      'trim',
      'trimw',
      'liner',
      'stab',
      'w_holz',
      'w_balken',
    ]),
    KEINS =
      /scheit|brennholz|stapel|klotz|klötze|glut|asche|spielzeug|zubehör|fass\b|tank|ofen|hahn|wasser|grünes|rost\b/i,
    istHolz = t => (t.lager === 'holz' || t.lager === 'bretter') && HOLZ.has(t.m) && !KEINS.test(t.name);
  const BREIT = 25; // cm: no board is wider – a wider one drawn in one piece is several beside each other
  // the single timbers a piece is made of: [{ q, l, enden, kurz, n }] – mostly one, a pair of corner boards two, the frame of a bench many
  // v25-praxis: drawn in one piece, made of boards: a step is two planks, a door's lining a board of 28 mm (the model draws it over the post); the leaf of
  // a door is bought or built by itself and is no beam of 5 × 75 cm
  function alsBrett(t, h) {
    if (/^(tritt)?stufe/i.test(t.name) && h.q[0] > 6) return { ...h, q: [4, h.q[1]] };
    if (/^futterbrett/i.test(t.name) && h.q[0] > 4) return { ...h, q: [2.8, h.q[1]] };
    return h;
  }
  function hoelzer(t) {
    if (!istHolz(t) || t.tuer) return [];
    const L = [],
      teile = (t.p || []).filter(p => HOLZ.has(p.m)),
      dazu = (h, n) => {
        const e = L.find(
          a =>
            Math.abs(a.l - h.l) <= 3 &&
            a.q.every((v, i) => Math.abs(v - h.q[i]) <= 0.15) &&
            a.enden.join() === h.enden.join()
        );
        if (e) e.n += n;
        else L.push({ ...h, n });
      };
    teile.forEach((p, i) => {
      let h = null;
      if (i === 0 && teile.length === 1) {
        const M = masse(t);
        h = M.art === 'stab' ? { q: M.q.slice(), l: M.l, enden: M.enden, kurz: M.kurz } : null;
      } else {
        const g = stab(p);
        h = g && { q: g.q.map(rund1), l: Math.round(g.l), enden: g.enden.map(rund1), kurz: Math.round(g.kurz) };
      }
      // thinner than 8 mm is no board: the model draws the boards' back, seen from inside, as a skin of 4 mm
      if (!h || !(h.l > 20) || !(h.q[0] >= 0.8)) return;
      h = alsBrett(t, h); // v25-praxis
      const k = h.q[0] <= 6 && h.q[1] > BREIT ? Math.ceil(h.q[1] / 20) : 1; // (v25-praxis: planks too, not only boards)
      if (k > 1) h.q = [h.q[0], rund1(h.q[1] / k)];
      if (h.q[0] > 24 || (h.q[0] > 6 && h.q[1] > 26)) return; // (v25-praxis: no trunk is sawn like that – a cradle, a roof, a chest drawn as one body)
      dazu(h, k);
    });
    return L.sort((a, b) => b.l - a.l);
  }
  // ---------------------------------------------------------------- names ----------------------------------------------------------------
  const SEITE =
      '(?:(?:in|an|auf) der )?(?:(?:linken?|rechten?|hinteren?|vorderen?) )?(?:wand|rückwand|vorderwand|seite|dachseite|giebelseite)',
    WO =
      'links|rechts|vorne?|hinten|oben|unten|mitte|mittig|außen|innen|seitlich|am haus|zum haus|an der wand|über der tür|unter der tür|vor der tür|auf den böcken|im langloch',
    ORT = new RegExp(`(^|[\\s,])(?:${SEITE}|${WO}|\\d+(?:\\s?[a-d])?|[a-d])(?=[\\s,]|$)`, 'gi');
  const stamm = name => {
    let s = String(name),
      v;
    do {
      v = s;
      s = s.replace(ORT, ' ').replace(/\s+/g, ' ').trim();
    } while (s !== v);
    return s.replace(/[\s,–-]+$/, '').replace(/^[\s,–-]+/, '') || String(name);
  };
  // the words all names have, in the order of the first: „Türpfosten am Haus links“, „… rechts“ → „Türpfosten am Haus“
  function gemeinsam(namen) {
    const L = namen.map(n => n.split(/\s+/)),
      w = L[0].filter(e => L.every(q => q.includes(e)));
    while (w.length && /^(\d+|[a-d]|am|zum|im|in|an|auf|der|den|die|vor|über|unter|und|Wand)$/.test(w[w.length - 1]))
      w.pop();
    const s = w.filter((e, i) => namen.length > 1 || !/^(\d+|[a-d])$/.test(e) || i === 0).join(' ');
    return s && /[A-ZÄÖÜ]/.test(s) ? s.replace(/[\s,]+$/, '') : '';
  }
  const BUCH = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  // earth taken away, a hole, a heap: shown in the picture, but no piece one brings along
  const keinTeil = t => t.m === 'erde' || t.m === 'sack' || (t.hilf && t.lager === 'schuett');
  // equal pieces share one number, counted in the order they are set; what is needed only for a time gets a letter
  // → { liste: [{ nr, hilf, name, ids, n, lager, m, kg, mass, schritte }], von: Map(id → position | null) }
  function positionen(W) {
    const T = new Map(W.teile.map(t => [t.id, t])),
      von = new Map(),
      liste = [];
    const reihe = [];
    for (const s of W.schritte) for (const id of s.setzt || []) reihe.push([id, s.nr]);
    for (const t of W.teile) reihe.push([t.id, 0]);
    const gleich = (a, b) => {
      if (a.art !== b.art) return false;
      if (a.art === 'stab')
        return (
          Math.abs(a.l - b.l) <= 3 &&
          a.q.every((v, i) => Math.abs(v - b.q[i]) <= 0.15) &&
          [...a.enden]
            .map(Math.abs)
            .sort((p, q) => p - q)
            .join() ===
            [...b.enden]
              .map(Math.abs)
              .sort((p, q) => p - q)
              .join()
        );
      return a.d.every((v, i) => Math.abs(v - b.d[i]) <= 0.8);
    };
    for (const [id, nr] of reihe) {
      const t = T.get(id);
      if (!t || von.has(id)) continue;
      if (keinTeil(t)) {
        von.set(id, null);
        continue;
      }
      const M = masse(t),
        HO = t.hilf ? [] : hoelzer(t),
        st = stamm(t.name),
        k = st.toLowerCase();
      let P = liste.find(q => {
        if (q.hilf !== !!t.hilf || q.lager !== t.lager) return false;
        if (t.hilf) return q.k === k;
        if (q.m !== t.m || !gleich(q.mass, M) || q.holz.length !== HO.length) return false;
        if (
          !HO.every(
            (h, i) =>
              h.n === q.holz[i].n && Math.abs(h.l - q.holz[i].l) <= 3 && Math.abs(h.q[1] - q.holz[i].q[1]) <= 0.15
          )
        )
          return false;
        // „Eckpfosten“ of the same size as the other „Pfosten“ is the same piece of wood
        return q.k === k || q.k.endsWith(k) || k.endsWith(q.k);
      });
      if (!P) {
        P = {
          nr: 0,
          hilf: !!t.hilf,
          k,
          namen: [],
          ids: [],
          n: 0,
          lager: t.lager,
          m: t.m,
          kg: 0,
          mass: M,
          holz: HO,
          schritte: [],
        };
        liste.push(P);
      }
      if (k.length < P.k.length) P.k = k;
      // up to 3 mm apart: cut all to the longest
      HO.forEach((h, i) => {
        if (h.l > P.holz[i].l) P.holz[i] = Object.assign({}, h);
      });
      if (M.art === 'stab' && P.mass.art === 'stab' && M.l > P.mass.l) P.mass = M;
      P.ids.push(id);
      P.namen.push(t.name);
      P.n++;
      P.kg = Math.max(P.kg, t.kg || 0);
      if (nr && !P.schritte.includes(nr)) P.schritte.push(nr);
      von.set(id, P);
    }
    let z = 0,
      h = 0;
    for (const P of liste) {
      P.nr = P.hilf ? BUCH[h % BUCH.length] + (h++ >= BUCH.length ? '2' : '') : ++z;
      const N = [...new Set(P.namen)],
        g = N.length === 1 ? N[0].replace(/\s+\d+(\s?[a-d])?$/, '') : gemeinsam(N),
        s = [...new Set(N.map(stamm))].sort((a, b) => a.length - b.length)[0];
      P.name = P.hilf ? (N.length === 1 ? N[0].replace(/\s+\d+$/, '') : s) : g || s;
      // screws, strips of felt: one entry of the plan that is many small things
      const t = T.get(P.ids[0]);
      P.satz =
        P.n === 1 &&
        P.lager === 'klein' &&
        (t.p || []).length > 1 &&
        /schraub|streifen|nägel|nagel|winkel|verbinder|dübel|klötz|pappe|anker|haken/i.test(P.name);
      P.stamm = s;
    }
    // two numbers must not carry one and the same name: say what tells them apart
    for (const P of liste) if (!P.hilf && liste.some(q => q !== P && !q.hilf && q.name === P.name)) P.zusatz = true;
    return { liste, von };
  }
  // the size of a position in words: „10 × 10 cm, 163,6 cm lang“
  function massText(P, lang = false) {
    const M = P.mass;
    // of what is needed for a time only props and long timbers have a size to cut
    if (P.hilf && (M.art !== 'stab' || P.lager !== 'holz' || M.l < 500)) return '';
    // a piece put together from several timbers: how many, the longest – each of them stands in the saw plan
    const nH = (P.holz || []).reduce((q, h) => q + h.n, 0);
    if (nH > 1) return `${nH} Hölzer bis ${cm(P.holz[0].l)} cm`;
    if (M.art === 'stab') return `${de(M.q[0])} × ${de(M.q[1])} × ${cm(M.l)} cm`;
    if (P.hilf || P.satz) return '';
    if (P.lager === 'schuett' && P.m !== 'beton')
      return lang ? `${de(M.d[0] / 100, 2)} × ${de(M.d[1] / 100, 2)} m` : '';
    const d = M.d.filter(v => v > 0.05);
    if (!d.length) return '';
    if (P.lager === 'schuett' && P.m === 'beton') return `Kopf ${de(d[0], 0)} × ${de(d[1], 0)} cm`;
    if (M.rohr) return M.rohr[0] < 3 && P.lager === 'klein' ? '' : `Ø ${de(M.rohr[0], 0)} × ${de(M.rohr[1], 0)} cm`;
    if (M.blech) return `${de(M.blech[0], 0)} × ${de(M.blech[1], 0)} cm`;
    if (P.lager === 'glas')
      return M.bh && Math.min(...M.bh) > 12
        ? `${de(M.bh[0], 0)} × ${de(M.bh[1], 0)} cm`
        : M.bh
          ? `${de(d[1], 0)} × ${de(d[0], 0)} cm`
          : `${de(d[0], 0)} × ${de(d[1], 0)} cm`;
    if (P.m === 'ton' || P.lager === 'klein') return lang && d[0] >= 20 && P.n === 1 ? `${de(d[0], 0)} cm` : '';
    return d.map(v => de(v, v < 5 ? 1 : 0)).join(' × ') + ' cm';
  }
  // ---------------------------------------------------------------- the saw plan ----------------------------------------------------------------
  const LAGER = [4000, 5000, 6000], // lengths of the timbers to cut from, mm
    BLATT = 4, // what one cut takes
    ANSCHNITT = 10; // the first cut makes the end square
  const braucht = L => L.reduce((s, l) => s + l + BLATT, ANSCHNITT);
  // a fixed run of numbers, so that the same building always gives the same plan
  const wuerfel = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  // S: [{ l: mm, k: key }] → [{ L, stuecke: [S …], rest, sonder }] with as little timber as possible: bar for bar the pieces that fill it
  // best (sums reached, one length after the other), from many starts the plan that needs the least
  function packe(S, lager = LAGER) {
    const max = Math.max(...lager),
      gross = S.filter(e => e.l + BLATT + ANSCHNITT > max),
      klein = S.filter(e => e.l + BLATT + ANSCHNITT <= max),
      extra = gross.map(e => {
        const L = Math.ceil((e.l + BLATT + ANSCHNITT) / 500) * 500;
        return { L, stuecke: [e], rest: L - braucht([e.l]), sonder: true };
      });
    if (!klein.length) return extra;
    const TYP = [...new Set(klein.map(e => e.l))].sort((a, b) => b - a),
      zahl = TYP.map(l => klein.filter(e => e.l === l).length),
      summe = klein.reduce((s, e) => s + e.l + BLATT, 0);
    // the fullest filling of a bar of length L with what is left (c), its longest piece fixed: counts per length
    const fuelle = (c, L, erst) => {
      const cap = L - ANSCHNITT - TYP[erst] - BLATT;
      if (cap < 0) return null;
      const von = new Int16Array(cap + 1).fill(-1), // the last length used to reach a sum
        an = new Int16Array(cap + 1), // … and how many of it
        zu = new Int32Array(cap + 1).fill(-1);
      zu[0] = 0;
      let top = 0;
      for (let i = 0; i < TYP.length; i++) {
        const w = TYP[i] + BLATT,
          n = c[i] - (i === erst ? 1 : 0);
        if (n <= 0 || w > cap) continue;
        an.fill(0);
        for (let s = w; s <= cap; s++)
          if (zu[s] < 0 && zu[s - w] >= 0 && an[s - w] < n) {
            zu[s] = s - w;
            von[s] = i;
            an[s] = an[s - w] + 1;
            if (s > top) top = s;
          }
      }
      const out = TYP.map(() => 0);
      out[erst] = 1;
      for (let s = top; s > 0; s = zu[s]) out[von[s]]++;
      return { out, voll: TYP[erst] + BLATT + top };
    };
    let best = null;
    const zf = wuerfel(4711),
      // many lengths and many pieces: fewer starts, so that it stays a matter of a moment
      runden =
        TYP.length === 1
          ? 30 // (v25-praxis: 3 were too few – six posts of 78 cm came out of two timbers of 4 m instead of one of 5 m)
          : Math.max(6, Math.min(70, Math.round(2.2e8 / (TYP.length * max * 3 * (summe / max + 1)))));
    for (let r = 0; r < runden; r++) {
      const c = zahl.slice(),
        St = [];
      let tot = 0;
      while (c.some(v => v > 0)) {
        // the longest piece left first (sometimes another one)
        const da = TYP.map((_, i) => i).filter(i => c[i] > 0),
          erst = r && zf() < 0.25 ? da[Math.floor(zf() * da.length)] : da[0];
        let w = null;
        for (const L of lager) {
          const f = fuelle(c, L, erst);
          if (!f) continue;
          const leer = (L - ANSCHNITT - f.voll) / L,
            q = leer + (r ? (zf() - 0.5) * 0.07 : 0) - (r === 1 ? L * 1e-6 : 0);
          if (!w || q < w.q) w = { q, L, f };
        }
        w.f.out.forEach((n, i) => (c[i] -= n));
        // the shortest timber that still holds them
        const L = lager.find(v => v - ANSCHNITT >= w.f.voll);
        St.push({ L, out: w.f.out, voll: w.f.voll });
        tot += L;
      }
      // least timber; then fewer bars; then the longest rest in one piece
      const wert = tot + St.length * 20 - Math.max(...St.map(b => b.L - b.voll)) * 0.01;
      if (!best || wert < best.wert - 1e-9) best = { wert, St, tot };
      if (best.tot - (summe + best.St.length * ANSCHNITT) < 1000 && r > 30) break; // no whole metre left to save
    }
    const vorrat = new Map(TYP.map(l => [l, klein.filter(e => e.l === l)]));
    const aus = best.St.map(b => {
      const st = b.out.flatMap((n, i) => Array.from({ length: n }, () => vorrat.get(TYP[i]).shift()));
      return { L: b.L, stuecke: st, rest: b.L - braucht(st.map(e => e.l)), sonder: false };
    });
    aus.sort((a, b) => b.L - a.L || a.rest - b.rest || b.stuecke[0].l - a.stuecke[0].l);
    return [...extra, ...aus];
  }
  // the timbers and boards of all positions by cross-section → { gruppen: [{ q, name, brett, pos: [positions], staebe, zahl: { mm: n }, lfm,
  // kauf, rest }], n, lfm, kauf, rest }; every piece carries its position and its id
  function saege(P, lager = LAGER) {
    const G = new Map();
    for (const p of P.liste)
      for (const h of p.holz || []) {
        const brett = h.q[0] < 3.5,
          // boards come in whole centimetres of width: the next wider one
          // (v25-praxis: a beam of 9 × 9,1 cm is one of 9 × 9)
          ganz = v => (Math.abs(v - Math.round(v)) < 0.15 ? Math.round(v) : rund1(v)),
          q = brett ? [rund1(h.q[0]), Math.ceil(h.q[1] - 0.15)] : h.q.map(ganz),
          k = (brett ? 'b' : 'h') + q.join('x');
        if (!G.has(k)) G.set(k, { q, brett, pos: [], reihen: [], n: 0 });
        const g = G.get(k);
        if (!g.pos.includes(p)) g.pos.push(p);
        g.reihen.push({ pos: p, h, n: p.n * h.n });
        g.n += p.n * h.n;
      }
    // v25-praxis: the few narrow pieces of a cladding (the wedges under a sloping roof) come out of its boards, sawn lengthways – not each width out of a
    // board of 4 m of its own
    for (const [k, g] of [...G]) {
      if (!g.brett || g.n > 24 || !g.reihen.every(r => /^(fass|schal)/.test(r.pos.m) && r.h.l < 700)) continue;
      const L = [...G.values()].filter(e => e !== g && e.brett && Math.abs(e.q[0] - g.q[0]) < 0.05 && e.n > g.n),
        w = L.filter(e => e.q[1] >= g.q[1]).sort((a, b) => a.q[1] - b.q[1])[0] || L.sort((a, b) => b.n - a.n)[0];
      if (!w) continue;
      const m = Math.ceil(g.q[1] / w.q[1]); // (wider than the boards: two of them beside each other)
      for (const r of g.reihen)
        w.reihen.push({
          ...r,
          n: r.n * m,
          h: { ...r.h, n: r.h.n * m, teil: m, schmal: rund1(Math.ceil((g.q[1] / m) * 2) / 2) },
        });
      for (const p of g.pos) if (!w.pos.includes(p)) w.pos.push(p);
      w.n += g.n * m;
      G.delete(k);
    }
    const gruppen = [...G.values()].sort(
        (a, b) => a.brett - b.brett || b.q[0] * b.q[1] - a.q[0] * a.q[1] || b.q[1] - a.q[1]
      ),
      R = { gruppen, n: 0, lfm: 0, kauf: 0, rest: 0, lager };
    let nr = 0;
    for (const g of gruppen) {
      const S = g.reihen.flatMap(({ pos, h }) =>
        pos.ids.flatMap(id => Array.from({ length: h.n }, (_, i) => ({ l: h.l, pos, h, id, i })))
      );
      // (v25-praxis: wider than three times its thickness it is sold as a plank)
      g.name = `${g.brett ? 'Bretter' : g.q[1] > 3 * g.q[0] ? 'Bohlen' : 'Balken'} ${de(g.q[0])} × ${de(g.q[1])} cm`;
      g.staebe = packe(S, lager);
      // what is cut from one timber lies in the order of its numbers
      for (const b of g.staebe) {
        b.stuecke.sort((a, c) => c.l - a.l || a.pos.nr - c.pos.nr);
        b.nr = ++nr;
      }
      g.lfm = S.reduce((s, e) => s + e.l, 0);
      g.kauf = g.staebe.reduce((s, b) => s + b.L, 0);
      g.rest = g.staebe.reduce((s, b) => s + b.rest, 0);
      g.zahl = {};
      for (const b of g.staebe) g.zahl[b.L] = (g.zahl[b.L] || 0) + 1;
      R.n += S.length;
      R.lfm += g.lfm;
      R.kauf += g.kauf;
      R.rest += g.rest;
    }
    R.staebe = nr;
    return R;
  }
  // equal timbers of a group once, with their number
  function gleiche(staebe) {
    const M = new Map();
    for (const b of staebe) {
      const k = b.L + '|' + b.stuecke.map(e => e.pos.nr).join(',');
      if (!M.has(k)) M.set(k, { ...b, mal: 0, nrn: [] });
      const e = M.get(k);
      e.mal++;
      e.nrn.push(b.nr);
    }
    return [...M.values()];
  }
  // „3 × 4 m, 2 × 6 m“
  const stangen = zahl =>
    Object.keys(zahl)
      .map(Number)
      .sort((a, b) => b - a)
      .map(L => `${zahl[L]} × ${de(L / 1000)} m`)
      .join(', ');
  // ---------------------------------------------------------------- tools ----------------------------------------------------------------
  const klein = t =>
    String(t).toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
  const wurzel = w =>
    klein(w)
      .replace(/[^a-z]/g, '')
      .replace(/(en|er|es|e|n|s)$/, '');
  const WG = [
    [
      'messen',
      'Messen und Anzeichnen',
      /maßband|zollstock|wasserwaage|winkel|lot\b|schnur|schlauchwaage|latte|messgerät|bleistift|fugenkreuz|abstand|lehre|lasergerät|schablone/i,
    ],
    [
      'erde',
      'Graben, Beton, Steine',
      /spaten|schaufel|schubkarre|stampfer|bagger|erdbohrer|kübel|eimer|kelle|rechen|gummihammer|rohre|besen|brechstange|harke|abzieh|gießkanne|hacke|drehstange/i,
    ],
    ['hoch', 'Hoch hinauf und tragen', /leiter|gerüst|saugheber|sackkarre|bock|böcke|spanngurt|tritt/i],
    ['holz', 'Holz, Metall und Glas', /./],
  ];
  const AKKU = /akku|bohrer|kreissäge|trennschleifer|schrauber|powerstation|stichsäge/i;
  // tools that carry several names in the texts
  const GLEICHES = [
    [/^(akku-?)?bohrschrauber$|^akkuschrauber$/i, 'Akkuschrauber'],
    [/^akkubohrer/i, 'Akkubohrer mit Steinbohrer'],
    [/^(handsäge oder akku-kreissäge|akku-kreissäge|kreissäge)$/i, 'Akku-Kreissäge'],
    [/^(säge|handsäge)$/i, 'Handsäge'],
    [/^(klötze|verglasungsklötze)$/i, 'Verglasungsklötze'],
    [/^(bock|böcke|zwei böcke)$/i, 'zwei Böcke'],
    [/^(latte|latte 2 m|abziehlatte|richtlatte)$/i, 'gerade Latte, 2 m'],
    [/^wasserwaage/i, 'Wasserwaage'],
    [/^(schnur|maurerschnur)$/i, 'Schnur'],
    [/^(zollstock|maßband)$/i, 'Maßband'],
    [/^schraubzwingen?$|^zwingen$/i, 'Schraubzwingen'],
  ];
  function werkzeug(W) {
    const M = new Map();
    for (const s of W.schritte)
      for (const w0 of s.werkzeug || []) {
        if (/^(hände|handschuhe|warmes wasser)$/i.test(w0.trim())) continue; // v25-praxis: one's hands are there, gloves stand below
        const g = GLEICHES.find(e => e[0].test(w0.trim())),
          w = g ? g[1] : w0.trim(),
          k = klein(w);
        if (!M.has(k))
          M.set(k, { name: w, schritte: [], akku: AKKU.test(w) && !/erdbohrer|holzbohrer|^bohrer/i.test(w) });
        const e = M.get(k);
        if (!e.schritte.includes(s.nr)) e.schritte.push(s.nr);
      }
    const L = [...M.values()].map(e => Object.assign(e, { art: (WG.find(g => g[2].test(e.name)) || WG[3])[0] }));
    // what one takes along whatever the step: from what the steps say about safety, and what an unpowered place asks for
    const sagt = W.schritte.map(s => s.sicher || '').join(' ') + ' ' + W.schritte.map(s => s.fehler || '').join(' '),
      immer = [['Handschuhe', true]];
    immer.push(['Schutzbrille', /brille/i.test(sagt)]);
    immer.push([
      'Gehörschutz',
      /gehörschutz|trennschleifer|kreissäge/i.test(sagt) || L.some(e => /kreissäge|trennschl/i.test(e.name)),
    ]);
    immer.push(['Staubmaske', /maske|staub/i.test(sagt)]);
    immer.push(['Helm', /helm/i.test(sagt)]);
    immer.push(['Knieschoner', /knieschoner|knien/i.test(sagt)]);
    immer.push(['feste Schuhe', true]);
    return {
      gruppen: WG.map(([id, name]) => ({ id, name, liste: L.filter(e => e.art === id) })).filter(g => g.liste.length),
      akku: L.filter(e => e.akku).map(e => e.name),
      schutz: immer.filter(e => e[1]).map(e => e[0]),
      n: L.length,
    };
  }
  // ---------------------------------------------------------------- shopping ----------------------------------------------------------------
  const GEWERKE = [
    ['holz', 'Holz'],
    ['stein', 'Beton, Steine, Kies'],
    ['dach', 'Dach, Blech, Regenwasser'],
    ['glas', 'Fenster, Türen, Glas'],
    ['klein', 'Schrauben, Verbinder, Dichtung, Farbe'],
    ['innen', 'Einrichtung und Pflanzen'],
    ['hilf', 'Nur für die Bauzeit'],
    ['da', 'Kein Einkauf: aus dem Garten oder von daheim'], // v25-praxis
  ];
  const WOHIN = [
    ['hilf', /pflöcke|pflock|brettstück|schalbrett|als stütze|maurerschnur|heringe|plane\b|bleistift|fugenkreuz/i],
    [
      'klein',
      /schraub|verbinder|winkel|nägel|nagel|dübel|schuhe?\b|pfostenschuh|bänder$|\bbänder|scharnier|griff|schloss|schließblech|öl\b|lasur|farbe|haken|klötze|leim|kleber|spannschloss|anker|stifte?\b|hanf|endstück|schelle|windrispen|gitter/i,
    ],
    [
      'dach',
      /stegplatte|deckprofil|firsthaube|firstabdeckung|firstkappe|blech|rinne|fallrohr|tonne|dachpappe|bitumen|schindel|ziegel|unterdeck|vordeck|gummiauflage|kammerb|schaumstreifen|klemmleiste|überlauf|glasstopper|dachschalung|randstreifen|sedum|substrat/i,
    ],
    ['klein', /band|silikon|dichtung|streifen aus schaum|trennstreifen|vlies für/i],
    [
      'stein',
      /zement|beton|kies|schotter|splitt|sand|randstein|gehwegplatt|trittplatt|fundament|stein|klinker|mörtel|vlies|feldstein|folie/i,
    ],
    [
      'innen',
      /pflanz|tisch|sitzbank|\bbank|hocker|regal|ofen|sauna|thermometer|erde\b|möbel|topf|kübel|saat|blume|stauden|rose/i,
    ],
    ['glas', /flügel|fenster(?!b)|tür|scheib|glas/i],
    [
      'holz',
      /balken|brett|dielen|bohle|latte|leiste|kantholz|kanthölzer|lagerh|sparren|dreischicht|sperrholz|brüstung|fassade|schalung|veranda|fensterb|holz|rauspund/i,
    ],
    ['klein', /./],
  ];
  const wohin = t => (WOHIN.find(e => e[1].test(t)) || WOHIN[WOHIN.length - 1])[0];
  const ZAHLWORT = { ein: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, acht: 8, zehn: 10 };
  // „rund 2,7 t Schotter 0–32“ → { rund, menge, einheit, was }
  function lies(text) {
    const m = String(text)
      .trim()
      .match(
        /^(rund |etwa |ca\. )?(\d+(?:[.,]\d+)?|ein|eine|zwei|drei|vier|fünf|sechs|acht|zehn)\s+(?:(Sack|t|m³|m²|m|l|kg|Stück|Paar|Rollen?|Dosen?|Eimer)\s+)?(.+)$/
      );
    if (!m) return { rund: false, menge: null, einheit: '', was: String(text).trim() };
    const z = ZAHLWORT[m[2]] || parseFloat(m[2].replace(',', '.'));
    // (v25-praxis: one prop and six props are the same thing to buy)
    return { rund: !!m[1], menge: z, einheit: m[3] || '', was: m[4].replace(/^Latte als Stütze/, 'Latten als Stütze') };
  }
  const nomen = t => (String(t).match(/[A-ZÄÖÜ][a-zäöüß-]{3,}/g) || []).map(wurzel).filter(w => w.length > 3);
  const mengeText = e =>
    e.menge == null
      ? ''
      : `${e.rund ? 'rund ' : ''}${de(e.menge, e.menge < 10 && e.einheit === 't' ? 1 : e.menge % 1 ? 2 : 0)}${e.einheit ? ' ' + e.einheit : ''}`;
  // what the steps ask for, equal things added up: [{ was, menge, einheit, rund, schritte }]
  function material(W) {
    const L = [];
    for (const s of W.schritte)
      for (const t of s.material || []) {
        const q = lies(t),
          a = klein(q.was);
        const e = L.find(r => {
          const b = klein(r.was);
          return (
            r.einheit === q.einheit &&
            (r.menge == null) === (q.menge == null) &&
            (a === b || a.startsWith(b + ' ') || b.startsWith(a + ' ') || (q.menge == null && wurzel(a) === wurzel(b)))
          );
        });
        if (e) {
          if (q.menge != null) e.menge = Math.round((e.menge + q.menge) * 100) / 100;
          e.rund = e.rund || q.rund;
          if (q.was.length > e.was.length) e.was = q.was;
          if (!e.schritte.includes(s.nr)) e.schritte.push(s.nr);
        } else L.push({ ...q, schritte: [s.nr] });
      }
    return L;
  }
  const schrittVon = (P, f) => [...new Set(P.liste.filter(f).flatMap(p => p.schritte))].sort((a, b) => a - b);
  // → { gruppen: [{ id, name, eur, zeilen: [{ was, menge, genau, schritte, eur }] }], alles, eigen, holz }
  // v25-praxis: fracht: what it weighs and how often the trailer goes (GBKAUF.fracht); every line has a price, what belongs to a line of the list stands with it
  function einkauf(B, W, P, SP, opt = {}) {
    const G = new Map(GEWERKE.map(([id, name]) => [id, { id, name, eur: 0, zeilen: [] }])),
      R = B && B.list ? GBLISTE.rows(B) : { holz: [], fl: [] },
      S = B && B.list ? GBLISTE.summe(B) : null,
      preis = r => (GBLISTE.preis ? GBLISTE.preis(r, B.o) : [0, false]),
      summe = L => L.reduce((s, v) => s + v, 0),
      schritteVon = L => [...new Set(L.flatMap(p => p.schritte))].sort((a, b) => a - b),
      HOLZ_ = G.get('holz').zeilen;
    // ---- timber: as the bars of the saw plan, its price as in the list, shared by the volume of the pieces
    // v25-praxis: a table and benches the plan builds itself: their price stands with their boards and squared timber, not once more as a finished set
    const satz = R.fl.find(r => /^Tisch und zwei Bänke/.test(r.bez) && preis(r)[0] > 0),
      moebel = satz
        ? SP.gruppen.filter(g => g.pos.every(p => p.ids.every(id => /^(gestell|platte)-(tisch|bank)/.test(id))))
        : [],
      balken = SP.gruppen.filter(g => !g.brett),
      bretter = SP.gruppen.filter(g => g.brett),
      raum = g => (g.lfm / 1000) * (g.q[0] / 100) * (g.q[1] / 100),
      istBrett = r => Math.min(r.q[0], r.q[1]) < 3.5,
      // boards the list counts by the square metre, and by the metre
      flaeche = R.fl.filter(r => r.einheit === 'm²' && preis(r)[1]),
      balkenEur = summe(R.holz.filter(r => !istBrett(r)).map(r => preis(r)[0])),
      brettEur = summe(R.holz.filter(istBrett).map(r => preis(r)[0]));
    // v25-praxis: planks the list counts by the square metre („Lärchenbohlen 4 cm“) are the same timber as the planks of the saw plan: one line, with their price
    const weg = new Set(),
      bohlenEur = new Map();
    const eineBohle = flaeche.filter(r => /bohle/i.test(r.bez)).length === 1;
    for (const r of flaeche) {
      const d = /bohle/i.test(r.bez) && (r.bez.match(/(\d+(?:,\d+)?) cm/) || [])[1],
        L = d
          ? SP.gruppen.filter(
              g =>
                !moebel.includes(g) &&
                Math.abs(g.q[0] - parseFloat(d.replace(',', '.'))) < (eineBohle ? 1.05 : 0.3) &&
                g.q[1] > 9
            )
          : [];
      if (!L.length) continue;
      weg.add(r);
      const m2 = summe(L.map(g => g.lfm * g.q[1]));
      for (const g of L) {
        bohlenEur.set(g, (bohlenEur.get(g) || 0) + (preis(r)[0] * g.lfm * g.q[1]) / m2);
        if (/lärche/i.test(r.bez)) g.holzart = 'Lärche';
      }
    }
    if (moebel.length) weg.add(satz);
    for (const g of moebel) bohlenEur.set(g, (preis(satz)[0] * raum(g)) / summe(moebel.map(raum)));
    const zeileVon = (g, e) => ({
      was: g.name + (g.holzart ? ', ' + g.holzart : ''),
      menge: stangen(g.zahl),
      genau: `${g.n} Stück im Bau, zusammen ${de(g.lfm / 1000, 1)} m`,
      schritte: schritteVon(g.pos),
      eur: e,
      m3: (g.kauf / 1000) * (g.q[0] / 100) * (g.q[1] / 100), // v25-praxis
      kgHolz: Math.round((g.kauf / 1000) * (g.q[0] / 100) * (g.q[1] / 100) * 520), // v25-praxis: what one brings, offcuts too
    });
    const m3b = summe(balken.filter(g => !bohlenEur.has(g)).map(raum)); // (v25-praxis)
    for (const g of balken)
      HOLZ_.push(
        zeileVon(
          g,
          bohlenEur.has(g)
            ? bohlenEur.get(g)
            : m3b
              ? ((balkenEur + (bretter.length ? 0 : brettEur)) * raum(g)) / m3b
              : 0
        )
      );
    for (const g of bretter) if (bohlenEur.has(g)) HOLZ_.push(zeileVon(g, bohlenEur.get(g))); // v25-praxis
    // few kinds of boards: as bars too; many: by the area as the list has them, the sizes stand in the saw plan
    const uebrig = bretter.filter(g => !bohlenEur.has(g)),
      alsStangen = uebrig.length > 0 && uebrig.length <= 6;
    if (alsStangen) {
      const m2 = g => (g.lfm / 1000) * (g.q[1] / 100),
        ganz = summe(uebrig.map(m2)),
        // panels stay a row of their own
        dazu = flaeche.filter(r => !/platte|bohle/i.test(r.bez)),
        e = brettEur + summe(dazu.map(r => preis(r)[0]));
      for (const r of dazu) weg.add(r);
      for (const g of uebrig) HOLZ_.push(zeileVon(g, (e * m2(g)) / ganz));
    } else if (uebrig.length && brettEur > 0) {
      const L = R.holz.filter(istBrett);
      HOLZ_.push({
        was: 'Bretter und Leisten nach Länge',
        menge: `${de(summe(L.map(r => r.lfm)), 0)} m`,
        genau: [...new Set(L.map(r => r.bez))].slice(0, 5).join(', '),
        schritte: schritteVon(
          uebrig.filter(g => g.q[1] < 25).flatMap(g => g.pos.filter(p => !/^(fass|schal|diel)/.test(p.m)))
        ), // v25-praxis
        eur: brettEur,
      });
    }
    // ---- the rows of the list: areas, pieces, fittings
    const ZL = [],
      passt = (a, b) => a === b || (a.length > 5 && b.length > 5 && (a.includes(b) || b.includes(a)));
    for (const r of R.fl) {
      if (weg.has(r)) continue;
      const [e, holz] = preis(r),
        k = nomen(r.bez),
        gm = r.einheit === 'm²' && r.bez.match(/(\d+) × (\d+)/),
        zu0 = P.liste.filter(p => !p.hilf && nomen(p.name).some(a => k.some(b => passt(a, b)))),
        // slabs named otherwise in the plan: found by their size; a door by its leaves
        zu = zu0.length
          ? zu0
          : gm
            ? P.liste.filter(
                p => p.lager === 'stein' && p.mass.d && p.mass.d[0] <= +gm[1] + 1 && p.mass.d[1] <= +gm[2] + 1
              )
            : /tür/i.test(r.bez)
              ? P.liste.filter(p => !p.hilf && /^tür(flügel|blatt)?\b/i.test(p.name))
              : [],
        st = r.einheit === 'Stück' || r.einheit === 'Satz',
        z = {
          // (v25-praxis: the shop has no „Punktfundamente“, it has the stones for them)
          was: /^Punktfundamente \(Betonsteine\)/.test(r.bez)
            ? 'Betonsteine 30 × 30 × 17 cm'
            : r.bez.replace(/ \(.*?\)$/, ''),
          bez: r.bez, // v25-praxis
          roh: r.m2,
          kg: GBKAUF.gewicht({ was: r.bez, menge: r.m2, einheit: r.einheit }),
          lose: /^m³|^t$/.test(r.einheit) && !holz,
          menge: `${st ? Math.round(r.m2) : de(r.m2)} ${r.einheit}`,
          einheit: r.einheit,
          genau: '',
          schritte: schritteVon(zu),
          eur: e,
          k,
          teile: zu,
        };
      let id = wohin(r.bez);
      if (r.kat === 'Glas' || r.kat === 'Türen und Fenster') id = 'glas';
      if (r.kat === 'Fundament' || /^(punkt)?fundament|^einfassung aus rand/i.test(r.bez)) id = 'stein'; // (v25-praxis: a garden thing's foundation)
      if (r.kat === 'Regen') id = 'dach';
      if (r.kat === 'Dach' && id === 'innen') id = 'dach';
      if (r.kat === 'Boden' && id === 'innen') id = 'holz';
      if ((r.kat === 'Wände' || r.kat === 'Veranda') && id !== 'glas') id = 'holz';
      if (r.kat === 'Ausstattung' || r.kat === 'Sauna') id = 'innen';
      if (holz && r.einheit === 'm²' && r.kat !== 'Garten') id = 'holz';
      // panels, slabs, panes: what sizes they come in
      const pl = zu.filter(p => p.mass.art === 'platte' && massText(p));
      if (holz && bretter.length && !/platte/i.test(r.bez)) z.genau = 'Maße im Sägeplan';
      // (v25-praxis: a roll is cut to lengths, nobody buys it 0,4 cm thick)
      else if (pl.length && pl.length <= 3 && /pappe|bahn|folie|vlies/i.test(r.bez) && pl.every(p => p.mass.d))
        z.genau = pl
          .map(p => `${p.n} ${p.n === 1 ? 'Bahn' : 'Bahnen'} zu ${(p.mass.d[0] / 100).toFixed(2).replace('.', ',')} m`)
          .join(', ');
      else if (pl.length && pl.length <= 3) z.genau = pl.map(p => `${p.n} × ${massText(p)}`).join(', ');
      else if (pl.length) z.genau = `${summe(pl.map(p => p.n))} Stück, Maße in der Teileliste`;
      // slabs: how many to fetch, how many of them stay whole
      if (gm && pl.length) {
        const gr = p => p.mass.d[0] * p.mass.d[1],
          voll = Math.max(...pl.map(gr)),
          n = summe(pl.map(p => p.n)),
          g = summe(pl.filter(p => gr(p) > voll * 0.97).map(p => p.n));
        z.menge = `${Math.ceil((r.m2 * 1e4) / (gm[1] * gm[2]) - 1e-6)} Stück (${de(r.m2)} m²)`;
        z.genau = n > g ? `${g} ganze, ${n - g} geschnittene im Bau` : `${n} im Bau`;
      }
      ZL.push(z);
      G.get(id).zeilen.push(z);
    }
    // ---- what the steps ask for besides: into the row it belongs to, or as a row of its own
    const nomTeile = P.liste.filter(p => p.holz && p.holz.length).flatMap(p => nomen(p.name)),
      HZ = G.get('hilf').zeilen,
      endet = (a, b) => a !== b && (a.endsWith(b) || b.endsWith(a)),
      // v25-praxis: what only moves in at the end (a table, the tools of a shed) is not bought for the building; the step that sorts the timber names all of it once
      // more; what is sold with a line of the list (the hinges of a door) stands with that line
      zieht = s => (s.dinge && s.dinge.length > 0) || /einräumen|einrichten$/i.test(s.titel || ''),
      sortiert = s => /sortier/i.test(s.titel || ''),
      namen = R.fl.map(r => r.bez),
      zuZeile = (z, L) => (z.schritte = [...new Set([...z.schritte, ...L])].sort((a, b) => a - b)),
      schuettgut = m => m.einheit !== 'Sack' && /schotter|kies|splitt|sand|erde/i.test(m.was),
      DA = G.get('da').zeilen;
    for (const m of material({ schritte: W.schritte.filter(s => !zieht(s) && !sortiert(s)) })) {
      const k = nomen(m.was),
        kopf = k[0] || wurzel(m.was),
        id = wohin(m.was),
        K0 = GBKAUF.zeile(m);
      if (/kaffee|kuchen/i.test(m.was)) continue;
      if (K0.da) {
        DA.push({ was: m.was, menge: mengeText(m), genau: '', schritte: m.schritte, eur: null, k });
        continue;
      }
      const dabei = GBKAUF.gehoert(m.was, namen),
        zd = dabei && ZL.find(q => q.bez === dabei);
      if (zd) {
        zuZeile(zd, m.schritte);
        // (the same thing by the same name: only its tons are news, or its number of sheets)
        const eins = t => wurzel(t.split(/[\s,]/)[0]),
          gleich =
            m.was === zd.was ||
            /^ibc/i.test(m.was) ||
            (zd.k.length ? zd.k[0] === kopf || endet(zd.k[0], kopf) : eins(zd.bez) === eins(m.was)),
          eben = m.einheit && m.einheit === zd.einheit && Math.abs(m.menge / zd.roh - 1) < 0.15;
        if (!gleich && eben) zd.sind = zd.sind || m.was;
        else if (!gleich && m.menge != null && zd.k.length && nomen(m.was).includes(zd.k[0]))
          zd.sind = `das sind ${mengeText(m)} ${m.was}`;
        else if (!gleich) {
          zd.dabei = [...(zd.dabei || []), `${mengeText(m)} ${m.was}`.trim()];
          if (K0.kg) zd.last = [...(zd.last || []), { was: m.was, kg: K0.kg, lose: schuettgut(m) }];
        } else if (m.einheit && m.einheit !== zd.einheit) zd.sind = 'das sind ' + mengeText(m);
        continue;
      }
      // timber and boards: all in the saw plan
      if (id !== 'hilf' && SP.n && (nomTeile.includes(kopf) || /^(balken|kanth[oö]lz|sägeholz|holz \d)/i.test(m.was)))
        continue;
      if (
        id === 'holz' &&
        SP.n &&
        (/^(brett|diel|rauspund|bohle|lärchenlatte|handläufe|blendbrett)/i.test(m.was) ||
          nomTeile.some(a => endet(a, kopf)))
      )
        continue;
      if (SP.n && !K0.hilf && (/^regalbrett/i.test(m.was) || (K0.eur == null && nomTeile.some(a => endet(a, kopf)))))
        continue; // v25-praxis: a shelf's cheeks
      const gemein = q => m.schritte.some(n => q.schritte.includes(n));
      const z =
        ZL.find(q => q.k.includes(kopf)) ||
        ZL.find(q => gemein(q) && kopf.length > 3 && kopf !== 'band' && q.k.some(b => endet(b, kopf)));
      if (z) {
        zuZeile(z, m.schritte);
        // the size of a screw, the count of a set, the tons of gravel stand only in the steps
        if (
          m.menge != null &&
          m.einheit !== z.einheit &&
          (m.einheit || (!z.teile.length && (/\d\s*×\s*\d/.test(m.was) || z.einheit === 'Satz')))
        )
          z.genau = (z.genau ? z.genau + ', ' : '') + `${mengeText(m)} ${m.was}`.trim();
        // v25-praxis: with the overlaps and the offcuts of the steps it is more than the bare area of the list: buy that much
        else if (
          m.menge != null &&
          m.einheit &&
          m.einheit === z.einheit &&
          m.menge > z.roh * 1.03 &&
          m.menge < z.roh * 1.7
        ) {
          z.menge = `${de(m.menge)} ${z.einheit}`;
          z.genau = z.genau || 'mit Überlappung und Verschnitt';
        }
        continue;
      }
      G.get(K0.hilf ? 'hilf' : id).zeilen.push({
        was: m.was,
        menge: mengeText(m),
        genau: '',
        schritte: m.schritte,
        eur: K0.eur,
        kg: K0.kg,
        lose: schuettgut(m),
        k,
        neben: true,
      });
    }
    const EZ = material({ schritte: W.schritte.filter(zieht) });
    if (EZ.length)
      DA.push({
        was: 'Zieht am Ende ein: ' + EZ.map(m => `${mengeText(m)} ${m.was}`.trim()).join(', '),
        menge: '',
        genau: '',
        schritte: [...new Set(EZ.flatMap(m => m.schritte))],
        eur: null,
        k: [],
      });
    for (const z of ZL) if (z.sind) z.genau = (z.genau ? z.genau + ', ' : '') + z.sind;
    for (const z of ZL)
      if (z.dabei) {
        z.dabei = [...new Set(z.dabei)].filter((a, i, A) => !A.some(b => b.endsWith(' ' + a)));
        z.genau = (z.genau ? z.genau + ', ' : '') + 'dazu ' + z.dabei.join(', ');
      }
    // a row of the list no piece and no material leads to: the step that speaks of it
    for (const z of [...ZL, ...HOLZ_])
      if (!z.schritte.length && z.k)
        z.schritte = W.schritte
          .filter(q =>
            nomen(q.titel).some(a => z.k.some(b => a === b || (a.length > 3 && b.length > 3 && endet(a, b))))
          )
          .map(q => q.nr);
    // v25-praxis: … that names something alike (the ridge's cover: „Firstkappen“), else the step that sorts what has come
    for (const z of ZL)
      if (!z.schritte.length && z.k)
        z.schritte = W.schritte
          .filter(q => !sortiert(q) && nomen(q.titel).some(a => z.k.some(b => a.slice(0, 5) === b.slice(0, 5))))
          .map(q => q.nr);
    for (const m of material({ schritte: W.schritte.filter(sortiert) })) {
      const z = ZL.find(q => q.k.some(b => nomen(m.was).includes(b)));
      if (z && !z.schritte.length) zuZeile(z, m.schritte);
    }
    // ---- what is needed for a time: its size, and what the steps' material does not name
    for (const p of P.liste.filter(
      q => q.hilf && (q.lager === 'holz' || q.lager === 'bretter') && q.mass.art === 'stab'
    )) {
      if (/sparren|schal|bock|böcken/i.test(p.name) || p.mass.l < 500) continue;
      const gr = `${de(p.mass.q[0])} × ${de(p.mass.q[1])} cm`,
        lang = de(Math.ceil(p.mass.l / 100) / 10),
        da = HZ.find(q => q.k && q.k.includes(wurzel(p.name.split(/[\s,]/)[0])));
      if (da) da.genau = da.genau || `${gr}, ${lang} m lang`;
      else
        HZ.push({
          was: `${p.name}, ${gr}`,
          menge: /^(ein|zwei|drei|vier)e? /.test(p.name) ? '' : `${p.n} × ${lang} m`, // (v25-praxis: „zwei Lattengerüste“)
          genau: '',
          schritte: p.schritte,
          eur: p.n * lang.replace(',', '.') * 0.9,
          neben: true,
        });
    }
    // v25-praxis: boards that have no price of their own: they are in the price of a set (an insect hotel, the steps of a bathing tub), or by their volume as far
    // as the list has something left for them, else in the price of the whole (a barrel sauna)
    const imSatz = R.fl.find(r => /^(insektenhotel|rosenbogen|treppe)/i.test(r.bez)),
      offen = HOLZ_.filter(z => z.m3 && !(z.eur > 0.5)),
      nachMass = z => GBLISTE.preis({ kat: 'Garten', bez: z.was, q: [1, 1], m3: z.m3 }, B.o)[0],
      frei = S ? S.alles - summe([...G.values()].flatMap(g => g.zeilen).map(z => z.eur || 0)) : 0;
    for (const z of offen)
      if (!imSatz && summe(offen.map(nachMass)) <= frei) z.eur = nachMass(z);
      else z.genau += imSatz ? `, im Preis von „${imSatz.bez.split(/[:,(]/)[0].trim()}“` : ', in der Summe enthalten';
    // v25-praxis: the small things have their price now; what the list allows beyond them is a reserve. Should they come to more than it allows (an unusual
    // size), they share what there is, so that the sum stays the list's
    const neben = [...G.values()].flatMap(g => g.zeilen).filter(z => z.neben && z.eur > 0),
      fest = summe(
        [...G.values()]
          .flatMap(g => g.zeilen)
          .filter(z => !z.neben)
          .map(z => z.eur || 0)
      ),
      klein0 = summe(neben.map(z => z.eur)),
      klein8 = S ? S.alles - fest - klein0 : 0;
    if (S && klein8 > 0)
      G.get('klein').zeilen.push({ was: 'Reserve für Kleinteile', menge: '', genau: '', schritte: [], eur: klein8 });
    else if (S && klein8 < 0 && klein0 > 0 && !opt.roh)
      for (const z of neben) z.eur *= Math.max(0, S.alles - fest) / klein0;
    // what has to be carried here: the timber by the weight of its pieces, everything else by its lines
    const holzKg = summe(W.teile.filter(t => !t.hilf && istHolz(t) && !t.tuer).map(t => t.kg || 0)),
      F = [{ was: 'Holz', kg: holzKg, lang: Math.max(0, ...SP.gruppen.flatMap(g => g.staebe.map(b => b.L / 1000))) }];
    for (const g of G.values())
      if (g.id !== 'da' && g.id !== 'holz')
        for (const z of g.zeilen) {
          if (z.kg > 0) F.push({ was: z.was.replace(/ \d.*$/, ''), kg: z.kg, lose: !!z.lose });
          for (const q of z.last || []) F.push({ ...q, was: q.was.replace(/ \d.*$/, '') });
        }
    const gruppen = [...G.values()].filter(g => g.zeilen.length);
    for (const g of gruppen) g.eur = summe(g.zeilen.map(z => z.eur || 0));
    return {
      gruppen,
      alles: S ? S.alles : 0,
      eigen: S ? S.eigen : 0,
      holz: S ? S.holzEur : 0,
      rund: S ? S.rund : 0,
      m3: S ? S.m3 : 0,
      fracht: GBKAUF.fracht(F), // v25-praxis
    };
  }
  // ---------------------------------------------------------------- the course of the work ----------------------------------------------------------------
  const TAG = 7; // hours of work in one day out there
  function ablauf(W, E) {
    const L = [];
    // natur-trupp: the minutes with the crew that was chosen, where there is a timetable for it
    for (const [i, s0] of W.schritte.entries()) {
      const s = E ? { ...s0, minuten: E.schritte[i].min, leute: E.n } : s0;
      let q = L[L.length - 1];
      if (!q || q.name !== s.phase)
        L.push((q = { name: s.phase, von: s.nr, bis: s.nr, min: 0, leute: 1, warten: 0, schritte: [] }));
      q.bis = s.nr;
      q.min += s.minuten || 0;
      q.leute = Math.max(q.leute, s.leute || 1);
      q.warten += s.warten || 0;
      q.schritte.push(s);
    }
    const min = L.reduce((s, q) => s + q.min, 0);
    return {
      phasen: L,
      min,
      tage: E ? E.tage : Math.max(1, Math.round(min / 60 / TAG)),
      warten: L.reduce((s, q) => s + q.warten, 0),
      leute: Math.max(1, ...L.map(q => q.leute)),
      tag: TAG,
    };
  }
  // 150 → „2 ½ Std.“
  function dauer(min) {
    if (min < 60) return `${Math.round(min / 5) * 5 || 5} Min.`;
    const h = Math.round(min / 30) / 2,
      g = Math.floor(h);
    return `${g}${h > g ? ' ½' : ''} Std.`;
  }
  const wartet = h => (h % 24 === 0 ? `${h / 24} ${h === 24 ? 'Tag' : 'Tage'}` : `${h} Std.`);
  // ---------------------------------------------------------------- what stands ----------------------------------------------------------------
  // after step nr (1 …): [{ id, t: piece, art: 'neu' | 'hilfneu' | 'alt' | 'hilf' | 'weg' }]; nr 0: nothing; nr > last: the finished building
  function stand(W, nr) {
    const T = new Map(W.teile.map(t => [t.id, t])),
      da = new Map();
    W.schritte.slice(0, nr).forEach((s, i) => {
      const letzt = i === nr - 1;
      for (const id of s.nimmt || [])
        if (letzt && da.has(id)) da.get(id).art = 'weg';
        else da.delete(id);
      for (const id of s.setzt || []) {
        const t = T.get(id);
        if (t) da.set(id, { id, t, art: letzt ? (t.hilf ? 'hilfneu' : 'neu') : t.hilf ? 'hilf' : 'alt' });
      }
    });
    return [...da.values()];
  }
  // ---------------------------------------------------------------- the house behind ----------------------------------------------------------------
  // a lean-to stands at a house: its wall, its roof over it and its doors as pale parts to draw, from what was measured at the model
  // (o.wirt, gbau/gb_passung.js) or, where there is only the height of its eaves (o.traufe), a plain wall → [{ p, id, geist }] | []
  function haus(B) {
    const o = (B && B.o) || {},
      yw = -(o.d || 0) / 2,
      w = o.w || 3,
      H = [],
      wirt = o.wirt;
    if (!o.an && !wirt) return [];
    if (wirt && Array.isArray(wirt.uk) && wirt.uk.length) {
      const uk = wirt.uk.filter(e => e[1] < 8).sort((a, b) => a[0] - b[0]),
        vor = wirt.vor || 0.3,
        oben = wirt.wandOk || 2.4;
      if (wirt.art === 'giebel' && wirt.first) {
        const f = wirt.first,
          x0 = uk.length ? uk[0][0] : f.x - w / 2 - 0.6,
          x1 = uk.length ? uk[uk.length - 1][0] : f.x + w / 2 + 0.6,
          z = x => f.z - f.tan * Math.abs(x - f.x),
          a = Math.max(x0 + 0.35, -w / 2 - 1.1),
          b = Math.min(x1 - 0.35, w / 2 + 1.1);
        H.push({
          id: 'hauswand',
          p: [
            {
              t: 'prism',
              ax: 'y',
              m: 'haus',
              a0: yw - 0.3,
              a1: yw - 0.004,
              poly: [
                [a, 0],
                [b, 0],
                [b, z(b) + 0.1],
                ...(f.x > a && f.x < b ? [[f.x, f.z + 0.1]] : []),
                [a, z(a) + 0.1],
              ],
            },
          ],
        });
        H.push({
          id: 'hausdach',
          geist: true,
          p: [
            [x0, f.x],
            [f.x, x1],
          ].map(([p, q]) => ({
            t: 'prism',
            ax: 'y',
            m: 'haus',
            a0: yw - 0.3,
            a1: yw + vor,
            poly: [
              [p, z(p)],
              [q, z(q)],
              [q, z(q) + 0.2],
              [p, z(p) + 0.2],
            ],
          })),
        });
      } else {
        const a = -w / 2 - 0.9,
          b = w / 2 + 0.9,
          u = uk.length ? Math.min(...uk.map(e => e[1])) : oben;
        H.push({ id: 'hauswand', p: [{ t: 'box', m: 'haus', a: [a, b, yw - 0.3, yw - 0.004, 0, Math.max(oben, u)] }] });
        if (uk.length)
          H.push({
            id: 'hausdach',
            geist: true,
            p: [
              {
                t: 'prism',
                ax: 'x',
                m: 'haus',
                a0: a - 0.2,
                a1: b + 0.2,
                poly: [
                  [yw + vor, u],
                  [yw + vor, u + 0.16],
                  [yw - 0.3, u + 0.16 + (vor + 0.3) * (wirt.art === 'flach' ? 0.03 : 0.4)],
                  [yw - 0.3, u + (vor + 0.3) * (wirt.art === 'flach' ? 0.03 : 0.4)],
                ],
              },
            ],
          });
      }
      const loch = (wirt.oeff || []).filter(e => e.b > e.a && e.h > e.s);
      if (loch.length)
        H.push({
          id: 'hausoeff',
          p: loch.map(e => ({ t: 'box', m: 'haus', a: [e.a, e.b, yw - 0.004, yw + 0.012, e.s, e.h] })),
        });
    } else if (o.traufe) {
      H.push({
        id: 'hauswand',
        p: [{ t: 'box', m: 'haus', a: [-w / 2 - 0.9, w / 2 + 0.9, yw - 0.3, yw - 0.004, 0, o.traufe + 0.05] }],
      });
    }
    return H;
  }
  // ---------------------------------------------------------------- measure first ----------------------------------------------------------------
  const WIE = [
    [
      /schnee|wind|statik|balkenmaß|last/i,
      'Nicht zu messen: Mit diesem Heft einen Zimmermann fragen, bevor Holz bestellt wird.',
    ],
    [/zeit|laien/i, 'Nach den ersten drei Schritten die eigene Zeit daneben schreiben.'],
    [
      /bodenplatte|höhe.*boden|eben/i,
      'Gerade Latte von Ecke zu Ecke legen, Wasserwaage darauf: Den Spalt am Ende messen.',
    ],
    [
      /neigung.*unterkante|ortgang/i,
      'Maßband senkrecht vom Boden bis zur Unterkante des Bretts. Neigung: 1 m waagerecht anhalten und am Ende messen, wie viel das Dach gefallen ist.',
    ],
    [/traufe|unterkante|höhe/i, 'Maßband senkrecht vom Boden, links, in der Mitte und rechts. Der kleinste Wert gilt.'],
    [/fensterflügel|flügel/i, 'Jeden Flügel außen messen: Breite × Höhe × Dicke. Nummer mit Kreide darauf schreiben.'],
    [/überstand/i, 'Von der Wand waagerecht bis zur Vorderkante des Dachs.'],
    [/tür/i, 'Breite und Höhe der Öffnung, dazu der Abstand zur Hausecke.'],
    [/wand|gerüst|ständer/i, 'Klopfen und nach den Nagelreihen schauen: Dort stehen die Ständer. Abstände notieren.'],
    [/fundament|tief|frost|boden/i, 'An einer Stelle ein Loch graben und nachsehen, ab wo der Boden fest ist.'],
  ];
  const NOTIZ =
    /links und rechts|stückzahl|gewicht|rohdicht|zeiten|arbeitszeit|statik|zimmermann|gezeichnet|schnee|überschlägig|steift|schieben|sicherheitsglas/i;
  // → { fragen: [{ text, art, wie }], notizen: [{ text, art }] }: what one measures at the place, and what is only good to know
  function messen(B, W) {
    const A = W.annahmen || [],
      fragen = A.filter(a => a.art === 'gemessen' || !NOTIZ.test(a.text)).map(a => ({
        text: a.text,
        art: a.art,
        wie:
          a.art === 'gemessen'
            ? ''
            : (WIE.find(e => e[0].test(a.text)) || [0, 'Am Ort nachsehen und hier eintragen.'])[1],
      }));
    return {
      fragen,
      notizen: A.filter(a => a.art !== 'gemessen' && NOTIZ.test(a.text)).map(a => ({ text: a.text, art: a.art })),
    };
  }
  // ---------------------------------------------------------------- care through the year ----------------------------------------------------------------
  function pflege(B, W) {
    const alles = W.teile.filter(t => !t.hilf),
      hat = re => alles.some(t => re.test(t.name) || re.test(t.m)),
      m = re => alles.some(t => t.lager !== 'klein' && (t.p || []).some(p => re.test(p.m))),
      f = (B && B.facts) || {},
      o = (B && B.o) || {},
      holz = alles.some(t => t.lager === 'holz' || t.lager === 'bretter'),
      dach = m(/^dach_/) || hat(/stegplatte|dachscheibe|vsg/i) || hat(/sparren/i),
      glashaus = hat(/stegplatte|fensterflügel|scheibe/i) && f.geschlossen !== false,
      rinne = hat(/rinne/i),
      tonne = hat(/regentonne/i),
      pflanzen = m(/^blatt/) || hat(/oliv|zitron|kübel/i),
      stein = hat(/gehwegplatt|bodenplatte|trittplatte|mauer|stein/i),
      wasser = m(/wasser$|^w_/),
      ofen = m(/^ofen/) || hat(/ofen/i),
      J = { fruehling: [], sommer: [], herbst: [], winter: [] };
    if (holz) {
      J.fruehling.push(
        'Rundgang mit dem Schraubendreher: lockere Schrauben und Winkel nachziehen. Im ersten Jahr sitzt danach alles fester.'
      );
      J.fruehling.push('Wasser auf das Holz spritzen. Perlt es nicht mehr ab, ist im Sommer Nachstreichen dran.');
      J.sommer.push(
        'Bei trockenem Wetter nachstreichen, wo das Holz grau oder rau ist, vor allem Schnittkanten und unten.'
      );
      J.herbst.push('Laub und Erde vom Holz wegräumen. Unten muss Luft an die Bretter kommen.');
    }
    if (dach) {
      J.herbst.push(
        m(/dach_schindel|dach_pappe/)
          ? 'Dach vom Boden aus ansehen, am besten mit dem Fernglas: Hebt sich eine Kante, vor dem Winter festkleben. Moos abkehren.'
          : m(/dach_ziegel/)
            ? 'Dach vom Boden aus ansehen: verrutschte oder gebrochene Ziegel vor dem Winter tauschen.'
            : m(/dach_gruen/)
              ? 'Gründach: Ablauf frei machen, junge Bäumchen ausreißen, bevor sie wurzeln.'
              : 'Dichtungen und Schrauben am Dach prüfen, lose Stellen vor dem Winter festmachen.'
      );
      J.winter.push(
        'Schnee nicht liegen lassen, wenn er nass und schwer wird: Zehn Zentimeter Nassschnee wiegen bis zu 40 kg je Quadratmeter. Vom Boden aus mit einem weichen Schieber abziehen, nie auf das Dach steigen.'
      );
    }
    if (hat(/stegplatte/i))
      J.fruehling.push(
        'Stegplatten mit viel Wasser und weichem Schwamm waschen. Kein Scheuermittel, sonst werden sie blind.'
      );
    else if (glashaus)
      J.fruehling.push(
        'Scheiben putzen und die Dichtungen ansehen: Spröde Stellen erneuern, bevor Wasser ins Holz läuft.'
      );
    if (glashaus) {
      J.sommer.push(
        'Ab dem späten Vormittag lüften, bei Hitze außen ein Tuch als Schatten spannen. Ohne Lüftung wird es schnell über 40 °C heiß.'
      );
      J.winter.push('An sonnigen Tagen mittags kurz lüften, damit das Schwitzwasser hinausgeht.');
    }
    if (rinne) {
      J.herbst.push(
        'Wenn das Laub gefallen ist: Rinnen und Fallrohre ausräumen, mit der Gießkanne prüfen, ob es läuft.'
      );
      J.fruehling.push('Rinnen noch einmal ausräumen und die Halter prüfen.');
    }
    if (tonne)
      J.winter.push(
        'Vor dem ersten starken Frost die Regentonnen leeren und das Fallrohr nach außen drehen. Eis sprengt sie.'
      );
    if (hat(/tür/i))
      J.fruehling.push(
        'Türbänder mit einem Tropfen Öl versorgen. Schleift die Tür, erst die Schrauben der Bänder nachziehen.'
      );
    if (stein)
      J.fruehling.push('Platten ablaufen: Kippelt eine, herausnehmen, Splitt nachfüllen, wieder hineinklopfen.');
    if (hat(/fundament/i))
      J.fruehling.push('Nach dem ersten Winter die Wasserwaage anlegen: Hat sich ein Fundament gehoben oder gesetzt?');
    if (pflanzen && glashaus) {
      J.herbst.push(
        'Empfindliche Kübel vor dem ersten Frost hineinholen, nach den Eisheiligen Mitte Mai wieder hinaus.'
      );
      J.winter.push('Thermometer mit kleinster und größter Temperatur ablesen. Zitronen brauchen es frostfrei.');
    }
    if (wasser) {
      J.herbst.push('Laub aus dem Wasser fischen, bevor es absinkt. Pumpe vor dem Frost herausnehmen.');
      J.fruehling.push('Alte Pflanzenteile abschneiden, Folie und Rand ansehen, Pumpe wieder einsetzen.');
    }
    if (ofen && f.strom)
      J.herbst.push(
        'Die Saunasteine herausnehmen, zerbröselte ersetzen und locker neu schichten. Den Fehlerstromschutz mit seiner Taste prüfen.'
      );
    else if (ofen)
      J.herbst.push(
        'Vor dem ersten Feuer: Ofen und Rohr reinigen, Abstände zu Holz prüfen, den Termin mit dem Schornsteinfeger ausmachen.'
      );
    if (o.deck === 'gruen') J.sommer.push('Bei langer Trockenheit das Gründach einmal kräftig wässern.');
    if (!J.sommer.length) J.sommer.push('Einmal in Ruhe rundherum gehen und notieren, was im Herbst zu tun ist.');
    if (!J.winter.length) J.winter.push('Nach Sturm und Tauwetter einmal nachsehen, ob alles fest steht.');
    if (!J.fruehling.length) J.fruehling.push('Nach dem Winter ansehen, ob sich etwas gesetzt oder gelockert hat.');
    if (!J.herbst.length) J.herbst.push('Laub entfernen, damit sich keine Feuchte hält.');
    return [
      { id: 'fruehling', name: 'Frühling', monate: 'März bis Mai', liste: J.fruehling },
      { id: 'sommer', name: 'Sommer', monate: 'Juni bis August', liste: J.sommer },
      { id: 'herbst', name: 'Herbst', monate: 'September bis November', liste: J.herbst },
      { id: 'winter', name: 'Winter', monate: 'Dezember bis Februar', liste: J.winter },
    ];
  }
  return {
    de,
    cm,
    eur,
    kiste,
    stab,
    masse,
    hoelzer,
    istHolz,
    stamm,
    positionen,
    massText,
    packe,
    saege,
    gleiche,
    stangen,
    werkzeug,
    lies,
    material,
    einkauf,
    eigenes: GBLISTE.eigenes, // is „mit eigenem Holz“ worth a word?
    schrittVon,
    ablauf,
    dauer,
    wartet,
    stand,
    haus,
    messen,
    pflege,
    LAGER,
    BLATT,
    ANSCHNITT,
  };
})();
if (typeof window !== 'undefined') window.GBHEFT = GBHEFT;
