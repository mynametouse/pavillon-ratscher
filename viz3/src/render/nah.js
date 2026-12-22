// ===================== natur-nah 2: the near layer – small things live only round the eye (NAH) =====================
// Whoever goes close sees screws, sawn ends, moss, webs, dew. gbau/gb_nah.js works out where they sit on a thing, render/nah_boden.js what lies
// on the ground; here they are drawn: ONE instanced mesh of small pictures (a cell of the sheet nah/nah_col.webp on a surface, lit with its own
// slopes and roughness) and of threads (webs: a line that turns to the eye, its dew as beads worked out in the shader) – one material, one shader
// program, one draw call for all of it, no shadow pass. Each instance fades with its distance from the eye in the vertex shader (its own range, 2,5
// to 8 m), so nothing jumps; what is out of range costs nothing (the buffer holds what lies round the eye and is filled anew after half a metre).
// Working a thing out happens in small steps (at most BUDGET ms a frame) when one comes near for the first time; kept while it stands there.
// On „schnell“: shorter ranges, no ground, no webs' dew. ?nonah leaves the layer out; NAH.schalte(false) for comparing.
//   NAH.quelle(id, { x, y, r, an, sig, baue })   another module's things: baue(o) → generator that returns { D, F, M } (M: Matrix4 of the frame)
//   NAH.schalte(an), NAH.fertig() (everything at once: tests, pictures), NAH.stand() (numbers), NAH.wetter({ tau, nass, morgen } | null) (try)
import * as THREE from 'three';
import { BASE, cam, OFFLINE, QS, R, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { ANISO, markDirty, patchSV, whenLoaded } from '../core/assets.js';
import { GBNAH } from '../gbau/gb_nah.js';
import { NAHZELLEN } from './nah_zellen.js';
import { NAHREIN } from './nah_rein.js';
import { RENDER, warmUp } from './render.js';
export const NAH = (() => {
  const S = {
      an: !QS.has('nonah'),
      bereit: false,
      n: 0,
      dinge: 0,
      ms: { baue: 0, fuelle: 0, schritt: 0 },
      tau: 0,
      nass: 0,
      morgen: 0,
      fuellungen: 0,
      err: '',
    },
    MAXN = 9000,
    ST = 20, // floats an instance
    BUDGET = 1.6, // ms a frame for working things out
    WEIT = 8.4, // m: beyond this nothing of the layer is seen
    LAGEN = 6;
  const U = {
    nah: { value: new THREE.Vector4(1, 0, 0, 0) },
    px: { value: 0.001 },
    bild: { value: null },
    neig: { value: null },
  };
  // ---------------- the material: a standard one whose vertices come from the instance and whose picture from the sheet ----------------
  let MATERIAL = null,
    MESH = null,
    DATEN = null,
    PUFFER = null;
  function material() {
    if (MATERIAL) return MATERIAL;
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      metalness: 0,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      envMapIntensity: 0.9,
    });
    m.name = 'nah';
    m.forceSinglePass = true;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -2;
    m.onBeforeCompile = sh => {
      sh.uniforms.uNah = U.nah;
      sh.uniforms.uNahPx = U.px;
      sh.uniforms.tNah = U.bild;
      sh.uniforms.tNahN = U.neig;
      sh.vertexShader =
        `attribute vec4 nA, nB, nC, nU, nT;
uniform vec4 uNah; uniform float uNahPx;
varying vec2 vNu; varying vec4 vNt, vNm; varying vec3 vNx, vNy;
` +
        sh.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `float nCode = floor( nA.w + 0.5 ), nSw = floor( nCode * 0.1 ), nArt = nCode - nSw * 10.0;
	float nDi = distance( cameraPosition, nA.xyz ), nRa = nC.w * uNah.x, nV = nB.w * ( 1.0 - smoothstep( nRa * 0.6, nRa, nDi ) );
	if ( nSw > 1.5 ) nV *= nSw < 2.5 ? uNah.y : ( nSw < 3.5 ? uNah.z : uNah.w );
	vec3 objectNormal, nPo, nTx = nB.xyz, nTy = nC.xyz;
	if ( nArt < 0.5 ) {
		objectNormal = normalize( cross( nTx, nTy ) ); nPo = nA.xyz + nTx * position.x + nTy * position.y;
		vNu = mix( nU.xy, nU.zw, position.xy * 0.5 + 0.5 ); vNm = vec4( -1.0, nT.w, 0.0, 0.0 );
	} else { // a thread: from nA along nB, as wide as its silk or its drops, never thinner than a pixel
		nPo = nA.xyz + nB.xyz * ( position.x * 0.5 + 0.5 );
		vec3 nZu = cameraPosition - nPo; float nD2 = length( nZu ); nZu /= nD2;
		nTx = normalize( nB.xyz ); nTy = normalize( cross( nTx, nZu ) );
		float nTr = nC.y * smoothstep( 0.0, 0.35, uNah.y ) * ( 0.55 + 0.45 * uNah.y ) * step( nD2, 3.4 ), nHb = max( max( nC.x, nTr ), nD2 * uNahPx * 1.25 );
		nPo += nTy * nHb * position.y; objectNormal = nZu;
		vNu = vec2( position.x * 0.5 + 0.5, position.y ); vNm = vec4( length( nB.xyz ) / nC.z, nTr / nHb, nC.x / nHb, nHb / nC.z );
		vNt.w = 1.0;
	}
	vNt = vec4( nT.rgb, nV ); vNx = normalize( ( viewMatrix * vec4( nTx, 0.0 ) ).xyz ); vNy = normalize( ( viewMatrix * vec4( nTy, 0.0 ) ).xyz );
	if ( nV < 0.004 ) nPo = nA.xyz; // nothing to see: no area`
          )
          .replace('#include <begin_vertex>', 'vec3 transformed = nPo;');
      sh.fragmentShader =
        `uniform sampler2D tNah, tNahN; uniform vec4 uNah;
varying vec2 vNu; varying vec4 vNt, vNm; varying vec3 vNx, vNy;
` +
        sh.fragmentShader
          .replace(
            '#include <map_fragment>',
            `vec3 nNr = vec3( 0.5, 0.5, 0.4 ); vec2 nKu = vec2( 0.0 ); float nPe = 0.0;
	if ( vNm.x < 0.0 ) {
		vec4 nTe = texture2D( tNah, vNu ); nNr = texture2D( tNahN, vNu ).xyz;
		diffuseColor = vec4( nTe.rgb * vNt.rgb, nTe.a * vNt.a );
	} else {
		float nLa = vNu.x * vNm.x, nHa = fract( sin( floor( nLa ) * 12.9898 + vNm.x * 78.233 ) * 43758.5453 );
		diffuseColor = vec4( vNt.rgb, vNt.a * min( 1.0, vNm.z * 1.6 ) * ( 1.0 - 0.6 * smoothstep( 0.4, 1.0, abs( vNu.y ) ) ) );
		if ( vNm.y > 0.02 ) {
			nKu = vec2( ( fract( nLa ) - 0.5 ) / vNm.w, vNu.y ) / ( vNm.y * ( 0.5 + 0.5 * nHa ) );
			float nRr = dot( nKu, nKu );
			if ( nRr < 1.0 ) { nPe = 1.0; diffuseColor = vec4( vec3( 0.05, 0.055, 0.06 ), vNt.a * ( 0.34 + 0.4 * nRr ) ); }
		}
	}
	if ( diffuseColor.a < 0.008 ) discard;`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            'float roughnessFactor = vNm.x < 0.0 ? nNr.z : ( nPe > 0.5 ? 0.16 : 0.42 );'
          )
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vNm.x < 0.0 ? vNm.y : 0.0;')
          .replace(
            '#include <normal_fragment_maps>',
            `if ( vNm.x < 0.0 ) { vec2 nXy = nNr.xy * 2.0 - 1.0; normal = normalize( vNx * nXy.x + vNy * nXy.y + normal * sqrt( max( 0.04, 1.0 - dot( nXy, nXy ) ) ) ); }
	else if ( nPe > 0.5 ) normal = normalize( vNx * nKu.x + vNy * nKu.y + normal * sqrt( max( 0.0, 1.0 - dot( nKu, nKu ) ) ) );
	#if NUM_DIR_LIGHTS > 0
	else { vec3 nHv = normalize( directionalLights[ 0 ].direction + normalize( vViewPosition ) ); normal = normalize( nHv - vNx * dot( nHv, vNx ) ); }
	#endif`
          );
    };
    m.customProgramCacheKey = () => 'nah';
    patchSV(m);
    return (MATERIAL = m);
  }
  function netz() {
    if (MESH) return MESH;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    DATEN = new Float32Array(MAXN * ST);
    PUFFER = new THREE.InstancedInterleavedBuffer(DATEN, ST, 1);
    PUFFER.setUsage(THREE.DynamicDrawUsage);
    ['nA', 'nB', 'nC', 'nU', 'nT'].forEach((n, i) =>
      g.setAttribute(n, new THREE.InterleavedBufferAttribute(PUFFER, 4, i * 4))
    );
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const me = new THREE.Mesh(g, material());
    me.name = 'nah';
    me.frustumCulled = false;
    me.castShadow = false;
    me.receiveShadow = true;
    me.matrixAutoUpdate = false;
    me.renderOrder = 0.5; // on the walls, before what is see-through (panes, wire)
    me.raycast = () => {};
    me.userData.noMerge = true;
    me.visible = false;
    scene.add(me);
    return (MESH = me);
  }
  // ---------------- one list of details → instances in the world, sorted by layer ----------------
  const v0 = new THREE.Vector3(),
    v1 = new THREE.Vector3(),
    n0 = new THREE.Vector3(),
    u0 = new THREE.Vector3();
  const halb = 0.5 / 1024;
  function packe(D, F, M) {
    const L = [];
    for (let i = 0; i < LAGEN; i++) L.push([]);
    for (const d of D) if (NAHZELLEN[d.z]) L[Math.min(LAGEN - 2, d.l || 0)].push(d);
    const N = L.reduce((s, a) => s + a.length, 0) + F.length,
      A = new Float32Array(N * ST),
      ab = []; // where each layer begins
    let o = 0;
    for (let l = 0; l < LAGEN - 1; l++) {
      ab.push(o / ST);
      for (const d of L[l]) {
        const Z = NAHZELLEN[d.z];
        n0.set(d.n[0], d.n[2], -d.n[1]).transformDirection(M);
        u0.set(d.u[0], d.u[2], -d.u[1]).transformDirection(M);
        u0.addScaledVector(n0, -u0.dot(n0));
        if (u0.lengthSq() < 1e-6)
          u0.set(n0.y, n0.z, n0.x).addScaledVector(n0, -(n0.y * n0.x + n0.z * n0.y + n0.x * n0.z));
        u0.normalize();
        v1.crossVectors(n0, u0); // the picture's up
        v0.set(d.p[0], d.p[2], -d.p[1])
          .applyMatrix4(M)
          .addScaledVector(n0, 0.0007 + l * 0.00045 + (d.hoch || 0));
        A[o] = v0.x;
        A[o + 1] = v0.y;
        A[o + 2] = v0.z;
        A[o + 3] = 10 * (d.s || 0);
        const hw = d.w / 2,
          hh = d.h / 2;
        A[o + 4] = u0.x * hw;
        A[o + 5] = u0.y * hw;
        A[o + 6] = u0.z * hw;
        A[o + 7] = d.a;
        A[o + 8] = v1.x * hh;
        A[o + 9] = v1.y * hh;
        A[o + 10] = v1.z * hh;
        A[o + 11] = d.r;
        let q = d.uv;
        if (q && d.kachel) {
          // a piece of a band: as long as it is, somewhere inside the cell
          const b = Math.min(1, q[2] - q[0]),
            a = (q[0] % 1) * (1 - b);
          q = [a, q[1], a + b, q[3]];
        }
        const du = Z[2] - Z[0],
          dv = Z[3] - Z[1];
        A[o + 12] = q ? Z[0] + du * q[0] : Z[0] + halb;
        A[o + 13] = q ? Z[1] + dv * q[1] : Z[1] + halb;
        A[o + 14] = q ? Z[0] + du * q[2] : Z[2] - halb;
        A[o + 15] = q ? Z[1] + dv * q[3] : Z[3] - halb;
        A[o + 16] = d.t ? d.t[0] : 1;
        A[o + 17] = d.t ? d.t[1] : 1;
        A[o + 18] = d.t ? d.t[2] : 1;
        A[o + 19] = d.me || 0;
        o += ST;
      }
    }
    ab.push(o / ST);
    for (const f of F) {
      v0.set(f[0], f[2], -f[1]).applyMatrix4(M);
      v1.set(f[3], f[5], -f[4]).applyMatrix4(M);
      A[o] = v0.x;
      A[o + 1] = v0.y;
      A[o + 2] = v0.z;
      A[o + 3] = 1;
      A[o + 4] = v1.x - v0.x;
      A[o + 5] = v1.y - v0.y;
      A[o + 6] = v1.z - v0.z;
      A[o + 7] = 0.85;
      A[o + 8] = f[6] / 1000;
      A[o + 9] = f[7] / 1000;
      A[o + 10] = f[8] / 1000;
      A[o + 11] = 5.5;
      A[o + 16] = 0.8;
      A[o + 17] = 0.82;
      A[o + 18] = 0.84;
      o += ST;
    }
    ab.push(o / ST);
    return { A, ab, n: N };
  }
  // ---------------- the sources: things that stand near the eye ----------------
  const Q = new Map(), // id → { id, x, y, r, sig, P: packed | null, job, an }
    EXTRA = new Map();
  let schmutz = true,
    letzt = new THREE.Vector3(1e9, 0, 0),
    t0 = 0;
  const monat = () => {
    const D = window.DN,
      C = window.CLOCK;
    if (!D || !C || !Number.isFinite(D.e0)) return 5;
    return new Date((D.e0 + Math.floor(C.t / 1440)) * 864e5).getUTCMonth();
  };
  function quelle(id, q) {
    if (q) EXTRA.set(id, q);
    else EXTRA.delete(id);
    schmutz = true;
  }
  // which things are near now: planned ones (GB3D.LIVE), and what other modules named
  function suche() {
    const x = cam.position.x,
      y = -cam.position.z,
      G = window.GB3D,
      da = new Set();
    let neu = false;
    const steht = new Set();
    const nimm = (id, cx, cy, r, sig, an, baue) => {
      const d = Math.hypot(cx - x, cy - y) - r;
      if (d > WEIT * bereich()) return;
      da.add(id);
      let q = Q.get(id);
      if (!q || q.sig !== sig) {
        q = { id, sig, x: cx, y: cy, r, P: null, job: baue, g: null, an, d };
        Q.set(id, q);
        neu = true;
      }
      q.d = d;
      if (q.an !== an) {
        q.an = an;
        neu = true;
      }
    };
    if (G && G.LIVE)
      for (const L of G.LIVE.values()) {
        const it = L.it,
          f = L.B.foot,
          p = L.group.position,
          sig =
            L.key +
            '|' +
            p.x.toFixed(3) +
            ',' +
            p.z.toFixed(3) +
            ',' +
            p.y.toFixed(2) +
            ',' +
            L.group.rotation.y.toFixed(4) +
            '|' +
            monat();
        steht.add('ding:' + it.id);
        nimm('ding:' + it.id, p.x, -p.z, Math.hypot(f.hx, f.hy + (f.ver || 0)) + 0.6, sig, L.group.visible, () =>
          dingBau(L)
        );
      }
    for (const [id, e] of EXTRA) nimm(id, e.x, e.y, e.r, e.sig || '', e.an ? e.an() : true, e.baue);
    for (const id of [...Q.keys()])
      if (!da.has(id)) {
        // (kept while it is not far, so that going to and fro works nothing out twice)
        const q = Q.get(id);
        if (Math.hypot(q.x - x, q.y - y) - q.r > WEIT * 3 || (id.startsWith('ding:') && !steht.has(id))) {
          Q.delete(id);
          neu = true;
        }
      }
    return neu;
  }
  function* dingBau(L) {
    const g = GBNAH.erzeuge(L.B, { az: L.it.az, key: String(L.it.id) + L.it.typ, monat: monat() });
    let r = g.next();
    while (!r.done) {
      yield;
      r = g.next();
    }
    L.group.updateMatrixWorld(true);
    return {
      D: r.value.D,
      F: r.value.F,
      M: L.group.matrixWorld.clone(),
      n: r.value.n,
      netze: r.value.netze,
    };
  }
  // a web's hub and the way it faces, in site metres (x east, y north, z up)
  function netzOrt(w, M) {
    v0.set(w.c[0], w.c[2], -w.c[1]).applyMatrix4(M);
    n0.set(w.n[0], w.n[2], -w.n[1]).transformDirection(M);
    return { c: [v0.x, -v0.z, v0.y], n: [n0.x, -n0.z, n0.y], R: w.R };
  }
  // work on what is not worked out yet, the nearest first; ms: the time it may take
  function arbeite(ms) {
    const a = performance.now();
    let fertig = false;
    while (performance.now() - a < ms) {
      let q = null;
      for (const e of Q.values()) if (e.job && (!q || e.g || (!q.g && e.d < q.d))) if (!q || e.g || !q.g) q = e;
      if (!q) break;
      try {
        if (!q.g) q.g = q.job();
        const b = performance.now(),
          r = q.g.next(),
          c = performance.now() - b;
        if (c > S.ms.schritt) S.ms.schritt = +c.toFixed(2);
        if (r.done) {
          q.job = q.g = null;
          q.P = r.value ? packe(r.value.D, r.value.F, r.value.M || new THREE.Matrix4()) : null;
          q.zahl = r.value && r.value.n;
          q.netze = r.value && r.value.netze ? r.value.netze.map(w => netzOrt(w, r.value.M)) : [];
          fertig = true;
        }
      } catch (e) {
        q.job = q.g = null;
        q.P = null;
        if (!S.err) console.warn('nah', e);
        S.err = String((e && e.stack) || e).slice(0, 300);
      }
    }
    S.ms.baue = +Math.max(S.ms.baue, performance.now() - a).toFixed(2);
    return fertig;
  }
  // the buffer: what lies round the eye, layer by layer over all things
  function fuelle() {
    const a = performance.now(),
      me = netz(),
      x = cam.position.x,
      y = cam.position.y,
      z = cam.position.z,
      k = bereich();
    let o = 0;
    const L = [...Q.values()].filter(q => q.P && q.an).sort((p, q) => p.d - q.d);
    for (let l = 0; l < LAGEN; l++)
      for (const q of L) {
        const A = q.P.A,
          e = q.P.ab[l + 1] * ST;
        for (let i = q.P.ab[l] * ST; i < e && o < MAXN * ST; i += ST) {
          const dx = A[i] - x,
            dy = A[i + 1] - y,
            dz = A[i + 2] - z,
            r = A[i + 11] * k + 0.75;
          if (dx * dx + dy * dy + dz * dz > r * r) continue;
          for (let j = 0; j < ST; j++) DATEN[o + j] = A[i + j];
          o += ST;
        }
      }
    const n = o / ST;
    PUFFER.clearUpdateRanges();
    PUFFER.addUpdateRange(0, o);
    PUFFER.needsUpdate = true;
    me.geometry.instanceCount = n;
    me.visible = n > 0 && S.an && S.bereit;
    if (n !== S.n || n) markDirty();
    S.n = n;
    S.dinge = L.length;
    S.fuellungen++;
    S.ms.fuelle = +Math.max(S.ms.fuelle, performance.now() - a).toFixed(2);
    letzt.copy(cam.position);
  }
  const bereich = () => (RENDER.tier === 'schnell' ? 0.55 : RENDER.tier === 'mittel' ? 0.92 : 1);
  // ---------------- the morning: dew, drops after a shower, the snail's trail (render/nah_rein.js) ----------------
  let PROBE = null;
  function wetterJetzt() {
    const C = window.CLOCK,
      W = window.WETTER && window.WETTER.S ? window.WETTER.S : null,
      c = W && W.cur ? W.cur : {},
      h = C && Number.isFinite(C.t) ? (C.t % 1440) / 60 : 12,
      w =
        PROBE ||
        NAHREIN.wetter({
          h,
          monat: monat(),
          decke: c.cover || 0,
          wind: c.wind || 0,
          regen: c.rain || 0,
          nass: W ? W.wet || 0 : 0,
        });
    let ch = false;
    for (const [i, n] of [
      [1, 'tau'],
      [2, 'nass'],
      [3, 'morgen'],
    ]) {
      const v = Math.round((w[n] || 0) * 50) / 50;
      if (v !== S[n]) {
        S[n] = v;
        U.nah.value.setComponent(i, v);
        ch = true;
      }
    }
    return ch;
  }
  // ---------------- per frame ----------------
  const aktiv = () => {
    const P = window.GAME && window.GAME.P;
    if (!P || !S.an || !S.bereit) return false;
    if (P.mode === 'walk') return true;
    return P.mode === 'orbit' && P.r < 9;
  };
  function takt() {
    if (!aktiv()) {
      if (MESH && MESH.visible) {
        MESH.visible = false;
        markDirty();
      }
      return;
    }
    const jetzt = performance.now(),
      weit = letzt.distanceToSquared(cam.position) > 0.36;
    U.nah.value.x = bereich();
    U.px.value = Math.tan((cam.fov * Math.PI) / 360) / Math.max(1, R.domElement.height);
    if (weit || jetzt - t0 > 400) {
      t0 = jetzt;
      if (suche()) schmutz = true;
      if (wetterJetzt()) markDirty();
    }
    if (arbeite(BUDGET)) schmutz = true;
    if (weit || schmutz || (MESH && !MESH.visible && S.n)) {
      schmutz = false;
      fuelle();
    }
  }
  // everything near worked out and drawn now (tests, pictures)
  function fertig() {
    if (!S.an) return S;
    if (!S.bereit) lade();
    suche();
    wetterJetzt();
    for (let i = 0; i < 2000 && [...Q.values()].some(q => q.job); i++) arbeite(50);
    U.nah.value.x = bereich();
    U.px.value = Math.tan((cam.fov * Math.PI) / 360) / Math.max(1, R.domElement.height);
    fuelle();
    return S;
  }
  function schalte(an) {
    S.an = !!an;
    schmutz = true;
    if (!S.an && MESH) MESH.visible = false;
    markDirty();
    return S.an;
  }
  // the two pictures: after everything else of the page
  let geladen = false;
  function lade() {
    if (geladen) return;
    geladen = true;
    const TL = new THREE.TextureLoader();
    const eins = (f, srgb, k) => {
      const t = TL.load(
        BASE + 'nah/' + f,
        () => {
          if (++n === 2) {
            S.bereit = true;
            schmutz = true;
            markDirty();
          }
        },
        undefined,
        () => (S.err = 'Bild fehlt: ' + f)
      );
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = ANISO;
      t.name = f;
      k.value = t;
    };
    let n = 0;
    eins('nah_col.webp', true, U.bild);
    eins('nah_nrm.webp', false, U.neig);
  }
  if (S.an && !OFFLINE)
    whenLoaded(() => {
      try {
        warmUp(netz()); // the one program, before it is needed
      } catch (e) {
        S.err = String(e);
      }
      lade();
    });
  KERN.tick(takt, 'render/nah');
  const stand = () => ({
    ...S,
    max: MAXN,
    bereich: bereich(),
    quellen: [...Q.values()].map(q => ({
      id: q.id,
      d: +q.d.toFixed(1),
      n: q.P ? q.P.n : -1,
      netze: q.netze || [],
      zahl: q.zahl || null,
      an: q.an,
    })),
  });
  const probe = w => {
    PROBE = w || null;
    wetterJetzt();
    markDirty();
  };
  return {
    S,
    quelle,
    schalte,
    fertig,
    stand,
    wetter: probe,
    neu: () => (schmutz = true),
    monat,
    get mesh() {
      return MESH;
    },
  };
})();
window.NAH = NAH;
