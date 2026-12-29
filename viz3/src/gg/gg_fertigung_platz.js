// ===================== natur-fertigung 15: „Einrichten“ – a stage set into the garden in one step (GGFPLATZ) =====================
// V42 (Falko, 25.12.2026: „Auch diese ganzen Trockenschränke und Wässerschränke und so weiter müssen ja irgendwo stehen … Das hilft mir nicht für die spätere Planung“): one click sets what
// the film „Vom Block zum Brett“ shows, where it shows it – the same ground plan (gg/gg_fertigung_halle.js), a thing of the planner for every place (FPLATZ.DING) –, a roof over what needs one
// (fert/fert_vorschlag.js), the two carts. What stands in the garden already stays where it is; one „Rückgängig“ takes all of it back. The film then finds the things again, wherever one
// has moved them. The view goes there, a thin line on the ground shows the way of the wood. Another stage takes the place of the one before.
//   GGFPLATZ.richte(stufe, { dach })  → { n, keys, V } or null (no mill, no room); dach: 'noetig' | 'alles' | 'plane' (none, tarpaulins)
//   GGFPLATZ.entwurf(stufe, { dach, vor })     the stage reckoned for this garden: FVORSCHLAG.bau, nothing is set        .braucht(stufe)  its things [[typ, o] …]
//   GGFPLATZ.fraese()          the router alone under a roof of its own, if there is none yet → its id
//   GGFPLATZ.steht()           what was set last and still stands: { stufe, keys, n, dach } or null          .weg()   take it away        .linie(on)
import * as THREE from 'three';
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD } from '../core/geo.js';
import { P, floorAt } from '../game/walkable.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GARAGE } from '../garden/garage.js'; // V48
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GPLAN } from '../gplan/gplan.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { FVORSCHLAG } from '../fert/fert_vorschlag.js';
import { GGFDACH } from './gg_fertigung_dach.js';
import { GGFHALLE } from './gg_fertigung_halle.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
export const GGFPLATZ = (() => {
  const { min, max, PI } = Math,
    rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  // ---------------------------------------------------------------- the place ----------------------------------------------------------------
  function umrisse(ohne = []) {
    const L = [];
    for (const it of GBAU.state.items || []) {
      if (ohne.includes('g:' + it.id)) continue;
      const T = GBKAT.typ(it.typ),
        o = T ? GBKAT.opts(it.typ, it.o) : null;
      if (!o || !(o.w > 0) || !(o.d > 0) || it.typ === 'rasen' || it.typ === 'wiese') continue;
      L.push(WPREIN.viereck(it, [-o.w / 2, o.w / 2, -o.d / 2, o.d / 2]));
    }
    // the machines of today, wherever the draft has moved them
    for (const e of WPLATZ.liste())
      if (e.heute && !e.weg) L.push(WPREIN.viereck(e, [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2]));
    return L;
  }
  // today's small things – a young tree, a planting hole, a bench – as outlines: better not under a roof
  const kleines = () =>
    window.GBBEST && GBBEST.dinge
      ? GBBEST.dinge()
          .filter(d => !d.weg && !d.fehlt && d.r)
          .map(d => WPREIN.viereck({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [-d.r.hx, d.r.hx, -d.r.hy, d.r.hy]))
      : [];
  // the garden with its hedge (garden/trees.js), as the search for a place and for a view wants it
  const ort0 = () =>
    Object.assign({}, GPLAN.site ? GPLAN.site() : {}, {
      busch: (window.BAUMLISTE || []).filter(t => /^bush/.test(t.kind)).map(t => [t.x, t.y, t.r, t.h]),
    });
  function nahe() {
    // (near the workshop as it is, not near the hall that was set here before and goes away now)
    const G = WPLATZ.gebaeude(),
      mein = (da() || { keys: [] }).keys;
    if (G && !mein.includes(G.key)) return [G.x, G.y];
    const e = WPLATZ.liste().find(q => !q.weg && !mein.includes(q.key));
    if (e) return [e.x, e.y];
    const B = BUILD && BUILD.werkstatt;
    return B && B.tf ? B.tf(-2.2, -38) : [0, -10];
  }
  function suche(id, ohne) {
    const A = FPLATZ.aufstellung(id),
      S = ort0(),
      frage = {
        w: A.w,
        d: A.d,
        nahe: nahe(),
        items: umrisse(ohne),
        klein: kleines(),
        // along the garden's own directions, as its buildings stand; the open side to the south first
        az: [270, 180, 0, 90].map(a => WPREIN.n360(a + (S.achse || 0))),
      };
    // (a yard before the hall: wood comes and goes there, and one sees into it)
    frage.vor = id === 'fraese' ? 2.6 : 7;
    // first with three metres to the neighbour, as a roof has to keep; then where there is room at all
    return (
      FPLATZ.finde(S, frage) ||
      FPLATZ.finde(S, Object.assign({}, frage, { vor: min(4, frage.vor) })) ||
      FPLATZ.finde(S, Object.assign({}, frage, { rand: 0.8, vor: 2, weit: 40 }))
    );
  }
  const halle = A =>
    GBKAT.typ('werkschuppen')
      ? {
          typ: 'werkschuppen',
          o: Object.assign({ h: 2.6, zu: 'drei', licht: 'halb', boden: 'beton' }, A && A.stark && { stark: A.stark }),
        }
      : A
        ? { typ: 'platten', o: {} }
        : null;
  // ---------------------------------------------------------------- the stage of the film in this garden ----------------------------------------------------------------
  const wegeVon = id => (id === K.jetzt() ? K.wege() : (FABLAUF.stufeVon(id) || { wege: K.wege() }).wege);
  // the ground plan the film has of it beside the mill P, without the things `ohne`
  function plan(P, id, ohne) {
    const wege = wegeVon(id),
      E = K.E(wege);
    return GGFHALLE.grundriss(P, FVORSCHLAG.geschichte(E.B, wege, { E }), wege, { stufe: id, platz: window.GGFWERK ? window.GGFWERK.platz : () => null, fraese: true, ohne }); // prettier-ignore
  }
  function entwurf(id, { dach = 'noetig', vor = null, ohne } = {}) {
    const P = window.GGFBLOCK && window.GGFBLOCK.ort();
    if (!P) return null;
    const alt = da(),
      // (what an earlier „Einrichten“ has set goes away; looked at again it is taken as it stands now)
      fort = ohne || (alt && alt.stufe !== id ? alt.keys : []),
      E = K.E(wegeVon(id)),
      G = plan(P, id, fort),
      // (the roofs of an „Einrichten“ are not built yet: they count as what they cost)
      D = GGFDACH.daecher(ohne || (alt ? alt.keys : [])),
      N = WPREIN.lokal(P, P.x, P.y + 1);
    return Object.assign(FVORSCHLAG.bau({ E, stufe: id, plan: G.plan, F: G.F, wahl: dach, da: GGFDACH.lokal(P, D), baum: GGFDACH.baeume(P), vor }), { P, nord: (Math.atan2(N[0], N[1]) * 180) / PI, G }); // prettier-ignore
  }
  // its things in the garden's frame: the roofs, a yard of slabs where it is larger than they are, machines, carts
  function sachen(V) {
    const { P, plan, F, J } = V,
      hin = q => {
        const p = WPREIN.welt(P, q.x, q.y);
        return { typ: q.typ, o: q.o, x: WPREIN.r2(p[0]), y: WPREIN.r2(p[1]), az: WPREIN.r2(WPREIN.n360(P.az + q.az)) };
      },
      fest = V.boden.art,
      D = V.dach.L.map(q => {
        const p = hin({ x: q.x, y: q.y, az: q.q ? 90 : 0 });
        return GGFDACH.dach({ ...p, w: q.w, d: q.d }, fest);
      }),
      hof = fest === 'platten' ? rest([plan.rahmen], [...V.da, ...V.dach.L.map(q => q.r)]) : [],
      L = FPLATZ.stelle(plan, F, J.wege, V.G.dinge),
      // (where the plan has no quiet corner for a cart it stays where its last way ends)
      ecke = was => (plan.park || {})[was] || (plan.ort[was === 'block' ? 'vortisch' : F[F.length - 1].ort] || {}).wagen, // prettier-ignore
      wagen = [['bretter', true], ['block', /^(hub|mass)$/.test(J.wege.saegen) || !nahAmGleis(plan)]] // prettier-ignore
        .filter(([was, ja]) => ja && ecke(was) && !hatWagen(was, V))
        .flatMap(([was]) => {
          const [x, y, az] = ecke(was);
          return FPLATZ.dinge('park:' + was).map(e =>
            Object.assign({ typ: e.typ, o: e.o }, FPLATZ.da({ x, y, az }, e))
          );
        });
    const M = L.map(hin);
    return [
      ...D,
      ...hof.map(r => hin({ typ: 'platten', x: (r[0] + r[1]) / 2, y: (r[2] + r[3]) / 2, az: 0, o: { w: r[1] - r[0], d: r[3] - r[2] } })), // prettier-ignore
      ...M,
      ...wagen.map(q => ruecke(hin(q), M, V)),
    ];
  }
  // the plan knows what of a machine is in the way, the planner only the rectangle round it: a cart that would wait in a corner of one steps aside, off the ways
  function ruecke(c, M, V) {
    const ecken = (q, r) => {
        const m = GBKAT.typ(q.typ).masch.masse(GBKAT.opts(q.typ, q.o));
        return WPREIN.viereck(q, [-m.w / 2 - r, m.w / 2 + r, -m.d / 2 - r, m.d / 2 + r]);
      },
      A = M.map(q => ecken(q, 0)),
      W = V.wege.flatMap(w => w.P).map(p => WPREIN.welt(V.P, p[0], p[1])),
      stoert = q => (k => A.some(a => WPREIN.schnitt(k, a) > 0.002))(ecken(q, 0.04));
    if (!stoert(c)) return c;
    for (let r = 0.2; r < 3; r += 0.2)
      for (let i = 0; i < 12; i++) {
        const w = (i * PI) / 6,
          q = Object.assign({}, c, { x: WPREIN.r2(c.x + r * Math.cos(w)), y: WPREIN.r2(c.y + r * Math.sin(w)) });
        if (!stoert(q) && !W.some(p => Math.hypot(p[0] - q.x, p[1] - q.y) < 0.6)) return q;
      }
    return c;
  }
  const nahAmGleis = plan => !!plan.ort.leim && Math.hypot(plan.ort.leim.x + 2.65, plan.ort.leim.y) < 0.6,
    // (a cart of one's own stands somewhere already)
    hatWagen = (was, V) => (GBAU.state.items || []).some(it => it.typ === FPLATZ.dinge('park:' + was)[0].typ && !V.ohne.includes('g:' + it.id)); // prettier-ignore
  // what is left of the rectangles R without those of D: the larger pieces of it
  function rest(R, D) {
    for (const g of D)
      R = R.flatMap(r => {
        const s = [max(r[0], g[0]), min(r[1], g[1]), max(r[2], g[2]), min(r[3], g[3])];
        if (!(s[1] - s[0] > 0.02 && s[3] - s[2] > 0.02)) return [r];
        return [[r[0], s[0], r[2], r[3]], [s[1], r[1], r[2], r[3]], [s[0], s[1], r[2], s[2]], [s[0], s[1], s[3], r[3]]]; // prettier-ignore
      });
    return R.filter(r => r[1] - r[0] > 1 && r[3] - r[2] > 0.8)
      .sort((a, b) => (b[1] - b[0]) * (b[3] - b[2]) - (a[1] - a[0]) * (a[3] - a[2]))
      .slice(0, 4);
  }
  // ---------------------------------------------------------------- set, take away ----------------------------------------------------------------
  // (what one has moved since is one's own: it stays when another stage comes)
  const da = () => {
    const s = K.Z.steht;
    if (!s || !Array.isArray(s.keys)) return null;
    const keys = s.keys.filter(k => {
      const it = GBAU.state.items.find(q => 'g:' + q.id === k[0]);
      return it && it.typ === k[1];
    });
    return keys.length > 2
      ? {
          stufe: s.stufe,
          keys: keys.map(k => k[0]),
          n: keys.filter(k => /^(ws|fert)-/.test(k[1]) && k[1] !== 'fert-zelt').length,
          dach: keys.some(k => k[1] === 'werkschuppen'),
        }
      : null;
  };
  const versetzt = () =>
      ((K.Z.steht || {}).keys || [])
        .filter(k => {
          const it = GBAU.state.items.find(q => 'g:' + q.id === k[0]);
          return it && k.length > 3 && Math.hypot(it.x - k[2], it.y - k[3]) > 0.05;
        })
        .map(k => k[0]),
    merke = (id, keys) => {
      K.Z.steht = id
        ? {
            stufe: id,
            keys: keys.map(k => {
              const it = GBAU.state.items.find(q => 'g:' + q.id === k) || {};
              return [k, it.typ, it.x, it.y];
            }),
          }
        : null;
      K.merke();
    };
  function richte(id, { dach: wahl = 'noetig' } = {}) {
    const alt = da(),
      eigen = versetzt(),
      ohne = alt ? alt.keys.filter(k => !eigen.includes(k)) : [],
      V = entwurf(id, { dach: wahl, ohne });
    if (!V) return null;
    V.ohne = ohne;
    const neu = sachen(V),
      keys = WPLATZ.setzeAlle([...ohne.map(key => ({ key, weg: true })), ...neu], 'Fertigung einrichten').slice(ohne.length); // prettier-ignore
    if (!keys.length) return null;
    GB3D.sync(GBAU.state.items);
    merke(id, keys);
    const { rahmen: r } = V.plan,
      m = WPREIN.welt(V.P, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2);
    blick({ x: m[0], y: m[1], az: V.P.az }, { w: r[1] - r[0], d: r[3] - r[2], rundum: true });
    linie(true);
    dach(true);
    return { n: neu.filter(q => /^(ws|fert)-/.test(q.typ)).length, keys, V };
  }
  function weg() {
    const alt = da();
    linie(false);
    if (alt)
      WPLATZ.setzeAlle(
        alt.keys.map(key => ({ key, weg: true })),
        'Fertigung weggeräumt'
      );
    merke(null);
  }
  // the router put up near the workshop, under a roof of its own → its id; 0: no room free, one has to put it down oneself
  function fraese() {
    const it = (GBAU.state.items || []).find(q => q.typ === 'fert-fraese');
    if (it) return it.id;
    const A = FPLATZ.aufstellung('fraese'),
      ort = suche('fraese', []);
    if (!ort) return 0;
    const keys = WPLATZ.setzeAlle(FPLATZ.setze('fraese', ort, { halle: halle(A) }), 'Portalfräse aufgestellt');
    GB3D.sync(GBAU.state.items);
    const id = +String(keys[keys.length - 1]).slice(2);
    return GBAU.state.items.some(q => q.id === id) ? id : 0;
  }
  // ---------------------------------------------------------------- the view goes there ----------------------------------------------------------------
  const F = { an: false, t: 0, von: null, nach: null, zu: 0 }; // zu: the share of what one cannot see from there
  function blick(ort, A) {
    const GG = rahmen();
    if (!GG) return;
    const // the sheet covers the left: what one shall see goes into the middle of the rest
      blatt = document.getElementById('ggfertigung'),
      W = stage.clientWidth || 1,
      L = blatt && !blatt.hidden && blatt.offsetWidth ? blatt.offsetLeft + blatt.offsetWidth : 0,
      // seen from the open side, half from above, where no crown stands before it; what is open all round is looked at from whichever side is free
      von = q => FPLATZ.blick(ort0(), Object.assign({}, ort, { az: WPREIN.n360(ort.az + q) }), { w: q % 180 ? A.d : A.w, d: q % 180 ? A.w : A.d, r: max(9.5, A.w * 1.22), seite: (L / W) * Math.tan((cam.fov * PI) / 360) * cam.aspect }), // prettier-ignore
      b = (A.rundum ? [0, 180, 90, 270] : [0]).map(von).reduce((a, q) => (q.zu < a.zu - 0.05 ? q : a)),
      nach = {
        tgt: [b.tgt[0], b.tgt[1], (KERN.ground ? KERN.ground(ort.x, ort.y) : 0) + 0.6],
        r: b.r,
        el: b.el,
        az: b.az,
      },
      los = () => {
        if (P.mode !== 'orbit') return;
        let d = nach.az - P.az;
        d -= Math.round(d / 360) * 360;
        F.von = { tgt: P.tgt.slice(), r: P.r, el: P.el, az: P.az };
        F.nach = Object.assign({}, nach, { az: P.az + d });
        F.t = 0;
        F.an = true;
        markDirty(true);
      };
    F.zu = b.zu;
    if (P.mode === 'orbit') return los();
    GG.ansicht('vogel', { x: ort.x, y: ort.y, r: nach.r });
    setTimeout(los, 900);
  }
  function flug(dt) {
    if (!F.an) return;
    if (P.mode !== 'orbit') return void (F.an = false);
    F.t = min(1, F.t + dt / 1.5);
    const k = F.t * F.t * (3 - 2 * F.t),
      m = (a, b) => a + (b - a) * k,
      { von: a, nach: b } = F;
    P.tgt = a.tgt.map((v, i) => m(v, b.tgt[i]));
    P.r = m(a.r, b.r);
    P.el = m(a.el, b.el);
    P.az = m(a.az, b.az);
    if (F.t >= 1) {
      F.an = false;
      P.az = ((P.az % 360) + 360) % 360;
    }
    markDirty(true);
  }
  // ---------------------------------------------------------------- the way of the wood ----------------------------------------------------------------
  let W = null, // the ribbon on the ground
    MW = null;
  // the ways of the film between the places as they stand now, one after the other: whoever moves a machine sees them change
  function punkte() {
    const s = da(),
      P = s && window.GGFBLOCK && window.GGFBLOCK.ort();
    if (!P) return null;
    const G = plan(P, s.stufe, []);
    return FVORSCHLAG.wege(G.plan, G.F).map(w => w.P.map(p => WPREIN.welt(P, p[0], p[1])));
  }
  function linie(an) {
    if (W) {
      W.removeFromParent();
      W.geometry.dispose();
      W = null;
      markDirty(true);
    }
    if (!an) return;
    const Q = punkte();
    if (!Q || !Q.length) return;
    const pos = [],
      nor = [],
      idx = [];
    // dashes that point the way: each a small arrow, a hand's breadth to the right of the middle, so that there and back lie beside each other; on whatever floor there is
    for (const L of Q) {
      const S = [0];
      for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
      const m = S[S.length - 1],
        bei = v => {
          v = max(0, min(m, v));
          let i = 1;
          while (i < S.length - 1 && S[i] < v) i++;
          const k = S[i] > S[i - 1] ? (v - S[i - 1]) / (S[i] - S[i - 1]) : 0;
          return [0, 1].map(j => L[i - 1][j] + (L[i][j] - L[i - 1][j]) * k);
        };
      for (let v = 0.15; v < m - 0.1; v += 0.32) {
        const [a, b, c] = [bei(v - 0.2), bei(v), bei(v + 0.2)],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (l < 0.02) continue;
        const [tx, ty] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l],
          x = (a[0] + b[0] + c[0]) / 3 + ty * 0.11,
          y = (a[1] + b[1] + c[1]) / 3 - tx * 0.11,
          z = KERN.ground(x, y),
          p0 = V(0, 0, max(z, min(z + 0.6, floorAt(x, y, z + 0.5))) + 0.014).y,
          o = pos.length / 3;
        for (const [u, w] of [
          [0, -0.042],
          [0.055, 0],
          [0, 0.042],
          [0.115, -0.042],
          [0.17, 0],
          [0.115, 0.042],
        ]) {
          const p = V(x + tx * u - ty * w, y + ty * u + tx * w, 0);
          pos.push(p.x, p0, p.z);
          nor.push(0, 1, 0);
        }
        idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 5, o + 1, o + 5, o + 4);
      }
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    // (the kind of the marks on the workshop's floor, gg/gg_werkstatt.js: one program for both)
    MW =
      MW ||
      new THREE.MeshBasicMaterial({
        color: 0xe8892b,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -8,
      });
    W = new THREE.Mesh(g, MW);
    W.name = 'fert:weg';
    W.userData.noMerge = true;
    W.castShadow = W.receiveShadow = false;
    scene.add(W);
    markDirty(true);
  }
  // ---- the roof's skin is off while the sheet is open and one looks from above, as while one furnishes the hall: gg/gg_werkstatt.js does both ----
  let offen = false;
  function dach(an = offen) {
    offen = !!an;
    const s = offen && P.mode !== 'walk' ? da() : null;
    // (v25-werkstatt: a layer alone left the roof in the bundle of gbau/gb_buendel.js, which went on drawing it)
    const L = s ? GBAU.state.items.filter(it => it.typ === 'werkschuppen' && s.keys.includes('g:' + it.id)) : [];
    if (window.GGWERK) window.GGWERK.oeffneDach('fertigung', L.map(it => it.id)); // prettier-ignore
  }
  for (const e of ['gg:auswahl', 'gbau:ansicht', 'gg:flug', 'werk:platz', 'gbau:geaendert'])
    KERN.on(e, () => offen && setTimeout(dach, 30));
  // V48: … and while „Vom Block zum Brett“ plays, from wherever it was begun: from „Was ist neu?“ one saw the hall's roof from above and nobody at work. Its boards and
  // the garage beside it as well, as the area „Werkstatt“ has them (gg/gg_werkbereich.js, which says itself how they are to be afterwards)
  KERN.on('fertigung:block', ({ an }) => {
    const L = an ? GBAU.state.items.filter(it => it.typ === 'werkschuppen').map(it => it.id) : [];
    if (window.GGWERK) window.GGWERK.oeffneDach('block', L, true);
    // (V49: today's lean-to with the garage moved behind it has no hall: there the oiling was a picture of the garage's wall)
    const H = an && window.GGFBLOCK.S.halle,
      auf = L.length > 0 || !!(H && H.garage);
    if (!an && window.GGWB && window.GGWB.an) window.GGWB.dach();
    else if (!an || auf) GARAGE.offen(auf, auf);
  });
  KERN.tick(dt => flug(dt), 'gg/gg_fertigung_platz');
  // something was moved or taken back: the line follows or goes
  let spaeter = 0;
  KERN.on('gbau:geaendert', () => {
    if (!W) return;
    clearTimeout(spaeter);
    spaeter = setTimeout(() => W && linie(!!da()), 220);
  });
  KERN.on('gbau:modus', () => W && linie(false));
  // what a stage consists of, to be built ahead while one reads
  const braucht = id => {
    const we = wegeVon(id),
      E = K.E(we);
    return FVORSCHLAG.folge(E.B, we, { E }).flatMap(f => FPLATZ.dinge(f, we).filter(e => !e.nur).map(e => [e.typ, e.o])); // prettier-ignore
  };
  return { dach, richte, entwurf, braucht, steht: da, weg, fraese, linie, suche, blick, F, get band() { return W; } }; // prettier-ignore
})();
window.GGFPLATZ = GGFPLATZ;
