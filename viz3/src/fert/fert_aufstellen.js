// ===================== V52: is there room for it – every place of the story set up in a workshop, what one moves oneself, what stands in the rain (FSTELL, pure) =====================
// Falko, 27.12.2026, 11:00: „Dann möchte ich die Maschinen auch umstellen können … Und wenn die Werkstatt zu klein wird, dann muss das natürlich angezeigt werden, beziehungsweise wenn der Platz
// nicht reicht, müssen die Maschinen irgendwie nach draußen gestellt werden. Da muss gegebenenfalls ein Anbau eben drüber, damit die Maschinen nicht nass werden.“
// The ready layouts (fert/fert_werkstatt_lagen.js) were found by a long search for five equipments. With ticks of one's own (fert/fert_baukasten.js) any set of machines may come: what has its
// place there and fits stays, what one has moved oneself stays where one put it, everything else looks for the nearest free floor by the same rules – furniture in no wall, in no gate and in
// nothing else, the floor people and trolleys need left open, no chips within reach of the stove. What finds no floor under a roof stands in the yard until there is a roof for it.
// Coordinates are those of the garden's drawing (fert/fert_werkstatt.js); a place is [x, y, w].
//   FSTELL.aufgabe(W, F, o)     W with its annexes, F the story (FHALLE.folge), o: { ruht: [ids] machines that only stand there, dazu: ['staub'] } → A, handed to the others
//   FSTELL.basis(W, ticks)      the ready layout to begin with: that of today's machines, of the routing place, of the ideas, of the router
//   FSTELL.stelle(A, { basis, hand, fertig: these are the ticks of a ready stage })   → { L: { place: [x, y, w] }, nass: [ids] in the yard, neu: [ids] set up by itself, stoesst: { id: why } one's own places that do not go }
//   FSTELL.prueft(A, L, id, p)  → '' when it may stand there, else why: 'raum' (partly outside), 'wand', 'tor', 'ofen', 'enge' (no floor to work on) or the id of what it touches
//   FSTELL.nah(A, L, id, p, r)  → the nearest place within r metres where it may stand, or null
//   FSTELL.anbauten(W)          → [{ id, name, satz, bau: { m, w, o, name } }] roofs one can add       .mitDach(W, ids) → W with these
//   FSTELL.name(id)             what the place is called
import { FHALLE } from './fert_halle.js';
import { FWERKST } from './fert_werkstatt.js';
export const FSTELL = (() => {
  const { min, max, abs, hypot, round } = Math,
    r2 = v => round(v * 100) / 100,
    drin = (r, R, g) => r[0] >= R[0] - g && r[1] <= R[1] + g && r[2] >= R[2] - g && r[3] <= R[3] + g,
    ueber = (a, b) => min(min(a[1], b[1]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[2], b[2])),
    weit = (r, q) => hypot(max(0, q[0] - r[1], r[0] - q[1]), max(0, q[2] - r[3], r[2] - q[3]));
  // what is no place of the film
  const FUSS = {
      ofen: { moebel: [[-0.35, 0.35, -0.35, 0.35]], frei: [[-0.4, 0.4, 0.35, 0.9]], wagen: [] },
      trocken: { moebel: [[-0.6, 0.6, -0.3, 0.3]], frei: [[-0.5, 0.5, 0.3, 0.8]], wagen: [] },
      schrank: { moebel: [[-0.55, 0.55, -0.25, 0.25]], frei: [[-0.5, 0.5, 0.25, 0.8]], wagen: [] },
      // (one sack, its hose goes to the drum: beside it, not in the way)
      staub: { moebel: [[-0.48, 0.48, -0.26, 0.26]], frei: [[-0.4, 0.4, 0.26, 0.6]], wagen: [] },
    },
    // the scenes the ready layouts have room for
    BEKANNT = {
      platten: ['plattenwagen:einzeln', 'plattenwagen:wagen'],
      leim: ['film', 'leimgeraet', 'blockrund', 'vnut', 'streifenkleben'],
      saege: ['film'],
      trommel: ['film'],
      kreis: ['film', 'scheibeteilen'],
      fraese: ['film'],
      fraesplatz: ['handfraes'],
      bank: ['film', 'feld', 'nachschleifen', 'feingang'],
      wasser: ['spruehen'],
      rauch: ['film', 'grossekiste'],
      oel: ['leisten', 'oelregal'],
      gravur: ['laser:laser'],
      ende: ['pruefen', 'packen:hand', 'packen:platz'],
    },
    DRAUSSEN = { aggregat: 1, karre: 1, holz: 1 }, // (they have their places outside, fert/fert_werkstatt.js looks after them)
    SPAENE = new Set([
      'trommel',
      'kreis',
      'bank',
      'saege',
      'fraesplatz',
      'fraestisch',
      'fraese',
      'format',
      'breitband',
    ]),
    SAUBER = new Set(['oel', 'gravur', 'ende', 'trocken', 'schrank', 'wasser']),
    KLEIN = new Set([
      'bank',
      'ende',
      'gravur',
      'oel',
      'wasser',
      'trocken',
      'schrank',
      'ofen',
      'platten',
      'kreis',
      'staub',
    ]),
    GARAGE = new Set([...SAUBER, 'bank', 'ofen', 'platten']), // what may stand in the garage as well
    NAMEN = { ofen: 'Ofen', trocken: 'Trockenregal', schrank: 'Schrank', staub: 'Absaugung', platten: 'Platten' };
  const name = id => NAMEN[id] || (FHALLE.ORT[id] ? FHALLE.ORT[id].n : id);
  const karre = w => (w[2] % 180 === 90 ? [w[0] - 0.55, w[0] + 0.55, w[1] - 0.32, w[1] + 0.32] : [w[0] - 0.32, w[0] + 0.32, w[1] - 0.55, w[1] + 0.55]); // prettier-ignore
  function form(id, F, ruht) {
    if (FUSS[id]) return FUSS[id];
    if (!FHALLE.ORT[id]) return null;
    const S = FWERKST.szenen(id, F);
    // (a machine nobody uses needs no floor before it)
    return ruht.includes(id) ? { moebel: S[0].moebel, frei: [], wagen: [] } : { moebel: S.flatMap(s => s.moebel), frei: S.flatMap(s => s.frei), wagen: S.map(s => karre(s.wagen)) }; // prettier-ignore
  }
  function aufgabe(W, F, o = {}) {
    const ruht = o.ruht || [],
      R = FWERKST.raeume(W),
      dach = Object.entries(R).filter(([k]) => k !== 'Hof'),
      // (the small workshop: there one works in the yard as today)
      frei = !W.bau.length && W.hof ? [W.hof.slice()] : [],
      B = W.bau[0],
      orte = [...new Set([...F.map(f => f.ort), ...ruht])].filter(id => FHALLE.ORT[id] && !FHALLE.ORT[id].aussen),
      FORM = {};
    const dazu = (o.dazu || []).filter(id => FUSS[id]);
    for (const id of [...orte, 'ofen', 'trocken', 'schrank', ...dazu]) FORM[id] = form(id, F, ruht);
    // the yard before the hall: there stands what has no roof yet
    const hof = W.hof ? W.hof.slice() : [B.m[0] - B.o.w / 2, B.m[0] + B.o.w / 2, B.m[1] + B.o.d / 2 + 0.9, B.m[1] + B.o.d / 2 + 6.6]; // prettier-ignore
    const tore = W.bau
      .filter(b => b.o.sv === 'tor')
      .map(b => {
        const [p, q] = FWERKST.torFeld(b.o);
        return FWERKST.lege([p - 0.1, q + 0.1, b.o.d / 2 - 1.2, b.o.d / 2 + 1.2], b.m, b.w);
      });
    tore.push(FWERKST.lege([-1.25, 1.25, 0.8, 3.1], W.garage, W.garage[2]));
    // who comes after whom, and how often
    const paare = new Map(),
      weg = F.map(f => f.ort).filter((q, i, L) => q !== L[i - 1] && orte.includes(q));
    for (let i = 1; i < weg.length; i++) {
      const k = [weg[i - 1], weg[i]].sort().join('|');
      paare.set(k, (paare.get(k) || 0) + 1);
    }
    if (dazu.includes('staub')) paare.set('staub|trommel', 9);
    return { W, F, wege: o.wege || {}, ruht, dazu, orte, FORM, paare, waende: FWERKST.waende(W), tore, hof, dach: dach.map(q => q[1]), halle: [...dach.filter(([k]) => k !== 'Garage').map(q => q[1]), ...frei], frei }; // prettier-ignore
  }
  function liegt(A, id, p) {
    const f = A.FORM[id];
    if (!f) return null;
    const l = L => L.map(r => FWERKST.lege(r, p, p[2]));
    return { id, p, M: l(f.moebel), P: [...l(f.frei), ...l(f.wagen)] };
  }
  // the block is only tipped over from the gluing table to the mill: these two belong together
  const einer = (a, b) => (a === 'leim' && b === 'saege') || (a === 'saege' && b === 'leim');
  // how much two of them are in each other's way: { hart: they touch, ofen: too near the stove, e: how much of the floor one works on is lost }
  function zwei(q, o) {
    let e = 0;
    if (einer(q.id, o.id)) return { e };
    for (const [s, t] of [
      [q, o],
      [o, q],
    ])
      for (const r of s.M) {
        for (const x of t.M) {
          if (ueber(r, x) > 0.02) return { hart: true, e: 99 };
          if (s.id === 'ofen' && SPAENE.has(t.id) && weit(r, x) < 0.6) return { ofen: true, e: 99 };
        }
        for (const x of t.P) e += 2 * max(0, ueber(r, x));
      }
    return { e };
  }
  // … and by itself: under which roof, in no wall, in no gate. nass: it may stand in the yard
  function allein(A, q, nass) {
    const R = GARAGE.has(q.id) ? [...A.dach, ...A.frei] : A.halle,
      aussen = q.id === 'rauch' || nass,
      in_ = L => q.M.every(r => L.some(k => drin(r, k, 0.13)));
    if (!(aussen ? in_([A.hof]) || (q.id === 'rauch' && !q.M.some(r => A.dach.some(k => ueber(r, k) > 0))) : in_(R))) return { grund: 'raum', e: 99 }; // prettier-ignore
    if (q.M.some(r => A.waende.some(w => ueber(r, w) > 0.09))) return { grund: 'wand', e: 99 };
    if (q.M.some(r => A.tore.some(t => ueber(r, t) > 0.05))) return { grund: 'tor', e: 99 };
    // (how far the floor one works on goes on behind a wall: whoever sawed there stood in it)
    let e = 0;
    for (const r of q.P)
      for (const w of A.waende) {
        if (ueber(r, w) <= 0) continue;
        const i = w[1] - w[0] < w[3] - w[2] ? 0 : 2,
          k = 2 - i,
          vor = q.M[0][i] + q.M[0][i + 1] < w[i] + w[i + 1],
          tief = vor ? r[i + 1] - w[i] : w[i + 1] - r[i];
        e += 3 * max(0, min(tief, r[k + 1] - w[k], w[k + 1] - r[k]));
      }
    return { e };
  }
  const ENG = 0.6; // so much of the floor beside each other is still bearable
  // (the ready layouts were found with finer rules than these: two that stand as such a layout has them are never in each other's way)
  // … as long as what plays there is what they were laid out for: a bath for the oil is larger than the rack
  const wieDa = (A, id) => !!FUSS[id] || A.ruht.includes(id) || FWERKST.szenenNamen(id, A.F).every(k => (BEKANNT[id] || []).includes(k)); // prettier-ignore
  const trau = (A, id, p) => !!A.G && !!p && !!A.G[id] && String(A.G[id]) === String(p) && wieDa(A, id);
  function urteil(A, L, id, p, nass) {
    const q = liegt(A, id, p),
      alt = trau(A, id, p);
    if (!q) return { e: 0 };
    const a = alt ? { e: 0 } : allein(A, q, nass);
    if (a.grund) return a;
    let e = a.e;
    for (const [k, v] of Object.entries(L)) {
      if (k === id || !v || !A.FORM[k] || (alt && trau(A, k, v))) continue;
      const z = zwei(q, liegt(A, k, v));
      if (z.hart) return { grund: k, e: 99 };
      if (z.ofen) return { grund: 'ofen', e: 99 };
      e += z.e;
    }
    return e > ENG ? { grund: 'enge', e } : { e };
  }
  // (nass: it may stand in the yard)
  const prueft = (A, L, id, p, nass = false) => urteil(A, L, id, p, nass).grund || '';
  const wagenVon = (A, id, p) => {
    const f = A.FORM[id],
      w = f && f.wagen[0],
      r = w ? FWERKST.lege(w, p, p[2]) : [p[0], p[0], p[1], p[1]];
    return [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2];
  };
  // all spots of a place on a raster, the best first: near those it works with, its back to a wall
  function stellen(A, L, id, { nass = false, schritt = 0.25, um = null, r = 0 } = {}) {
    const R = um ? [[um[0] - r, um[0] + r, um[1] - r, um[1] + r]] : nass || id === 'rauch' ? [A.hof] : GARAGE.has(id) ? [...A.dach, ...A.frei] : A.halle, // prettier-ignore
      Z = [],
      sah = new Set(),
      f = A.FORM[id],
      hinten = min(...f.moebel.map(m => m[2])),
      nachbarn = [...A.paare].filter(([k]) => k.split('|').includes(id)).map(([k, n]) => [k.split('|').find(q => q !== id), n]).filter(([k]) => L[k]); // prettier-ignore
    for (const [x0, x1, y0, y1] of R)
      for (let x = x0; x <= x1 + 0.01; x += schritt)
        for (let y = y0; y <= y1 + 0.01; y += schritt)
          for (const w of um ? [um[2]] : [0, 90, 180, 270]) {
            const p = [r2(round(x * 20) / 20), r2(round(y * 20) / 20), w],
              k = p.join();
            if (sah.has(k)) continue;
            sah.add(k);
            const u = urteil(A, L, id, p, nass);
            if (u.grund) continue;
            let v = u.e * 6;
            if (um) v += 8 * hypot(p[0] - um[0], p[1] - um[1]);
            else {
              const a = wagenVon(A, id, p);
              for (const [q, n] of nachbarn) {
                const b = wagenVon(A, q, L[q]);
                v += 0.22 * n * (abs(a[0] - b[0]) + abs(a[1] - b[1]));
              }
              const h = FWERKST.lege([-0.3, 0.3, hinten - 0.14, hinten - 0.02], p, w);
              if (!A.waende.some(q => ueber(h, q) > 0)) v += 0.8;
              // dust keeps away from what must stay clean
              if (SPAENE.has(id)) for (const q of SAUBER) if (L[q]) v += 0.25 * max(0, 2.5 - hypot(p[0] - L[q][0], p[1] - L[q][1])); // prettier-ignore
            }
            Z.push({ p, v });
          }
    return Z.sort((a, b) => a.v - b.v);
  }
  const nah = (A, L, id, p, r = 0.8) => {
    if (!prueft(A, L, id, p)) return p;
    const Z = stellen(A, L, id, { um: p, r, schritt: 0.1 });
    return Z.length ? Z[0].p : null;
  };
  // are all ways of the story free for the trolley?
  // (of those that have their place already)
  function wege(A, L) {
    if (!L.saege) return [];
    const W = FWERKST.mit(A.W, { lage: L });
    return FWERKST.plan(
      W,
      'eigen',
      A.wege,
      A.F.filter(f => L[f.ort])
    ).wege.filter(q => !q.frei);
  }
  function basis(W, an) {
    const { a, b, i, p } = W.lage;
    return an.includes('fraese') && b && !['trommel', 'kreis', 'fraesplatz'].some(k => an.includes(k)) ? b : an.includes('fraesplatz') ? p : an.includes('feld') ? i : a; // prettier-ignore
  }
  // what stands under no roof (the smoke belongs outside)
  const imRegen = (A, L) =>
    Object.keys(L).filter(id => id !== 'rauch' && A.FORM[id] && !A.ruht.includes(id) && liegt(A, id, L[id]).M.some(r => !A.dach.some(k => drin(r, k, 0.35)))); // prettier-ignore
  // who is asked first: the mill with its table, what has its place, what is new, what only stands there; last stove and shelves
  function reihe(A, G) {
    const gross = id => A.FORM[id].moebel.reduce((n, r) => n + (r[1] - r[0]) * (r[3] - r[2]), 0),
      rang = id => (id === 'saege' ? 0 : id === 'leim' ? 1 : FUSS[id] ? 5 : A.ruht.includes(id) ? 4 : G[id] ? 2 : 3);
    return (a, b) => rang(a) - rang(b) || gross(b) - gross(a);
  }
  // the first of these spots the trolley gets to, and past which it gets everywhere else (only a few are asked, each a step apart from the ones before)
  function erreichbar(A, L, id, Z) {
    if (!Z.length || !A.F.some(f => f.ort === id)) return Z[0];
    const war = wege(A, L).length,
      sah = [];
    for (const z of Z) {
      if (sah.some(q => q[2] === z.p[2] && hypot(q[0] - z.p[0], q[1] - z.p[1]) < 0.7)) continue;
      if (wege(A, Object.assign({}, L, { [id]: z.p })).length <= war) return z;
      sah.push(z.p);
      if (sah.length >= 9) break;
    }
    return Z[0];
  }
  // no free floor as it is: what is small and stands where one likes makes room (never what one has put there oneself)
  function ruecke(A, L, id, hand) {
    const K = Object.keys(L).filter(k => KLEIN.has(k) && !hand[k] && A.FORM[k]);
    if (!K.length) return null;
    const ohne = Object.fromEntries(Object.entries(L).filter(([k]) => !K.includes(k))),
      Z = stellen(A, ohne, id),
      R = K.sort(reihe(A, L)),
      war = wege(A, L).length;
    let best = null;
    for (const z of Z.filter((q, i) => i % 6 === 0).slice(0, 8)) {
      const N = Object.assign({}, ohne, { [id]: z.p });
      let gut = true;
      for (const k of R.filter(q => !prueft(A, N, q, L[q]))) if (!prueft(A, N, k, L[k])) N[k] = L[k];
      for (const k of R.filter(q => !N[q])) {
        const q = stellen(A, N, k)[0];
        if (!q) {
          gut = false;
          break;
        }
        N[k] = q.p;
      }
      if (!gut) continue;
      const zu = wege(A, N).length;
      if (zu <= war) return N;
      if (!best || zu < best.zu) best = { zu, N };
    }
    return best && best.N;
  }
  function stelle(A, { basis: G = {}, hand = {}, fertig = false } = {}) {
    let L = {};
    A.G = G;
    const stoesst = {},
      neu = [],
      alle = [...A.orte, 'ofen', 'trocken', 'schrank', ...A.dazu].filter(id => A.FORM[id]),
      vonHand = alle.filter(id => hand[id]),
      soll = alle.filter(id => !hand[id] && (G[id] || A.orte.includes(id) || A.dazu.includes(id))).sort(reihe(A, G));
    for (const k of Object.keys(DRAUSSEN)) if (hand[k] || G[k]) L[k] = (hand[k] || G[k]).slice();
    // (the ready layouts were found with finer rules than these: untouched they stand as they are)
    if (fertig && !vonHand.length) {
      for (const id of soll) if (G[id]) L[id] = G[id].slice();
      return { L, nass: imRegen(A, L), neu, stoesst };
    }
    for (const id of vonHand) L[id] = hand[id].slice();
    for (const id of vonHand) {
      const g = prueft(A, L, id, L[id]);
      // (what one has put into the yard oneself stands there)
      if (g && !(g === 'raum' && !urteil(A, L, id, L[id], true).grund)) stoesst[id] = g;
    }
    // what has its place and is in nobody's way keeps it
    const sucht = [];
    for (const id of soll)
      if (G[id] && (!prueft(A, L, id, G[id]) || (id === 'rauch' && !vonHand.length))) L[id] = G[id].slice();
      else sucht.push(id);
    for (const id of sucht) {
      const ort = erreichbar(A, L, id, stellen(A, L, id));
      if (ort) {
        L[id] = ort.p;
        neu.push(id);
        continue;
      }
      if (FUSS[id]) continue; // (no stove, no shelf then)
      const N = A.ruht.includes(id) ? null : ruecke(A, L, id, hand);
      if (N) {
        for (const k of Object.keys(N)) if (String(N[k]) !== String(L[k])) neu.push(k);
        L = N;
        continue;
      }
      const z = stellen(A, L, id, { nass: true })[0];
      if (z) L[id] = z.p;
      else stoesst[id] = 'raum';
    }
    return { L, nass: imRegen(A, L), neu: [...new Set(neu)], stoesst };
  }
  // ---------------------------------------------------------------- a roof more ----------------------------------------------------------------
  const DACH = { dach: 'pult', zu: 'einzeln', sv: 'offen', sh: 'offen', sl: 'offen', sr: 'offen', licht: 'halb', boden: 'kies', farbe: 'grau' }; // prettier-ignore
  function anbauten(W) {
    const B = W.bau[0],
      L = [];
    if (!B) {
      // the small workshop: before today's lean-to, whose front stays open
      const u = FWERKST.unterstand(W);
      L.push({ id: 'vordach', name: 'Vordach am Unterstand', satz: 'Verlängert das Dach nach vorn über den Hof. Die Säge und die Tische davor stehen dann trocken.', bau: { name: 'Vordach', m: [r2((u[0] + u[1]) / 2), r2(u[3] + 1.55)], w: 0, o: Object.assign({}, DACH, { w: r2(u[1] - u[0]), d: 3 }) } }); // prettier-ignore
      L.push({ id: 'hofdach', name: 'Freies Dach im Hof', satz: 'Steht für sich, vier Pfosten und ein leichtes Dach. Später lässt es sich zumauern oder umsetzen.', bau: { name: 'Hofdach', m: [-3, -31.6], w: 0, o: Object.assign({}, DACH, { w: 5, d: 4 }) } }); // prettier-ignore
      return L;
    }
    const vorn = B.m[1] + B.o.d / 2,
      links = B.m[0] - B.o.w / 2;
    if (B.o.sv === 'tor') {
      const [p] = FWERKST.torFeld(B.o),
        b = r2(min(5, B.o.w / 2 + p - 0.15));
      L.push({ id: 'vordach', name: 'Vordach neben dem Tor', satz: 'Lehnt sich vorn an die Halle, gleich neben dem Tor. Am schnellsten gebaut und mit kurzem Weg hinein.', bau: { name: 'Vordach', m: [r2(links + b / 2), r2(vorn + 1.55)], w: 0, o: Object.assign({}, DACH, { w: b, d: 3, sl: 'bretter' }) } }); // prettier-ignore
    }
    // (where a roof stands in the yard already there is no second one)
    if (W.bau.length < 2 || W.bau.every(b => b.anbau || b === B)) L.push({ id: 'hofdach', name: 'Freies Dach im Hof', satz: 'Steht für sich vor der Halle, vier Pfosten und ein leichtes Dach. Hier ist am meisten Platz.', bau: { name: 'Hofdach', m: [r2(B.m[0] - B.o.w / 2 + 2.6), r2(vorn + 5.6)], w: 0, o: Object.assign({}, DACH, { w: 5, d: 4 }) } }); // prettier-ignore
    return L;
  }
  const mitDach = (W, ids = []) => {
    const A = anbauten(W).filter(a => ids.includes(a.id));
    return A.length ? FWERKST.mit(W, { bau: A.map(a => Object.assign({ anbau: a.id }, a.bau)) }) : W;
  };
  return { aufgabe, basis, stelle, prueft, nah, stellen, liegt, anbauten, mitDach, name, SPAENE, SAUBER };
})();
if (typeof window !== 'undefined') window.FSTELL = FSTELL;
