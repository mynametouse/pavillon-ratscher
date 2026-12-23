// ===================== natur-fertigung 15: „Einrichten“ – a stage set into the garden in one step (GGFPLATZ) =====================
// One click puts a roof (the workshop's own type `werkschuppen` where the catalogue has it, else a paved yard) on a free place near the workshop and under it
// what the stage needs on top of today's workshop, in the order of the wood (fert/fert_platz.js); one „Rückgängig“ takes it all back. The view goes there, a
// thin line on the ground shows the way of the wood, numbered from the saw to the parcel. Another stage takes the place of the one before.
//   GGFPLATZ.richte(stufe)     → { n, keys } or null (no room)        .fraese()   the router alone, if there is none yet → its id
//   GGFPLATZ.steht()           what was set last and still stands: { stufe, keys, n } or null          .weg()   take it away        .linie(on)
import * as THREE from 'three';
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GPLAN } from '../gplan/gplan.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
export const GGFPLATZ = (() => {
  const { min, max, abs, PI } = Math,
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
  function nahe() {
    const G = WPLATZ.gebaeude();
    if (G) return [G.x, G.y];
    const e = WPLATZ.liste().find(q => !q.weg);
    if (e) return [e.x, e.y];
    const B = BUILD && BUILD.werkstatt;
    return B && B.tf ? B.tf(-2.2, -38) : [0, -10];
  }
  function suche(id, ohne) {
    const A = FPLATZ.aufstellung(id),
      S = GPLAN.site ? GPLAN.site() : {},
      frage = { w: A.w, d: A.d, nahe: nahe(), items: umrisse(ohne) };
    if (id === 'fraese') frage.vor = 2.6;
    // first with three metres to the neighbour, as a roof has to keep; then where there is room at all
    return FPLATZ.finde(S, frage) || FPLATZ.finde(S, Object.assign({}, frage, { rand: 0.8, vor: 2, weit: 40 }));
  }
  const halle = A =>
    GBKAT.typ('werkschuppen')
      ? { typ: 'werkschuppen', o: { h: 2.6, zu: 'drei', licht: 'halb', boden: 'beton' } }
      : A
        ? { typ: 'platten', o: {} }
        : null;
  // ---------------------------------------------------------------- set, take away ----------------------------------------------------------------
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
          n: keys.filter(k => /^(ws|fert)-/.test(k[1])).length,
          dach: keys.some(k => k[1] === 'werkschuppen'),
        }
      : null;
  };
  const merke = (stufe, keys) => {
    K.Z.steht = stufe
      ? { stufe, keys: keys.map(k => [k, (GBAU.state.items.find(q => 'g:' + q.id === k) || {}).typ]) }
      : null;
    K.merke();
  };
  function richte(id) {
    const A = FPLATZ.aufstellung(id);
    if (!A) return null;
    const alt = da(),
      ohne = alt ? alt.keys : [],
      ort = suche(id, ohne);
    if (!ort) return null;
    const neu = FPLATZ.setze(id, ort, { halle: halle(A) }),
      name = 'Fertigung einrichten',
      keys = WPLATZ.setzeAlle([...ohne.map(key => ({ key, weg: true })), ...neu], name).slice(ohne.length);
    GB3D.sync(GBAU.state.items);
    merke(id, keys);
    blick(ort, A);
    linie(true);
    dach(true);
    return { n: A.L.length, keys, ort };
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
  function fraese() {
    const it = (GBAU.state.items || []).find(q => q.typ === 'fert-fraese');
    if (it) return it.id;
    const A = FPLATZ.aufstellung('fraese'),
      ort = suche('fraese', []);
    if (!ort) return 0;
    const L = FPLATZ.setze('fraese', ort, { halle: halle(A) }),
      keys = WPLATZ.setzeAlle(L, 'Tisch-CNC');
    GB3D.sync(GBAU.state.items);
    const id = +String(keys[keys.length - 1]).slice(2);
    return GBAU.state.items.some(q => q.id === id) ? id : 0;
  }
  // ---------------------------------------------------------------- the view goes there ----------------------------------------------------------------
  const F = { an: false, t: 0, von: null, nach: null };
  function blick(ort, A) {
    const GG = rahmen();
    if (!GG) return;
    const az = (((ort.az - 90 + 24) % 360) + 360) % 360,
      r = max(9.5, A.w * 1.22),
      m = WPREIN.welt(ort, 0, A.d * 0.12),
      // the sheet covers the left: what one shall see goes into the middle of the rest
      blatt = document.getElementById('ggfertigung'),
      W = stage.clientWidth || 1,
      L = blatt && !blatt.hidden && blatt.offsetWidth ? blatt.offsetLeft + blatt.offsetWidth : 0,
      schub = (L / W) * r * Math.tan((cam.fov * PI) / 360) * cam.aspect,
      s = Math.sin((az * PI) / 180),
      c = Math.cos((az * PI) / 180),
      nach = {
        // seen from the open side, half from above (az: the way from there to the eye; right of the picture is (−c, s))
        tgt: [m[0] + c * schub, m[1] - s * schub, (KERN.ground ? KERN.ground(ort.x, ort.y) : 0) + 0.6],
        r,
        el: 26,
        az,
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
  let W = null; // the ribbon on the ground
  function punkte() {
    const s = da();
    if (!s) return null;
    const L = s.keys
      .map(k => GBAU.state.items.find(q => 'g:' + q.id === k))
      .filter(Boolean)
      .map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az }));
    // it runs before the machines, where one carries it
    return FPLATZ.weg(L).map(q => {
      const T = GBKAT.typ(q.typ),
        m = T.masch.masse({}),
        p = WPREIN.welt(q, 0, m.d / 2 + 0.28);
      return [p[0], p[1]];
    });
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
    if (!Q || Q.length < 3) return;
    const kurve = new THREE.CatmullRomCurve3(
        Q.map(p => V(p[0], p[1], 0)),
        false,
        'centripetal'
      ),
      n = Math.ceil(kurve.getLength() / 0.12),
      pos = [],
      nor = [],
      col = [],
      idx = [],
      f = new THREE.Color('#d98a3a'),
      hoch = () => {
        // on top of the floor, as it lies under the first machine
        const s = da(),
          boden = s && GB3D.LIVE.get(+s.keys[0].slice(2)),
          q = Q[Math.floor(Q.length / 2)],
          p = V(q[0], q[1], KERN.ground ? KERN.ground(q[0], q[1]) + 1.2 : 2),
          ray = new THREE.Raycaster(p, new THREE.Vector3(0, -1, 0), 0, 3),
          h = boden ? ray.intersectObject(boden.group, true).filter(e => e.point.y < p.y - 0.7)[0] : null;
        return (h ? h.point.y : p.y - 1.15) + 0.014;
      },
      a = new THREE.Vector3(),
      t = new THREE.Vector3();
    const y0 = hoch();
    // dashes that point the way: each a small arrow
    for (let i = 0; i + 1 < n; i += 2) {
      kurve.getPointAt(i / n, a);
      kurve.getTangentAt(i / n, t);
      t.y = 0;
      t.normalize();
      const sx = -t.z,
        sz = t.x,
        l = 0.13,
        b = 0.028,
        o = pos.length / 3;
      for (const [u, v] of [
        [0, -b],
        [0.035, 0],
        [0, b],
        [l - 0.035, -b],
        [l, 0],
        [l - 0.035, b],
      ]) {
        pos.push(a.x + t.x * u + sx * v, y0, a.z + t.z * u + sz * v);
        nor.push(0, 1, 0);
        col.push(f.r, f.g, f.b);
      }
      idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 5, o + 1, o + 5, o + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    W = new THREE.Mesh(g, FSTOFF.mat('licht'));
    W.name = 'fert:weg';
    W.userData.noMerge = true;
    W.castShadow = W.receiveShadow = false;
    scene.add(W);
    markDirty(true);
  }
  // ---- the roof's skin is off while the sheet is open and one looks from above, as while one furnishes the hall (gg/gg_werkstatt.js neuDach) ----
  let offen = false;
  function dach(an = offen) {
    offen = !!an;
    const s = offen && P.mode !== 'walk' ? da() : null,
      id = s ? +s.keys[0].slice(2) : 0;
    for (const e of GB3D.LIVE.values())
      if (e.it.typ === 'werkschuppen')
        for (const m of e.group.children) {
          if (!m.isMesh || !m.userData.dachhaut) continue;
          const auf = e.it.id === id;
          if (auf && m.layers.mask) {
            m.layers.mask = 0;
            m.userData.fertAuf = true;
            markDirty(true);
          } else if (!auf && m.userData.fertAuf) {
            m.layers.mask = 1;
            m.userData.fertAuf = false;
            markDirty(true);
          }
        }
  }
  for (const e of ['gg:auswahl', 'gbau:ansicht', 'gg:flug', 'werk:platz', 'gbau:geaendert'])
    KERN.on(e, () => offen && setTimeout(dach, 30));
  KERN.tick(dt => flug(dt), 'gg/gg_fertigung_platz');
  // something was moved or taken back: the line follows or goes
  KERN.on('gbau:geaendert', () => W && linie(!!da()));
  KERN.on('gbau:modus', () => W && linie(false));
  return { dach, richte, steht: da, weg, fraese, linie, suche, blick, get band() { return W; }, abs, PI }; // prettier-ignore
})();
window.GGFPLATZ = GGFPLATZ;
