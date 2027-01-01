// ===================== planer: own things out of pictures, in the garden (IDEIGEN) =====================
// What somebody taps in a picture (id_ding.js) becomes a body (id_form.js) and stands in the garden like any other thing: chosen, moved, turned, copied, taken back. A model one has
// as a file (GLB, id_modell.js) comes in by the same door.
// The garden itself keeps nothing but the thing's name, and that name says its form, its size, its outline and one colour. The picture stays in this browser (id_lager.js, 'formen'):
// a garden that is shared shows in its place a plain body of the same outline and colour – nobody else's photograph ever travels in a link or a file.
//   await IDEIGEN.neu({ c, M, was, name, url })    a piece cut out of a picture (canvas) → its record, kept      IDEIGEN.id(R, art, hoehe) → 'eigen-…', a thing's id like any other
//   await IDEIGEN.dazu({ art: 'modell', glb … })   a model out of a file (id_modell.js)      … ({ art: 'bau', plan … })   one built after a plan (id_bau.js)
//   await IDEIGEN.lade() → the records, the newest first       IDEIGEN.L the same, as far as they are read       IDEIGEN.von(nr)
//   IDEIGEN.merke(R): written down again (another name, form, height)      await IDEIGEN.weg(nr)      await IDEIGEN.bild(R, n) → a small canvas of it      IDEIGEN.steht(nr)
import * as THREE from 'three';
import { T } from '../grund_text.js';
import { ANISO, plain } from '../../core/assets.js';
import { GBAU } from '../../gbau/gb_modus.js';
import { GGDATEN } from '../../gg/gg_dinge_daten.js';
import { IDBILD } from './id_bild.js';
import { IDFORM } from './id_form.js';
import { IDLAGER } from './id_lager.js';
import { IDPREIS } from './id_preis.js';
import { IDWORTE } from './id_worte.js';
export const IDEIGEN = (() => {
  const S = { L: [], da: null, gebaut: 0, ersatz: 0, ms: 0, modell: null, bau: null, mit: () => null, haus: {} },
    DINGE = new Map(), // id → the thing as the catalogue would describe it
    // a photograph shows colours in the light, a material is given them without it (as gbau/gb_ton.js)
    LICHT = 0.74;
  const von = nr => S.L.find(e => e.nr === nr) || null;
  // ---------------- the thing by its name ----------------
  const kennt = GGDATEN.byId.get.bind(GGDATEN.byId),
    hat = GGDATEN.byId.has.bind(GGDATEN.byId);
  GGDATEN.byId.get = id => kennt(id) || ding(id) || undefined;
  GGDATEN.byId.has = id => hat(id) || !!ding(id);
  function ding(id) {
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
          return H ? T(H.name) : (von(q.nr) || S.mit(q.nr) || {}).name || T('Ding aus einem Bild');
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
        macht: fertig => void baue(q).then(fertig, () => fertig(null)),
      },
      plan = () => (H ? null : (von(q.nr) || S.mit(q.nr) || {}).plan),
      art = () => (H ? 'altglas' : ((R = {}) => R.was || IDPREIS.art(R.plan))(von(q.nr) || S.mit(q.nr) || undefined)),
      beschrieben = () => H ? T(H.text) : q.art === 'bau' ? T('Nach einem Bild Teil für Teil nachgebaut.') : von(q.nr) ? T('Aus deinem Bild gemacht.') : T('Aus einem Bild gemacht, das bei seinem Besitzer geblieben ist. Hier steht es schlicht in Form und Farbe.'); // prettier-ignore
    DINGE.set(id, d);
    return d;
  }
  // ---------------- its body ----------------
  // (read once and kept for the last few things: another height, a copy of it is there at once and shares the pictures)
  const STOFFE = new Map();
  function stoffe(nr) {
    if (!STOFFE.has(nr)) {
      if (STOFFE.size > 7) STOFFE.delete(STOFFE.keys().next().value);
      const P = IDLAGER.form(nr)
        .catch(() => null)
        .then(R => R || S.mit(nr))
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
  async function baue(q) {
    if (q.art === 'haus') return (S.haus[q.nr] && (await S.haus[q.nr].baue(q).catch(() => null))) || schlicht(q);
    const t = performance.now(),
      E = await stoffe(q.nr);
    if (!E) return schlicht(q);
    const R = E.R;
    S.gebaut++;
    if (q.art === 'modell' || q.art === 'bau') {
      if (!E.modell && R.glb && S.modell) E.modell = S.modell(R);
      // (built after its plan: id_bau.js)
      if (!E.modell && R.plan && S.bau) E.modell = S.bau(R);
      const G0 = await E.modell;
      if (!G0) return schlicht(q);
      const A = new THREE.Group(),
        G = G0.clone();
      G.scale.setScalar(q.mass[1] / R.mass[1]);
      A.add(G);
      S.ms = Math.round(performance.now() - t);
      return A;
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
    return G;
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
  const steht = nr => GBAU.state.items.some(i => i.typ === 'ding' && (i.o.moebel || []).some(m => String(m.d).endsWith('-' + nr))); // prettier-ignore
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
    steht,
  };
})();
