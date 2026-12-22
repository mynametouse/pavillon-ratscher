// ===================== echt-bauen: the tools in the hands of the builders, true to size, with the places where one holds them (GGWERKZEUG) =====================
// Every tool stands in its own frame, metres: the origin is the point that works (the tip of the bit, the face of the hammer, the edge of the
// spade), +z the way it works (into the wood, into the ground), +y away from the handle's side: held level the handle hangs down (−y).
//   GGWERKZEUG.hol(name, U) → { g, L, R, … }  one copy (own group, shared geometry and materials); models load behind it (U.lade('modell', …))
//   L, R: the handle for each hand – p its middle in the palm, t its way towards the index finger, r its radius, f the fingers' way where the hand
//   cannot turn round the handle (a pistol grip), h the finger pose (gg/gg_hand_rig.js HAND)
import * as THREE from 'three';
export const GGWERKZEUG = (() => {
  const V3 = THREE.Vector3;
  const v = a => new V3(a[0], a[1], a[2]);
  const C = {
    stahl: { color: 0xa9adb0, roughness: 0.42, metalness: 0.65 },
    dunkel: { color: 0x2b2d2f, roughness: 0.6 },
    holz: { color: 0xc39a63, roughness: 0.75 },
    gelb: { color: 0xe3b62c, roughness: 0.55 },
    alu: { color: 0xc9cdd0, roughness: 0.38, metalness: 0.55 },
    gruen: { color: 0xb6e04a, roughness: 0.25 },
    gummi: { color: 0x1c1c1d, roughness: 0.9 },
    erde: { color: 0x4a3828, roughness: 1 },
    beton: { color: 0x8f8c86, roughness: 0.95 },
    blei: { color: 0xc9502e, roughness: 0.6 },
    farbe: { color: 0x9b3a2c, roughness: 0.5 },
    wasser: { color: 0x9fc3cf, roughness: 0.15, transparent: true, opacity: 0.55 },
  };
  let U = null;
  const geo = {}; // shared geometry by key
  const G = (k, f) => geo[k] || (geo[k] = f());
  const quader = (b, h, t) => G('q' + b + '_' + h + '_' + t, () => new THREE.BoxGeometry(b, h, t));
  const rohr = (r0, r1, l, n = 12) =>
    G('r' + r0 + '_' + r1 + '_' + l + '_' + n, () => new THREE.CylinderGeometry(r1, r0, l, n).rotateX(Math.PI / 2)); // along z, r0 at −z
  function m(gr, ge, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const me = new THREE.Mesh(ge, U.mat(C[c] || c));
    me.position.set(x, y, z);
    me.rotation.set(rx, ry, rz);
    me.castShadow = true;
    me.receiveShadow = true;
    me.userData.noMerge = true;
    gr.add(me);
    return me;
  }
  // a model of the stock: turned and shifted into the tool's frame; what stands in for it until it is there (or if it fails)
  function modell(gr, name, s, dreh, schub, ersatz) {
    const h = new THREE.Group();
    gr.add(h);
    if (ersatz) ersatz(h);
    if (!U.lade) return h;
    U.lade('modell', name)
      .then(o => {
        if (!o) return;
        const k = new THREE.Group();
        k.add(o);
        k.scale.setScalar(s);
        k.rotation.set(dreh[0], dreh[1], dreh[2]);
        k.position.set(schub[0], schub[1], schub[2]);
        o.traverse(x => {
          if (x.isMesh) {
            x.castShadow = true;
            x.userData.noMerge = true;
          }
        });
        h.clear();
        h.add(k);
        U.dirty();
      })
      .catch(e => console.warn('gg_werkzeug', name, e));
    return h;
  }
  const H2 = Math.PI / 2;
  const BAU = {
    // the cordless driver (Drill_01, scaled to a real 21 cm) with a magnetic holder and a bit; the left hand steadies it at the battery's foot
    akkuschrauber(g) {
      modell(g, 'Drill_01', 1.15, [0, H2, 0], [0.003, -0.18, -0.212], h => {
        m(h, rohr(0.028, 0.024, 0.15), 'dunkel', 0, 0, -0.15);
        m(h, quader(0.03, 0.1, 0.04), 'dunkel', 0, -0.08, -0.23, -0.3);
      });
      m(g, rohr(0.0055, 0.0055, 0.045, 8), 'stahl', 0, 0, -0.045);
      m(g, rohr(0.0032, 0.0022, 0.026, 6), 'dunkel', 0, 0, -0.011);
      return {
        R: { p: [0, -0.079, -0.231], t: [0, 0.95, 0.313], f: [0, -0.313, 0.95], r: 0.013, h: 'abzug' },
        L: { p: [0, -0.187, -0.225], t: [1, 0, 0], f: [0, 0, -1], r: 0.0, h: 'flach', palm: 1 },
      };
    },
    // the same with a wood drill of 12 mm
    bohrer(g) {
      modell(g, 'Drill_01', 1.15, [0, H2, 0], [0.003, -0.18, -0.147 - 0.13], h =>
        m(h, rohr(0.028, 0.024, 0.15), 'dunkel', 0, 0, -0.21)
      );
      m(g, rohr(0.0045, 0.006, 0.1, 8), 'stahl', 0, 0, -0.06);
      m(g, rohr(0.0045, 0.0045, 0.05, 6), 'stahl', 0, 0, -0.115);
      return {
        R: { p: [0, -0.079, -0.296], t: [0, 0.95, 0.313], f: [0, -0.313, 0.95], r: 0.013, h: 'abzug' },
        L: { p: [0, -0.187, -0.29], t: [1, 0, 0], f: [0, 0, -1], r: 0.0, h: 'flach', palm: 1 },
      };
    },
    // a claw hammer, 32 cm
    hammer(g) {
      modell(g, 'wooden_hammer_01', 1.15, [0, H2, 0], [0, -0.162, -0.062], h => {
        m(h, rohr(0.014, 0.014, 0.1), 'stahl', 0, 0, -0.05);
        m(h, quader(0.022, 0.3, 0.03), 'holz', 0, -0.14, -0.062);
      });
      return { R: { p: [0, -0.24, -0.062], t: [0, 1, 0], r: 0.014, h: 'greif' } };
    },
  };
  // name → { g, L, R } with vectors; a copy per call
  function hol(name, umg) {
    U = umg || U;
    const f = BAU[name];
    if (!f || !U) return null;
    const g = new THREE.Group();
    g.name = 'werkzeug ' + name;
    const W = f(g) || {};
    for (const s of ['L', 'R'])
      if (W[s]) {
        const q = W[s];
        q.p = v(q.p);
        q.t = v(q.t).normalize();
        if (q.f) q.f = v(q.f).normalize();
      }
    W.g = g;
    W.name = name;
    return W;
  }
  return { hol, BAU, C, namen: () => Object.keys(BAU) };
})();
if (typeof window !== 'undefined') window.GGWERKZEUG = GGWERKZEUG;
