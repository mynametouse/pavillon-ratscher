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
//   WSTUECK.dach(ab)        the sheets of the lean-to's roof off (one looks in from above)        WSTUECK.haus(weg)   the lean-to alone taken down
//   WSTUECK.leihe(an)       … and while a film plays with its parts (gg/gg_werkbau.js)
//   WSTUECK.aenderung(key, { x, y, az, o, weg })   the change of the draft that puts it there
//   WSTUECK.kopfFest(key, o, c)   the change that gives the mill other rails without moving the end where its head is parked
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD, COL, WALK } from '../core/geo.js';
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
  // v29: the band mill in the garden mode is the small one that really stands there, in the game – and in the later phases of the plan – the large one
  // (WPREIN.SAEGE.voll); its middle lies elsewhere then
  let imGarten = false,
    modus = false;
  const volle = (S, o) => (S.saege ? WPREIN.SAEGE.voll(o, imGarten) : WPREIN.voll(S.art, o)),
    mitte = (S, o) => (S.saege ? [S.P0[0], S.P0[1] - WPREIN.SAEGE.vor(o, imGarten)] : S.P);
  const grund = () => (window.GBBEST ? window.GBBEST.basis('werkstatt').da : Bw().da),
    imBau = c => um(c.dx || 0, c.dy || 0, -grund());
  let neu = false, // a piece was laid somewhere else: the stations of the game and the sounds have to follow
    grund0 = null;
  function recht(S, c) {
    const f = c ? imBau(c) : [0, 0],
      M = S.masse(volle(S, c && c.o)),
      P = mitte(S, c && c.o),
      m = Bw().tf(P[0] + f[0], P[1] + f[1]);
    return { c: m, az: n360(S.az - ((c && c.da) || 0) - Bw().da), hx: M.w / 2, hy: M.d / 2 };
  }
  function setze(S, c) {
    const f = c ? imBau(c) : [0, 0];
    S.c = c || null;
    S.weg = !!(c && c.weg);
    S.ch = c && (f[0] || f[1] || c.da) ? { dx: f[0], dy: f[1], da: c.da || 0 } : null;
    S.o = volle(S, c && c.o);
    S.P = mitte(S, c && c.o);
    if (S.baue) S.baue(S.o);
    WORKS.legen(S);
    neu = true;
  }
  const KLEINWAHL = {
    bau: {
      name: 'Bauart',
      werte: ['klein', 'gross'],
      namen: { klein: 'Klein, für Blöcke', gross: 'Groß, für Stämme' },
    },
    l: { name: 'Schienen', einheit: 'm', werte: WPREIN.SAEGE.LK },
    antrieb: { name: 'Strom', werte: ['strom230', 'strom'], namen: { strom230: '230 V', strom: '400 V' } },
  };
  // the mill's choices as a draft keeps them: nothing for the one that stands there (g: what was put right of it; alles: not read yet, keep all of it). A draft from
  // before 24.12.2026 stays as it was written: WPREIN.SAEGE.voll reads it
  function saegeNorm(o, g, alles) {
    const { voll, KLEIN, LK, HEUTE } = WPREIN.SAEGE,
      W = WPREIN.TYP['ws-blockbandsaege'].wahl,
      n = {};
    if (!o || typeof o !== 'object') return null;
    if (!o.bau && !LK.includes(o.l)) {
      const ist = voll(g, false);
      for (const k of Object.keys(W)) if (W[k].werte.includes(o[k]) && (alles || o[k] !== ist[k])) n[k] = o[k];
      return Object.keys(n).length ? n : null;
    }
    const v = voll(o, true);
    if (v.bau === 'gross') for (const k of Object.keys(W)) if (!W[k].werte.includes(v[k])) v[k] = HEUTE[k];
    if (!alles && JSON.stringify(v) === JSON.stringify(voll(g, true))) return null;
    if (v.bau === 'klein')
      return Object.assign(n, { bau: 'klein', l: v.l }, v.antrieb !== KLEIN.antrieb && { antrieb: v.antrieb });
    return { bau: 'gross', l: v.l, durch: v.durch, antrieb: v.antrieb, stand: v.stand };
  }
  function an(S) {
    const T = WPREIN.TYP[S.typ];
    S.saege = S.typ === 'ws-blockbandsaege';
    S.P0 = S.P.slice();
    // a bench has the measures it was built with, and others to choose
    S.art = S.typ === 'ws-werkbank' && S.mass ? { o: S.mass, wahl: WPREIN.bankWahl(S.mass) } : S.typ;
    // (a bench has the measures it was built with; the kind reckons with them)
    if (!S.masse) S.masse = S.mass ? o => T.masse(Object.assign({}, S.mass, o)) : T.masse;
    if (S.mass)
      S.eigen = Object.assign({}, T, {
        masse: S.masse,
        frei: o => T.frei(Object.assign({}, S.mass, o)),
      });
    S.o = volle(S);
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
      get wahl() {
        if (S.saege && imGarten) return S.o.bau === 'klein' ? KLEINWAHL : Object.assign({ bau: KLEINWAHL.bau }, T.wahl);
        return (S.art.wahl || T.wahl) ?? null;
      },
      // as today
      get o0() {
        return volle(S);
      },
      get c() {
        return Bw().tf(S.P[0], S.P[1]);
      },
      get r0() {
        return recht(S, null);
      },
      normO(o, g, alles) {
        if (S.saege) return saegeNorm(o, g, alles);
        const n = WPREIN.optNorm(S.art, o, g, alles);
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
  // ---------------- the lean-to itself taken down: posts, roof, walls and what hangs on them – the machines stay where they are ----------------
  const NIE = 1e9; // a phase no game reaches
  const T = { netze: null, dach: false, col: null };
  // the nets of today's building: no piece's, not the mill's, the generator's or the game's own things; the models on its walls (they hang on the scene)
  function netze() {
    if (T.netze) return T.netze.concat(modelle());
    const out = [],
      geh = o => {
        for (const k of o.children) {
          const u = k.userData;
          if (u.eigen || u.mergeRoot || u.glb) continue;
          if (k.isMesh && (u.merged || u.haus2) && u.phEnd === SAW_PH) out.push(k);
          else if (!k.isMesh && k.name !== 'werk') geh(k);
        }
      };
    geh(Bw().root);
    T.netze = out;
    return out.concat(modelle());
  }
  const modelle = () => {
    const mit = new Set([...WORKS.stk.values()].flatMap(S => S.items || [])),
      out = [];
    for (const it of Bw().items)
      if (it.root && it.root.userData.phEnd === SAW_PH && !mit.has(it)) it.root.traverse(o => o.isMesh && out.push(o));
    return out;
  };
  const blech = o => WORKS.T0.dach.includes(o.material);
  // v51: two may take it down: the draft (haus: Bw().weg) and a film (leihe). Each has a word of its own, so a film that is left half-way gives back what the draft has. It used to speak for the
  // draft: closed while it played, the lean-to stayed away until the page was loaded again
  let film = false;
  const fortJetzt = () => !!Bw().weg || film;
  // (a layer no camera draws and no ray meets: the visibility belongs to the construction phases)
  function zeigen() {
    const weg = fortJetzt();
    // (the hall of the later phases belongs to the same group: a draft without the workshop has none of it)
    Bw().root.visible = !(Bw().weg && !da());
    for (const o of netze()) {
      // (what is drawn from near only – tools on the wall, chips, footprints – is switched on again by core/assets.js CULL and render/fern.js: they ask `fort` first)
      const fort = (o.userData.fort = weg || (T.dach && blech(o)));
      o.layers.mask = fort ? 0 : 1;
    }
    markDirty(true);
  }
  function dach(ab) {
    if (T.dach === !!ab) return;
    T.dach = !!ab;
    WORKS.ansehen(!!ab); // (the tarpaulins too)
    zeigen();
  }
  // V52: … and the wood under it, rafters, battens, plates: cut out of the building's nets the first time somebody wants to look past them
  let gebaelk;
  function balken(ab) {
    if (!ab && !gebaelk) return;
    if (gebaelk === undefined)
      gebaelk = window.WLOESEN.heraus(Bw().root, { kasten: [[-6.4, 2, -41.4, -37, 1.9, 3.4]], stoff: WORKS.T0.bau.holz }, Bw().pivot); // prettier-ignore
    if (gebaelk) gebaelk.visible = !ab;
    markDirty(true);
  }
  // gbau/gb_bestand.js wegSetzen asks this for the workshop (B.nurHaus)
  function haus(weg) {
    const B = Bw();
    if (!!B.weg === !!weg) return false;
    B.weg = !!weg;
    neu = true; // (what the game keeps on its walls follows)
    raeume();
    return true;
  }
  function leihe(an) {
    if (film === !!an) return false;
    film = !!an;
    raeume();
    return true;
  }
  function raeume() {
    const B = Bw(),
      weg = fortJetzt();
    // every piece out of the building's nets first
    if (weg) WORKS.loese();
    if (!T.col) {
      const eigen = new Set([...WORKS.stk.values()].flatMap(S => S.cols || []));
      T.col = [];
      COL.forEach((e, i) => {
        if (e && e[8] === SAW_PH && !eigen.has(i) && e[9] && B.rotSet.has(e[9])) T.col.push([e, 7, e[7]]);
      });
      for (const e of WALK) if (e && e[7] === SAW_PH && e[9] && B.rotSet.has(e[9])) T.col.push([e, 6, e[6]]);
    }
    for (const [e, i, v] of T.col) e[i] = weg ? NIE : v;
    zeigen();
  }
  Bw().nurHaus = haus;
  // (a model of its walls that was still on its way when it was taken down)
  Bw().nach = () => fortJetzt() && modelle().some(o => !o.userData.fort) && zeigen();
  // (render/nah_heute.js reads nails and joints back from the nets: again when a piece has left them)
  Bw().stand = () => (window.WLOESEN ? window.WLOESEN.n : 0);
  // what the advisers and the plan read as its ground plan: as soon as a draft changes the workshop, today's lean-to and what stands outside it – until
  // then the plan's own rectangles, as always
  const geaendert = () => da() && [...WORKS.stk.values()].some(S => S.ch || S.weg || (S.c && S.c.o));
  Bw().jetzt = () => {
    if (!geaendert() || Bw().weg) return null;
    const m = Bw().tf(-2.2, -39.25),
      R = [{ c: m, az: n360(90 - Bw().da), hx: 3.4, hy: 1.25 }];
    for (const S of WORKS.stk.values()) if (!S.weg && !drin(S)) R.push(recht(S, S.c));
    return R;
  };
  // its middle lies under the roof of today
  const drin = S => {
    const p = S.tf(S.P[0], S.P[1]);
    return p[0] > -5.6 && p[0] < 1.2 && p[1] > -40.5 && p[1] < -38;
  };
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
  function welcheSaege() {
    const an = modus && da();
    if (imGarten === an) return;
    imGarten = an;
    for (const S of WORKS.stk.values()) if (S.saege) setze(S, S.c);
    folgen();
  }
  KERN.on('gg:modus', e => {
    modus = !!e.on;
    welcheSaege();
  });
  KERN.on('phase', welcheSaege);
  const von = key => {
    const H = typeof key === 'string' && HEUTE.get(key.replace(/^h:/, ''));
    return (H && H.werk && H.S) || null;
  };
  function kopfFest(key, o, c) {
    const S = von(key),
      vor = q => (S.saege ? WPREIN.SAEGE.vor(q, imGarten) : 0),
      // half of what goes away, towards the parked head (+x of the piece: heading az − da − the building's as the plan of the site has it)
      weg = (S.o.l - volle(S, o).l) / 2 + vor(S.c && S.c.o) - vor(o),
      w = (n360(S.az - ((S.c && S.c.da) || 0) - grund()) * Math.PI) / 180;
    return Object.assign({ dx: 0, dy: 0, da: 0, weg: false }, c, {
      dx: r2(((c && c.dx) || 0) + Math.sin(w) * weg),
      dy: r2(((c && c.dy) || 0) + Math.cos(w) * weg),
      o,
    });
  }
  // … a bench other measures without moving its back edge (away from the front: heading az − 90°)
  function rueckenFest(key, o, c) {
    const S = von(key),
      a = S.o.d,
      b = WPREIN.voll(S.art, o).d,
      w = (n360(S.az - 90 - ((S.c && S.c.da) || 0) - grund()) * Math.PI) / 180;
    return Object.assign({ dx: 0, dy: 0, da: 0, weg: false }, c, {
      dx: r2(((c && c.dx) || 0) + (Math.sin(w) * (b - a)) / 2),
      dy: r2(((c && c.dy) || 0) + (Math.cos(w) * (b - a)) / 2),
      o,
    });
  }
  // a place in the garden as the workshop was built
  function zurueck(x, y) {
    const B = Bw(),
      q = um(x - B.pivot[0] - B.dx, y - B.pivot[1] - B.dy, -B.da);
    return [q[0] + B.pivot[0], q[1] + B.pivot[1]];
  }
  // the change that puts the piece's middle at x, y (metres of the garden) with heading az, with these choices – what is not given stays as it is in the draft
  // (ganz: from where the workshop was built with it, not from where it really stands – „Als Heute übernehmen“, GBBEST.basis)
  function aenderung(key, v, ganz) {
    const S = von(key),
      B = Bw(),
      k = 'h:ws-' + S.key,
      g = (!ganz && window.GBBEST && window.GBBEST.basis(k)) || { dx: 0, dy: 0, da: 0 },
      c = Object.assign({ dx: 0, dy: 0, da: 0, weg: false }, window.GBBEST && window.GBBEST.aend(k));
    if (v.o) c.o = Object.assign({}, S.o, v.o);
    if (v.weg !== undefined) c.weg = !!v.weg;
    if (Number.isFinite(v.az)) c.da = r2(n360(S.az - B.da - v.az - g.da + 180) - 180);
    if (Number.isFinite(v.x) && Number.isFinite(v.y)) {
      // back into the workshop as built, then into the heading the draft keeps its ways in
      const q = zurueck(v.x, v.y),
        p = mitte(S, c.o),
        f = um(q[0] - p[0], q[1] - p[1], grund());
      c.dx = r2(f[0] - g.dx);
      c.dy = r2(f[1] - g.dy);
    }
    return c;
  }
  // a draft's change as the workshop was built: { dx, dy, da } in its own frame
  const alsGebaut = c => {
    const f = imBau(c);
    return { dx: r2(f[0]), dy: r2(f[1]), da: c.da || 0 };
  };
  return {
    an,
    da,
    von,
    imBau: alsGebaut,
    zurueck,
    kopfFest,
    rueckenFest,
    aenderung,
    um,
    recht,
    grund,
    dach,
    dachAb: () => T.dach,
    balken,
    haus,
    leihe,
    netze, // v45-aufbau: what the lean-to itself is made of (gg/gg_werkbau.js takes it apart)
    geaendert,
  };
})();
window.WSTUECK = WSTUECK;
