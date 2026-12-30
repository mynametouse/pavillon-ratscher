// ===================== V30: from the blank to the sanded board, by hand – to watch (GGFWERK) =====================
// The chapter „Von Hand“ of „Vom Block zum Brett“ (gg/gg_fertigung_block.js): the way they work today (Falko, 24.12.2026, 12:15), without a portal router. fert/fert_hand.js says where
// the board and the tool are; here they are drawn. The drum sander and the table saw stand where they stand in the workshop – of the draft, else of today; from the first picture to
// the last a copy that can move stands in the place of the still one (V42), the drum sander under its tarpaulin until they take that off. The rest is done on a bench at its place in
// the plan (gg/gg_fertigung_halle.js): router, template, sander, sponge (fert/fert_mod_handwerk.js).
// The board itself is one net that grows its edges behind the tool (fert/fert_werden.js), its face a picture in which the tool leaves its lanes.
//   GGFWERK.bau(G, B, r, wege, o)  bench and tools into the frame G of the saw; r: the rig of the block, for its wood; o: { bank: the frame the bench stands in, leim: … the gluing
//                                  table, GR: the root of them all, L: the steps of the story, plane: does the drum sander stand under a tarpaulin }
//   GGFWERK.weiter(H)              one more machine, in a pause → all there?      .braucht(H, k)   does the story need it ('trommel' | 'saege')
//   GGFWERK.legen(H, lage)         the two machines where they stand, once G has its place; lage(k) → { x, y, z, az } in G for one that stands nowhere
//   GGFWERK.platz(k)               the one of the garden it plays at: an entry of WPLATZ.liste() ('trommel' | 'saege'), or null
//   GGFWERK.bereit(H)              all of it now, the still machines out of the building's nets and out of sight until the end
//   GGFWERK.stelle(H, s, u, S)     this moment of step s; sets S.traegt, S.mass; H.o: what fert_hand.js says
//   GGFWERK.ruht(H, S, s)          nobody works there: everything as it was left (once a step)      .strom(H, s, on)   the generator's cord to what step s runs, or nowhere (null)
//   GGFWERK.blick(H, s, u, t)      [eye, aim, angle, shot, at once: no gliding behind] in G's axes      .haende(H, dt)      .ton(H)   what FTON.lauf gets      .licht(H, v)   the middle of the work
//   GGFWERK.hobeln(H, u, P, q)     the electric planer on the block, P = { x, y, z: the table, w, t, l }: sets the block's turn q, → how high its middle lies (null: not now)
//   GGFWERK.agg(H)                 V34: how loud the generator is where one stands; its cord goes to what this step runs (gg/gg_fertigung_aggregat.js), for the band mill's steps too
//   GGFWERK.TISCH                  where the bench stands in G      .brett(H)   { x, y, z }: where a board lies on it (z: its lower face)      .frei(H)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { V } from '../core/head.js';
import { FHANDW } from '../fert/fert_hand.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FWERDEN } from '../fert/fert_werden.js';
import { FMWERK } from '../fert/fert_mod_handwerk.js';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FMSTROM } from '../fert/fert_mod_strom.js';
import { FKABEL } from '../fert/fert_kabel.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { MODFORM } from '../werk/mod_form.js';
import { MODSTOFF } from '../werk/mod_stoff.js';
import { MODSCHLEIF } from '../werk/mod_schleif.js';
import { MODZUSCHNITT } from '../werk/mod_zuschnitt.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { WORKS } from '../garden/workshop.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGFHAND } from './gg_fertigung_haende.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGFAGG } from './gg_fertigung_aggregat.js';
import { GGFPLANE } from './gg_fertigung_plane.js';
import { KSAEGE } from '../werk/mod_saege_klein.js';
export const GGFWERK = (() => {
  const { min, max, sin, cos, abs, PI, floor, hypot } = Math,
    { clamp, teil, v3, ort, AUFRECHT, setz, viele } = GGFKIT,
    TT = FMWERK.TISCH,
    TR = FHANDW.TR,
    KS = FHANDW.KS,
    BEIDE = ['trommel', 'saege'],
    TISCH = { x: -3.35, y: -0.2 }, // (in the frame it stands in: gg/gg_fertigung_block.js lays that to its place)
    // a machine that stands neither in the workshop nor in the plan
    SONST = { trommel: { x: -3.4, y: -2.9, az: 180 }, saege: { x: -1.4, y: -3.6, az: 180 } },
    TYP = { trommel: /^ws-trommelschleifer$/, saege: /^ws-(tischkreissaege|formatsaege)$/ },
    p1 = v3(),
    p2 = v3(),
    HOCH = v3(0, 1, 0),
    _q = new THREE.Quaternion(),
    _m = new THREE.Matrix4();
  // a place or a direction of the frame F, seen from G
  const hin = (H, F, a, w = v3()) => {
      F.updateWorldMatrix(true, false);
      return GGFSTAT.rein(F, H.GR, ort(...a, w));
    },
    wohin = (H, F, v) => v.transformDirection(F.matrixWorld).transformDirection(_m.copy(H.GR.matrixWorld).invert());
  // how far a frame is turned in the garden (radians), whatever it hangs in
  const nord = G => Math.atan2(-G.matrixWorld.elements[2], G.matrixWorld.elements[0]);
  // ---------------------------------------------------------------- the machines, made once ----------------------------------------------------------------
  const MASCH = {};
  const still = g => {
    g.traverse(m => {
      m.userData.noMerge = true;
      m.frustumCulled = false;
    });
    return g;
  };
  // the pieces whose names pass; a round one turns about its own middle
  function stuecke(s, ja) {
    const L = s.fertig().filter(ja),
      g = still(MODSTOFF.gruppe({ fertig: () => L }));
    return g;
  }
  function drehbar(g) {
    g.traverse(m => {
      if (!m.isMesh) return;
      m.geometry.computeBoundingBox();
      const c = m.geometry.boundingBox.getCenter(v3());
      m.geometry.translate(-c.x, -c.y, -c.z);
      m.position.copy(c);
    });
    return g;
  }
  function maschine(k) {
    if (MASCH[k]) return MASCH[k];
    const s = MODFORM.sammler(),
      g = new THREE.Group();
    g.userData.noMerge = true;
    let M;
    if (k === 'trommel') {
      s.spiegel(() => MODSCHLEIF.trommel(s, { breite: 64 }, { w: 1.14, d: 0.71, h: 1.32 }));
      M = {
        g,
        fest: stuecke(s, q => q.name !== 'Brett' && !/^trommel/.test(q.los)),
        dreh: drehbar(stuecke(s, q => /^trommel/.test(q.los))), // (both drums)
      };
    } else {
      s.spiegel(() => MODZUSCHNITT.tischsaege(s, { klapp: true }, {}));
      // the blade tilts about the line where it comes through the table, riving knife and guard with it; the guard rides on the wood
      const kipp = new THREE.Group();
      kipp.userData.noMerge = true;
      kipp.position.y = KS.z;
      M = {
        g,
        kipp,
        fest: stuecke(s, q => !/^(Sägeblatt|Haube|Parallelanschlag|Schiebestock)$/.test(q.name)),
        dreh: drehbar(stuecke(s, q => q.name === 'Sägeblatt')),
        messer: stuecke(s, q => q.name === 'Haube' && q.stoff === 'stahl'),
        haube: stuecke(s, q => q.name === 'Haube' && q.stoff !== 'stahl'),
        zaun: stuecke(s, q => q.name === 'Parallelanschlag'),
      };
      for (const t of [M.dreh, M.messer, M.haube]) {
        const h = new THREE.Group();
        h.userData.noMerge = true;
        t.position.y = -KS.z;
        h.add(t);
        kipp.add(h);
        t.userData.h = h;
      }
      g.add(kipp);
    }
    for (const t of [M.fest, k === 'trommel' && M.dreh, M.zaun]) if (t) g.add(t);
    return (MASCH[k] = M);
  }
  // ---------------------------------------------------------------- the board's face ----------------------------------------------------------------
  // the same wood in every state it goes through, painted once; between two of them the tool's way is the border
  const leinwand = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const zahl = n => {
    const q = sin(n * 12.9898 + 4.1) * 43758.5453;
    return q - floor(q);
  };
  // [how light it is, lines: along the board (its way through the drum) or across it (the band saw), how strong], fuzz of raised fibres
  const ZUSTAND = {
    band: { m: [216, 205, 191], quer: 0.26 },
    trommel: { m: [240, 233, 222], laengs: 0.1 },
    fraes: { m: [244, 238, 229], bahnen: 0.11 }, // (V50: planed under the bridge, lane beside lane, across the board)
    k120: { m: [247, 242, 235], kringel: 0.05 },
    nass: { m: [172, 142, 112] },
    rau: { m: [242, 236, 227], fasern: 0.16 },
    k150: { m: [249, 245, 239], kringel: 0.035 },
    k240: { m: [252, 250, 246] },
    fein: { m: [255, 255, 255] },
  };
  // stift: pencil lines over the sawn face – where they are gone it is level, so nobody grinds a pass too many
  function haut(B, hell, stift) {
    const w = hell.canvas.width,
      h = hell.canvas.height,
      R = FBRETT.roh(B),
      px = w / R.l,
      c = leinwand(w, h),
      x = c.getContext('2d'),
      maske = leinwand(w, h),
      mx = maske.getContext('2d'),
      tex = new THREE.CanvasTexture(c),
      BILD = {};
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = 8;
    let alt = '',
      reif = false;
    function bild(id) {
      if (BILD[id]) return BILD[id];
      const Z = ZUSTAND[id],
        b = (BILD[id] = leinwand(w, h)),
        q = b.getContext('2d');
      q.drawImage(hell.canvas, 0, 0);
      q.globalCompositeOperation = 'multiply';
      q.fillStyle = `rgb(${Z.m.join()})`;
      q.fillRect(0, 0, w, h);
      q.globalCompositeOperation = 'source-over';
      if (Z.quer)
        for (let i = 0, y = 0; y < w; i++) {
          // (the band leaves a line at every tooth's step, some deeper)
          q.fillStyle = `rgba(${zahl(i) < 0.4 ? '255,246,228' : '74,50,28'},${(Z.quer * zahl(i + 7) ** 1.6).toFixed(3)})`;
          q.fillRect(y, 0, px * (0.35 + 0.5 * zahl(i + 3)), h);
          y += px * (0.9 + 2.6 * zahl(i + 11));
        }
      if (Z.laengs)
        for (let i = 0, y = 0; y < h; i++) {
          q.fillStyle = `rgba(${zahl(i) < 0.45 ? '255,248,232' : '84,58,34'},${(Z.laengs * zahl(i + 5) ** 1.4).toFixed(3)})`;
          q.fillRect(0, y, w, px * (0.25 + 0.3 * zahl(i + 2)));
          y += px * (0.5 + 1.4 * zahl(i + 9));
        }
      if (Z.bahnen) {
        // every lane 40 mm, a hair lighter or darker than its neighbour; in it the arcs the cutter's edges leave
        const s = 40 * px;
        for (let i = 0, y = 0; y < w; i++, y += s) {
          q.fillStyle = `rgba(${i % 2 ? '255,248,232' : '84,58,34'},${(Z.bahnen * 0.35).toFixed(3)})`;
          q.fillRect(y, 0, s, h);
          q.fillStyle = `rgba(74,50,28,${Z.bahnen})`;
          q.fillRect(y, 0, px * 0.35, h);
        }
        q.lineWidth = px * 0.22;
        for (let i = 0, y = 0; y < w; i++, y += s)
          for (let x1 = -s; x1 < h + s; x1 += px * 3.1) {
            q.strokeStyle = `rgba(${zahl(x1 + i) < 0.5 ? '255,250,238' : '92,64,38'},${(Z.bahnen * 0.55 * zahl(x1 * 3 + i)).toFixed(3)})`;
            q.beginPath();
            q.arc(y + s / 2, x1, s * 0.52, i % 2 ? PI : 0, i % 2 ? 2 * PI : PI);
            q.stroke();
          }
      }
      if (Z.kringel) {
        q.lineWidth = px * 0.3;
        for (let i = 0; i < 420; i++) {
          q.strokeStyle = `rgba(${i % 2 ? '255,248,232' : '92,64,38'},${Z.kringel})`;
          q.beginPath();
          const a = zahl(i + 21) * 6.3;
          q.arc(zahl(i) * w, zahl(i + 500) * h, px * (1.5 + 3 * zahl(i + 40)), a, a + 2.4);
          q.stroke();
        }
      }
      if (Z.fasern) {
        q.lineWidth = px * 0.28;
        q.strokeStyle = `rgba(255,250,240,${Z.fasern})`;
        q.beginPath();
        for (let i = 0; i < 5200; i++) {
          const a = zahl(i + 3) * w,
            e = zahl(i + 9000) * h,
            r = zahl(i + 17) * 6.3,
            l = px * (0.4 + 0.9 * zahl(i + 29));
          q.moveTo(a, e);
          q.lineTo(a + l * cos(r), e + l * sin(r));
        }
        q.stroke();
      }
      if (stift && id === 'band') {
        // one long line from hand, there and back
        q.strokeStyle = 'rgba(38,40,47,0.62)';
        q.lineWidth = px * 2.1;
        q.lineCap = q.lineJoin = 'round';
        q.beginPath();
        const n = max(4, floor(R.l / 55));
        for (let i = 0; i <= n * 24; i++) {
          const t = i / 24,
            hin = floor(t) % 2 ? 1 - (t % 1) : t % 1;
          q.lineTo(
            w * (0.05 + (0.9 * t) / n) + px * 5 * sin(t * 5.1 + 1),
            h * (0.5 - 0.43 * cos(PI * hin)) + px * 4 * sin(t * 7.3)
          );
        }
        q.stroke();
      }
      return b;
    }
    // how much of the face is level already: the high places first. The band wandered a little and the slice is a little twisted – so its hills lie
    const FLECK = [];
    function fleck(m) {
      const i = min(9, floor(m * 10));
      if (FLECK[i]) return FLECK[i];
      const a = Math.ceil(w / 8),
        b = Math.ceil(h / 8),
        cc = (FLECK[i] = leinwand(a, b)),
        q = cc.getContext('2d'),
        d = q.createImageData(a, b),
        Z = new Float32Array(a * b);
      for (let y = 0; y < b; y++)
        for (let xx = 0; xx < a; xx++) {
          const u = (6.28 * xx) / a,
            v = (6.28 * y) / b;
          Z[y * a + xx] = 0.5 * sin(1.35 * u + 0.5 * sin(0.8 * v) + 0.8) + 0.35 * sin(0.9 * v + 0.35 * u + 2.1) + 0.14 * sin(3.3 * u - 0.5 * v) + 0.05 * zahl(xx * 7 + y * 131); // prettier-ignore
        }
      const t = Float32Array.from(Z).sort()[floor((1 - (i + 0.5) / 10) * (Z.length - 1))];
      for (let k = 0; k < Z.length; k++) d.data[4 * k + 3] = 255 * clamp((Z[k] - t) / 0.09 + 0.5, 0, 1);
      q.putImageData(d, 0, 0);
      return cc;
    }
    // what tool and drum have done so far, as white on nothing
    function weg(H) {
      mx.globalCompositeOperation = 'source-over';
      mx.clearRect(0, 0, w, h);
      if (H.art === 'zug') {
        mx.fillStyle = '#fff';
        mx.fillRect(0, 0, w * H.k, h);
        if (H.fleck && H.m < 0.995) {
          mx.globalCompositeOperation = 'destination-in';
          mx.drawImage(fleck(H.m), 0, 0, w, h);
        }
      } else {
        const Q = H.bahn,
          e = FHANDW.auf(Q, H.k),
          an = p => [(p[0] / R.l + 0.5) * w, (p[1] / R.b + 0.5) * h];
        mx.strokeStyle = '#fff';
        mx.lineWidth = Q.w * px * 0.98;
        mx.lineCap = mx.lineJoin = 'round';
        mx.beginPath();
        mx.moveTo(...an(Q.P[0]));
        for (let i = 1; i < e[2]; i++) mx.lineTo(...an(Q.P[i]));
        mx.lineTo(...an(e));
        mx.stroke();
      }
      mx.globalCompositeOperation = 'source-in';
      mx.drawImage(bild(H.b), 0, 0);
    }
    // the face after pass j of n, for the boards that lie one behind the other (half as fine: one never comes near them)
    const STUFE = new Map();
    function leer() {
      for (const M of STUFE.values()) {
        M.map.dispose();
        M.dispose();
      }
      STUFE.clear();
    }
    function stufe(j, n, gang, fein) {
      const b = fein ? 'k150' : gang && j > n - 2 ? 'k120' : 'trommel', // (the last two passes with the finer belts)
        key = `${min(j, n)}/${n} ${b}`;
      if (!STUFE.has(key)) {
        const c1 = leinwand(w >> 1, h >> 1),
          q = c1.getContext('2d'),
          m = fein ? FHANDW.glattNach(j) : FHANDW.eben(j, n);
        q.drawImage(bild(fein ? 'fraes' : 'band'), 0, 0, c1.width, c1.height);
        if (m > 0) {
          weg({ art: 'zug', k: 1, m, b, fleck: true });
          q.drawImage(maske, 0, 0, c1.width, c1.height);
        }
        const t = new THREE.CanvasTexture(c1);
        t.colorSpace = THREE.SRGBColorSpace;
        t.flipY = false;
        t.anisotropy = 8;
        STUFE.set(key, FSTOFF.holz(t));
      }
      return STUFE.get(key);
    }
    return {
      tex,
      stufe,
      frei() {
        leer();
        tex.dispose();
      },
      male(H) {
        // (the grain comes finer in the pauses: then all of it once more)
        if (hell.fertig && !reif) {
          reif = true;
          alt = '';
          for (const k in BILD) delete BILD[k];
          leer();
        }
        const teilweise = H.b && H.m > 0.002 && H.k > 0,
          flecken = teilweise && H.fleck && H.m < 0.995,
          ganz = !teilweise || H.art === 'alles' || (H.k >= 1 && !flecken),
          key = [H.a, teilweise ? H.b : '', ganz ? 1 : (H.k * 70).toFixed(0), teilweise ? (flecken ? 'f' + floor(H.m * 10) : (H.m * 30).toFixed(0)) : 0].join(); // prettier-ignore
        if (key === alt) return;
        alt = key;
        x.globalAlpha = 1;
        x.drawImage(bild(H.a), 0, 0);
        if (teilweise) {
          x.globalAlpha = H.fleck ? 1 : min(1, H.m);
          if (ganz) x.drawImage(bild(H.b), 0, 0);
          else {
            weg(H);
            x.drawImage(maske, 0, 0);
          }
          x.globalAlpha = 1;
        }
        tex.needsUpdate = true;
      },
    };
  }
  // ---------------------------------------------------------------- cords and hose ----------------------------------------------------------------
  // V34: his router and his sander have a cord (Falko, 24.12.2026, 16:29). The router's falls over the board and the far edge of the bench to a reel on the ground; the sander's runs
  // along its hose to the vacuum, which has a socket for it. Lines of fert/fert_kabel.js, put anew where the tool is.
  const REEL = { x: -0.36, y: -0.74 },
    PORT = [0.5, -0.618, 0.34], // the mouth of the vacuum
    KD = 0.0036, // a cord of 7 mm, a hose of 33
    SD = 0.0165,
    NL = [30, 25, 60]; // points of the cord on the bench, of what hangs behind it, of the hose
  function leinen(T) {
    const mesh = (n, seg, farbe, name) => {
        const N = FKABEL.netz(n, seg, farbe),
          m = GGFKIT.netz(FSTOFF.geo(N), FSTOFF.mat('matt'), name);
        for (const a of ['position', 'normal']) m.geometry.attributes[a].setUsage(THREE.DynamicDrawUsage);
        m.frustumCulled = false;
        T.add(m);
        return { N, m };
      },
      L = {
        kabel: mesh(NL[0] + NL[1] - 1, 6, '#141617', 'kabel'),
        schlauch: mesh(NL[2], 14, '#33393c', 'schlauch'),
        kordel: mesh(NL[2], 6, '#141617', 'kordel'),
        a: new Float64Array(3 * NL[0]),
        b: new Float64Array(3 * NL[1]),
        k: new Float64Array(3 * (NL[0] + NL[1] - 1)),
        s: new Float64Array(3 * NL[2]),
        q: new Float64Array(3 * NL[2]),
        alt: {},
      };
    // reel and vacuum are plugged in themselves
    const R = setz(still(FSTOFF.gruppe(FMSTROM.trommel(), 'trommel')), REEL.x, REEL.y, 0),
      S = FMSTROM.stecker(false),
      [d0, d1] = FMSTROM.TR.dosen;
    T.add(R);
    for (const d of [d0, d1]) {
      const m = still(FSTOFF.gruppe(S, 'stecker'));
      setz(m, REEL.x + d.p[0], REEL.y + d.p[1] + 0.004, d.p[2]);
      T.add(m);
    }
    L.dose = [REEL.x + d0.p[0], REEL.y + d0.p[1] + 0.004 + FMSTROM.STECKER[0], d0.p[2]];
    const P = new Float64Array(3 * 34),
      N = FKABEL.netz(34, 6, '#141617');
    FKABEL.bogen(P, [REEL.x + d1.p[0], REEL.y + d1.p[1] + 0.004 + FMSTROM.STECKER[0], d1.p[2]], [0, 0.9, -0.44], [0.335, -0.95, 0.12], [-1, 0, -0.1], 1.3, FKABEL.kante(), KD); // prettier-ignore
    T.add(GGFKIT.netz(FSTOFF.geo(FKABEL.haut(N, P, KD)), FSTOFF.mat('matt'), 'saugerkabel'));
    return L;
  }
  const o1 = [0, 0, 0],
    o2 = [0, 0, 0],
    o3 = [0, 0, 0],
    o4 = [0, 0, 0],
    RUNTER = [0, -0.55, -0.83],
    AUS = [0, 1, -0.25];
  // a place and a direction of the tool in the bench's axes
  function amTisch(H, g, q, p, d) {
    p1.set(q.p[0], q.p[2], -q.p[1]).applyQuaternion(g.quaternion).add(g.position).add(H.zeug.position);
    p[0] = p1.x;
    p[1] = -p1.z;
    p[2] = p1.y;
    p1.set(q.d[0], q.d[2], -q.d[1]).applyQuaternion(g.quaternion);
    d[0] = p1.x;
    d[1] = -p1.z;
    d[2] = p1.y;
  }
  const schlauchDick = i => (i < 3 ? 0.0178 : i % 15 === 9 || i % 15 === 10 ? SD + 0.0019 : SD); // (a strap every now and then holds the cord on it)
  function haenge(H, Z) {
    const L = H.leinen,
      B = H.B,
      o = H.o,
      liegt = !!Z, // is there a board on the bench?
      oben = TT.h + TT.matte + (liegt && o.spitzen ? FMWERK.SPITZ : 0) + (liegt ? o.form.dick / 1000 : 0),
      Q = liegt ? o.schablone : null,
      platte = Q && Q.z < B.h / 1000 + 0.004;
    for (const k of ['fraese', 'schleifer']) {
      const g = H.w[k],
        key = [...g.position.toArray(), ...g.quaternion.toArray(), oben, platte ? 1 : 0].map(v => v.toFixed(5)).join();
      if (L.alt[k] === key) continue;
      L.alt[k] = key;
      const K = [[-TT.w / 2, TT.w / 2, -TT.d / 2, TT.d / 2, TT.h]];
      if (liegt) K.push([-B.l / 2000, B.l / 2000, H.yb - B.b / 2000, H.yb + B.b / 2000, oben]);
      if (platte) K.push([-B.l / 2000 - 0.085, B.l / 2000 + 0.085, H.yb - B.b / 2000 - 0.085, H.yb + B.b / 2000 + 0.085, oben + FMWERK.PLATTE]); // prettier-ignore
      const tief = FKABEL.kante(...K);
      let teile;
      if (k === 'fraese') {
        amTisch(H, g, FMWERK.KORD, o1, o2);
        o3[0] = clamp(REEL.x + 0.1 + 0.45 * (o1[0] - REEL.x), -TT.w / 2 + 0.05, TT.w / 2 - 0.05);
        o3[1] = -TT.d / 2 - 0.009;
        o3[2] = TT.h + KD * 0.6;
        FKABEL.liegt(L.a, o1, o2, o3, tief, KD);
        FKABEL.bogen(L.b, o3, RUNTER, L.dose, AUS, clamp(1.72 - FKABEL.lang(L.a), 0.86, 1.3), FKABEL.kante(), KD);
        L.k.set(L.a);
        L.k.set(L.b, 3 * NL[0] - 3);
        teile = [[L.kabel, L.k, KD]];
      } else {
        amTisch(H, g, FMWERK.ROHR, o1, o2);
        // (how much of it is up there follows from how far it is, and whether it has to turn round over the tool)
        const weit = Math.hypot(o1[0] - PORT[0], o1[1] - PORT[1] - 0.075, o1[2] - PORT[2] - 0.075);
        FKABEL.muffe(L.s, o1, o2, PORT, 0.12 + 1.12 * weit + 0.1 * max(0, o2[2]), tief, SD);
        amTisch(H, g, FMWERK.KORD2, o3, o4);
        FKABEL.neben(L.s, L.q, o3, SD + KD * 0.8);
        // (at the vacuum it leaves the hose for the socket beside it)
        const n = NL[2] - 1;
        for (let i = n - 9; i <= n; i++) L.q[3 * i] += 0.075 * teil(i, n - 9, n);
        teile = [
          [L.schlauch, L.s, schlauchDick],
          [L.kordel, L.q, KD],
        ];
      }
      for (const [q, P, r] of teile) {
        FKABEL.haut(q.N, P, r);
        q.m.geometry.attributes.position.array.set(q.N.pos);
        q.m.geometry.attributes.normal.array.set(q.N.nor);
        q.m.geometry.attributes.position.needsUpdate = q.m.geometry.attributes.normal.needsUpdate = true;
      }
    }
  }
  // ---------------------------------------------------------------- setting up ----------------------------------------------------------------
  function platz(k) {
    const L = WPLATZ.liste().filter(e => TYP[k].test(e.typ) && !e.weg);
    return L.find(e => e.heute && e.typ !== 'ws-formatsaege') || L[0] || null;
  }
  // (as soon as the frame of the saw stands in the garden) Falko, 25.12.2026, 0:17: „… beim Trommelschleifer irgendwie 2 Trommelschleifmaschinen leicht verdreht an derselben Stelle“:
  // the frame the copy hangs in is turned with the saw, itself it has no turn – and one of the draft was looked up by its key as a word, so it was never put aside
  function legen(H, lage) {
    const G = H.G;
    G.updateWorldMatrix(true, false);
    for (const k of BEIDE) {
      const st = H.st[k],
        e = (H.ort[k] = platz(k));
      if (!e) {
        GGFSTAT.lege(st, (lage && lage(k)) || SONST[k]);
        continue;
      }
      const q = WPREIN.welt(e, 1, 0);
      st.position.copy(G.worldToLocal(V(e.x, e.y, KERN.ground(e.x, e.y) + (e.heute ? 0.02 : 0))));
      st.rotation.y = Math.atan2(q[1] - e.y, q[0] - e.x) - nord(G);
    }
    GGFAGG.legen(H.agg);
    // (the copy of a generator stands there all the time, not only while its cord goes somewhere)
    H.kopie = H.agg.eigen ? H.GR.children.find(o => o.name === 'fert:aggregat-kopie') || null : null;
  }
  // ---- V34: everything runs on the generator (Falko, 24.12.2026, 16:29: „… einzeln, weil sonst zu viel Strom gezogen würde“) ----
  // where the cord of each machine ends on the ground, in the machine's own frame (their models: werk/mod_schleif.js, werk/mod_zuschnitt.js); the reel's own goes in below
  const KORD = {
      trommel: { p: [-0.12, -0.42, 0.008], d: [1, -0.1, 0] },
      saege: { p: [-0.42, 0.02, 0.008], d: [-0.75, 0.6, 0] },
      tisch: { p: [REEL.x + FMSTROM.TR.hinein.p[0], REEL.y, FMSTROM.TR.hinein.p[2]], d: FMSTROM.TR.hinein.d },
    },
    // the band mill's carriage pulls its cord along: a loop on the ground beyond the end of the track, from there on it stays where it lies
    ENDE = { p: [KSAEGE.HEUTE.l / 2 + 1.05, -0.36, 0.012], d: [0.94, -0.34, 0], blau: true },
    NS = 40;
  function schlaufe(H) {
    const N = FKABEL.netz(NS, 6, '#1b1d1e'),
      m = GGFKIT.netz(FSTOFF.geo(N), FSTOFF.mat('matt'), 'schlaufe');
    m.frustumCulled = false;
    m.visible = false;
    H.G.add(m);
    H.sl = { N, m, P: new Float64Array(3 * NS), x: NaN };
  }
  function strom(H, s, lauf) {
    const kap = s ? s.kap : '',
      o = H.o,
      block = kap === 'saegen',
      wo = kap === 'hand' ? o.wo : block ? 'block' : s && s.id === 'hobeln' ? 'tisch' : '',
      Q = H.sl;
    let A = null,
      an = false;
    if (block) {
      A = ENDE;
      an = s.schnitt !== undefined;
      const x = H.r.kopf.position.x;
      if (Q.x !== x) {
        Q.x = x;
        FKABEL.bogen(Q.P, [x + KSAEGE.KORD.p[0], KSAEGE.KORD.p[1], KSAEGE.KORD.p[2]], KSAEGE.KORD.d, ENDE.p, [0.9, 0.3, 0], 2.2, null); // prettier-ignore
        FKABEL.haut(Q.N, Q.P, 0.0058);
        const at = Q.m.geometry.attributes;
        at.position.array.set(Q.N.pos);
        at.normal.array.set(Q.N.nor);
        at.position.needsUpdate = at.normal.needsUpdate = true;
      }
    } else if (wo) {
      const st = H.st[wo],
        K = KORD[wo];
      hin(H, st, K.p, p1);
      wohin(H, st, ort(...K.d, p2));
      A = { p: [p1.x, -p1.z, p1.y], d: [p2.x, -p2.z, p2.y] };
      an =
        kap !== 'hand'
          ? !!(H.ho && H.ho.da)
          : o.wo !== 'tisch'
            ? o.motor.rpm > 60
            : o.zeug.an > 0.05 && o.zeug.art !== 'schwamm';
    }
    Q.m.visible = block;
    GGFAGG.stelle(H.agg, wo, A, an && lauf);
    if (H.kopie) H.kopie.visible = true;
  }
  function bau(G, B, r, wege, { bank = G, leim = G, GR = G, L = [], plane = false } = {}) {
    const H = {
      G,
      GR,
      leim,
      B,
      wege,
      r,
      st: {},
      ort: {},
      an: {},
      weg: [],
      da: false,
      o: FHANDW.leer(),
      wie: {},
      L: {},
    };
    for (const k of ['tisch', ...BEIDE]) {
      const st = (H.st[k] = new THREE.Group());
      st.name = 'fert:platz-' + k;
      st.userData.noMerge = true;
      (k === 'tisch' ? bank : G).add(st);
      H.L[k] = L.filter(q => q.kap === 'hand' && !q.szene && q.wo === k);
    }
    H.szene = L.some(q => q.szene === 'scheibeteilen');
    setz(H.st.tisch, TISCH.x, TISCH.y, 0);
    H.st.trommel.visible = H.st.saege.visible = false;
    const T = H.st.tisch,
      teilVon = (N, t) => still(FSTOFF.gruppe(N, t)),
      N = FMWERK.tisch();
    T.add(teilVon(N, 'tisch'), teilVon(N, 'matte'), teilVon(N, 'sauger'));
    // ---- the board ----
    H.W = FWERDEN.neu(B);
    H.o.W = H.W;
    H.geo = FSTOFF.geo(H.W);
    for (const a of ['position', 'normal', 'uv', 'color']) H.geo.attributes[a].setUsage(THREE.DynamicDrawUsage);
    H.haut = haut(B, r.hirn, /^(serie|grob)$/.test(wege['planen-o']));
    H.mat = FSTOFF.holz(H.haut.tex);
    H.mesh = GGFKIT.netz(H.geo, H.mat, 'werkstueck');
    H.brett = new THREE.Group();
    H.brett.userData.noMerge = H.brett.userData.lose = H.brett.userData.holz = true;
    H.brett.add(H.mesh);
    // ---- what lies on the bench: the board's place is near its front edge, so that a clamp reaches it ----
    H.yb = TT.d / 2 - 0.105 - B.b / 2000;
    H.zeug = setz(new THREE.Group(), 0, H.yb, TT.h + TT.matte);
    H.zeug.userData.noMerge = true;
    T.add(H.zeug);
    const F = FMWERK.fraese(B),
      SL = FMWERK.schleifer(),
      w = {
        fraese: new THREE.Group(),
        schleifer: new THREE.Group(),
        schwamm: teilVon(FMWERK.schwamm(), 'schwamm'),
      };
    H.fase = teilVon(F, 'fase');
    H.kehl = teilVon(F, 'kehl');
    w.fraese.add(teilVon(F, 'fraese'), H.fase, H.kehl);
    w.schleifer.add(teilVon(SL, 'schleifer'));
    H.leinen = leinen(T);
    for (const g of Object.values(w)) H.zeug.add(g);
    H.w = w;
    const rahmen = wege.rille === 'rahmen';
    H.schablone = teilVon(FMWERK.schablone(B, rahmen), 'schablone');
    H.zeug.add(H.schablone);
    const ZW = FMBLOCK.zwinge(TT.dick + TT.matte + B.h / 1000 + FMWERK.PLATTE);
    H.zu = [viele(GGFKIT.ausNetz(ZW, 'zwinge'), 2), viele(GGFKIT.ausNetz(ZW, 'zwoben'), 2)];
    for (const z of H.zu) T.add(z.G);
    H.spitzen = setz(teilVon(FMWERK.spitzen(B.l / 1000), 'spitzen'), 0, H.yb, TT.h + TT.matte + FMWERK.SPITZ);
    T.add(H.spitzen);
    // ---- at the saw ----
    H.lade = teilVon(FMWERK.schlitten(max(B.l, B.b) / 1000), 'schlitten');
    H.stock = teilVon(FMWERK.stock(), 'stock');
    H.auszug = teilVon(FMWERK.auszug(0.34, max(B.l, B.b) / 1000 + 0.075), 'auszug');
    H.st.saege.add(H.lade, H.stock, setz(H.auszug, 0, 0, KS.z));
    // where hands lie on what one pushes: on the sled's grips, on the push stick and the board before it; on the tools (gg/gg_hand.js reads these)
    {
      const l = max(B.l, B.b) / 1000,
        griff = (g, c, hx, hy, pkt) => {
          g.userData.ghBox = { c, a: [v3(1, 0, 0), v3(0, 0, 1), v3(0, 1, 0)], h: [hx, hy, hy] };
          g.userData.pkt = Object.assign({ lokal: true, oben: true }, pkt);
        };
      griff(H.lade, v3((-l - 0.07) / 2, 0.128, -0.288), l / 2, 0.018, { l: [-0.12, 0.128, -0.288], r: [0.05 - l, 0.128, -0.288] }); // prettier-ignore
      griff(H.stock, v3(0, 0.15, -0.21), 0.04, 0.016, { r: [0, 0.15, -0.21] });
      const { FR } = FMWERK;
      griff(w.fraese, v3(0, FR.griff, 0), FR.r, FR.r, { r: [0, FR.griff, 0] });
      // (seen from outside he holds it by its neck, over the paddle; with one's own eyes the palm lies on its head)
      w.schleifer.userData.ghBox = {
        c: v3(0, 0.082, 0.078),
        a: [v3(0, 0, 1), v3(1, 0, 0), v3(0, 1, 0)],
        h: [0.05, 0.03, 0.027],
      };
      w.schleifer.userData.pkt = { lokal: true, oben: true, r: [0, 0.082, 0.078] };
      griff(w.schwamm, v3(0, 0.028, 0), 0.06, 0.016, { r: [0, 0.028, 0] });
      const R = FBRETT.roh(B);
      H.brett.userData.kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [R.l / 1000, R.b / 1000, B.h / 1000] }; // prettier-ignore
      const q = max(1, floor((TR.breit * 1000) / (R.b + 8)));
      H.gibt = [0, 1].map(() => new THREE.Object3D());
      for (const g of H.gibt) H.st.trommel.add(g);
      for (const g of H.gibt) g.userData.kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [R.l / 1000 + 1e-3 * q, (q * R.b) / 1000 + 0.004, R.h / 1000] }; // prettier-ignore
    }
    // boards one behind the other under the drums: the net of the board itself, every row with a face of its own
    H.reihe = Array.from({ length: 12 }, () => {
      const m = GGFKIT.netz(H.geo, H.mat, 'reihe');
      m.visible = false;
      m.userData.lose = true;
      H.st.trommel.add(m);
      return m;
    });
    H.stufen = BEIDE.filter(k => braucht(H, k));
    H.agg = GGFAGG.bau(GR);
    if (plane && braucht(H, 'trommel')) H.plane = GGFPLANE.bau(H.st.trommel);
    schlaufe(H);
    return H;
  }
  const braucht = (H, k) => H.L[k].length > 0;
  // (V58: a scene may play at the table saw where the way itself needs none any more – with the router: the garden's own steps aside for it, too)
  const raeumt = (H, k) => braucht(H, k) || (k === 'saege' && H.szene);
  // the machines are a few thousand triangles each: one at a time
  function weiter(H) {
    const k = H.stufen.shift();
    if (k) H.st[k].add(maschine(k).g);
    return (H.da = !H.stufen.length);
  }
  function bereit(H) {
    while (!weiter(H));
    if (H.los) return;
    H.los = true;
    for (const k of BEIDE) {
      if (!raeumt(H, k)) continue;
      // (today's machines are part of the building's nets until they are moved for the first time)
      const e = H.ort[k],
        S = e && WSTUECK.von(e.key);
      if (S && !S.g) WORKS.loese(S);
      tausche(H, k, true);
    }
  }
  // what stands there in the garden steps aside for the copy
  const steht = key => {
    const S = WSTUECK.von(key);
    return S ? S.g : (GB3D.LIVE.get(+String(key).replace(/^g:/, '')) || {}).group; // (the draft's things are known by number)
  };
  function tausche(H, k, an) {
    if (!!H.an[k] === an) return;
    H.an[k] = an;
    H.st[k].visible = an;
    if (an) {
      const fort = q => {
        if (H.weg.some(w => w[1] === q)) return;
        H.weg.push([k, q, q.visible]);
        q.visible = false;
      };
      H.st[k].getWorldPosition(p1);
      const e = H.ort[k],
        g = e && steht(e.key);
      if (g) fort(g);
      // (today's machine and one of the draft right at its place: never two in one another)
      for (const q of WPLATZ.liste()) {
        if (q.weg || !TYP[k].test(q.typ) || (e && q.key === e.key)) continue;
        const d = steht(q.key);
        if (d && hypot(q.x - p1.x, q.y + p1.z) < 0.6) fort(d);
      }
      // (what the game keeps lying on it: the push stick)
      for (const T of Object.values((window.PLAY && window.PLAY.things) || {}))
        if (T.world && T.world.visible && T.world.parent && T.world.getWorldPosition(p2).distanceTo(p1.setY(p2.y)) < 0.72) fort(T.world); // prettier-ignore
    } else
      H.weg = H.weg.filter(q => {
        if (q[0] === k) q[1].visible = q[2];
        return q[0] !== k;
      });
  }
  // ---------------------------------------------------------------- a moment ----------------------------------------------------------------
  function stelle(H, s, u, S) {
    const B = H.B,
      o = H.o;
    H.s = s;
    if (!H.los) bereit(H);
    for (const q of H.weg) if (q[1].visible) q[1].visible = false; // (the garden put it out again meanwhile)
    if (H.plane) GGFPLANE.stelle(H.plane, s.id === 'plane' ? u : S.t >= H.tPlane ? 1 : 0);
    if (s.id === 'plane') {
      if (o.wo !== 'trommel' || H.brett.visible) ruht(H, S);
      H.s = s;
      o.wo = 'trommel';
      return;
    }
    FHANDW.bild(B, s, u, o);
    strom(H, s, !!S.lauf);
    H.brett.visible = !(o.reihe && o.reihe.weg);
    ablage(H, o.wo === 'tisch' ? o.zeug : null, S);
    // ---- the board ----
    const st = H.st[o.wo],
      hebt = o.spitzen ? FMWERK.SPITZ : 0,
      d = o.form.dick / 1000;
    if (H.brett.parent !== st) st.add(H.brett);
    if (o.wo === 'tisch') ort(0, H.yb, TT.h + TT.matte + hebt, p1);
    else ort(...o.p, p1);
    p1.y += d / 2;
    H.brett.position.copy(p1);
    H.brett.rotation.set(o.roll, o.az, 0, 'YXZ');
    H.mesh.position.y = -d / 2;
    if (H.W.setz(o.form)) for (const a of ['position', 'normal', 'uv', 'color']) H.geo.attributes[a].needsUpdate = true;
    H.haut.male(o.haut);
    H.mat.roughness = 0.7 - 0.36 * o.nass;
    if (o.hand) {
      const R = FBRETT.roh(B);
      S.traegt = H.brett;
      S.mass = { l: R.l / 2000, b: R.b / 2000, m: d / 2, u: o.u };
    }
    // ---- the machines ----
    H.wie[o.wo] = '';
    if (o.wo === 'trommel') {
      if (S.lauf) for (const m of maschine('trommel').dreh.children) m.rotation.x -= 0.9;
      reihe(H, o.reihe, S.nah);
    } else if (o.wo === 'saege') {
      if (S.lauf) for (const m of maschine('saege').dreh.children) m.rotation.x += 1.9;
      saege(H, o);
    }
  }
  // blade, guard, fence, sled as this moment has them
  function saege(H, o) {
    const B = H.B,
      M = maschine('saege');
    M.kipp.rotation.z = o.kipp; // (its upper end away from the board)
    M.dreh.userData.h.position.y = o.hoch - KS.hoch;
    M.messer.userData.h.position.y = o.hoch - KS.hoch;
    M.haube.userData.h.position.y = (o.lade === null ? 0 : KS.lade) + B.h / 1000 - 0.012;
    M.haube.visible = !o.kipp; // (over a tilted blade it finds no place)
    H.lade.visible = o.lade !== null;
    if (H.lade.visible) setz(H.lade, 0, o.lade, KS.z);
    M.zaun.visible = H.auszug.visible = H.stock.visible = o.zaun !== null;
    if (o.zaun !== null) {
      M.zaun.position.x = o.zaun + 0.12;
      const l = (abs(sin(o.az)) > 0.5 ? B.l : B.b) / 2000;
      setz(H.stock, o.p[0] + 0.03, o.p[1] + l + 0.006, KS.z + 0.004);
      H.stock.visible = o.p[2] < KS.z + 0.002;
    }
  }
  // Nobody works here: no board, the tools on the bench, both machines as the last step at them has left them (before the first one: as that begins). Once a step, not at every picture
  function ruht(H, S, s = null) {
    H.s = null;
    if (!H.los) bereit(H);
    H.brett.visible = false;
    for (const m of H.reihe) m.visible = false;
    ablage(H, null, S);
    strom(H, s, !!S.lauf);
    if (H.plane) GGFPLANE.stelle(H.plane, S.t >= H.tPlane ? 1 : 0);
    if (!braucht(H, 'saege')) return;
    const L = H.L.saege.filter(q => q.t0 + q.d <= S.t + 1e-6),
      q = L[L.length - 1] || H.L.saege[0],
      wie = q.id + L.length;
    if (H.wie.saege === wie) return;
    H.wie.saege = wie;
    FHANDW.bild(H.B, q, L.length ? 1 : 0, H.o);
    saege(H, H.o);
  }
  const NB = [0, 0, 0];
  function reihe(H, Q, nah) {
    for (const g of H.gibt) g.da = false;
    let n = 0;
    const rest = () => {
      for (; n < H.reihe.length; n++) H.reihe[n].visible = false;
    };
    if (!Q) return rest();
    // rows butt to butt, two side by side; a row is laid on and taken off beside the machine (with one's own eyes: from under them). They are always the same blanks, once more and once
    // more: so row k has been through k times, and under the hood, where nobody sees it, it gets the face of k + 1
    const k0 = floor((Q.s - 2 * Q.ein) / Q.l),
      d = H.o.form.dick / 2000,
      q = H.brett.quaternion,
      lage = (y, r) => {
        if (nah && y > 0) {
          NB[0] = 0;
          NB[1] = y;
          NB[2] = 0.3 * r ** 1.6;
        } else FHANDW.neben(Q, y, NB);
      };
    p2.set(0, -d, 0).applyQuaternion(q);
    for (let k = max(0, k0 - 1); n < 11 && k < k0 + 7; k++)
      for (let i = 0; i < Q.q; i++) {
        if (!k && !i) continue; // (that one is the board itself)
        const y = Q.ein + k * Q.l - Q.s,
          raus = max(0, (abs(y) - Q.ein) / Q.l);
        if (raus > 1) continue;
        const m = H.reihe[n++];
        m.visible = true;
        m.material = H.haut.stufe(k + (y < 0 ? 1 : 0), Q.n, Q.gang, Q.fein);
        lage(y, raus);
        ort(TR.x + (i - (Q.q - 1) / 2) * Q.b + NB[0], NB[1], TR.z + NB[2] + d, m.position).add(p2);
        m.quaternion.copy(q);
      }
    rest();
    // the row one of them is laying on, and the one the other takes off
    const auf = Q.s / Q.l - floor(Q.s / Q.l), // 0: a row begins to go in
      ab = (Q.s - 2 * Q.ein) / Q.l,
      f = ab - floor(ab);
    for (const [i, k, y] of [
      [0, 1 - auf, Q.ein + (1 - auf) * Q.l],
      [1, f, -Q.ein - f * Q.l],
    ]) {
      const g = H.gibt[i];
      g.da = k < 0.85 && (!i || ab > 0);
      lage(y, k);
      g.weg = k;
      ort(TR.x + NB[0], NB[1], TR.z + H.r.P.dicke / 2000 + NB[2], g.position);
      g.rotation.y = PI / 2;
    }
  }
  // ---- the block on its narrow side, planed along the grain ----
  const LANG = v3(1, 0, 0);
  function hobeln(H, u, P, q) {
    const da = u > 0 && u < 1;
    if (!da && !H.hobel) return null;
    if (!H.hobel) {
      H.hobel = still(FSTOFF.gruppe(FMWERK.hobel(), 'hobel'));
      H.leim.add(H.hobel);
    }
    H.ho = da ? FHANDW.hobel(u, P.l, P.t, H.ho || {}) : null;
    H.hobel.visible = da && H.ho.da;
    if (!da) return null;
    const o = H.ho,
      a = (o.phi * PI) / 2,
      hoch = (abs(cos(a)) * P.t + abs(sin(a)) * P.w) / 2;
    q.premultiply(_q.setFromAxisAngle(LANG, -a));
    ort(P.x + o.x, P.y + o.y, P.z + 2 * hoch + 0.0008 + o.hoch, H.hobel.position);
    H.hobel.rotation.y = PI; // (it goes to his right)
    H.hoS = P.z + 2 * hoch;
    return P.z + hoch;
  }
  // tools lie on the bench until they are taken
  const LIEGT = { fraese: [0.43, 0.0, 0.35], schleifer: [0.1, -0.235, 1.3], schwamm: [-0.36, -0.24, 0.2] };
  function ablage(H, Z, S) {
    const o = H.o,
      B = H.B,
      h = B.h / 1000,
      hebt = Z && o.spitzen ? FMWERK.SPITZ : 0;
    for (const [k, g] of Object.entries(H.w)) {
      if (!Z || Z.art !== k) {
        const [x, y, a] = LIEGT[k];
        setz(g, x, y - H.yb, -TT.matte);
        g.rotation.set(0, a, 0);
        continue;
      }
      setz(g, Z.x / 1000, Z.y / 1000, Z.z + hebt * clamp(Z.z / h, 0, 1));
      if (Z.neig && hypot(...Z.neig) > 1e-4) {
        // leaning outwards: about the level line along the edge
        p2.set(Z.neig[0], 0, -Z.neig[1]);
        const w = p2.length();
        g.quaternion.setFromAxisAngle(p1.crossVectors(HOCH, p2.divideScalar(w)), w).multiply(_q.setFromAxisAngle(HOCH, Z.dreh || 0)); // prettier-ignore
      } else g.rotation.set(0, Z.dreh || 0, 0);
    }
    haenge(H, Z);
    // (it hums in the hand; the cord does not tremble with it)
    if (Z && Z.an > 0.5 && S.lauf && Z.art !== 'schwamm') {
      const p = H.w[Z.art].position;
      p.x += (Math.random() - 0.5) * 0.0006;
      p.z += (Math.random() - 0.5) * 0.0006;
    }
    H.fase.visible = !Z || !Z.kehl;
    H.kehl.visible = !!Z && !!Z.kehl;
    if (Z && Z.an > 0.05 && S.lauf) H.fase.rotation.y = H.kehl.rotation.y = H.fase.rotation.y + 1.7 * Z.an;
    // ---- the template, its clamps ----
    const Q = Z ? o.schablone : null;
    H.schablone.visible = !!Q;
    if (Q) {
      setz(H.schablone, Q.x, Q.y, Q.z);
      H.schablone.rotation.y = Q.az;
    }
    const zu = Q ? Q.zu : 0;
    if (zu > 0.01) {
      for (const i of [0, 1]) {
        ort((i ? -1 : 1) * (B.l / 2000 + 0.057), TT.d / 2 + 0.014 + 0.22 * (1 - teil(zu, 0, 0.6)), TT.h - TT.dick - 0.1 * (1 - teil(zu, 0, 0.6)), p1); // prettier-ignore
        H.zu[0].setz(i, p1, AUFRECHT);
        p1.y += 0.04 * (1 - teil(zu, 0.5, 1));
        H.zu[1].setz(i, p1, AUFRECHT);
      }
    }
    for (const z of H.zu) z.zahl(zu > 0.01 ? 2 : 0);
    H.spitzen.visible = !!Z && o.spitzen;
  }
  // ---------------------------------------------------------------- the eye ----------------------------------------------------------------
  // leute: so that he who works is seen, too (else with one's own eyes, where one stands)
  function blick(H, s, u, t, leute) {
    const o = H.o,
      B = H.B,
      k = s.wo,
      zu = (a, z, f, nr) => {
        H.wo = k;
        H.nr = nr;
        return [hin(H, H.st[k], a), hin(H, H.st[k], z), f, s.id + nr, k !== 'tisch' && nr === 'a'];
      };
    if (s.id === 'plane') return zu([1.5, 2.3, 1.9], [0, 0.35, 0.85], 48, 'b');
    if (k === 'trommel') {
      const nah = !leute && s.id === 'trommel-o' && u < (s.serie ? 0.3 : 0.44);
      if (nah) return zu([TR.x + 0.1, clamp(o.p[1] + 0.52, 0.78, 1.14), 1.5], [TR.x, 0.14 + 0.3 * max(0, o.p[1]), TR.z + 0.06], 58, 'a'); // prettier-ignore
      return zu([1.05 + 0.12 * sin(t * 0.3), 1.62, 1.74], [-0.24, 0.02, 0.98], 50, 'b');
    }
    if (k === 'saege') {
      const j = min(3, floor(u * 4)),
        l = o.lade === null; // (along the fence)
      // one bends after what one pushes; then a step aside, one sees him who does it
      if (j < 1 && !leute) {
        const y = l ? o.p[1] + B.b / 2000 + 0.21 : o.lade + 0.288;
        return zu([l ? -0.04 : -0.2, max(0.37, y + (l ? 0.14 : 0.37)), 1.43], [l ? -0.07 : -0.14, 0.35 * y - (l ? 0.16 : 0.1), KS.z + 0.02], 60, 'a'); // prettier-ignore
      }
      if (leute) return zu([0.98, 0.16, 1.6], [-0.1, 0.44, KS.z + 0.16], 62, 'c'); // (there stands a wall a step further out)
      return zu([0.98, l ? 0.44 : 0.34, 1.36], [-0.08, 0.1, KS.z + 0.04], l ? 44 : 48, 'b');
    }
    const y = H.yb,
      z = TT.h + TT.matte + B.h / 1000,
      Z = o.zeug;
    if (leute) {
      // over the bench at his face and his hands; near the cutter for a while
      const x = Z.art ? clamp(Z.x / 1000, -0.22, 0.22) : 0;
      if (s.id === 'trocken') return zu([-0.95 + 0.3 * u, y - 0.72, z + 0.6], [0.02, y + 0.06, z], 40, 'l');
      if ((s.id === 'fase' || s.id === 'rille') && u > 0.34 && u < 0.7) return zu([0.55 * x - 0.58, y - 0.72, z + 0.52], [0.75 * x, y + 0.06, z + 0.09], 43, 'n'); // prettier-ignore
      // (sanding and wetting: every step from somewhere else, the later the closer; his eyes, the pad on the wood, over his shoulder)
      const B2 = B.b / 2000;
      if (s.id === 'g120' && u > 0.62) return zu([-0.84, y - 0.54, z + 0.4], [0.06, y + 0.1, z + 0.15], 50, 'k');
      if (s.id === 'wasser') return zu([-0.68 + 0.12 * u, y - 0.68, z + 0.52], [0.02, y + 0.09, z + 0.1], 46, 'w');
      if (s.id === 'k150') return zu([-0.98, y - 0.16 - 0.1 * u, z + 0.36], [0.06, y + 0.12, z + 0.12], 46, 's');
      if (s.id === 'k240') return zu([-0.5, y + B2 + 0.66, z + 0.92], [0.05, y - 0.03, z], 44, 'u');
      if (s.id === 'k320') return zu([-0.5, y - 0.74, z + 0.46 - 0.08 * u], [0.02, y + 0.08, z + 0.13], 44, 'n');
      return zu([-0.94, y - 0.9, z + 0.74], [0.02, y + 0.16, z + 0.13], 47, 'l');
    }
    if (s.id === 'trocken') return zu([-0.62 + 0.24 * u, y + 0.74, z + 0.42], [0, y, z], 42, 'a');
    const x = Z.art ? clamp(Z.x / 1000, -0.2, 0.2) : 0,
      // near the cutter one looks closer for a while, as long as it is on the far side
      N = s.id === 'fase' ? [0.48, 0.72] : s.id === 'rille' ? (s.rahmen ? [0.33, 0.55] : [0.44, 0.62]) : null;
    if (N && u > N[0] && u < N[1]) {
      const px = Z.x / 1000,
        py = y + Z.y / 1000;
      return zu([px * 0.55 + 0.05, py + 0.38, z + 0.25], [px, py, z + 0.02], 44, 'b');
    }
    // (with a flat hand on the tool the arm would lie over the board: one stands a little to the left of it)
    const links = Z.art && Z.art !== 'fraese' ? 0.13 : 0;
    const vor = Z.art ? min(0, Z.y / 1000) : 0; // (over the far edge one bends)
    return zu(
      [links + 0.45 * x, y + B.b / 2000 + 0.25 + 0.5 * vor, z + 0.5],
      [0.3 * links + 0.3 * x, y + 0.015, z],
      56,
      !N || u < N[0] ? 'a' : 'c'
    );
  }
  // ---------------------------------------------------------------- hands, sound, light ----------------------------------------------------------------
  const HR = { p: v3(), art: '' },
    HL = { p: v3(), art: '' };
  const WER = [{}, {}];
  // who stands where, seen from outside: before the machine, behind the drum sander, at the bench
  function leute(H, S) {
    const o = H.o,
      s = H.s,
      B = H.B,
      [F, C] = WER;
    F.e = F.pkt = C.e = C.pkt = null;
    if (s.id === 'plane') return GGFPLANE.leute(H.plane);
    if (o.wo === 'trommel') {
      // the one behind it hands the board back past the end of the machine
      const w = o.zur < 1 && !(H.s.id === 'trommel-o' && o.hand) ? sin(PI * o.zur) : 0,
        dreh = i => (o.reihe ? 26 * (H.gibt[i].weg || 0) : 12 * w); // (he turns to where he takes them from)
      Object.assign(F, { x: TR.x - 0.44 * w, y: 0.94, az: 180 + dreh(0), an: [TR.x, 0.1, TR.z] });
      Object.assign(C, { x: TR.x - 0.44 * w, y: -0.94, az: -dreh(1), an: [TR.x, -0.3, TR.z] });
      if (!o.reihe && o.wer === 0) F.e = H.brett;
      if (!o.reihe && o.wer === 1) C.e = H.brett;
      if (o.reihe) for (const [i, w] of WER.entries()) if (H.gibt[i].da) w.e = H.gibt[i];
      return [S.nah ? null : F, C];
    }
    if (o.wo === 'saege') {
      const g = o.lade !== null ? H.lade : H.stock,
        y = o.lade !== null ? o.lade + 0.288 : o.p[1] + (abs(sin(o.az)) > 0.5 ? B.l : B.b) / 2000 + 0.21;
      Object.assign(F, { x: o.lade !== null ? -0.23 : -0.02, y: max(0.58, y + 0.4), az: 180, an: [0, 0, KS.z] });
      if (g.visible) Object.assign(F, { e: g, pkt: g.userData.pkt });
      return [S.nah ? null : F, null];
    }
    const Z = o.zeug,
      g = Z.art ? H.w[Z.art] : null,
      zo = TT.h + TT.matte + B.h / 1000,
      x = clamp(Z.x / 1000, -0.25, 0.25);
    F.l = F.r = F.lh = F.rh = null;
    Object.assign(F, { x: g ? 0.6 * x + 0.1 : 0.06, y: TT.d / 2 + 0.26, az: 180, an: [0, H.yb, TT.h], oben: true });
    if (g) {
      const p = (a, b, c) => {
        g.updateWorldMatrix(true, false);
        H.st.tisch.worldToLocal(g.localToWorld(p1.set(a, b, c)));
        return [p1.x, -p1.z, p1.y];
      };
      F.an = p(0, 0, 0);
      if (Z.art === 'fraese') {
        // the right hand round its neck, the left one holds the board where the cutter is not
        F.r = p(0, FMWERK.FR.griff, 0);
        F.rh = { art: 'greif', r: FMWERK.FR.r };
        const w = teil(x, 0.0, 0.16);
        F.l = o.schablone ? [B.l / 2000 + 0.05 - 0.3 * w, H.yb + B.b / 2000 + 0.03, zo + FMWERK.PLATTE + 0.006] : [B.l / 2000 - 0.05 - 0.24 * w, H.yb + 0.02 + 0.03 * w, zo + 0.006]; // prettier-ignore
        F.lh = { art: 'flach' };
      } else if (Z.art === 'schleifer') {
        // one on its head, one at its neck
        F.r = p(0, FMWERK.SL.h + 0.004, 0.012);
        F.rh = { art: 'flach' };
        F.l = p(0, 0.082, 0.086);
        F.lh = { art: 'greif', r: 0.027 };
      } else {
        F.r = p(0, 0.05, 0);
        F.rh = { art: 'flach' };
        F.l = [B.l / 2000 - 0.01, H.yb + 0.04, zo + 0.004];
        F.lh = { art: 'flach' };
      }
    } else if (s.id === 'trocken') F.y += 0.5;
    return [S.nah ? null : F, null];
  }
  function haende(H, S, dt) {
    // from near one sees one's own hands, from further away the two themselves
    S.nah = S.kam === 'augen' && (H.wo === 'tisch' || H.nr === 'a');
    H.leute = GGFZWEI.arbeit(
      H.st[H.o.wo],
      leute(H, S).map((w, i) => GGFSTAT.person(w, i)),
      dt
    );
    if (!S.nah) return GGFHAND.aus();
    const o = H.o,
      B = H.B;
    if (o.wo === 'tisch') {
      const Z = o.zeug,
        k = Z.art;
      if (!k) return GGFHAND.aus();
      const g = H.w[k],
        q = o.schablone;
      if (
        q &&
        (o.form.rille === 0 ? q.zu < 0.9 && Z.z < 0.001 && (q.zu > 0 || Z.an < 0.01) : q.z > B.h / 1000 + 0.001)
      ) {
        // both hands lay the template down, push it even, take it off
        HR.art = HL.art = 'flach';
        for (const [h, v] of [
          [HR, -1],
          [HL, 1],
        ])
          ort(q.x + v * (B.l / 2000 + 0.045), q.y + 0.03, q.z + FMWERK.PLATTE + 0.02, h.p);
        return GGFHAND.beide(H.zeug, HR, HL, dt);
      }
      // the right hand on the tool, the left one holds the board where the tool is not
      p1.set(
        0,
        k === 'fraese' ? FMWERK.FR.griff : k === 'schleifer' ? FMWERK.SL.h + 0.006 : 0.05,
        k === 'schleifer' ? 0.012 : 0
      ) // prettier-ignore
        .applyQuaternion(g.quaternion)
        .add(g.position);
      HR.p.copy(p1);
      HR.art = k === 'fraese' ? 'rund' : 'flach';
      let L = null;
      if (k === 'fraese') {
        if (!q || (q.z < B.h / 1000 + 0.002 && Z.z > 0.02)) {
          // at the left edge; as soon as the router comes there it goes over to the middle (on the template: to the rim in front)
          const [a, b, e, f] = q ? [B.l / 2000 + 0.04, 0.0, 0.02, B.b / 2000 + 0.05] : [B.l / 2000 - 0.06, 0.0, -0.03, 0.02], // prettier-ignore
            w = teil(hypot(Z.x / 1000 - a, Z.y / 1000 - b), 0.15, 0.22);
          ort(e + (a - e) * w, f + (b - f) * w, B.h / 1000 + (q ? FMWERK.PLATTE : 0) + 0.022 + 0.3 * w * (1 - w), HL.p); // prettier-ignore
          HL.art = 'flach';
          L = HL;
        }
      }
      return GGFHAND.beide(H.zeug, HR, L, dt);
    }
    if (o.wo === 'saege' && o.lade !== null) {
      // both hands on the sled's grips
      const l = max(B.l, B.b) / 1000;
      HR.art = HL.art = 'stab';
      ort(-l + 0.05, o.lade + 0.288, KS.z + 0.112, HR.p);
      ort(-0.12, o.lade + 0.288, KS.z + 0.112, HL.p);
      return GGFHAND.beide(H.st.saege, HR, HL, dt);
    }
    if (o.wo === 'saege' && H.stock.visible) {
      const l = (abs(sin(o.az)) > 0.5 ? B.l : B.b) / 2000,
        auf = teil(o.p[1] + l, 0.15, 0.25);
      HR.art = HL.art = 'flach';
      ort(o.p[0] + 0.03, o.p[1] + l + 0.21, KS.z + 0.17, HR.p);
      // the left one holds the board down, never nearer than a hand's breadth before the teeth; then it lies on the table, to the left of the blade
      ort(0.2 + (o.p[0] - 0.13) * auf, max(0.27 - 0.06 * auf, o.p[1] + l - 0.06), KS.z + (B.h / 1000) * auf + 0.024 + 0.35 * auf * (1 - auf), HL.p); // prettier-ignore
      return GGFHAND.beide(H.st.saege, HR, HL, dt);
    }
    if (S.traegt && S.mass) {
      S.mass.nah = true;
      return GGFHAND.tragen(S.traegt, S.mass, dt);
    }
    GGFHAND.aus();
  }
  // where dust and chips come from just now, in G's axes: [place, how they fly], or null
  function span(H) {
    const o = H.o;
    if (H.ho && H.ho.an) {
      p1.copy(H.hobel.position).y += 0.04;
      GGFSTAT.rein(H.leim, H.GR, p1);
      return [p1, wohin(H, H.leim, p2.set(0.4, 0.5, 0.7)), 1.2];
    }
    if (!H.s || H.s.id === 'plane' || !o.span) return null;
    if (o.wo === 'tisch') {
      ort(o.span[0], o.span[1] + H.yb, o.span[2] + TT.h + TT.matte, p1);
      const w = hypot(o.span[0], o.span[1]) || 1,
        nach = o.schablone ? -1 : 1;
      p2.set((nach * o.span[0]) / w, 0.35, (-nach * o.span[1]) / w);
    } else {
      ort(...o.span, p1);
      if (o.wo === 'trommel') p1.x += (Math.random() - 0.5) * 0.2;
      p2.set(0, 0.25, o.wo === 'saege' ? 1 : 0.6);
    }
    const st = H.st[o.wo];
    st.updateWorldMatrix(true, false);
    return [GGFSTAT.rein(st, H.GR, p1), wohin(H, st, p2), o.wo === 'tisch' ? 0.8 : o.wo === 'saege' ? 1 : 0.35];
  }
  const TON = {};
  const ton = H => {
    const m = H.o.motor;
    if (H.ho) return Object.assign(TON, { an: true, rpm: 15000, schneiden: 2, last: H.ho.an ? 0.5 : 0, v: 0, sauger: false, pumpe: false, nah: 0.7, agg: agg(H) }); // prettier-ignore
    return Object.assign(TON, { an: m.rpm > 60, rpm: m.rpm, schneiden: H.o.wo === 'saege' ? 6 : 2, last: m.last, v: m.v, sauger: m.sauger || H.o.wo === 'trommel', pumpe: false, nah: 0.7, agg: agg(H) }); // prettier-ignore
  };
  const agg = H => GGFAGG.nah(H.agg);
  const licht = (H, v) => hin(H, H.st[H.o.wo || 'tisch'], [0, 0, 0], v);
  const brett = H => ({ x: TISCH.x, y: TISCH.y + H.yb, z: H.st.tisch.position.y + TT.h + TT.matte });
  function frei(H) {
    for (const k of BEIDE) tausche(H, k, false);
    if (H.plane) GGFPLANE.frei(H.plane);
    GGFAGG.frei(H.agg);
    // (the two machines stay for the next time)
    for (const M of Object.values(MASCH)) M.g.removeFromParent();
    H.mat.dispose();
    H.haut.frei();
  }
  return {
    bau,
    platz,
    legen,
    braucht,
    weiter,
    bereit,
    hobeln,
    stelle,
    leute,
    ruht,
    strom,
    blick,
    haende,
    span,
    ton,
    agg,
    licht,
    brett,
    frei,
    TISCH,
    MASCH,
  };
})();
if (typeof window !== 'undefined') window.GGFWERK = GGFWERK;
