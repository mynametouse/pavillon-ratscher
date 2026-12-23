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
import { markDirty, plain } from '../core/assets.js';
import { canonBone, decodeClip } from '../core/rig.js';
import { BLOBS } from '../npc/npc.js';
import { boneTurn, CHL, fsAdd, prepModel } from '../npc/npc_real.js';
export const GGGAFIG = (() => {
  const S = { da: 0, geladen: 0, posen: 0, err: '' };
  const CH = window.CHARMAN || {},
    PM = window.PLAYERMAN || {};
  const U = f => BASE + 'chars/' + f;
  const avail = () => !!PM.pclips_m && !QS.get('lowfig');
  const BASEN = new Map(), // file|colour → { gl, … }
    SETS = {}; // 'm' | 'f' → { name: { clip, speed } }
  const CLIPS = ['idle', 'walk', 'jog', 'sit', 'talk', 'greet', 'kneelIdle', 'pour', 'nod'];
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
  // ---- what they hold: a plate, a glass – one small geometry each, plain materials of the common kind
  let DING = null;
  const dinge = () =>
    (DING = DING || {
      teller: [new THREE.CylinderGeometry(0.105, 0.07, 0.016, 18), plain({ color: 0xf2efe6, roughness: 0.35 })],
      kuchen: [new THREE.CylinderGeometry(0.045, 0.05, 0.045, 3), plain({ color: 0xc98a4b, roughness: 0.8 })],
      glas: [new THREE.CylinderGeometry(0.031, 0.026, 0.11, 12), plain({ color: 0xd9b15a, roughness: 0.12 })],
      wein: [new THREE.CylinderGeometry(0.03, 0.018, 0.075, 12), plain({ color: 0x6d1424, roughness: 0.15 })],
    });
  function halte(knochen, namen) {
    const g = new THREE.Group();
    let y = 0;
    for (const n of namen) {
      const [geo, m] = dinge()[n],
        k = new THREE.Mesh(geo, m);
      geo.computeBoundingBox();
      k.position.y = y - geo.boundingBox.min.y;
      y += geo.boundingBox.max.y - geo.boundingBox.min.y;
      k.userData.noMerge = true;
      k.receiveShadow = true;
      g.add(k);
    }
    g.visible = false;
    knochen.add(g);
    return g;
  }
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
    nur('idle');
    mixer.update(0);
    model.traverse(o => {
      if (o.isSkinnedMesh) o.frustumCulled = true;
    });
    const sv = new Map(),
      geh = (set.walk && set.walk.speed ? set.walk.speed : 1.25) * s,
      renn = (set.jog && set.jog.speed ? set.jog.speed : 2.6) * s;
    let acc = 0,
      n = q.i,
      bild = 0,
      kopf = 0,
      essen = 0,
      winkt = 0,
      lx = 0,
      lz = 0,
      hz = 0;
    const T = B.LeftHand ? halte(B.LeftHand, ['teller', 'kuchen']) : null,
      GL = {};
    const fig = {
      g,
      q,
      model,
      bones: B,
      mode: 'stand',
      fsOn: false,
      walker: {},
      naehe: 1e9,
      // a: the guest as gbau/gb_gaeste_rein.js has him; z: the ground under him; getraenk: 'glas' | 'wein' | ''
      zeige(a, z, dt, F, getraenk) {
        const da = a.zust !== 'draussen' && a.zust !== 'weg';
        if (g.visible !== da) g.visible = da;
        if (!da) return;
        const sitzt = a.sitz > 0 ? a.sitz : 0,
          r = (a.az * Math.PI) / 180;
        hz += (z - hz) * Math.min(1, dt * 9 + (Math.abs(z - hz) > 0.6 ? 1 : 0));
        let h = hz;
        lx = a.x;
        lz = a.y;
        if (sitzt) {
          const st = a.tun && a.tun.s,
            top = st ? st.z + st.h : hz + 0.45,
            e = sitzt * (hy > 0 ? 1 : 0);
          h = hz + (top + 0.075 * (q.kind ? 0.75 : 1) - hy - hz) * e;
          lx -= Math.sin(r) * (hf + 0.03) * e;
          lz -= Math.cos(r) * (hf + 0.03) * e;
        }
        // (on the grass: the legs lie, the hips are down)
        const boden = a.zust === 'boden';
        if (boden) h = hz + 0.13 - hy;
        fig.mode = sitzt > 0.5 || boden ? 'sit' : 'stand';
        g.position.copy(V(lx, lz, h));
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
        if (!jede || (bild + n) % jede) return;
        S.posen++;
        const t = Math.min(acc, 0.25);
        acc = 0;
        // ---- which clip
        const laeuft = a.v > 0.08;
        let want = 'idle';
        if (laeuft) want = a.v > 1.9 * (q.kind ? 0.8 : 1) ? 'jog' : 'walk';
        else if (sitzt > 0.35 || boden) want = 'sit';
        else if (a.zust === 'gruesst') want = 'greet';
        else if (a.zust === 'grillt') want = F.s % 9 < 4 ? 'pour' : 'idle';
        else if (a.redet) want = 'talk';
        if (a.zust === 'gruesst' && !winkt) A.greet.time = 0;
        winkt = a.zust === 'gruesst' ? 1 : 0;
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
        if (d > 22) return;
        model.updateMatrixWorld(true);
        model.getWorldQuaternion(_q).invert();
        if (boden)
          for (const e of ['Left', 'Right']) {
            boneTurn(sv, _q, B[e + 'UpLeg'], 1, 0, 0, 0.02);
            boneTurn(sv, _q, B[e + 'Leg'], 1, 0, 0, e === 'Left' ? -1.25 : -0.95);
          }
        // ---- the plate in the left hand, the glass in the right; now and then the hand goes to the mouth
        const isst = a.teller && !laeuft && a.zust !== 'setzt' && a.zust !== 'auf',
          trinkt = !isst && getraenk && (a.zust === 'sitzt' || (a.zust === 'steht' && a.tun && a.tun.Q)) && a.satt;
        if (T) T.visible = !!a.teller;
        if (getraenk && B.RightHand && !GL[getraenk] && trinkt) GL[getraenk] = halte(B.RightHand, [getraenk]);
        for (const e in GL) GL[e].visible = !!trinkt && e === getraenk;
        const takt = (F.s + q.i * 2.3) % (isst ? 3.6 : 11),
          zum = isst || trinkt ? Math.max(0, Math.sin(Math.min(1, takt / 1.8) * Math.PI)) : 0;
        essen += (zum - essen) * Math.min(1, t * 7);
        if (a.teller || trinkt) {
          const st = sitzt > 0.5 || boden ? 0.15 : 0;
          if (a.teller) {
            boneTurn(sv, _q, B.LeftArm, 1, 0, 0, -0.42 + st);
            boneTurn(sv, _q, B.LeftForeArm, 1, 0, 0, -1.05 + st * 2);
          }
          boneTurn(sv, _q, B.RightArm, 1, 0, 0, -0.3 - essen * 0.62 + st);
          boneTurn(sv, _q, B.RightForeArm, 1, 0, 0, -0.95 - essen * 0.95 + st * 2);
          boneTurn(sv, _q, B.RightForeArm, 0, 1, 0, essen * 0.4);
        }
        // the things stay upright whatever the hand does
        for (const [h0, o, dy, dx] of [
          [B.LeftHand, T, 0.02, 0.05],
          ...Object.values(GL).map(o => [B.RightHand, o, -0.05, 0.02]),
        ]) {
          if (!o || !o.visible) continue;
          h0.updateMatrixWorld(true);
          h0.getWorldScale(_s);
          h0.getWorldQuaternion(_q).invert();
          o.quaternion.copy(_q);
          o.scale.setScalar(1 / Math.max(1e-4, _s.x));
          // in front of the palm, in the world's directions
          _v.set(-Math.sin(r + Math.PI) * 0.07, dy, Math.cos(r + Math.PI) * 0.07 + dx * 0);
          _v.applyQuaternion(_q).multiplyScalar(1 / Math.max(1e-4, _s.x));
          o.position.copy(_v);
          o.updateMatrixWorld(true);
        }
        model.getWorldQuaternion(_q).invert();
        // ---- the head: to whoever speaks, a slow look round while walking
        let zu = 0;
        if (a.schau) {
          const w = Math.atan2(a.schau[0] - a.x, a.schau[1] - a.y) - r;
          zu = THREE.MathUtils.clamp(Math.atan2(Math.sin(w), Math.cos(w)), -0.95, 0.95);
        } else if (laeuft) zu = Math.sin(F.s * 0.35 + q.i * 1.7) * 0.4;
        else if (d < 4 && a.zust !== 'grillt') {
          // somebody close by is looked at
          const w = Math.atan2(cam.position.x - a.x, -cam.position.z - a.y) - r;
          const u = Math.atan2(Math.sin(w), Math.cos(w));
          zu = Math.abs(u) < 1.5 ? THREE.MathUtils.clamp(u, -0.9, 0.9) : 0;
        }
        kopf += (zu - kopf) * Math.min(1, t * 2.6);
        // (compass degrees run clockwise, the model's turn the other way)
        boneTurn(sv, _q, B.Neck, 0, 1, 0, -kopf * 0.4);
        boneTurn(sv, _q, B.Head, 0, 1, 0, -kopf * 0.6);
        if (essen > 0.3) boneTurn(sv, _q, B.Head, 1, 0, 0, essen * 0.12);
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
  return { S, avail, lade, weg, schatten, fig: () => FIG };
})();
window.GGGAFIG = GGGAFIG;
