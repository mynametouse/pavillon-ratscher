// ===================== v25-werkstatt (23.12.2026): the machines and the furniture of today's workshop as things of today a draft can change (WSTUECK) =====================
// Falko, 23.12.2026: „Bisher ist sie sehr unflexibel, ich kann hier nichts weiter einstellen. Auch die Blockbandsäge hat immer die gleiche Größe … die würde
// ich gern individuell einstellen können, so wie alle anderen Geräte.“
// garden/workshop.js builds the pieces (WORKS.stk: the band mill, the generator …); here each becomes one of the small things of today (garden/heute_reg.js
// HEUTE, key 'ws-' + its own) – so the garden mode moves, turns and takes them away the way it does with the table and the benches, with the same buttons,
// one „Rückgängig“, saved with the draft (GBAU.state.best['h:ws-…'] = { dx, dy, da, weg, o }). What is different about them, as hooks gbau/gb_bestand.js asks for:
//   H.werk = true           not among GBBEST.dinge() unless asked for ({ werk: true }): an idea for the garden does not clear the workshop away
//   H.typ                   its kind (werk/platz_rein.js TYP), H.wahl what can be chosen (length of the rails …)
//   H.normO(o)              the choices cleaned up, null for „as today“
//   H.recht(c)              its footprint with the change c, in the building where it stands now
//   H.setze(c)              lays it there: group, colliders, size – the rest (stations of the game, sounds, stock) follows with gbbest:geaendert
//   H.zug(dx, dy)           a way on the ground as the draft keeps it: against the building as the plan of the site has it – moved or turned in a draft
//                           the building takes its pieces along
// They are there in today's garden only (phase 0): later the hall of the plan stands with its own layout.
//   WSTUECK.da()            today's workshop is shown         WSTUECK.von(key)   the piece of 'h:ws-saege' (garden/workshop.js) or null
//   WSTUECK.aenderung(key, { x, y, az, o, weg })   the change of the draft that puts it there
//   WSTUECK.kopfFest(key, o, c)   the change that gives the mill other rails without moving the end where its head is parked
import { KERN } from '../core/kern.js';
import { BUILD } from '../core/geo.js';
import { HEUTE } from '../garden/heute_reg.js';
import { SAW_PH, WORKS } from '../garden/workshop.js';
import { WPREIN } from './platz_rein.js';
export const WSTUECK = (() => {
  const { n360, r2 } = WPREIN,
    Bw = () => BUILD.werkstatt,
    da = () => (window.PHASE | 0) < SAW_PH;
  const um = (x, y, grad) => {
    const a = (grad * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    return [x * c - y * s, x * s + y * c];
  };
  // the building's heading as the plan of the site has it (without the draft's change of the building): in it the draft keeps dx, dy
  const grund = () => (window.GBBEST ? window.GBBEST.basis('werkstatt').da : Bw().da),
    imBau = c => um(c.dx || 0, c.dy || 0, -grund());
  let neu = false, // a piece was laid somewhere else: the stations of the game and the sounds have to follow
    grund0 = null;
  function recht(S, c) {
    const f = c ? imBau(c) : [0, 0],
      M = S.masse(WPREIN.voll(S.typ, c && c.o)),
      m = Bw().tf(S.P[0] + f[0], S.P[1] + f[1]);
    return { c: m, az: n360(S.az - ((c && c.da) || 0) - Bw().da), hx: M.w / 2, hy: M.d / 2 };
  }
  function setze(S, c) {
    const f = c ? imBau(c) : [0, 0];
    S.c = c || null;
    S.weg = !!(c && c.weg);
    S.ch = c && (f[0] || f[1] || c.da) ? { dx: f[0], dy: f[1], da: c.da || 0 } : null;
    S.o = WPREIN.voll(S.typ, c && c.o);
    if (S.baue) S.baue(S.o);
    WORKS.legen(S);
    neu = true;
  }
  function an(S) {
    const T = WPREIN.TYP[S.typ];
    // (a bench has the measures it was built with; the kind reckons with them)
    if (!S.masse) S.masse = S.mass ? o => T.masse(Object.assign({}, S.mass, o)) : T.masse;
    if (S.mass)
      S.eigen = Object.assign({}, T, {
        masse: S.masse,
        frei: o => T.frei(Object.assign({}, S.mass, o)),
      });
    S.o = WPREIN.voll(S.typ);
    const H = {
      key: 'ws-' + S.key,
      name: S.name,
      art: 'maschine',
      typ: S.typ,
      werk: true,
      root: S.g,
      fest: false,
      col: [0, 0],
      walk: [0, 0],
      seats: [],
      S,
      wahl: T.wahl || null,
      get c() {
        return Bw().tf(S.P[0], S.P[1]);
      },
      get r0() {
        return recht(S, null);
      },
      normO(o) {
        const n = WPREIN.optNorm(S.typ, o);
        return Object.keys(n).length ? n : null;
      },
      recht: c => recht(S, c),
      setze: c => setze(S, c),
      zug(dx, dy) {
        const e = window.GBBEST && window.GBBEST.aend('werkstatt');
        return e && e.da ? um(dx, dy, -e.da) : [dx, dy];
      },
    };
    HEUTE.set(H.key, H);
    S.H = H;
    return H;
  }
  for (const S of WORKS.stk.values()) an(S);
  // everything of a change is applied: what follows the layout goes along (once, not with every step of a drag)
  function folgen() {
    // (the plan of the site turned the building itself: the draft's ways are kept in its heading)
    const g = grund();
    if (grund0 !== null && g !== grund0) for (const S of WORKS.stk.values()) if (S.c) setze(S, S.c);
    grund0 = g;
    if (!neu) return;
    neu = false;
    WORKS.umgestellt();
  }
  KERN.on('gbbest:geaendert', folgen);
  const von = key => {
    const H = typeof key === 'string' && HEUTE.get(key.replace(/^h:/, ''));
    return (H && H.werk && H.S) || null;
  };
  function kopfFest(key, o, c) {
    const S = von(key),
      a = WPREIN.voll(S.typ, c && c.o).l,
      b = WPREIN.voll(S.typ, o).l,
      // half of what goes away, towards the parked head (+x of the piece: heading az − da − the building's as the plan of the site has it)
      w = (n360(S.az - ((c && c.da) || 0) - grund()) * Math.PI) / 180;
    return Object.assign({ dx: 0, dy: 0, da: 0, weg: false }, c, {
      dx: r2(((c && c.dx) || 0) + (Math.sin(w) * (a - b)) / 2),
      dy: r2(((c && c.dy) || 0) + (Math.cos(w) * (a - b)) / 2),
      o,
    });
  }
  // the change that puts the piece's middle at x, y (metres of the garden) with heading az, with these choices – what is not given stays as it is in the draft
  function aenderung(key, v) {
    const S = von(key),
      B = Bw(),
      c = Object.assign({ dx: 0, dy: 0, da: 0, weg: false }, window.GBBEST && window.GBBEST.aend('h:ws-' + S.key));
    if (v.o) c.o = Object.assign({}, WPREIN.voll(S.typ, c.o), v.o);
    if (v.weg !== undefined) c.weg = !!v.weg;
    if (Number.isFinite(v.az)) c.da = r2(n360(S.az - B.da - v.az + 180) - 180);
    if (Number.isFinite(v.x) && Number.isFinite(v.y)) {
      // back into the workshop as built, then into the heading the draft keeps its ways in
      const q = um(v.x - B.pivot[0] - B.dx, v.y - B.pivot[1] - B.dy, -B.da),
        f = um(q[0] + B.pivot[0] - S.P[0], q[1] + B.pivot[1] - S.P[1], grund());
      [c.dx, c.dy] = f.map(r2);
    }
    return c;
  }
  return { an, da, von, kopfFest, aenderung, um, recht, grund };
})();
window.WSTUECK = WSTUECK;
