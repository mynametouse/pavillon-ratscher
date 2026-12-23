// ===================== natur-hand: what one sees of oneself – two hands, two arms (GGSARME) =====================
// Through one's own eyes the builder's figure shows its arms only. Trunk, legs and head go on throwing their shadow but are not drawn: cut by the
// near plane they stood before the eyes as rags. The arms are cut out of the figure's own net once, in two lengths: up into the sleeve of the upper
// arm, or – when that comes too near to the eyes – just below the elbow. Where they are cut they are closed, round as a shoulder or an elbow in its
// sleeve, the pattern of the cloth running on. They hang on the same bones with the same material, so every grip fits as before and nothing new is
// compiled – as long as they bring everything that material reads: the garden's people carry colours at their corners, a net without them is black.
//   GGSARME.bereite(F)            cut them (once, a few ms)      F a figure of GGHAND that has loaded
//   GGSARME.zeige(F, an, auge)    an: only the arms are seen, else the whole person again; auge: where the camera is (three's world)
//   GGSARME.schneide(…)           one arm out of a skinned net – pure (tests)
import * as THREE from 'three';
export const GGSARME = (() => {
  const V3 = THREE.Vector3,
    // where an arm is cut: the share of the way between two joints
    LANG = { von: 'UpperArm', bis: 'Forearm', ab: 0.3 },
    KURZ = { von: 'Forearm', bis: 'Hand', ab: 0.1 },
    NAH = 0.135; // nearer to the eyes than this the upper arm would be cut by the near plane (metres to its middle line)
  // ---------------------------------------------------------------- the cut ----------------------------------------------------------------
  // the bones of one arm in this skeleton: the joint it is cut behind, the next one, everything from the shoulder joint on, everything that stays
  function knochen(sk, sd, W) {
    const nr = n => sk.bones.findIndex(b => b.name === `Bip01_${sd}_${n}`),
      ab = i => {
        const S = new Set();
        sk.bones[i].traverse(b => S.add(sk.bones.indexOf(b)));
        S.delete(-1);
        return S;
      },
      a = nr(W.von),
      z = nr(W.bis),
      ua = nr('UpperArm');
    return a < 0 || z < 0 || ua < 0 ? null : { a, z, arm: ab(ua), vorn: ab(a) };
  }
  const KENNT = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'];
  // One arm of the net G, cut as W says. BM: the net's bind matrix. → { pos, nor, uv, si, sw: numbers of the triangles, mehr: what else the net has
  // at its corners (colours …) { name: { n: numbers a corner, w } }, rand:
  // [[p, q] …] the edges of the cut (in the sense of their triangles; g: how the picture runs along the arm there), e: the elbow, ax: the way to the
  // wrist, l: its length, K } or null
  function schneide(G, sk, BM, sd, W = LANG) {
    const K = knochen(sk, sd, W),
      ab = W.ab;
    if (!K) return null;
    const A = G.attributes,
      zur = BM.clone().invert(),
      ort = i => new V3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()).applyMatrix4(zur),
      e = ort(K.a),
      ax = ort(K.z).sub(e),
      l = ax.length();
    ax.divideScalar(l);
    const n = G.index ? G.index.count : A.position.count,
      // mass: units of the net per metre (a forearm and an upper arm are a good quarter of a metre long)
      O = { pos: [], nor: [], uv: [], si: [], sw: [], mehr: {}, rand: [], e, ax, l, K, mass: l / 0.27 },
      mehr = Object.keys(A).filter(k => !KENNT.includes(k));
    for (const k of mehr) O.mehr[k] = { n: A[k].itemSize, w: [] };
    const ecke = j => {
      const i = G.index ? G.index.getX(j) : j,
        v = {
          p: new V3().fromBufferAttribute(A.position, i),
          n: new V3().fromBufferAttribute(A.normal, i),
          u: A.uv ? [A.uv.getX(i), A.uv.getY(i)] : [0, 0],
          si: [],
          sw: [],
          m: mehr.map(k => ['X', 'Y', 'Z', 'W'].slice(0, A[k].itemSize).map(c => A[k]['get' + c](i))),
          arm: 0,
          t: 0,
        };
      for (const c of ['X', 'Y', 'Z', 'W']) {
        const b = A.skinIndex['get' + c](i),
          w = A.skinWeight['get' + c](i);
        if (K.arm.has(b)) v.arm += w;
        // what lies before the cut pulls no more: the end stays round when the joint bends
        v.si.push(K.vorn.has(b) ? b : K.a);
        v.sw.push(w);
      }
      v.t = v.p.clone().sub(e).dot(ax) / l;
      return v;
    };
    const zwischen = (a, b) => {
      const k = (ab - a.t) / (b.t - a.t);
      return {
        p: a.p.clone().lerp(b.p, k),
        n: a.n.clone().lerp(b.n, k).normalize(),
        u: [a.u[0] + (b.u[0] - a.u[0]) * k, a.u[1] + (b.u[1] - a.u[1]) * k],
        si: [K.a, K.a, K.a, K.a],
        sw: [1, 0, 0, 0],
        m: a.m.map((w, i) => w.map((x, c) => x + (b.m[i][c] - x) * k)),
        t: ab,
      };
    };
    for (let j = 0; j < n; j += 3) {
      const D = [ecke(j), ecke(j + 1), ecke(j + 2)];
      if (D[0].arm + D[1].arm + D[2].arm < 1.5 || D.every(v => v.t < ab)) continue;
      const Q = [];
      let raus = null,
        rein = null;
      for (let k = 0; k < 3; k++) {
        const a = D[k],
          b = D[(k + 1) % 3],
          ia = a.t >= ab,
          ib = b.t >= ab;
        if (ia) Q.push(a);
        if (ia !== ib) {
          const x = zwischen(a, b);
          Q.push(x);
          if (ia) raus = x;
          else rein = x;
        }
      }
      for (let k = 1; k + 1 < Q.length; k++) dreieck(O, Q[0], Q[k], Q[k + 1]);
      if (raus && rein) {
        raus.g = rein.g = lauf(D, ax);
        O.rand.push([raus, rein]);
      }
    }
    return O.pos.length ? O : null;
  }
  // how the picture's place changes per metre towards the wrist, on this triangle
  function lauf(D, ax) {
    const a = D[1].p.clone().sub(D[0].p),
      b = D[2].p.clone().sub(D[0].p),
      n = new V3().crossVectors(a, b);
    if (n.lengthSq() < 1e-16) return [0, 0];
    n.normalize();
    const d = ax.clone().addScaledVector(n, -ax.dot(n)),
      aa = a.dot(a),
      ab = a.dot(b),
      bb = b.dot(b),
      da = d.dot(a),
      db = d.dot(b),
      q = aa * bb - ab * ab,
      x = (da * bb - db * ab) / q,
      y = (db * aa - da * ab) / q;
    return [0, 1].map(i => x * (D[1].u[i] - D[0].u[i]) + y * (D[2].u[i] - D[0].u[i]));
  }
  function dreieck(O, ...D) {
    for (const v of D) {
      O.pos.push(v.p.x, v.p.y, v.p.z);
      O.nor.push(v.n.x, v.n.y, v.n.z);
      O.uv.push(...v.u);
      O.si.push(...v.si);
      O.sw.push(...v.sw);
      Object.values(O.mehr).forEach((q, i) => q.w.push(...v.m[i]));
    }
  }
  // ---------------------------------------------------------------- how it ends ----------------------------------------------------------------
  const TIEF = 0.045, // how far the round end stands out behind the cut (metres, about the half of an arm's breadth)
    STUFEN = [0, 24, 46, 66, 82, 90].map(x => (x * Math.PI) / 180);
  // The closed end: from the edge of the cut round to its middle, as a bent elbow fills its sleeve; the picture of the cloth runs on
  function kuppe(O) {
    const m = new V3();
    for (const [a, b] of O.rand) m.add(a.p).add(b.p);
    m.divideScalar(Math.max(1, O.rand.length * 2));
    O.mitte = m;
    const t = TIEF * O.mass,
      ring = (v, w) => {
        const q = v.p.clone().sub(m),
          c = Math.cos(w),
          k = Math.sin(w),
          s = w * ((q.length() + t) / 2); // the way over the elbow so far
        return {
          p: m
            .clone()
            .addScaledVector(q, c)
            .addScaledVector(O.ax, -t * k),
          n: q.normalize().multiplyScalar(c).addScaledVector(O.ax, -k).normalize(),
          u: [v.u[0] - v.g[0] * s, v.u[1] - v.g[1] * s],
          si: v.si,
          sw: v.sw,
          m: v.m,
        };
      };
    for (const [a, b] of O.rand)
      for (let i = 0; i + 1 < STUFEN.length; i++) {
        const a0 = ring(a, STUFEN[i]),
          b0 = ring(b, STUFEN[i]),
          a1 = ring(a, STUFEN[i + 1]),
          b1 = ring(b, STUFEN[i + 1]);
        dreieck(O, b0, a0, a1);
        if (i + 2 < STUFEN.length) dreieck(O, b0, a1, b1);
      }
  }
  // ---------------------------------------------------------------- the figure ----------------------------------------------------------------
  const MERK = new WeakMap(); // figure → { koerper: its nets, arme: [{ sd, lang, kurz, G: joints }], an }
  function bereite(F) {
    if (!F || !F.da() || !F.rig) return null;
    if (MERK.has(F)) return MERK.get(F);
    const M = { koerper: [], arme: [], an: false };
    MERK.set(F, M);
    F.rig.g.traverse(o => o.isSkinnedMesh && M.koerper.push(o));
    for (const o of M.koerper)
      for (const sd of ['L', 'R']) {
        const netz = W => {
          const O = schneide(o.geometry, o.skeleton, o.bindMatrix, sd, W);
          if (!O || !O.rand.length) return null;
          kuppe(O);
          const G = new THREE.BufferGeometry(),
            zahl = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
          G.setAttribute('position', zahl(O.pos, 3));
          G.setAttribute('normal', zahl(O.nor, 3));
          G.setAttribute('uv', zahl(O.uv, 2));
          G.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(O.si), 4));
          G.setAttribute('skinWeight', zahl(O.sw, 4));
          for (const [k, q] of Object.entries(O.mehr)) G.setAttribute(k, zahl(q.w, q.n));
          const m = new THREE.SkinnedMesh(G, o.material);
          m.bind(o.skeleton, o.bindMatrix);
          m.position.copy(o.position);
          m.quaternion.copy(o.quaternion);
          m.scale.copy(o.scale);
          m.frustumCulled = false;
          m.receiveShadow = o.receiveShadow;
          m.userData.noMerge = true;
          m.visible = false;
          m.name = 'selbst:arm' + sd;
          o.parent.add(m);
          return m;
        };
        const lang = netz(LANG),
          kurz = netz(KURZ),
          g = n => o.skeleton.bones.find(b => b.name === `Bip01_${sd}_${n}`);
        if (lang && kurz) M.arme.push({ lang, kurz, oben: g('UpperArm'), unten: g('Forearm'), nah: false });
      }
    return M;
  }
  // The body is drawn with no triangle at all, its shadow with every one: the shadow's pass does not ask these hooks.
  const nichts = (r, s, c, G) => (G.drawRange.count = 0),
    wieder = (r, s, c, G) => (G.drawRange.count = Infinity);
  const _a = new V3(),
    _b = new V3(),
    _c = new V3();
  // how near the middle line of the upper arm comes to the eyes
  function abstand(q, auge) {
    _a.setFromMatrixPosition(q.oben.matrixWorld);
    _b.setFromMatrixPosition(q.unten.matrixWorld).sub(_a);
    _c.copy(auge).sub(_a);
    return _c.addScaledVector(_b, -Math.min(1, Math.max(LANG.ab, _c.dot(_b) / (_b.lengthSq() || 1)))).length();
  }
  function zeige(F, an, auge) {
    an = !!an;
    const M = MERK.get(F) || (an ? bereite(F) : null);
    if (!M || (an && !M.arme.length)) return;
    if (M.an !== an) {
      M.an = an;
      for (const o of M.koerper) {
        if (an) {
          o.userData.vorArme = [o.onBeforeRender, o.onAfterRender];
          o.onBeforeRender = nichts;
          o.onAfterRender = wieder;
        } else {
          [o.onBeforeRender, o.onAfterRender] = o.userData.vorArme;
          delete o.userData.vorArme;
        }
        o.userData.nurSchatten = an; // (the workbench's own painter: tools/werkbank/skizze.mjs)
      }
    }
    for (const q of M.arme) {
      if (an && auge) q.nah = abstand(q, auge) < (q.nah ? NAH + 0.03 : NAH);
      q.lang.visible = an && !q.nah;
      q.kurz.visible = an && q.nah;
    }
  }
  return { LANG, KURZ, NAH, bereite, zeige, schneide, kuppe, MERK };
})();
if (typeof window !== 'undefined') window.GGSARME = GGSARME;
