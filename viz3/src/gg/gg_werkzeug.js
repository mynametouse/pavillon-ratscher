// ===================== echt-bauen: the tools in the hands of the builders, true to size, with the places where one holds them (GGWERKZEUG) =====================
// Every tool stands in its own frame, metres: the origin is the point that works (the tip of the bit, the face of the hammer, the edge of the
// spade), +z the way it works (into the wood, into the ground), +y away from the handle's side: held level the handle hangs down (−y).
//   GGWERKZEUG.hol(name, U) → { g, L, R, … }  one copy (own group, shared geometry and materials); models load behind it (U.lade('modell', …))
//   L, R: the handle for each hand – p its middle in the palm, t its way towards the index finger, r its radius, f the fingers' way where the hand
//   cannot turn round the handle (a pistol grip), fl the way a flat palm presses at p, h the finger pose (gg/gg_hand_rig.js HAND)
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
    trink: { color: 0x3d6b5c, roughness: 0.38, metalness: 0.25 },
    email: { color: 0xe9e6dc, roughness: 0.3 },
    kaffee: { color: 0x3a2417, roughness: 0.35 },
    wasser: { color: 0x9fc3cf, roughness: 0.15, transparent: true, opacity: 0.55 },
  };
  let U = null;
  // The app draws the figures' shadow in a pass of its own: everything under F.g, with the meshes a figure had when it appeared turned to depth
  // (npc/npc_real.js fsAdd). A tool in there would be drawn in colour, with a program of its own. So tools show to the eye's camera only.
  const NURAUGE = new THREE.Layers();
  NURAUGE.test = l => !U || !U.cam || l === U.cam.layers;
  const stoffe = {};
  const stoff = c => stoffe[JSON.stringify(c)] || (stoffe[JSON.stringify(c)] = U.mat(c)); // one material per colour, shared by all tools
  const geo = {}; // shared geometry by key
  const G = (k, f) => geo[k] || (geo[k] = f());
  const quader = (b, h, t) => G('q' + b + '_' + h + '_' + t, () => new THREE.BoxGeometry(b, h, t));
  const rohr = (r0, r1, l, n = 12) =>
    G('r' + r0 + '_' + r1 + '_' + l + '_' + n, () => new THREE.CylinderGeometry(r1, r0, l, n).rotateX(Math.PI / 2)); // along z, r0 at −z
  function m(gr, ge, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const me = new THREE.Mesh(ge, stoff(C[c] || c));
    me.position.set(x, y, z);
    me.rotation.set(rx, ry, rz);
    me.castShadow = !!(U && U.schatten);
    me.receiveShadow = true;
    me.layers = NURAUGE;
    me.userData.noMerge = true;
    gr.add(me);
    return me;
  }
  // a model of the stock, by the name the app knows it under (viz3/model_alias.json): turned and shifted into the tool's frame; what stands in for it
  // until it is there (or if it fails)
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
            x.castShadow = !!U.schatten;
            x.layers = NURAUGE;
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
      modell(g, 'drill', 1.15, [0, H2, 0], [0.003, -0.18, -0.212], h => {
        m(h, rohr(0.028, 0.024, 0.15), 'dunkel', 0, 0, -0.15);
        m(h, quader(0.03, 0.1, 0.04), 'dunkel', 0, -0.08, -0.23, -0.3);
      });
      m(g, rohr(0.0055, 0.0055, 0.045, 8), 'stahl', 0, 0, -0.045);
      m(g, rohr(0.0032, 0.0022, 0.026, 6), 'dunkel', 0, 0, -0.011);
      return {
        R: { p: [0, -0.079, -0.231], t: [0, 0.95, 0.313], f: [0, -0.313, 0.95], r: 0.013, h: 'abzug' },
        L: { p: [0, -0.187, -0.225], f: [-0.66, 0, 0.75], fl: [0, 1, 0], h: 'flach' }, // held level: under the battery
        Lo: { p: [0.008, -0.012, -0.283], f: [-0.8, 0.6, 0], fl: [0, 0, 1], h: 'rund' }, // pointing down: pressing on its back
      };
    },
    // the same with a wood drill of 12 mm
    bohrer(g) {
      modell(g, 'drill', 1.15, [0, H2, 0], [0.003, -0.18, -0.147 - 0.13], h =>
        m(h, rohr(0.028, 0.024, 0.15), 'dunkel', 0, 0, -0.21)
      );
      m(g, rohr(0.0045, 0.006, 0.1, 8), 'stahl', 0, 0, -0.06);
      m(g, rohr(0.0045, 0.0045, 0.05, 6), 'stahl', 0, 0, -0.115);
      return {
        R: { p: [0, -0.079, -0.296], t: [0, 0.95, 0.313], f: [0, -0.313, 0.95], r: 0.013, h: 'abzug' },
        L: { p: [0, -0.187, -0.29], f: [-0.66, 0, 0.75], fl: [0, 1, 0], h: 'flach' },
        Lo: { p: [0.008, -0.012, -0.348], f: [-0.8, 0.6, 0], fl: [0, 0, 1], h: 'rund' },
      };
    },
    // a claw hammer, 32 cm
    hammer(g) {
      modell(g, 'mallet', 1.15, [0, H2, 0], [0, -0.162, -0.062], h => {
        m(h, rohr(0.014, 0.014, 0.1), 'stahl', 0, 0, -0.05);
        m(h, quader(0.022, 0.3, 0.03), 'holz', 0, -0.14, -0.062);
      });
      return { R: { p: [0, -0.24, -0.062], t: [0, 1, 0], r: 0.014, h: 'greif' } };
    },
    // a rubber mallet for slabs and boards
    gummihammer(g) {
      m(g, rohr(0.032, 0.032, 0.105, 18), 'gummi', 0, 0, -0.0525);
      m(g, rohr(0.0125, 0.0145, 0.33), 'holz', 0, -0.165, -0.0525, -H2);
      return { R: { p: [0, -0.265, -0.0525], t: [0, 1, 0], r: 0.0145, h: 'greif' } };
    },
    // a spirit level of 80 cm: x along it, its working edge at z = 0
    wasserwaage(g) {
      m(g, quader(0.8, 0.022, 0.05), 'gelb', 0, 0, -0.025);
      for (const s of [-1, 1]) {
        m(g, quader(0.012, 0.025, 0.053), 'dunkel', 0.4 * s, 0, -0.025);
        m(g, rohr(0.0085, 0.0085, 0.032, 10), 'gruen', 0.27 * s, 0.0, -0.025);
      }
      m(g, quader(0.075, 0.0235, 0.022), 'dunkel', 0, 0, -0.042);
      m(
        g,
        G('lib', () => new THREE.CylinderGeometry(0.0085, 0.0085, 0.055, 10).rotateZ(H2)),
        'gruen',
        0,
        0.0055,
        -0.043
      );
      return {
        R: { p: [-0.23, 0, -0.027], t: [1, 0, 0], r: 0.017, h: 'rund' },
        L: { p: [0.23, 0, -0.027], t: [-1, 0, 0], r: 0.017, h: 'rund' },
      };
    },
    // a pocket tape: its hook at the origin, the tape along +x, the case at the end of it (W.zug(length))
    massband(g) {
      const k = new THREE.Group(),
        b = m(g, quader(1, 0.0012, 0.019), 'gelb', 0.5, 0, 0);
      m(g, quader(0.003, 0.014, 0.019), 'stahl', 0, -0.006, 0);
      g.add(k);
      modell(k, 'tape', 1, [0, -H2, 0], [0.043, -0.004, 0.0], h =>
        m(h, quader(0.08, 0.07, 0.04), 'dunkel', 0.04, 0.033, 0)
      );
      const W = {
        L: { p: [0.012, 0, 0], t: [0, 0, 1], f: [0, -1, 0], r: 0, h: 'spitz', kneif: 1 },
        R: { p: [0.05, 0.036, 0], t: [0, 0, 1], f: [-1, 0, 0], r: 0.022, h: 'rund' },
        zug(l) {
          b.scale.x = Math.max(0.01, l);
          b.position.x = l / 2;
          k.position.x = l;
          W.R.p.x = l + 0.045;
        },
      };
      return W;
    },
    // a spade with a T-handle, 1.10 m: the edge at the origin, the shaft back along −z, the side that carries the soil +y
    spaten(g) {
      modell(g, 'spade', 1, [-H2, 0, 0], [0, -0.012, -0.503], h => {
        m(h, quader(0.17, 0.006, 0.28), 'stahl', 0, 0, -0.14);
        m(h, rohr(0.016, 0.016, 0.85), 'holz', 0, -0.02, -0.68);
      });
      return {
        R: { p: [0, -0.02, -1.083], t: [1, 0, 0], r: 0.013, h: 'greif' },
        L: { p: [0, -0.02, -0.8], t: [0, 0, -1], r: 0.0155, h: 'greif' },
        erde: erdKlumpen(g, 0, 0.03, -0.15, 0.085, 0.05, 0.12),
        tritt: [0, -0.005, -0.293], // where the foot pushes
      };
    },
    // a round-point shovel with a long shaft: the point at the origin, the blade along −z, its hollow +y, the shaft rises behind it
    schaufel(g) {
      m(
        g,
        G('blatt', () => blatt(0.25, 0.31, 0.035)),
        { ...C.dunkel, side: 2, metalness: 0.4 },
        0,
        0,
        0
      );
      m(g, rohr(0.017, 0.022, 0.15), 'dunkel', 0, 0.066, -0.38, 0.52);
      m(
        g,
        G('stiel', () => stiel()),
        'holz',
        0,
        0,
        0
      );
      return {
        R: { p: [0, 0.568, -1.05], t: [0, -0.6, 0.8], r: 0.017, h: 'greif' },
        L: { p: [0, 0.236, -0.62], t: [0, -0.64, 0.77], r: 0.017, h: 'greif' },
        erde: erdKlumpen(g, 0, 0.045, -0.17, 0.1, 0.05, 0.13),
      };
    },
    // a hand tamper: plate 20 × 20 cm, shaft 1.25 m
    stampfer(g) {
      m(g, quader(0.2, 0.2, 0.035), 'dunkel', 0, 0, -0.0175);
      m(g, rohr(0.024, 0.03, 0.09), 'dunkel', 0, 0, -0.08);
      m(g, rohr(0.0165, 0.0165, 1.16), 'holz', 0, 0, -0.67);
      return {
        R: { p: [0, 0, -1.12], t: [0, 0, -1], r: 0.0165, h: 'greif' },
        L: { p: [0, 0, -0.8], t: [0, 0, -1], r: 0.0165, h: 'greif' },
      };
    },
    // a straightedge of 1.5 m to pull sand, gravel or concrete level: x along it, the pulling edge at the origin, up −z
    latte(g) {
      m(g, quader(1.5, 0.018, 0.09), 'alu', 0, 0, -0.045);
      return {
        R: { p: [-0.33, 0, -0.07], t: [1, 0, 0], r: 0.013, h: 'rund' },
        L: { p: [0.33, 0, -0.07], t: [-1, 0, 0], r: 0.013, h: 'rund' },
      };
    },
    // a hand saw, 63 cm: the origin on the teeth 34 cm from the grip, +z the way of the push, −y the teeth
    saege(g) {
      modell(g, 'handsaw', 1, [0.148, 0, 0], [0, -0.0075 + 0.027, -0.342], h => {
        m(h, quader(0.002, 0.1, 0.46), 'stahl', 0, 0.05, 0);
        m(h, quader(0.03, 0.12, 0.1), 'holz', 0, 0.05, -0.34);
      });
      return { R: { p: [0, 0.035, -0.408], t: [0, 0.97, -0.24], f: [0, 0.1, 1], r: 0.014, h: 'greif' } };
    },
    // a flat brush of 7 cm: the tips of its bristles at the origin
    pinsel(g) {
      m(g, quader(0.07, 0.014, 0.045), { color: 0x6b2a20, roughness: 0.9 }, 0, 0, -0.0225);
      m(g, quader(0.074, 0.018, 0.03), 'stahl', 0, 0, -0.06);
      m(g, quader(0.05, 0.016, 0.03), 'holz', 0, 0, -0.088);
      m(g, rohr(0.0085, 0.013, 0.13, 10), 'holz', 0, 0, -0.165);
      return { R: { p: [0, 0, -0.135], t: [0, 0, 1], r: 0.011, h: 'greif' } };
    },
    // the pot with paint in the left hand
    topf(g) {
      m(g, rohr(0.062, 0.062, 0.12, 20), 'alu', 0, 0, 0, H2);
      m(g, rohr(0.057, 0.057, 0.004, 20), 'farbe', 0, 0.056, 0, H2);
      return { L: { p: [0, 0, 0], t: [0, 1, 0], r: 0.062, h: 'haken' } };
    },
    // a trimming knife: the point of its blade at the origin
    messer(g) {
      m(g, quader(0.0008, 0.011, 0.035), 'stahl', 0, 0.003, -0.0175, 0);
      m(g, quader(0.014, 0.026, 0.13), 'gelb', 0, 0.004, -0.1);
      return { R: { p: [0, 0.004, -0.105], t: [0, 0, 1], r: 0.013, h: 'greif' } };
    },
    // a bucket of 20 l: the lip at the origin, its opening −z up, the handle's side +y
    eimer(g) {
      const e = new THREE.Group();
      g.add(e);
      m(
        e,
        G('eimer', () => eimer()),
        { ...C.gummi, side: 2 },
        0,
        0,
        0
      );
      const f = m(e, rohr(0.137, 0.137, 0.004, 24), 'beton', 0, -0.15, -0.035);
      return {
        R: { p: [0, -0.3, -0.0], t: [1, 0, 0], r: 0.004, h: 'kante' },
        L: { p: [0.09, -0.14, 0.29], f: [-0.7, 0.7, 0], fl: [0, 0, -1], h: 'flach' },
        fuell: f,
      };
    },
    // natur-trupp: a drinking bottle of steel (0.7 l), its opening at the origin and +z out of it, the body along −z
    flasche(g) {
      m(g, rohr(0.034, 0.034, 0.165, 20), 'trink', 0, 0, -0.1375);
      m(g, rohr(0.034, 0.018, 0.028, 20), 'trink', 0, 0, -0.041);
      m(g, rohr(0.0165, 0.0165, 0.027, 14), 'stahl', 0, 0, -0.0135);
      m(g, rohr(0.0345, 0.0345, 0.012, 20), 'stahl', 0, 0, -0.216);
      return { R: { p: [0, 0, -0.128], t: [0, 0, 1], r: 0.034, h: 'haken' } };
    },
    // natur-trupp: an enamel mug: the edge one drinks from at the origin, +z towards the lips, +y up out of it
    becher(g) {
      m(
        g,
        G('becher', () => becher()),
        { ...C.email, side: 2 },
        0,
        0,
        0
      );
      m(g, rohr(0.0365, 0.0365, 0.002, 20), 'kaffee', 0, -0.018, -0.04, H2);
      m(
        g,
        G('henkel', () => new THREE.TorusGeometry(0.024, 0.0045, 8, 16, Math.PI)),
        'email',
        0,
        -0.045,
        -0.08,
        0,
        H2,
        -H2
      );
      return { R: { p: [0, -0.045, -0.04], t: [0, 1, 0], r: 0.04, h: 'haken' } };
    },
    // a mixing tub (90 l), standing on the ground at the origin – the working thing is the shovel
    kuebel(g) {
      m(
        g,
        G('kuebel', () => kuebel()),
        { ...C.gummi, side: 2 },
        0,
        0,
        0
      );
      m(
        g,
        G('brei', () => new THREE.CircleGeometry(0.305, 26).rotateX(-H2)),
        'beton',
        0,
        0.16,
        0
      );
      return {};
    },
  };
  // ---- shapes ----
  function erdKlumpen(gr, x, y, z, a, b, c) {
    const ge = G('klumpen', () => {
      const k = new THREE.IcosahedronGeometry(1, 2),
        p = k.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          f =
            1 +
            0.2 * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 + x * 2.1) +
            0.12 * Math.sin(x * 11 + z * 13 + y * 7);
        p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
      }
      k.computeVertexNormals();
      return k;
    });
    const me = m(gr, ge, 'erde', x, y, z);
    me.scale.set(a, b, c);
    me.visible = false;
    return me;
  }
  // a shovel's blade: point at the origin, w wide, l long, hollow t deep (+y)
  function blatt(w, l, t) {
    const nx = 8,
      nz = 9,
      P = [],
      I = [];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const v = j / nz,
          u = (i / nx) * 2 - 1,
          b = (w / 2) * Math.min(1, 0.12 + Math.sqrt(v) * 1.35) * (v > 0.9 ? 1 - (v - 0.9) * 1.2 : 1);
        P.push(u * b, t * u * u * (0.35 + v * 0.65) + 0.012 * (1 - v) + 0.02 * v * v, -v * l);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }
  // its shaft: out of the socket, a gentle bend, back and up
  function stiel() {
    const c = new THREE.CatmullRomCurve3([
      new V3(0, 0.062, -0.38),
      new V3(0, 0.145, -0.51),
      new V3(0, 0.315, -0.72),
      new V3(0, 0.5675, -1.05),
      new V3(0, 0.8, -1.355),
    ]);
    return new THREE.TubeGeometry(c, 24, 0.017, 10, false);
  }
  // a bucket: lathe, the rim's front point at the origin, standing down along +z (its axis runs through y = −0.15)
  function eimer() {
    const p = [
      [0.001, 0.29],
      [0.115, 0.29],
      [0.15, 0.012],
      [0.157, 0.012],
      [0.157, 0],
      [0.146, 0],
    ].map(([r, z]) => new THREE.Vector2(r, z));
    return new THREE.LatheGeometry(p, 28).rotateX(H2).translate(0, -0.152, 0);
  }
  function becher() {
    const p = [
      [0.001, -0.085],
      [0.035, -0.085],
      [0.0385, -0.08],
      [0.04, -0.002],
      [0.0415, 0],
      [0.0385, -0.002],
      [0.037, -0.078],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(p, 24).translate(0, 0, -0.04);
  }
  function kuebel() {
    const p = [
      [0.001, 0.004],
      [0.27, 0.004],
      [0.36, 0.33],
      [0.385, 0.335],
      [0.385, 0.35],
      [0.352, 0.35],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(p, 32);
  }
  // a screw or nail: the shaft along +z (scaled to what sticks out), its head
  function schraube(umg) {
    U = umg || U;
    const g = new THREE.Group();
    g.add(new THREE.Group());
    m(g.children[0], rohr(0.0022, 0.0022, 1, 6), 'stahl', 0, 0, 0.5);
    m(g, rohr(0.0025, 0.0048, 0.004, 10), 'stahl', 0, 0, 0);
    return g;
  }
  // ---- a working platform on two trestles: the top at y = 0, h high, 1.5 m wide ----
  const BOCK = {};
  function bock(h, umg) {
    U = umg || U;
    h = Math.round(h * 10) / 10;
    const ge =
      BOCK[h] ||
      (BOCK[h] = (() => {
        const L = [];
        const stab = (a, b, d, e = d) => {
          const v0 = v(a),
            v1 = v(b),
            z = v1.clone().sub(v0),
            l = z.length(),
            q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), z.normalize());
          L.push(
            new THREE.BoxGeometry(d, e, l)
              .applyQuaternion(q)
              .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
          );
        };
        for (const z of [-0.135, 0.13]) L.push(new THREE.BoxGeometry(1.5, 0.04, 0.255).translate(0, -0.02, z));
        for (const s of [-0.58, 0.58]) {
          stab([s, -0.075, -0.27], [s, -0.075, 0.27], 0.07, 0.07);
          for (const k of [-1, 1])
            for (const e of [-1, 1])
              stab([s + 0.02 * e, -0.06, 0.2 * k], [s + 0.13 * e, -h, (0.2 + 0.09 * Math.min(1, h)) * k], 0.045, 0.045);
          if (h > 0.45)
            for (const k of [-1, 1])
              stab([s - 0.09, -h * 0.68, 0.245 * k], [s + 0.09, -h * 0.68, 0.245 * k], 0.07, 0.022);
        }
        // a step at its left end to get up
        if (h > 0.35) {
          const t = h / 2;
          L.push(new THREE.BoxGeometry(0.34, 0.03, 0.42).translate(0.98, -h + t, 0));
          for (const x of [0.83, 1.13]) L.push(new THREE.BoxGeometry(0.03, t, 0.4).translate(x, -h + t / 2 - 0.01, 0));
        }
        const g = BufferGeometryUtils.mergeGeometries(
          L.map(x => x.toNonIndexed()),
          false
        );
        for (const x of L) x.dispose();
        return g;
      })());
    const g = new THREE.Group();
    g.name = 'arbeitsbock';
    const me = m(g, ge, 'holz'); // stands beside the figure, not under it: an ordinary thing with a shadow in the sun's map
    me.castShadow = true;
    me.layers = new THREE.Layers();
    return g;
  }
  // name → { g, L, R } with vectors; a copy per call
  function hol(name, umg) {
    U = umg || U;
    const f = BAU[name];
    if (!f || !U) return null;
    const g = new THREE.Group();
    g.name = 'werkzeug ' + name;
    const W = f(g) || {};
    for (const s of ['L', 'Lo', 'R'])
      if (W[s]) {
        const q = W[s];
        q.p = v(q.p);
        q.t = v(q.t || [1, 0, 0]).normalize();
        q.r = q.r || 0;
        if (q.f) q.f = v(q.f).normalize();
        if (q.fl) q.fl = v(q.fl).normalize();
      }
    W.g = g;
    W.name = name;
    return W;
  }
  return { umgebung: u => (U = u), hol, bock, schraube, BAU, C, namen: () => Object.keys(BAU) };
})();
if (typeof window !== 'undefined') window.GGWERKZEUG = GGWERKZEUG;
