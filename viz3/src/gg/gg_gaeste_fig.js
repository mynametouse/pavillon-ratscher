// ===================== natur-gaeste 3: the guests as figures (GGGAFIG) =====================
// The people of the streets and the village (chars/vk_*.json, dorf_*.json, Microsoft Rocketbox, MIT) with the player's clips: each file is loaded once for the
// party and cloned (SkeletonUtils), its parts merged by material (three draw calls a person), the decoded clips shared by all. Children are the two
// youngest figures made small, with a bigger head, shorter arms and clothes of their own colours. How often a figure moves depends on how far it is:
// every frame up to 9 m, every second to 22 m, every fourth to 55 m, beyond that it keeps its pose. Shadows: the soft contact shadow of the neighbours for
// everybody, the real one (npc/npc_real.js) for the six nearest. After the party everything is given back.
//   GGGAFIG.lade(guests, geladen(i, fig))   one after the other, the page keeps moving    GGGAFIG.weg()
//   fig.zeige(guest, z, dt)       puts it where the guest is and moves it on             GGGAFIG.schatten(figs)   who gets a real shadow now
import * as THREE from 'three';
import { clone as skelClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BASE, cam, QS, scene, V } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { canonBone, decodeClip } from '../core/rig.js';
import { BLOBS } from '../npc/npc.js';
import { boneTurn, CHL, fsAdd, prepModel } from '../npc/npc_real.js';
import { GGGADING as DING } from './gg_gaeste_dinge.js';
import { GGGAGESICHT as GESICHT } from './gg_gaeste_gesicht.js';
import { GBGAMIENE as MIENE } from '../gbau/gb_gaeste_miene.js';
export const GGGAFIG = (() => {
  const S = { da: 0, geladen: 0, posen: 0, err: '' };
  const CH = window.CHARMAN || {},
    PM = window.PLAYERMAN || {};
  const U = f => BASE + 'chars/' + f;
  const avail = () => !!PM.pclips_m && !QS.get('lowfig');
  const BASEN = new Map(), // file|colour → { gl, … }
    SETS = {}; // 'm' | 'f' → { name: { clip, speed } }
  const CLIPS = ['idle', 'walk', 'jog', 'sit', 'talk', 'greet', 'kneelIdle'];
  const _v = new THREE.Vector3(),
    _s = new THREE.Vector3(),
    _q = new THREE.Quaternion(),
    HOCH = new THREE.Vector3(0, 1, 0),
    QUER = new THREE.Vector3(1, 0, 0);
  function satz(k) {
    if (!SETS[k]) {
      const FL = new THREE.FileLoader();
      FL.setResponseType('json');
      SETS[k] = FL.loadAsync(U(k === 'f' && PM.pclips_f ? PM.pclips_f : PM.pclips_m)).then(set => {
        const out = {};
        for (const c of CLIPS)
          if (set.clips[c]) out[c] = { clip: decodeClip(set.clips[c]), speed: set.clips[c].speed || 0 };
        return out;
      });
      SETS[k].catch(() => delete SETS[k]);
    }
    return SETS[k];
  }
  // one skinned mesh per material (as laeden/leben.js does it)
  function verschmelze(root) {
    root.updateMatrixWorld(true);
    const G = new Map();
    root.traverse(o => {
      if (!o.isSkinnedMesh || Array.isArray(o.material) || !o.parent || !o.skeleton) return;
      const k =
        o.parent.uuid +
        o.material.uuid +
        o.skeleton.uuid +
        Object.keys(o.geometry.attributes).sort().join() +
        !!o.geometry.index;
      if (!G.has(k)) G.set(k, []);
      G.get(k).push(o);
    });
    for (const L of G.values()) {
      const a = L[0];
      if (L.length < 2 || L.some(m => !m.matrix.equals(a.matrix) || !m.bindMatrix.equals(a.bindMatrix))) continue;
      const geo = mergeGeometries(
        L.map(m => m.geometry),
        false
      );
      if (!geo) continue;
      const m = new THREE.SkinnedMesh(geo, a.material);
      m.name = a.name;
      m.position.copy(a.position);
      m.quaternion.copy(a.quaternion);
      m.scale.copy(a.scale);
      a.parent.add(m);
      m.bind(a.skeleton, a.bindMatrix);
      for (const q of L) {
        q.parent.remove(q);
        q.geometry.dispose();
      }
    }
  }
  // the clothes of a child: the shirt's texture in another colour, skin and trousers as they are. [hue, saturation, lightness ×]
  const STOFF = [
    [0.01, 0.62, 1.25],
    [0.13, 0.75, 1.75],
    [0.36, 0.45, 1.15],
    [0.55, 0.55, 1.6],
    [0.93, 0.5, 1.5],
    [0.08, 0.72, 1.7],
  ];
  const HAAR = [null, [0.62, 0.5, 0.36], [1.5, 1.15, 0.8], [0.5, 0.42, 0.36], [1.25, 0.8, 0.55], null];
  function faerbe(model, k) {
    const C = new THREE.Color(),
      H = {};
    model.updateMatrixWorld(true);
    const TT = new Map();
    model.traverse(o => {
      if (!o.isMesh || !o.material.map || !o.material.map.image) return;
      const kopf = /head/i.test(o.material.name);
      if (kopf ? !HAAR[k] : !/body/i.test(o.material.name)) return;
      if (!TT.has(o.material)) TT.set(o.material, { kopf, M: [] });
      TT.get(o.material).M.push(o);
    });
    for (const [mat, { kopf, M }] of TT) {
      const img = mat.map.image,
        W = 512,
        cv = document.createElement('canvas');
      cv.width = cv.height = W;
      const c = cv.getContext('2d', { willReadFrequently: true });
      c.drawImage(img, 0, 0, W, W);
      const D = c.getImageData(0, 0, W, W),
        p = D.data;
      // which texels belong to the upper body: the triangles between the hips and the neck, painted at their texture coordinates
      const mk = document.createElement('canvas');
      mk.width = mk.height = W;
      const g = mk.getContext('2d', { willReadFrequently: true });
      g.fillStyle = g.strokeStyle = '#fff';
      g.lineWidth = 3;
      for (const o of M) {
        const A = o.geometry.attributes,
          I = o.geometry.index,
          P = [];
        let y0 = 1e9,
          y1 = -1e9;
        for (let i = 0; i < A.position.count; i++) {
          if (o.isSkinnedMesh) o.getVertexPosition(i, _v);
          else _v.fromBufferAttribute(A.position, i);
          _v.applyMatrix4(o.matrixWorld);
          P.push(_v.y);
          y0 = Math.min(y0, _v.y);
          y1 = Math.max(y1, _v.y);
        }
        if (!kopf) {
          H.y0 = Math.min(H.y0 ?? 1e9, y0);
          H.y1 = Math.max(H.y1 ?? -1e9, y1);
        }
        const lo = kopf ? y0 : y0 + (y1 - y0) * 0.6;
        g.beginPath();
        for (let i = 0; i < I.count; i += 3) {
          const q = [I.getX(i), I.getX(i + 1), I.getX(i + 2)];
          if (q.some(j => P[j] < lo)) continue;
          q.forEach((j, n) => {
            const u = (((A.uv.getX(j) % 1) + 1) % 1) * W,
              v = (((A.uv.getY(j) % 1) + 1) % 1) * W;
            n ? g.lineTo(u, v) : g.moveTo(u, v);
          });
          g.closePath();
        }
        g.fill();
        g.stroke();
      }
      const m = g.getImageData(0, 0, W, W).data,
        S0 = STOFF[k];
      for (let i = 0; i < p.length; i += 4) {
        if (!m[i]) continue;
        const r = p[i],
          gr = p[i + 1],
          b = p[i + 2];
        // skin: warm, neither grey nor dark
        const haut = r > 95 && r > gr * 1.12 && gr > b * 0.98 && r - b > 28;
        if (kopf) {
          // the hair: what is not skin and not the white of the eyes
          const l = (r + gr + b) / 3;
          if (haut || l > 150) continue;
          p[i] = Math.min(255, r * HAAR[k][0]);
          p[i + 1] = Math.min(255, gr * HAAR[k][1]);
          p[i + 2] = Math.min(255, b * HAAR[k][2]);
          continue;
        }
        if (haut) continue;
        const l = (0.3 * r + 0.59 * gr + 0.11 * b) / 255;
        C.setHSL(S0[0], S0[1], Math.min(0.78, 0.1 + l * S0[2]), THREE.SRGBColorSpace);
        C.convertLinearToSRGB();
        p[i] = C.r * 255;
        p[i + 1] = C.g * 255;
        p[i + 2] = C.b * 255;
      }
      c.putImageData(D, 0, 0);
      const t = mat.map.clone();
      t.source = new THREE.Source(cv);
      t.needsUpdate = true;
      const neu = mat.clone();
      neu.map = t;
      neu.onBeforeCompile = mat.onBeforeCompile;
      neu.customProgramCacheKey = mat.customProgramCacheKey;
      neu.userData.eigen = t;
      for (const o of M) o.material = neu;
    }
  }
  async function basis(q) {
    let b = BASEN.get(q.fig);
    if (!b) {
      b = CHL.loadAsync(U(CH[q.fig])).then(gl => {
        verschmelze(gl.scene);
        S.geladen++;
        return gl.scene;
      });
      BASEN.set(q.fig, b);
      b.catch(() => BASEN.delete(q.fig));
    }
    return b;
  }
  // ---------------------------------------------------------------- how they stand, sit, dance ----------------------------------------------------------------
  // a pose is laid over the clip that runs: K = { t: seconds of the party, u: seconds in this pose, i, kind, sitzt, laeuft, boden, arm(e, forward, outward, bent, inward,
  // forearm inward), dreh(bone, x, y, z), neig(x, y, z) the back }; what it returns: { hoch: metres off the ground, ding: what is in the hands }
  const beide = (K, ...w) => (K.arm('Left', ...w), K.arm('Right', ...w));
  const schritte = (K, tempo, hub = 0.5) => {
    for (const [e, p] of [
      ['Left', 0],
      ['Right', 0.5],
    ]) {
      const w = Math.max(0, Math.sin((K.t * tempo + p + K.i * 0.13) * 6.283));
      K.dreh(e + 'UpLeg', -w * hub);
      K.dreh(e + 'Leg', w * hub * 1.5);
    }
  };
  // how far below the hands a thing hangs that is held at its sides
  const TIEF = { getraenke: -0.24, blumen: -0.16, zelt: -0.14, decke: -0.06, geschenk: -0.05, kessel: -0.12 };
  const klatsch = (K, tempo, weite) => {
    const w = Math.abs(Math.sin((K.t * tempo + K.i * 0.17) * 3.1416));
    beide(K, 0.62, 0.02, 1.25, 0.34, 0.78 - w * weite);
  };
  const POSE = {
    glas: K => (K.arm('Right', 0.42, 0.05, 1.2), { glas: true }),
    prost: K => {
      const w = Math.min(1, K.u * 1.6);
      K.arm('Right', 0.42 + w * 1.12, 0.03, 1.2 - w * 0.85, w * 0.12);
      return { glas: true };
    },
    trinkt: K => {
      const w = Math.min(1, Math.sin(Math.min(1, K.u / 2.6) * 3.1416) * 1.7);
      K.arm('Right', 0.42 + w * 0.42, 0.06, 1.2 + w * 0.85, 0.1, w * 0.35);
      K.dreh('Head', -w * 0.24);
      return { glas: true };
    },
    lacht(K) {
      const w = Math.sin(K.t * 14) * 0.03;
      K.neig(-0.1 + w);
      K.dreh('Head', -0.16 - w);
      return { glas: K.glas };
    },
    singt(K) {
      const w = Math.sin(K.t * 3.1);
      K.neig(0, 0, w * 0.055);
      K.dreh('Head', -0.08, 0, -w * 0.06);
      if (!K.sitzt || K.i % 2) klatsch(K, 1.55, 0.4);
    },
    klatscht: K => klatsch(K, 3.1, 0.42),
    klatschtSanft: K => (K.t + K.i * 1.7) % 6 < 2 && klatsch(K, 2.4, 0.32),
    ruft(K) {
      beide(K, 1.02, 0.1, 2.05, 0.18, 0.25);
      K.neig(0.12);
    },
    hoert: K => K.dreh('Head', 0.03, 0, Math.sin(K.t * 0.5 + K.i) * 0.05),
    freut(K) {
      beide(K, 0.72, 0, 1.75, 0.22, 0.4);
      K.neig(0, 0, Math.sin(K.t * 3.1) * 0.03);
    },
    puste(K) {
      const w = Math.min(1, K.u * 2.2);
      K.neig(w * 0.32);
      K.neig(w * 0.22);
      K.dreh('Head', -w * 0.12);
      beide(K, 0.3, 0.05, 0.6);
    },
    jubelt(K) {
      const w = Math.min(1, K.u * 3),
        s = Math.sin(K.t * 8 + K.i);
      K.arm('Left', w * (2.55 + s * 0.12), 0.3, 0.3);
      K.arm('Right', w * (2.55 - s * 0.12), 0.3, 0.3);
      return { hoch: K.sitzt ? 0 : Math.max(0, Math.sin(K.t * 8 + K.i * 0.7)) * (K.kind ? 0.13 : 0.05) };
    },
    huepft(K) {
      const s = Math.max(0, Math.sin(K.t * 9 + K.i));
      K.arm('Left', 1.9 + s, 0.45, 0.35);
      K.arm('Right', 1.9 + s, 0.45, 0.35);
      for (const e of ['Left', 'Right']) {
        K.dreh(e + 'UpLeg', -(1 - s) * 0.35);
        K.dreh(e + 'Leg', (1 - s) * 0.7);
      }
      return { hoch: s * 0.15 - (1 - s) * 0.03 };
    },
    // arm in arm with the one beside him; whoever has nobody there waves or lets the arms hang
    foto(K) {
      const e = K.um,
        w = !e && K.i % 2;
      if (e) K.arm(e, -0.32, 0.95);
      if (e !== 'Left') K.arm('Left', 0, -0.13, 0.12);
      if (w) K.arm('Right', 2.3 + Math.sin(K.t * 7) * 0.13, 0.3, 0.35);
      else if (e !== 'Right') K.arm('Right', 0, -0.13, 0.12);
      K.neig(0, 0, e === 'Left' ? -0.05 : e ? 0.05 : 0);
      K.dreh('Head', -0.03, 0, (K.i % 3) * 0.06 - 0.06);
    },
    // on one knee in front of them: the right hand on the knee or up for a wave (the clip holds that elbow high)
    hockt(K) {
      K.neig(-0.62);
      K.dreh('Head', -0.28);
      K.arm('Right', 0.45, -0.75);
      K.dreh('RightForeArm', 0, 0, K.i % 2 ? 1.3 + Math.sin(K.t * 7) * 0.16 : -1.1);
    },
    knipst: K => (beide(K, 1.12, 0.12, 1.12, 0.3), { ding: 'telefon', x: 0, z: 0.87, v: -0.36 }),
    traegt: K => (beide(K, 0.3, 0.03, 1.12, 0.06), null),
    tanz(K) {
      const s = Math.sin(K.t * 6.2 + K.i),
        c = Math.cos(K.t * 6.2 + K.i);
      schritte(K, 0.98, 0.42);
      K.arm('Left', 0.75 + s * 0.6, 0.25, 1.25);
      K.arm('Right', 0.75 - s * 0.6, 0.25, 1.25);
      K.dreh('Hips', 0, s * 0.16, c * 0.05);
      K.neig(0, -s * 0.2, -c * 0.06);
      K.dreh('Head', Math.sin(K.t * 12.4) * 0.05);
      return { hoch: Math.abs(c) * 0.025 };
    },
    paar(K) {
      const s = Math.sin(K.t * 3.1 + (K.i % 2) * 3.14);
      schritte(K, 0.98, 0.3);
      K.arm('Left', 1.05, 0.12, 0.55, 0.05);
      K.arm('Right', 0.95, 0.12, 0.62, 0.05);
      K.dreh('Hips', 0, 0, s * 0.05);
      K.neig(0, s * 0.08, -s * 0.05);
      return { hoch: Math.abs(s) * 0.015 };
    },
    kette(K) {
      beide(K, 1.32, 0.02, 0.18, 0.06);
      K.neig(0, 0, Math.sin(K.t * 5.6) * 0.07);
      K.dreh('Head', -0.05, 0, Math.sin(K.t * 5.6) * 0.08);
      if (!K.laeuft) schritte(K, 0.9, 0.3);
    },
    fuehrt(K) {
      const s = Math.sin(K.t * 5.6);
      K.arm('Right', 2.3 + s * 0.3, 0.2, 0.5);
      K.arm('Left', 0.6 - s * 0.3, 0.2, 0.9);
      K.neig(0, 0, s * 0.08);
      if (!K.laeuft) schritte(K, 0.9, 0.3);
    },
    // the arm goes back, comes through under the hip, the stick leaves the hand after a second
    wirft(K) {
      const u = K.u,
        v = u < 0.75 ? -0.95 * Math.min(1, u / 0.5) : u < 1.02 ? -0.95 + ((u - 0.75) / 0.27) * 2.1 : Math.max(0, 1.15 - (u - 1.02) * 0.9); // prettier-ignore
      K.arm('Right', v, 0.06, 0.12);
      K.arm('Left', 0.25 - v * 0.3, 0.12, 0.3);
      K.neig(0.16 + v * 0.05);
      K.dreh('RightUpLeg', 0.22);
      K.dreh('LeftUpLeg', -0.28);
      K.dreh('LeftLeg', 0.3);
      return { ding: u < 1 ? 'wurfholz' : null, hand: true, ab: -0.05 };
    },
    sucht(K) {
      const w = 0.5 + 0.5 * Math.sin(K.t * 0.9 + K.i * 2);
      K.neig(0.38 + w * 0.2);
      K.neig(0.18, Math.sin(K.t * 1.3 + K.i) * 0.25);
      K.arm('Left', 0.75, 0.1, 0.45 + w * 0.3);
      K.arm('Right', 0.85, 0.1, 0.35);
      K.dreh('Head', -0.1, Math.sin(K.t * 1.6 + K.i) * 0.4);
    },
    gitarre(K) {
      const s = Math.sin(K.t * 13.8) * 0.16;
      K.arm('Left', 0.62, 0.5, 1.3, 0.1, 0.05);
      K.arm('Right', 0.3, 0.42, 1.25 + s * 0.4, 0.15, 0.62 + s);
      K.dreh('Head', 0.1, 0.12, Math.sin(K.t * 1.7) * 0.05);
      K.neig(0.05, 0, Math.sin(K.t * 1.7) * 0.03);
      return { ding: 'gitarre', x: 0.02, z: 0.2, v: -0.21, rz: Math.PI + 0.28 };
    },
    warm(K) {
      const s = Math.sin(K.t * 3.4 + K.i);
      if ((K.t + K.i * 3) % 13 < 4)
        beide(K, 0.72, 0, 1.45, 0.26, 0.42 + s * 0.06); // rubs them
      else beide(K, 0.85, 0.02, 0.62 + s * 0.03, 0.08);
      K.neig(0.07);
    },
    stock(K) {
      K.arm('Right', 0.55, 0.06, 0.95, 0.12);
      K.arm('Left', 0.62, 0.02, 0.85, 0.3);
      return { ding: 'stockbrot', x: 0.1, z: 0.16, v: -0.34, ry: Math.sin(K.t * 0.8 + K.i) * 0.09, rx: 0.02 * Math.sin(K.t * 1.3) }; // prettier-ignore
    },
    kniet(K) {
      const s = Math.sin(K.t * 4 + K.i);
      K.neig(0.28);
      K.arm('Left', 0.85 + s * 0.2, 0.05, 0.5);
      K.arm('Right', 0.85 - s * 0.25, 0.05, 0.6);
      K.dreh('Head', 0.12);
    },
    zieht(K) {
      const s = Math.sin(K.t * 2.6 + K.i);
      beide(K, 1 + s * 0.18, 0.05, 0.55 - s * 0.35);
      K.neig(-0.08 - s * 0.1);
    },
    hampelt(K) {
      const s = Math.sin(K.t * 9 + K.i);
      beide(K, 0.38, -0.05, 0.62, 0.35, 0.3);
      K.neig(0.14);
      K.dreh('LeftUpLeg', -0.16 - s * 0.14, 0, -0.1);
      K.dreh('LeftLeg', 0.35 + s * 0.2);
      K.dreh('RightUpLeg', -0.16 + s * 0.14, 0, 0.1);
      K.dreh('RightLeg', 0.35 - s * 0.2);
      return { hoch: Math.max(0, s) * 0.03 - 0.03 };
    },
    wedelt(K) {
      K.arm('Right', 1.5, 0.15, 1.15 + Math.sin(K.t * 17) * 0.35, 0.1, Math.cos(K.t * 13) * 0.3);
      K.arm('Left', 0.9, 0.1, 1.3 + Math.sin(K.t * 14) * 0.3);
      K.dreh('Head', 0, Math.sin(K.t * 7) * 0.4);
    },
    doest(K) {
      const s = Math.sin(K.t * 1.5) * 0.03;
      K.neig(0.1 + s);
      K.dreh('Neck', 0.22);
      K.dreh('Head', 0.3 + s, 0, 0.16);
      beide(K, 0.2, -0.02, 0.62, 0.3, 0.35);
    },
    // the hands on the bar, the feet on the pedals: thigh and shin as the place of the pedal wants them
    rad(K) {
      K.arm('Left', 0.46, 0.2, 0.25);
      K.arm('Right', 0.58, 0.2, 0.25);
      K.neig(0.2);
      K.dreh('Head', -0.2);
      const l = (0.395 * K.q.h) / 1.82;
      for (const [e, p, o0, u0] of [
        ['Left', 0, 0.998, -0.168],
        ['Right', 3.1416, 1.009, -0.443],
      ]) {
        const w = K.weg * 1.6 + p,
          y = 0.067 + 0.16 * Math.sin(w), // from the hip: ahead, down
          z = 0.587 - 0.16 * Math.cos(w),
          o = Math.atan2(y, z) + Math.acos(Math.min(0.996, Math.hypot(y, z) / (2 * l))),
          u = Math.atan2(y - l * Math.sin(o), z - l * Math.cos(o));
        K.dreh(e + 'UpLeg', o0 - o);
        K.dreh(e + 'Leg', u0 - o0 + o - u);
      }
    },
    popcorn(K) {
      const u = (K.t + K.i * 1.3) % 4.2,
        w = Math.max(0, Math.sin(Math.min(1, u / 1.6) * 3.1416));
      K.arm('Left', 0.35, 0.02, 1.05, 0.25);
      K.arm('Right', 0.4 + w * 0.5, 0.05, 1 + w * 1.05, 0.2, 0.1 + w * 0.3);
      K.dreh('Head', -0.1);
      return { ding: 'teller-popcorn', x: 0, z: 0.1, v: -0.27 };
    },
    schautFilm(K) {
      K.neig(-0.12);
      K.dreh('Head', -0.08, 0, (K.i % 3) * 0.05 - 0.05);
      if (K.boden && K.i % 2) {
        // leaning back on both hands
        for (const e of ['Left', 'Right']) K.arm(e, -0.85, 0.28, -0.5);
      } else beide(K, 0.62, 0.02, 0.55, 0.12, 0.25);
    },
    streckt(K) {
      const w = Math.sin(Math.min(1, K.u / 2.8) * 3.1416);
      K.arm('Left', w * 2.7, 0.32, 0.4);
      K.arm('Right', w * 2.7, 0.32, 0.25);
      K.neig(-w * 0.18);
      K.dreh('Head', -w * 0.25);
    },
    nass(K) {
      K.arm('Right', 2.15, 0.1, 1.5, 0.2);
      K.neig(0.12);
      K.dreh('Head', 0.12);
    },
    zeigt(K) {
      const w = Math.max(0, Math.sin((K.t * 0.32 + K.i) * 3.1416));
      K.arm('Right', w * 1.35, 0.1, 0.12 + (1 - w) * 0.3);
    },
    // on hands and knees: the body lies level, the thighs and the arms stand under it
    kriecht(K) {
      const s = K.rutscht ? Math.sin(K.t * 5.2) : 0,
        klopf = K.rutscht ? 0 : Math.max(0, Math.sin(K.t * 11));
      K.dreh('Hips', 1.32);
      for (const [e, v] of [
        ['Left', s],
        ['Right', -s],
      ]) {
        K.dreh(e + 'UpLeg', -1.36 + v * 0.26);
        K.dreh(e + 'Leg', 1.52 - v * 0.1);
        K.dreh(e + 'Foot', 0.7);
      }
      K.arm('Left', 1.5 - s * 0.24, 0.06, 0.1);
      K.arm('Right', 1.62 + s * 0.24 + klopf * 0.5, 0.06, 0.25 - klopf * 0.2);
      K.dreh('Head', -0.62, Math.sin(K.t * 1.4) * 0.3);
      return { ding: 'loeffel', hand: true, ab: 0.02, rx: -0.5, hoch: K.knie, binde: true };
    },
    grillt(K) {
      const u = (K.t + K.i) % 9;
      if (u < 4.5) {
        const s = Math.sin(K.t * 3.3);
        K.arm('Right', 0.82 + s * 0.08, 0.02, 0.55 + s * 0.12, 0.08);
        K.neig(0.1);
        K.dreh('Head', 0.16);
      } else K.arm('Right', 0.25, 0.05, 1.3);
      K.arm('Left', 0.12, 0.25, 0.9, 0.3);
      return { ding: 'zange', hand: true, ab: 0, rx: u < 4.5 ? -0.75 : -1.25 };
    },
    // the long spoon goes round in the kettle; now and then he tastes
    ruehrt(K) {
      const u = (K.t + K.i * 3) % 15,
        w = K.t * 2.2,
        v = u > 12.4 ? Math.sin(((u - 12.4) / 2.6) * 3.1416) : 0, // to the mouth and back
        r = 1 - v;
      K.arm('Right', 1.15 + Math.cos(w) * 0.07 * r - v * 0.35, 0.03 + Math.sin(w) * 0.08 * r, 0.1 - Math.cos(w) * 0.08 * r + v * 1.7, 0.05, v * 0.3); // prettier-ignore
      K.arm('Left', 0.12, 0.25, 0.9, 0.3);
      K.neig(0.12 * r);
      K.dreh('Head', 0.2 * r - v * 0.05);
      return { ding: 'kelle', hand: true, ab: 0, rx: -0.6 + v * 1.5 };
    },
    schneidet(K) {
      const s = (K.t + K.i * 1.3) % 5 < 3.7 ? Math.max(0, Math.sin(K.t * 11 + K.i)) : 0;
      K.neig(0.4);
      K.dreh('Head', 0.17, 0, Math.sin(K.t * 0.6 + K.i) * 0.06);
      K.arm('Left', 0.6, -0.05, 0.15, 0.4);
      K.arm('Right', 0.6 + s * 0.05, -0.05, 0.17 + s * 0.16, 0.32);
      return { ding: 'messer', hand: true, ab: 0, rx: -0.15 - s * 0.3 };
    },
  };
  function person(vorlage, set, q) {
    const model = skelClone(vorlage),
      g = new THREE.Group(), // (its turn first, then the leaning on the swing)
      inner = new THREE.Group();
    g.rotation.order = 'YXZ';
    inner.rotation.y = Math.PI;
    g.add(inner);
    inner.add(model);
    if (q.kind) faerbe(model, q.farbe);
    const s = prepModel(model, q.h * (q.kind ? 0.93 : 1)); // (a child's bigger head makes up the rest)
    const B = {};
    model.traverse(x => {
      if (!x.isBone) return;
      const c = canonBone(x.name);
      if (c && !B[c]) B[c] = x;
    });
    if (q.kind && B.Head) {
      B.Head.scale.setScalar(1.3);
      for (const k of ['LeftArm', 'RightArm']) if (B[k]) B[k].scale.setScalar(0.93);
    }
    const mixer = new THREE.AnimationMixer(model),
      A = {},
      W = {};
    for (const k in set) {
      const a = mixer.clipAction(set[k].clip);
      a.enabled = false;
      A[k] = a;
      W[k] = 0;
      a.time = ((q.i * 0.37 + 0.1) % 1) * set[k].clip.duration;
    }
    const nur = k => {
      for (const n in A) {
        W[n] = n === k ? 1 : 0;
        A[n].enabled = n === k;
        A[n].setEffectiveWeight(W[n]);
      }
      A[k].play();
    };
    // the hips in the sitting clip, measured once: they land on the seat
    g.updateMatrixWorld(true);
    nur('sit');
    mixer.update(0);
    model.updateMatrixWorld(true);
    B.Hips.getWorldPosition(_v);
    const hy = _v.y,
      hf = -_v.z;
    // kneeling: how far the lower knee is above the ground in the clip
    let kn = 0;
    if (A.kneelIdle) {
      nur('kneelIdle');
      mixer.update(0);
      model.updateMatrixWorld(true);
      kn = Math.min(...['LeftLeg', 'RightLeg'].map(k => (B[k] ? B[k].getWorldPosition(_v).y : 1))) - 0.055 * s;
      if (!(kn > 0 && kn < 0.6)) kn = 0;
    }
    nur('idle');
    mixer.update(0);
    model.updateMatrixWorld(true);
    B.Hips.getWorldPosition(_v);
    const hs = _v.y; // … and standing; a thigh is so long
    const schenkel =
      B.LeftUpLeg && B.LeftLeg ? B.LeftUpLeg.getWorldPosition(_v).distanceTo(B.LeftLeg.getWorldPosition(_s)) : 0.4;
    model.traverse(o => {
      if (o.isSkinnedMesh) o.frustumCulled = true;
    });
    const gesicht = GESICHT.neu(model);
    const sv = new Map(),
      geh = (set.walk && set.walk.speed ? set.walk.speed : 1.25) * s,
      renn = (set.jog && set.jog.speed ? set.jog.speed : 2.6) * s;
    let acc = 0,
      bild = 0,
      kopf = 0,
      essen = 0,
      winkt = 0,
      hoch = 0,
      weg = 0, // metres on the bicycle (the pedals)
      lx = 0,
      lz = 0,
      hz = 0;
    // ---- what he has in his hands: made when it is wanted, one of a kind
    const HAT = {};
    const hat = (platz, name) => {
      let e = HAT[platz];
      if (!name) {
        if (e && e.o.visible) e.o.visible = false;
        return null;
      }
      if (!e || e.name !== name) {
        if (e) e.o.removeFromParent();
        const o = DING.neu(name, q.i + (q.kind ? 3 : 0));
        if (!o) return null;
        e = HAT[platz] = { name, o };
        g.add(o);
      }
      e.o.visible = true;
      return e.o;
    };
    // … held upright by a hand: at the palm, in the person's own directions
    const anHand = (o, knochen, vor, ab, seit = 0) => {
      if (!o || !knochen) return;
      knochen.getWorldPosition(_v);
      g.worldToLocal(_v);
      o.position.set(_v.x + seit, _v.y + ab, _v.z - vor);
      o.rotation.set(0, 0, 0);
    };
    const K = {
      i: q.i,
      kind: q.kind,
      q,
      knie: schenkel + 0.05 * s - hs, // hips above the knees on the ground
      t: 0,
      u: 0,
      weg: 0,
      dreh(b, x, y = 0, z = 0) {
        if (x) boneTurn(sv, _q, B[b], 1, 0, 0, x);
        if (y) boneTurn(sv, _q, B[b], 0, 1, 0, y);
        if (z) boneTurn(sv, _q, B[b], 0, 0, 1, z);
      },
      // the back bends in its two upper joints (the thighs hang at the lowest one)
      neig(x, y = 0, z = 0) {
        K.dreh('Spine1', x * 0.55, y * 0.5, z * 0.55);
        K.dreh('Spine2', x * 0.45, y * 0.5, z * 0.45);
      },
      arm(e, vor, seit = 0, beuge = 0, ein = 0, ein2 = 0) {
        const l = e === 'Left' ? 1 : -1,
          o = B[e + 'Arm'],
          u = B[e + 'ForeArm'];
        if (seit) boneTurn(sv, _q, o, 0, 0, 1, l * seit);
        if (vor) boneTurn(sv, _q, o, 1, 0, 0, -vor);
        if (ein) boneTurn(sv, _q, o, 0, 1, 0, -l * ein);
        if (beuge) boneTurn(sv, _q, u, 1, 0, 0, -beuge);
        if (ein2) boneTurn(sv, _q, u, 0, 1, 0, -l * ein2);
      },
    };
    const fig = {
      g,
      q,
      model,
      bones: B,
      mode: 'stand',
      fsOn: false,
      walker: {},
      naehe: 1e9,
      gesicht,
      spricht: 0, // until when he says something, laughs (F.s): the face goes with it
      lacht: 0,
      // a: the guest as gbau/gb_gaeste_rein.js has him; z: the ground under him
      zeige(a, z, dt, F) {
        const da = !a.drin && a.zust !== 'draussen' && a.zust !== 'weg';
        if (g.visible !== da) g.visible = da;
        if (!da) return;
        const sitzt = a.sitz > 0 ? a.sitz : 0,
          st = sitzt && a.tun ? a.tun.s : null,
          tief = !!st && st.art === 'boden',
          faehrt = a.zust === 'faehrt',
          boden = a.zust === 'boden' || (tief && sitzt > 0.5),
          r = (a.az * Math.PI) / 180;
        hz += (z - hz) * Math.min(1, dt * 9 + (Math.abs(z - hz) > 0.6 ? 1 : 0));
        let h = hz;
        lx = a.x;
        lz = a.y;
        if (sitzt && !boden) {
          const top = st ? (st.z === undefined ? hz : st.z) + st.h : hz + 0.45,
            e = sitzt * (hy > 0 ? 1 : 0);
          h = hz + (top + 0.075 * (q.kind ? 0.75 : 1) - hy - hz) * e;
          lx -= Math.sin(r) * (hf + 0.03) * e;
          lz -= Math.cos(r) * (hf + 0.03) * e;
        }
        // (on the grass, on a blanket: the legs lie, the hips are down)
        if (boden) h = hz + 0.13 - hy;
        if (faehrt) {
          h = hz + (q.kind ? 0.72 : 0.99) - hy;
          lx -= Math.sin(r) * (hf + 0.2);
          lz -= Math.cos(r) * (hf + 0.2);
          weg += a.v * dt;
        }
        fig.mode = sitzt > 0.5 || boden || faehrt ? 'sit' : 'stand';
        g.position.copy(V(lx, lz, h + hoch));
        g.rotation.y = -r;
        // on the swing: along the arc about the beam, leaning with the ropes
        const sw = a.zust === 'schaukelt' && a.tun.s.L ? a.tun.s : null;
        if (sw) {
          const oben = sw.z + sw.pivot;
          g.position.copy(V(a.x, a.y, oben));
          _v.set(0, h - oben, 0).add(_s.set(lx - a.x, 0, -(lz - a.y)).applyAxisAngle(HOCH, r));
          _v.applyAxisAngle(QUER, sw.th).applyAxisAngle(HOCH, -r);
          g.position.add(_v);
        }
        g.rotation.x = sw ? sw.th : 0;
        const d = _v.copy(g.position).distanceTo(cam.position);
        fig.naehe = d;
        acc += dt;
        bild++;
        const jede = d < 9 ? 1 : d < 22 ? 2 : d < 55 ? 4 : 0;
        if (!jede || (bild + q.i) % jede) return;
        S.posen++;
        const t = Math.min(acc, 0.25);
        acc = 0;
        // ---- which clip
        const laeuft = a.v > 0.08 && !faehrt,
          p = a.zust === 'grillt' ? (F.D.kessel ? 'ruehrt' : 'grillt') : faehrt ? 'rad' : a.pose;
        let want = 'idle';
        if (p === 'kriecht') want = 'idle';
        else if (laeuft) want = a.v > 1.9 * (q.kind ? 0.8 : 1) ? 'jog' : 'walk';
        else if (sitzt > 0.35 || boden || faehrt) want = 'sit';
        else if (p === 'kniet' || p === 'hockt') want = 'kneelIdle';
        else if (a.zust === 'gruesst' || a.zust === 'winkt') want = 'greet';
        else if (p === 'redet' || (a.redet && !p)) want = 'talk';
        const gr = a.zust === 'gruesst' || a.zust === 'winkt';
        if (gr && !winkt && A.greet) A.greet.time = 0;
        winkt = gr ? 1 : 0;
        if (!A[want]) want = 'idle';
        const k = Math.min(1, t * 5);
        let sum = 0;
        for (const c in A) {
          W[c] += ((c === want ? 1 : 0) - W[c]) * k;
          if (W[c] < 0.02 && c !== want) W[c] = 0;
          sum += W[c];
        }
        for (const c in A) {
          const an = W[c] > 0;
          if (an && !A[c].enabled) {
            A[c].enabled = true;
            A[c].play();
          } else if (!an && A[c].enabled) A[c].enabled = false;
          if (an) A[c].setEffectiveWeight(W[c] / sum);
        }
        A.walk.timeScale = THREE.MathUtils.clamp(a.v / geh, 0.5, 1.7);
        if (A.jog) A.jog.timeScale = THREE.MathUtils.clamp(a.v / renn, 0.6, 1.5);
        A.idle.timeScale = q.alter > 60 ? 0.75 : 0.9;
        for (const [b, o] of sv) b.quaternion.copy(o);
        sv.clear();
        mixer.update(t);
        const haelt = a.traegt && !faehrt && !sitzt && p !== 'kniet';
        if (gesicht && d > 14) gesicht.ruhe();
        if (d > 40 || (d > 22 && !p && !haelt)) {
          for (const e in HAT) HAT[e].o.visible = false;
          hoch *= 0.5;
          return;
        }
        model.updateMatrixWorld(true);
        model.getWorldQuaternion(_q).invert();
        if (boden) {
          // on the grass: the knees up, or one leg stretched out, a hand behind him
          const lang = q.i % 3;
          for (const [e, k] of [
            ['Left', 1],
            ['Right', 2],
          ]) {
            boneTurn(sv, _q, B[e + 'UpLeg'], 1, 0, 0, lang === k ? -0.2 : -0.68);
            boneTurn(sv, _q, B[e + 'Leg'], 1, 0, 0, lang === k ? -1.12 : 0.12);
          }
          if (!p && !a.teller && lang) {
            const l = lang === 1 ? 'Right' : 'Left';
            boneTurn(sv, _q, B[l + 'Arm'], 0, 0, 1, l === 'Left' ? 0.3 : -0.3);
            boneTurn(sv, _q, B[l + 'Arm'], 1, 0, 0, 0.75);
            boneTurn(sv, _q, B[l + 'ForeArm'], 1, 0, 0, 0.45);
          }
        }
        // ---- the pose over it
        K.t = F.s;
        K.u = F.s - a.pt;
        K.sitzt = sitzt > 0.5 || boden;
        K.boden = boden;
        K.laeuft = laeuft;
        K.weg = weg;
        K.rutscht = !!a.kriechV;
        K.glas = !!a.glas;
        K.um = (a.tun && a.tun.um) || null;
        const E =
          (p && (!laeuft || p === 'kette' || p === 'fuehrt' || p === 'traegt') && POSE[p] && POSE[p](K)) || null;
        const zielH = want === 'kneelIdle' ? -kn : (E && E.hoch) || 0;
        // (down on the knees takes its time, a hop does not)
        hoch += (zielH - hoch) * Math.min(1, t * (zielH < -0.04 || hoch < -0.04 ? 6 : 22));
        const hh = K.sitzt ? hy : hs;
        // ---- carried in front of him with both hands; a tent, a blanket under the arm looks the same from far
        const trag = haelt ? hat('traegt', a.traegt) : hat('traegt', null);
        if (trag) {
          if (p !== 'traegt') POSE.traegt(K);
          model.updateMatrixWorld(true);
          B.LeftHand.getWorldPosition(_v);
          B.RightHand.getWorldPosition(_s);
          _v.add(_s).multiplyScalar(0.5);
          g.worldToLocal(_v);
          trag.position.set(0, _v.y + 0.03 + (TIEF[a.traegt] || 0), _v.z - 0.09);
        }
        // ---- the plate in the left hand, the glass in the right; now and then the hand goes to the mouth
        const ruhig = !laeuft && a.zust !== 'setzt' && a.zust !== 'auf',
          isst = !!a.teller && ruhig && !p,
          mitGlas = !!a.glas && !a.traegt && ((E && E.glas) || (!p && !a.teller && ruhig && (a.zust === 'sitzt' || (a.zust === 'steht' && a.tun && (a.tun.Q || a.tun.art === 'waermen'))))); // prettier-ignore
        const T = hat('teller', a.teller && !p && !trag ? 'teller-' + a.teller : null),
          GL = hat('glas', mitGlas ? 'glas-' + a.glas : null);
        const takt = (F.s + q.i * 2.3) % (isst ? 3.6 : 11),
          zum = isst || (mitGlas && !p) ? Math.max(0, Math.sin(Math.min(1, takt / 1.8) * Math.PI)) : 0;
        essen += (zum - essen) * Math.min(1, t * 7);
        if (T || (GL && !p)) {
          const sz = K.sitzt ? 0.15 : 0;
          if (T) {
            boneTurn(sv, _q, B.LeftArm, 1, 0, 0, -0.42 + sz);
            boneTurn(sv, _q, B.LeftForeArm, 1, 0, 0, -1.05 + sz * 2);
          }
          boneTurn(sv, _q, B.RightArm, 1, 0, 0, -0.3 - essen * 0.8 + sz);
          if (q.g === 'f') boneTurn(sv, _q, B.RightArm, 0, 1, 0, essen * 0.25); // (her clips hold the elbow farther out)
          boneTurn(sv, _q, B.RightForeArm, 1, 0, 0, -0.95 - essen * 0.7 + sz * 2);
          boneTurn(sv, _q, B.RightForeArm, 0, 1, 0, essen * 0.4);
        }
        // ---- what belongs to the pose: a guitar, a stick, the tongs
        const w = hat('zeug', E && E.ding);
        if (T || GL || w || (E && E.binde)) model.updateMatrixWorld(true);
        const bi = hat('binde', E && E.binde ? 'binde' : null);
        if (bi && B.Head) {
          B.Head.getWorldPosition(_v);
          g.worldToLocal(_v);
          bi.position.set(_v.x, _v.y + 0.02, _v.z - 0.06);
          bi.rotation.set(p === 'kriecht' ? 0.55 : 0, 0, 0);
        }
        if (T) anHand(T, B.LeftHand, 0.07, 0.015);
        if (GL) anHand(GL, B.RightHand, 0.06, -0.055);
        if (w) {
          if (E.hand) {
            anHand(w, B.RightHand, 0.05, E.ab || 0);
            w.rotation.x = E.rx || 0;
          } else {
            w.position.set(E.x || 0, E.z < 0.8 || K.sitzt ? hh + (E.z > 0.8 ? 0.62 : E.z) : q.h * E.z, E.v || 0);
            w.rotation.set(E.rx || 0, E.ry || 0, E.rz || 0);
          }
        }
        model.getWorldQuaternion(_q).invert();
        // ---- the head: to whoever speaks, a slow look round while walking
        let zu = 0;
        if (a.schau) {
          const w2 = Math.atan2(a.schau[0] - a.x, a.schau[1] - a.y) - r;
          zu = THREE.MathUtils.clamp(Math.atan2(Math.sin(w2), Math.cos(w2)), -0.95, 0.95);
        } else if (p && p !== 'hoert') zu = 0;
        else if (laeuft) zu = Math.sin(F.s * 0.35 + q.i * 1.7) * 0.4;
        else if (d < 4 && a.zust !== 'grillt') {
          // somebody close by is looked at
          const w2 = Math.atan2(cam.position.x - a.x, -cam.position.z - a.y) - r;
          const u = Math.atan2(Math.sin(w2), Math.cos(w2));
          zu = Math.abs(u) < 1.5 ? THREE.MathUtils.clamp(u, -0.9, 0.9) : 0;
        }
        kopf += (zu - kopf) * Math.min(1, t * 2.6);
        // (compass degrees run clockwise, the model's turn the other way)
        boneTurn(sv, _q, B.Neck, 0, 1, 0, -kopf * 0.4);
        boneTurn(sv, _q, B.Head, 0, 1, 0, -kopf * 0.6);
        if (essen > 0.3 && !p) boneTurn(sv, _q, B.Head, 1, 0, 0, essen * 0.12);
        // ---- the face, for whoever is near enough to be seen
        if (!gesicht || d > 14) return;
        const redet = a.redet || p === 'redet' || F.s < fig.spricht;
        const W1 = MIENE.wunsch(a, F, p, { spricht: redet, lacht: F.s < fig.lacht, isst, essen });
        gesicht.zeige(W1, t, sv, d < 4 && !laeuft ? 0 : MIENE.blick(F.s, a.i));
      },
    };
    g.visible = false;
    g.name = 'gast ' + q.fig;
    scene.add(g);
    // the contact shadow, as Hubert has one (npc/npc.js keeps the list and moves them)
    if (BLOBS.length) {
      const o = BLOBS[0].m,
        m = new THREE.Mesh(o.geometry, o.material);
      m.renderOrder = 1;
      m.userData.noMerge = true;
      m.frustumCulled = false;
      m.visible = false;
      scene.add(m);
      fig.blob = { fig, w: q.kind ? 0.4 : 0.55, l: q.kind ? 0.36 : 0.5, h: q.kind ? 0.6 : 0.9, m };
      BLOBS.push(fig.blob);
    }
    return fig;
  }
  // ---------------- real shadows for six: fixed places in npc_real.js's list, each stands for one of the figures at a time ----------------
  const PLAETZE = [],
    LEER = new THREE.Group();
  LEER.visible = false;
  function platz() {
    const p = { f: null };
    p.proxy = {
      get g() {
        return p.f ? p.f.g : p.lies ? p.lies : LEER;
      },
      set fsOn(v) {
        if (p.f) p.f.fsOn = v;
      },
    };
    // (the list wants the meshes once: three stand-ins that hand on to the figure's own)
    p.lies = {
      traverse: fn => {
        for (let i = 0; i < 3; i++)
          fn({
            isMesh: true,
            visible: true,
            name: '',
            get material() {
              const m = p.f && p.f.netze[i];
              return m ? m.material : null;
            },
            set material(v) {
              const m = p.f && p.f.netze[i];
              if (m) m.material = v;
            },
          });
      },
    };
    fsAdd(p.proxy, 1.05, 0.9);
    p.lies = null;
    PLAETZE.push(p);
  }
  function schatten(L) {
    while (PLAETZE.length < 6) platz();
    const N = L.filter(f => f && f.g.visible && f.naehe < 30)
      .sort((a, b) => a.naehe - b.naehe)
      .slice(0, PLAETZE.length);
    PLAETZE.forEach((p, i) => {
      if (p.f && p.f !== N[i]) p.f.fsOn = false;
      p.f = N[i] || null;
    });
  }
  // ---------------- loading, giving back ----------------
  let lauf = 0,
    FIG = [];
  async function lade(G, geladen) {
    if (!avail()) return false;
    const nr = ++lauf;
    for (const q of G) {
      if (!CH[q.fig]) continue;
      try {
        const [b, set] = await Promise.all([basis(q), satz(q.g)]);
        if (nr !== lauf) return false;
        const f = person(b, set, q);
        f.netze = [];
        f.model.traverse(o => {
          if (
            o.isMesh &&
            !/eyelash|cornea|fingernail|opacity/i.test((o.material.name || '') + o.name) &&
            o.isSkinnedMesh
          )
            f.netze.push(o);
        });
        FIG.push(f);
        S.da = FIG.length;
        geladen(q.i, f);
        markDirty();
      } catch (e) {
        S.err = q.fig + ': ' + String((e && e.message) || e).slice(0, 120);
        console.warn('gast', q.fig, e);
      }
      await new Promise(r => setTimeout(r, 40));
      if (nr !== lauf) return false;
    }
    return true;
  }
  function weg() {
    lauf++;
    for (const p of PLAETZE) p.f = null;
    for (const f of FIG) {
      scene.remove(f.g);
      if (f.blob) {
        const i = BLOBS.indexOf(f.blob);
        if (i >= 0) BLOBS.splice(i, 1);
        scene.remove(f.blob.m);
      }
      f.model.traverse(o => {
        if (!o.isSkinnedMesh) return;
        if (o.skeleton) o.skeleton.dispose();
        if (o.material.userData.eigen) {
          o.material.userData.eigen.dispose();
          o.material.dispose();
        }
      });
    }
    FIG = [];
    S.da = 0;
    for (const b of BASEN.values())
      b.then(sc =>
        sc.traverse(o => {
          if (!o.isMesh) return;
          o.geometry.dispose();
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
            m.dispose();
          }
        })
      ).catch(() => {});
    BASEN.clear();
    markDirty(true);
  }
  return { S, POSE, avail, lade, weg, schatten, fig: () => FIG };
})();
window.GGGAFIG = GGGAFIG;
