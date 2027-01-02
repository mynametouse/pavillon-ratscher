// ===================== planer: own things out of pictures, in the garden (IDEIGEN) =====================
// What somebody taps in a picture (id_ding.js) becomes a body (id_form.js) and stands in the garden like any other thing: chosen, moved, turned, copied, taken back. A model one has
// as a file (GLB, id_modell.js) comes in by the same door.
// The garden itself keeps nothing but the thing's name, and that name says its form, its size, its outline and one colour. The picture stays in this browser (id_lager.js, 'formen'):
// a garden that is shared shows in its place a plain body of the same outline and colour – nobody else's photograph ever travels in a link or a file.
//   await IDEIGEN.neu({ c, M, was, name, url })    a piece cut out of a picture (canvas) → its record, kept      IDEIGEN.id(R, art, hoehe) → 'eigen-…', a thing's id like any other
//   await IDEIGEN.dazu({ art: 'modell', glb … })   a model out of a file (id_modell.js)      … ({ art: 'bau', plan … })   one built after a plan (id_bau.js)
//   await IDEIGEN.lade() → the records, the newest first       IDEIGEN.L the same, as far as they are read       IDEIGEN.von(nr)
//   IDEIGEN.merke(R): written down again (another name, form, height)      await IDEIGEN.weg(nr)      await IDEIGEN.bild(R, n) → a small canvas of it      IDEIGEN.steht(nr), IDEIGEN.dort(nr) → the thing in the garden,
//   IDEIGEN.wird(it, R, art, hoehe): that one takes on another form or height
//   IDEIGEN.orte(nr, orte, G): where on it one can sit, what of it shines, where one walks in (bau_orte.js, known as soon as it is built; G: its body, with the leaves of its doors). From then on the
//     thing says what one does with it (nutzen: gg_dinge_daten.js), what stops one there, its floors and its doors (fest, boeden, tueren: gbau/gb_innen.js)
import * as THREE from 'three';
import { T } from '../grund_text.js';
import { ANISO, plain } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { GB3D } from '../../gbau/gb_3d.js';
import { GBAU } from '../../gbau/gb_modus.js';
import { GBKAT } from '../../gbau/gb_katalog.js';
import { GGDATEN } from '../../gg/gg_dinge_daten.js';
import { GGINNEN } from '../../gg/gg_innen.js';
import { BAUTUN } from './bau_tun.js';
import { IDBILD } from './id_bild.js';
import { IDFORM } from './id_form.js';
import { IDLAGER } from './id_lager.js';
import { IDPREIS } from './id_preis.js';
import { IDWORTE } from './id_worte.js';
export const IDEIGEN = (() => {
  // (kopf, holt: what stands on the shelf for everybody, its name now and its plan when it is wanted; neu: somebody has made one – id_regal.js)
  const S = { L: [], da: null, gebaut: 0, ersatz: 0, ms: 0, modell: null, bau: null, mit: () => null, kopf: () => null, holt: () => null, neu: null, haus: {} }, // prettier-ignore
    DINGE = new Map(), // id → the thing as the catalogue would describe it
    // a photograph shows colours in the light, a material is given them without it (as gbau/gb_ton.js)
    LICHT = 0.74;
  const von = nr => S.L.find(e => e.nr === nr) || null;
  // ---------------- the thing by its name ----------------
  const kennt = GGDATEN.byId.get.bind(GGDATEN.byId),
    hat = GGDATEN.byId.has.bind(GGDATEN.byId);
  GGDATEN.byId.get = id => kennt(id) || ding(id) || undefined;
  GGDATEN.byId.has = id => hat(id) || !!ding(id);
  const ORTE = new Map(),
    BLATT = new Map(); // nr → the bodies of its doors' leaves
  // (what one does with it is known once it is built: then what stands there is asked anew, gbau/gb_3d.js keyOf)
  let bald = 0;
  function orte(nr, o, G = null) {
    const neu = o && !ORTE.has(nr);
    if (o) ORTE.set(nr, o);
    if (G) BLATT.set(nr, G.children.filter(m => m.userData.blatt)); // prettier-ignore
    if (!neu || bald) return;
    bald = setTimeout(() => {
      bald = 0;
      if (GBAU.state && Array.isArray(GBAU.state.items)) GB3D.sync(GBAU.state.items);
    }, 60);
  }
  const stand = it => (((it.o || {}).moebel || []).some(e => ORTE.has((IDFORM.lies(e.d) || {}).nr)) ? '|orte' : '');
  function ding(id) {
    let T0 = null;
    if (typeof id !== 'string' || !id.startsWith('eigen-')) return null;
    if (DINGE.has(id)) return DINGE.get(id);
    lade(); // (its name comes with the list)
    const q = IDFORM.lies(id),
      // (a house the planner draws itself: id_altglas_bau.js)
      H = q && q.art === 'haus' && S.haus[q.nr],
      d = q && {
        id,
        eigen: q.nr,
        get name() {
          return H ? T(H.name) : wer().name || T('Ding aus einem Bild');
        },
        // (estimated after its kind and its size; its text says so)
        get preis() {
          return IDPREIS.mitte(art(), q.mass, plan());
        },
        get text() {
          return [beschrieben(), IDPREIS.satz(art(), q.mass, plan())].filter(Boolean).join(' ');
        },
        kat: 'deko',
        mass: q.mass,
        passt: ['draussen'],
        boden: true,
        such: '',
        macht: fertig => void baue(q, d).then(fertig, () => fertig(null)),
        // (F23: one sits on it, its lamp burns in the evening – as soon as it stands there)
        get nutzen() {
          return tun().nutzen;
        },
        get daemmer() {
          return tun().daemmer;
        },
        get licht() {
          return tun().licht;
        },
        // (… and a building is gone into)
        get fest() {
          return (tun().gang || {}).fest;
        },
        get boeden() {
          return (tun().gang || {}).boeden;
        },
        get tueren() {
          const g = tun().gang;
          return g && g.tueren.map(t => ({ ...t, blatt: () => blatt(q.nr, t, T0.k) }));
        },
      },
      tun = () => {
        const o = ORTE.get(q.nr),
          was = o ? art() : '';
        if (!T0 || T0.o !== o || T0.was !== was) {
          const k = o ? [0, 2, 1].map(i => (Math.abs(q.mass[i] - o.mass[i]) <= 0.0061 ? 1 : q.mass[i] / o.mass[i])) : [1, 1, 1]; // prettier-ignore
          T0 = { o, was, k, ...BAUTUN.nutzen(o, was, k), gang: BAUTUN.gang(o, was, k) };
        }
        return T0;
      },
      wer = () => von(q.nr) || S.mit(q.nr) || S.kopf(q.nr) || {},
      plan = () => (H ? null : wer().plan),
      art = () => (H ? 'altglas' : (R => R.was || IDPREIS.art(R.plan))(wer())),
      beschrieben = () => H ? T(H.text) : q.art === 'bau' ? T('Nach einem Bild Teil für Teil nachgebaut.') : von(q.nr) ? T('Aus deinem Bild gemacht.') : T('Aus einem Bild gemacht, das bei seinem Besitzer geblieben ist. Hier steht es schlicht in Form und Farbe.'); // prettier-ignore
    DINGE.set(id, d);
    return d;
  }
  // ---------------- its doors ----------------
  // a leaf as the garden hangs one (core/geo.js hingeDoor): x along it from its hinge, y up, as large as the house is now
  function blatt(nr, t, [kx, ky, kz]) {
    const G = new THREE.Group(),
      M = new THREE.Matrix4().makeRotationY((-t.dreh * Math.PI) / 180);
    M.multiply(new THREE.Matrix4().makeTranslation(-t.x, -t.z0, t.y)).scale(new THREE.Vector3(kx, kz, ky));
    for (const m of BLATT.get(nr) || []) {
      if (m.userData.blatt !== t.key) continue;
      const n = new THREE.Mesh(m.geometry.clone().applyMatrix4(M), m.material);
      n.renderOrder = m.renderOrder;
      n.castShadow = n.receiveShadow = !m.material.transparent;
      G.add(n);
    }
    return G;
  }
  // (while they hang there, the house itself stands without them)
  function leerSteht({ id }) {
    const L = GB3D.LIVE.get(id);
    if (!L || L.it.typ !== 'ding') return;
    for (const { g } of GGINNEN.dinge(id)) if (g) g.traverse(m => m.userData.blatt && (m.visible = !L.B.doors.length)); // prettier-ignore
  }
  for (const k of ['gginnen:geladen', 'gginnen:ding']) KERN.on(k, leerSteht);
  // ---------------- its body ----------------
  // (read once and kept for the last few things: another height, a copy of it is there at once and shares the pictures)
  const STOFFE = new Map();
  // (art: only what was built after a plan can stand on the shelf for everybody)
  function stoffe(nr, art) {
    if (!STOFFE.has(nr)) {
      if (STOFFE.size > 7) STOFFE.delete(STOFFE.keys().next().value);
      const P = IDLAGER.form(nr)
        .catch(() => null)
        .then(R => R || S.mit(nr) || (art === 'bau' ? S.holt(nr) : null))
        .then(R => (R ? { R, farbe: {}, modell: null } : (STOFFE.delete(nr), null)));
      STOFFE.set(nr, P);
    }
    return STOFFE.get(nr);
  }
  async function lack(E, art) {
    const F = IDFORM.bild({ b: E.R.b, h: E.R.h, a: E.R.a }, await pixel(E.R), art),
      f = IDBILD.flaeche(F.b, F.h);
    f.getContext('2d').putImageData(new ImageData(F.px, F.b, F.h), 0, 0);
    const tex = new THREE.CanvasTexture(f);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = ANISO;
    const m = plain({ map: tex, roughness: 0.88, ...(art === 'flach' ? { alphaTest: 0.5 } : {}) });
    m.color.setScalar(LICHT);
    m.name = 'eigen';
    return m;
  }
  // (F20: pulled longer on one side it is that much longer; the centimetre its name rounds to is no stretching. M: as it was made, f: so many times as large as that)
  const dehnt = (q, M, f = 1) => [0, 2].map(i => (Math.abs(q.mass[i] - M[i] * f) <= 0.0061 ? f : q.mass[i] / M[i]));
  function gedehnt(G, q, M, f = 1) {
    const [x, z] = dehnt(q, M, f);
    if (x === 1 && f === 1 && z === 1) return G;
    const A = new THREE.Group();
    G.scale.set(x, f, z);
    A.add(G);
    return A;
  }
  // its flames burn and its lamps shine only when somebody lights them (gg/gg_dinge.js): the flames out of the plan make room for living ones
  function leuchtet(G, d) {
    if (!d || !d.licht.length) return G;
    if (d.licht.some(p => p.t === 'lohe')) {
      const weg = [];
      G.traverse(m => m.isMesh && m.material.isMeshBasicMaterial && weg.push(m));
      for (const m of weg) m.removeFromParent();
    }
    G.userData.licht = d.licht;
    return G;
  }
  async function baue(q, d) {
    if (q.art === 'haus') {
      // (it is built to measure as far as its beams and panes allow, beyond that it is stretched)
      const H = S.haus[q.nr],
        M = H && H.mass.map((v, i) => Math.max(0.7 * v, Math.min(1.6 * v, q.mass[i]))),
        G = H && (await H.baue({ ...q, mass: M }).catch(() => null));
      return G ? gedehnt(G, q, M, q.mass[1] / M[1]) : schlicht(q);
    }
    const t = performance.now(),
      E = await stoffe(q.nr, q.art);
    if (!E) return schlicht(q);
    const R = E.R;
    S.gebaut++;
    if (q.art === 'modell' || q.art === 'bau') {
      if (!E.modell && R.glb && S.modell) E.modell = S.modell(R);
      // (built after its plan: id_bau.js)
      if (!E.modell && R.plan && S.bau) E.modell = S.bau(R);
      const G0 = await E.modell;
      if (!G0) return schlicht(q);
      S.ms = Math.round(performance.now() - t);
      return leuchtet(gedehnt(G0.clone(), q, R.mass, q.mass[1] / R.mass[1]), d);
    }
    const M = { b: R.b, h: R.h, a: R.a },
      drin = IDFORM.fuellt(R.was),
      N = IDFORM.netz(M, q.art, q.mass[1], drin),
      m = await (E.farbe[q.art] = E.farbe[q.art] || lack(E, q.art)),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N.pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N.uv), 2));
    g.setIndex(N.idx);
    g.computeVertexNormals();
    // (where front and back meet it is round, not sharp)
    const n = g.attributes.normal,
      a = new THREE.Vector3(),
      b = new THREE.Vector3();
    for (const [v, w] of N.naht || []) {
      a.fromBufferAttribute(n, v).add(b.fromBufferAttribute(n, w)).normalize();
      n.setXYZ(v, a.x, a.y, a.z);
      n.setXYZ(w, a.x, a.y, a.z);
    }
    const G = new THREE.Group();
    G.add(new THREE.Mesh(g, m));
    if (N.spiegel) {
      const c = new THREE.CircleGeometry(N.spiegel.r, 36);
      c.rotateX(-Math.PI / 2);
      c.translate(0, N.spiegel.y, 0);
      G.add(new THREE.Mesh(c, drin === 'wasser' ? plain({ color: 0x2f3f42, roughness: 0.06 }) : plain({ color: drin === 'asche' ? 0x35322f : 0x33261b, roughness: 1 }))); // prettier-ignore
    }
    S.ms = Math.round(performance.now() - t);
    return gedehnt(G, q, N.mass);
  }
  async function pixel(R) {
    const b = await createImageBitmap(R.bild),
      g = IDBILD.flaeche(R.b, R.h).getContext('2d', { willReadFrequently: true });
    g.drawImage(b, 0, 0, R.b, R.h);
    b.close();
    return g.getImageData(0, 0, R.b, R.h).data;
  }
  // without its picture: the outline and the colour its name tells
  function schlicht(q) {
    S.ersatz++;
    const [w, h, d] = q.mass,
      m = plain({ color: new THREE.Color('#' + q.farbe), roughness: 0.9 });
    m.color.multiplyScalar(LICHT);
    m.name = 'eigen';
    const G = new THREE.Group();
    let g;
    if (q.radien) {
      const n = q.radien.length - 1,
        P = q.radien.map((r, i) => new THREE.Vector2(Math.max(0.002, r / 2), 1 - i / n)).reverse();
      g = new THREE.LatheGeometry([new THREE.Vector2(0.0001, 0), ...P, new THREE.Vector2(0.0001, 1)], 28);
      g.scale(w, h, d);
    } else {
      g = new THREE.BoxGeometry(w, h, Math.max(0.01, d));
      g.translate(0, h / 2, 0);
    }
    G.add(new THREE.Mesh(g, m));
    return G;
  }
  // ---------------- a new one ----------------
  const neueNr = () => [...crypto.getRandomValues(new Uint8Array(5))].map(v => (v % 36).toString(36)).join('');
  async function neu({ c, M, was = '', name = '', url = '' }) {
    const k = IDBILD.flaeche(M.b, M.h),
      g = k.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h);
    const art = IDFORM.art(M, was),
      e = IDWORTE.von(was),
      R = {
        nr: neueNr(),
        art,
        hoehe: IDFORM.hoehe(was),
        was,
        name: name || (e ? T(e.name) : ''),
        b: M.b,
        h: M.h,
        a: M.a,
        farbe: IDFORM.farbe(M, g.getImageData(0, 0, M.b, M.h).data),
        bild: await IDBILD.blob(k, 'image/jpeg', 0.92),
        url,
        zeit: Date.now(),
      };
    S.L = [R, ...S.L];
    await merke(R);
    return R;
  }
  // a model out of a file (id_modell.js): { art: 'modell', glb: parts, mass, hoehe, farbe, name, bild }
  async function dazu(q) {
    const R = { nr: neueNr(), url: '', zeit: Date.now(), ...q };
    S.L = [R, ...S.L];
    await merke(R);
    if (S.neu) S.neu(R);
    return R;
  }
  const merke = R => IDLAGER.form(R.nr, R);
  // twelve steps of the outline: a turned body's own radii, else half the width of each row
  const VERH = new Map();
  function verhaeltnis(R, art) {
    const k = R.nr + art;
    if (!VERH.has(k)) {
      const M = { b: R.b, h: R.h, a: R.a };
      VERH.set(k, { mass: IDFORM.netz(M, art, 1).mass, radien: art === 'flach' ? null : art === 'rund' ? IDFORM.kontur(M).radien : IDFORM.zeilen(M).map(z => z.w / 2) }); // prettier-ignore
    }
    return VERH.get(k);
  }
  function id(R, art = R.art, hoehe = R.hoehe) {
    const V = R.glb || R.plan ? { mass: R.mass.map(v => v / R.mass[1]), radien: null } : verhaeltnis(R, art);
    return IDFORM.kurz({ art, mass: V.mass.map(v => v * hoehe), radien: V.radien, farbe: R.farbe, nr: R.nr });
  }
  // ---------------- smaller, larger, longer: in the plan, in the garden, typed (F20; gbau/gb_modus.js EIGEN) ----------------
  // (alone on its frame: with something else on it, a table that was laid, it stays as it is)
  const zehn = v => Math.round(v * 10) / 10;
  GBAU.EIGEN.von = {
    mass(it) {
      const L = it.typ === 'ding' && it.o && it.o.moebel,
        q = Array.isArray(L) && L.length === 1 && IDFORM.lies(L[0].d);
      return q ? q.mass : null;
    },
    // vals: what its frame becomes – or, genau, what it measures itself; gleich: the other measures go along; f: all of it so many times as large → its options, null: nothing of its size changes
    o(it, vals, { f = 0, genau = false, gleich = false } = {}) {
      const M = this.mass(it);
      if (!M || vals.moebel) return null;
      const o = GBKAT.opts(it.typ, it.o),
        m = it.o.moebel[0];
      let F = ['w', 'h', 'd'].map((k, i) => f || (vals[k] > 0 ? vals[k] / (genau ? M[i] : o[k]) : 0));
      if (genau && gleich) F = F.map(() => F.find(v => v > 0) || 1);
      F = F.map(v => v || 1);
      // (as large as its name can say: what keeps its shape stops all together)
      const zu = Math.max(1, ...M.map((v, i) => (v * F[i]) / 12.9));
      if (F.every(v => v === F[0])) F = F.map(v => v / zu);
      if (F.every(v => Math.abs(v - 1) < 1e-6)) return null;
      const N = M.map((v, i) => Math.max(0.02, Math.min(12.9, v * F[i])));
      return rahmen(N, { ...m, d: IDFORM.anders(m.d, N) });
    },
  };
  const rahmen = (N, m) => ({ w: Math.max(0.3, zehn(N[0])), d: Math.max(0.3, zehn(N[2])), h: Math.max(0.2, zehn(N[1])), moebel: [m] }); // prettier-ignore
  // one that stands becomes another form or another height (the window „Ideen“). In its own form it stays as long or as wide as somebody has pulled it
  function wird(it, R, art, hoehe) {
    const m = it.o.moebel[0],
      q = IDFORM.lies(m.d);
    if (q.art === art || R.glb || R.plan)
      return Math.abs(q.mass[1] - hoehe) > 0.004 && GBAU.setze(it.id, {}, { f: hoehe / q.mass[1] });
    const d = id(R, art, hoehe);
    return GBAU.setze(it.id, rahmen(IDFORM.lies(d).mass, { ...m, d }));
  }
  // ---------------- those that are kept ----------------
  function lade() {
    return (S.da =
      S.da ||
      IDLAGER.formen().then(L => {
        const da = new Set(S.L.map(e => e.nr));
        S.L = [...S.L, ...L.filter(e => e && e.nr && !da.has(e.nr))].sort((p, q) => (q.zeit || 0) - (p.zeit || 0));
        return S.L;
      }));
  }
  // where it stands: the chosen one of them, else the newest (the height in the window „Ideen“ is the one of that)
  const dort = nr => {
      const L = GBAU.state.items.filter(i => i.typ === 'ding' && (i.o.moebel || []).some(m => String(m.d).endsWith('-' + nr))); // prettier-ignore
      return L.find(i => i.id === GBAU.ui.sel) || L[L.length - 1] || null;
    },
    steht = nr => !!dort(nr);
  async function weg(nr) {
    S.L = S.L.filter(e => e.nr !== nr);
    STOFFE.delete(nr);
    await IDLAGER.form(nr, null);
  }
  // the front of it, cut out
  async function bild(R, n = 160) {
    if (!R.bild) return null;
    if (R.glb || R.plan) {
      const b = await createImageBitmap(R.bild),
        f = Math.min(1, n / Math.max(b.width, b.height)),
        c = IDBILD.flaeche(b.width * f, b.height * f);
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      b.close();
      return c;
    }
    const p = await pixel(R),
      k = IDBILD.flaeche(R.b, R.h),
      f = Math.min(1, n / Math.max(R.b, R.h)),
      c = IDBILD.flaeche(R.b * f, R.h * f),
      g = c.getContext('2d'),
      d = new ImageData(new Uint8ClampedArray(p), R.b, R.h);
    for (let i = 0; i < R.a.length; i++) d.data[i * 4 + 3] = R.a[i];
    k.getContext('2d').putImageData(d, 0, 0);
    g.imageSmoothingQuality = 'high';
    g.drawImage(k, 0, 0, c.width, c.height);
    return c;
  }
  return {
    S,
    get L() {
      return S.L;
    },
    von,
    ding,
    neu,
    dazu,
    neueNr,
    id,
    merke,
    lade,
    weg,
    bild,
    dort,
    wird,
    steht,
    orte,
    stand,
  };
})();
if (typeof window !== 'undefined') window.IDEIGEN = IDEIGEN; // (asked by gbau/gb_3d.js)
