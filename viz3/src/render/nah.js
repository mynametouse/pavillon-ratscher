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
import { ANISO, markDirty, NAHAN, patchSV, whenLoaded } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { GBNAH } from '../gbau/gb_nah.js';
import { NAHBODEN } from './nah_boden.js';
import { NAHHEUTE } from './nah_heute.js';
import { NAHZELLEN } from './nah_zellen.js';
import { NAHREIN } from './nah_rein.js';
import { NAHTUER } from './nah_tuer.js';
import { RENDER, warmUp } from './render.js';
export const NAH = (() => {
  const S = {
      p: 0,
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
    MAXN = NAHBODEN.PLATZ.flach,
    ST = 20, // floats an instance
    BUDGET = 1.6, // ms a frame for working things out
    WEIT = 8.4, // m: beyond this nothing of the layer is seen
    LAGEN = 6;
  const U = {
    nah: { value: new THREE.Vector4(1, 0, 0, 0) },
    px: { value: 0.001 },
    pf: { value: 1 }, // how far the ground's plants and their dew are seen: the dearest part of the layer, so shorter on the laptop's tier
    bild: { value: null },
    neig: { value: null },
  };
  // ---------------- the material: a standard one whose vertices come from the instance and whose picture from the sheet ----------------
  let MATERIAL = null,
    MESH = null, // flat pictures, threads, drops
    PFL = null; // plants: the same material, but they write their depth (one stands before the other)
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
      sh.uniforms.uNahPf = U.pf;
      sh.uniforms.tNah = U.bild;
      sh.uniforms.tNahN = U.neig;
      sh.vertexShader =
        `attribute vec4 nA, nB, nC, nU, nT;
uniform vec4 uNah; uniform float uNahPx, uNahPf;
varying vec2 vNu; varying vec4 vNt, vNm; varying vec3 vNx, vNy;
` +
        sh.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `float nCode = floor( nA.w + 0.5 ), nSw = floor( nCode * 0.1 ), nArt = nCode - nSw * 10.0;
	float nDi = distance( cameraPosition, nA.xyz ), nRa = nC.w * ( nArt > 1.5 ? uNahPf : uNah.x ), nV = nB.w * ( 1.0 - smoothstep( nRa * 0.6, nRa, nDi ) );
	if ( nSw > 1.5 ) nV *= nSw < 2.5 ? uNah.y : ( nSw < 3.5 ? uNah.z : uNah.w );
	vec3 objectNormal, nPo, nTx = nB.xyz, nTy = nC.xyz;
	if ( nArt < 0.5 ) {
		objectNormal = normalize( cross( nTx, nTy ) ); nPo = nA.xyz + nTx * position.x + nTy * position.y;
		vNu = mix( nU.xy, nU.zw, position.xy * 0.5 + 0.5 ); vNm = vec4( -1.0, nT.w, 0.0, 0.0 );
	} else if ( nArt > 2.5 ) { // a single drop, turned to the eye
		float nTr = nC.x * smoothstep( 0.0, 0.3, nSw < 2.5 ? uNah.y : uNah.z ), nHb = max( nTr, nDi * uNahPx );
		nTx = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ); nTy = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
		objectNormal = normalize( cameraPosition - nA.xyz ); nPo = nA.xyz + ( nTx * position.x + nTy * position.y ) * nHb;
		vNu = position.xy * vec2( 0.5, 1.0 ) + vec2( 0.5, 0.0 ); vNm = vec4( 1.0, min( 1.0, 1.9 * nTr / nHb ), 0.0, 0.5 );
	} else if ( nArt > 1.5 ) { // a plant's card: it stands on its foot, grows out of the ground as one comes near, lit like the sward
		float nGr = 1.0 - smoothstep( nRa * 0.55, nRa, nDi ); vec3 nFl = normalize( cross( nTx, nTy ) );
		objectNormal = normalize( vec3( 0.0, 0.85, 0.0 ) + nFl * ( nFl.y < 0.0 ? -0.4 : 0.4 ) );
		nPo = nA.xyz - nTy + ( nTx * position.x + nTy * ( position.y + 1.0 ) ) * nGr;
		vNu = mix( nU.xy, nU.zw, position.xy * 0.5 + 0.5 ); vNm = vec4( -1.0, 0.0, 1.0, 0.0 ); nV = nGr > 0.02 ? 1.0 : 0.0;
	} else { // a thread: from nA along nB, as wide as its silk or its drops, never thinner than a pixel
		nPo = nA.xyz + nB.xyz * ( position.x * 0.5 + 0.5 );
		vec3 nZu = cameraPosition - nPo; float nD2 = length( nZu ); nZu /= nD2;
		nTx = normalize( nB.xyz ); nTy = normalize( cross( nTx, nZu ) );
		float nTr = nC.y * smoothstep( 0.0, 0.35, uNah.y ) * ( 0.55 + 0.45 * uNah.y ) * step( nD2, 3.4 ), nHb = max( max( nC.x, nTr ), nD2 * uNahPx * 1.25 );
		nPo += nTy * nHb * position.y; objectNormal = nZu;
		vNu = vec2( position.x * 0.5 + 0.5, position.y ); vNm = vec4( length( nB.xyz ) / nC.z, nTr / nHb, nC.x / nHb, nHb / nC.z );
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
		if ( vNm.z > 0.5 ) { // thin blades lose their cover in the smaller pictures: the threshold goes down with them
			vec2 nPi = fwidth( vNu ) * 1024.0; if ( nTe.a * ( 1.0 + 0.55 * max( 0.0, log2( max( nPi.x, nPi.y ) ) ) ) < 0.45 ) discard;
			diffuseColor.a = 1.0;
		}
	} else {
		float nLa = vNu.x * vNm.x, nHa = fract( sin( floor( nLa ) * 12.9898 + vNm.x * 78.233 ) * 43758.5453 );
		diffuseColor = vec4( vNt.rgb, vNt.a * min( 1.0, vNm.z * 1.6 ) * ( 1.0 - 0.6 * smoothstep( 0.4, 1.0, abs( vNu.y ) ) ) );
		if ( vNm.y > 0.02 ) {
			nKu = vec2( ( fract( nLa ) - 0.5 ) / vNm.w, vNu.y ) / ( vNm.y * ( 0.5 + 0.5 * nHa ) );
			float nRr = dot( nKu, nKu );
			if ( nRr < 1.0 ) { nPe = 1.0; float nHe = vNx.y * nKu.x + vNy.y * nKu.y; diffuseColor = vec4( vec3( mix( 0.1, 0.95, smoothstep( 0.35, -0.75, nHe ) ) ), vNt.a * ( 0.62 + 0.3 * nRr ) ); }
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
            `if ( vNm.z > 0.5 && vNm.x < 0.0 ) { vec2 nXy = nNr.xy * 2.0 - 1.0; normal = normalize( normalize( vNormal ) + ( vNx * nXy.x + vNy * nXy.y ) * 0.55 ); }
	else if ( vNm.x < 0.0 ) { vec2 nXy = nNr.xy * 2.0 - 1.0; normal = normalize( vNx * nXy.x + vNy * nXy.y + normal * sqrt( max( 0.04, 1.0 - dot( nXy, nXy ) ) ) ); }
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
  function eins(max, m, name, ro) {
    const g = new THREE.InstancedBufferGeometry(),
      D = new Float32Array(max * ST),
      B = new THREE.InstancedInterleavedBuffer(D, ST, 1);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    B.setUsage(THREE.DynamicDrawUsage);
    ['nA', 'nB', 'nC', 'nU', 'nT'].forEach((n, i) =>
      g.setAttribute(n, new THREE.InterleavedBufferAttribute(B, 4, i * 4))
    );
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const me = new THREE.Mesh(g, m);
    me.name = name;
    me.frustumCulled = false;
    me.castShadow = false;
    me.receiveShadow = true;
    me.matrixAutoUpdate = false;
    me.renderOrder = ro; // on the walls, before what is see-through (panes, wire)
    me.raycast = () => {};
    me.userData.noMerge = true;
    me.visible = false;
    scene.add(me);
    return { me, g, D, B, max, n: 0 };
  }
  function netz() {
    if (MESH) return MESH;
    const m = material(),
      mp = m.clone();
    // (a clone keeps neither the patch nor its key: both are functions of this module – the same program)
    mp.onBeforeCompile = m.onBeforeCompile;
    mp.customProgramCacheKey = m.customProgramCacheKey;
    mp.name = 'nah:pflanzen';
    mp.depthWrite = true;
    mp.polygonOffset = false;
    mp.forceSinglePass = true;
    PFL = eins(NAHBODEN.PLATZ.pflanzen, mp, 'nah:pflanzen', 0.4);
    MESH = eins(MAXN, m, 'nah', 0.5);
    return MESH;
  }
  // ---------------- one list of details → instances in the world, sorted by layer ----------------
  const v0 = new THREE.Vector3(),
    v1 = new THREE.Vector3(),
    n0 = new THREE.Vector3(),
    u0 = new THREE.Vector3();
  const halb = 0.5 / 1024,
    EINS = new THREE.Matrix4();
  function packe(D, F, M, einzeln = false) {
    const L = [],
      T = [];
    for (let i = 0; i < LAGEN; i++) L.push([]);
    for (const d of D)
      if (d.perle) T.push(d);
      else if (NAHZELLEN[d.z]) L[einzeln ? 0 : Math.min(LAGEN - 2, d.l || 0)].push(d);
    const N = L.reduce((s, a) => s + a.length, 0) + F.length + T.length,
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
        A[o + 3] = 10 * (d.s || 0) + (d.art || 0);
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
    ab.push(o / ST); // the drops after the webs: when there are too many, it is they that are left out
    for (const d of T) {
      v0.set(d.p[0], d.p[2], -d.p[1]).applyMatrix4(M);
      A[o] = v0.x;
      A[o + 1] = v0.y;
      A[o + 2] = v0.z;
      A[o + 3] = 10 * (d.s || 2) + 3;
      A[o + 4] = 1;
      A[o + 7] = 0.95;
      A[o + 8] = d.g / 1000;
      A[o + 11] = d.r;
      A[o + 16] = A[o + 17] = A[o + 18] = 0.85;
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
      if (d > WEIT * bereich()) {
        // (v26-stimmig: another garden, another thing of the same number, far from here: what was worked out for the one that stood here goes with it –
        // the end grain of its boards and the rim of its window were left hanging in the air)
        const alt = Q.get(id);
        if (alt && alt.sig !== sig) {
          metallWeg(alt);
          Q.delete(id);
          neu = true;
        }
        return;
      }
      da.add(id);
      let q = Q.get(id);
      if (!q || q.sig !== sig) {
        metallWeg(q);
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
        // (V48: a workshop opened for whoever looks in – without its roof, its boards, a post before the eye – shows nothing of what sits on them either: the
        // fibres along the edges of posts that were not there stood before the drum sander as thin lines)
        const ganz =
          L.group.visible && (it.typ !== 'werkschuppen' || L.group.children.every(m => !m.isMesh || m.visible));
        nimm('ding:' + it.id, p.x, -p.z, Math.hypot(f.hx, f.hy + (f.ver || 0)) + 0.6, sig, ganz, () => dingBau(L));
      }
    // the ground one stands on: cells round the eye, from no more than a man's height and a half
    if (RENDER.tier !== 'schnell' && cam.position.y - (KERN.ground(x, y) || 0) < 3) {
      const C = NAHBODEN.CELL,
        R = 3.6,
        o = boden();
      for (let i = Math.floor((x - R) / C); i <= Math.floor((x + R) / C); i++)
        for (let j = Math.floor((y - R) / C); j <= Math.floor((y + R) / C); j++) {
          const cx = (i + 0.5) * C,
            cy = (j + 0.5) * C;
          if (Math.hypot(cx - x, cy - y) < R + C * 0.7)
            nimm('b:' + i + ':' + j, cx, cy, C * 0.7, o.sig, true, () => zelleBau(i, j, o));
        }
    }
    // the buildings of today
    for (const h of NAHHEUTE.haeuser())
      nimm('haus:' + h.key, h.x, h.y, h.r + 0.4, h.sig + '|' + monat(), h.an, () => NAHHEUTE.baue(h, monat()));
    for (const [id, e] of EXTRA) nimm(id, e.x, e.y, e.r, e.sig || '', e.an ? e.an() : true, e.baue);
    for (const id of [...Q.keys()])
      if (!da.has(id)) {
        // (kept while it is not far, so that going to and fro works nothing out twice)
        const q = Q.get(id);
        if (Math.hypot(q.x - x, q.y - y) - q.r > WEIT * 3 || (id.startsWith('ding:') && !steht.has(id))) {
          metallWeg(q);
          Q.delete(id);
          neu = true;
        }
      }
    return neu;
  }
  // what grows and stands there: the vegetation's map (it knows buildings, ways, worn places), the trees of today and of the plan
  let BODEN = null;
  function boden() {
    const K = window.BWKARTE,
      T = window.GPLAN && window.GPLAN.site ? window.GPLAN.site().trees : [],
      E = window.BODENECHT, // natur-boden: the trodden ways
      sig = monat() + '|' + (K && K.site ? K.site.n : 0) + '|' + T.length + '|' + (E ? E.jetzt().n : 0);
    if (BODEN && BODEN.sig === sig) return BODEN;
    return (BODEN = {
      sig,
      monat: monat(),
      klasse: K ? K.codeAt : null,
      tritt: (x, y) => {
        const b = E && E.an(x, y),
          G = window.GRASS; // natur-pfade: … and the ones worn by one's own walking
        return G && G.zertreten && G.zertreten(x, y) ? 1 : b ? b[1] : 0;
      },
      hoehe: (x, y) => KERN.ground(x, y) || 0,
      baeume: T.map(t =>
        Array.isArray(t)
          ? { x: t[0], y: t[1], r: t[2] || 3, art: t[4] || '' }
          : { x: t.x, y: t.y, r: t.r || 3, art: t.kind || '' }
      ),
    });
  }
  function* zelleBau(i, j, o) {
    const Z = NAHBODEN.zelle(i, j, o);
    yield;
    // v25-drinnen: no pebbles, twigs and leaves on the floor of a room
    const C = NAHBODEN.CELL,
      drin = window.RAUMLICHT && window.RAUMLICHT.boden((i + 0.5) * C, (j + 0.5) * C, C * 0.75),
      frei = d => !drin || !drin(d.p[0], d.p[1]);
    return { D: Z.D.filter(frei), F: [], P: Z.P.filter(frei) };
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
      W: r.value.W,
      T: L.doors.map(k => window.DOORS[k]).filter(Boolean),
      n: r.value.n,
      netze: r.value.netze,
    };
  }
  // plates and hangers of a thing: one small mesh in the garden's own galvanised steel, there while one is near (no shadow, no new program)
  function metall(W, M) {
    const n = W.length,
      P = new Float32Array(n * 72),
      N = new Float32Array(n * 72),
      T = new Float32Array(n * 48),
      I = new Uint16Array(n * 36);
    let v = 0,
      k = 0;
    for (const w of W)
      for (let a = 0; a < 3; a++)
        for (const s of [-1, 1]) {
          const b = (a + 1) % 3,
            c = (a + 2) % 3,
            v00 = v;
          for (const [p, q] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ]) {
            for (let i = 0; i < 3; i++) {
              const j = i === 0 ? 0 : i === 1 ? 2 : 1, // site axes → three's
                z = i === 2 ? -1 : 1;
              P[v * 3 + i] = z * (w.c[j] + w.e[a][j] * w.h[a] * s + w.e[b][j] * w.h[b] * p + w.e[c][j] * w.h[c] * q);
              N[v * 3 + i] = z * w.e[a][j] * s;
            }
            T[v * 2] = p * w.h[b];
            T[v * 2 + 1] = q * w.h[c];
            v++;
          }
          // (the corners' order as seen from outside, whatever way the three axes turn)
          const e = w.e,
            det =
              e[a][0] * (e[b][1] * e[c][2] - e[b][2] * e[c][1]) -
              e[a][1] * (e[b][0] * e[c][2] - e[b][2] * e[c][0]) +
              e[a][2] * (e[b][0] * e[c][1] - e[b][1] * e[c][0]),
            vorn = det * s > 0;
          I.set(
            vorn ? [v00, v00 + 1, v00 + 2, v00, v00 + 2, v00 + 3] : [v00, v00 + 2, v00 + 1, v00, v00 + 3, v00 + 2],
            k
          );
          k += 6;
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    const me = new THREE.Mesh(g, MAT.galv);
    me.name = 'nah:beschlag';
    me.matrixAutoUpdate = false;
    me.matrix.copy(M);
    me.matrixWorldNeedsUpdate = true;
    me.castShadow = false;
    me.receiveShadow = true;
    me.raycast = () => {};
    me.userData.noMerge = true;
    me.visible = false;
    scene.add(me);
    return me;
  }
  // (a list: the plates of a thing and what holds its doors, each on its leaf)
  function metallWeg(q) {
    if (!q || !q.B) return;
    for (const b of q.B) {
      if (b.parent) b.parent.remove(b);
      b.geometry.dispose();
    }
    q.B = null;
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
          q.P = r.value ? packe(r.value.D, r.value.F || [], r.value.M || EINS) : null;
          metallWeg(q);
          q.B = r.value && r.value.W && r.value.W.length ? [metall(r.value.W, r.value.M || EINS)] : [];
          for (const t of (r.value && r.value.T) || []) {
            const b = NAHTUER.beschlag(t);
            if (b) q.B.push(b);
          }
          q.G = r.value && r.value.P ? packe(r.value.P, [], r.value.M || EINS, true) : null;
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
  // ---------------- the ants' road: each one goes its way, there and back; only while one stands close to it ----------------
  const AM = { road: null, key: '', i0: 0, n: 0, t: 0, letzt: 0 };
  function ameisen(x, y) {
    const B = NAHBODEN.BLOCK,
      o = boden();
    let best = null,
      bd = 2.6;
    for (let i = Math.floor(x / B) - 1; i <= Math.floor(x / B) + 1; i++)
      for (let j = Math.floor(y / B) - 1; j <= Math.floor(y / B) + 1; j++) {
        const k = i + ':' + j + ':' + o.sig;
        if (!AM.karte) AM.karte = new Map();
        if (!AM.karte.has(k)) AM.karte.set(k, NAHBODEN.strasse(i, j, o));
        const R = AM.karte.get(k);
        if (!R) continue;
        for (const p of R.p) {
          const d = Math.hypot(p[0] - x, p[1] - y);
          if (d < bd) {
            bd = d;
            best = R;
          }
        }
      }
    AM.road = best;
  }
  // where ant k is at the time t (s): along the line, every other one the way back, each with its own pace and side
  function ameise(R, k, t, A, o) {
    const n = R.p.length - 1,
      h = Math.sin(k * 12.9898) * 43758.5453,
      z = h - Math.floor(h),
      v = 0.018 + 0.014 * z,
      hin = k % 2 ? 1 : -1;
    let s = ((((k + z) / R.n + (hin * v * t) / R.L) % 1) + 1) % 1;
    s *= n;
    const i = Math.min(n - 1, Math.floor(s)),
      f = s - i,
      a = R.p[i],
      b = R.p[i + 1],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1,
      w = 0.011 * Math.sin(t * (2 + 2 * z) + k) + hin * 0.007 + 0.012 * (z - 0.5),
      x = a[0] + dx * f - (dy / l) * w,
      y = a[1] + dy * f + (dx / l) * w,
      a0 = Math.atan2(dy, dx) + (hin < 0 ? Math.PI : 0) + 0.45 * Math.sin(t * (3 + z) + k * 1.7),
      g = 0.0042,
      Z = NAHZELLEN.ameise;
    A[o] = x;
    A[o + 1] = (KERN.ground(x, y) || 0) + 0.007;
    A[o + 2] = -y;
    A[o + 3] = 0;
    A[o + 4] = Math.cos(a0) * g;
    A[o + 5] = 0;
    A[o + 6] = -Math.sin(a0) * g;
    A[o + 7] = 1;
    A[o + 8] = -Math.sin(a0) * g;
    A[o + 9] = 0;
    A[o + 10] = -Math.cos(a0) * g;
    A[o + 11] = 2.6;
    A[o + 12] = Z[0];
    A[o + 13] = Z[1];
    A[o + 14] = Z[2];
    A[o + 15] = Z[3];
    A[o + 16] = A[o + 17] = A[o + 18] = 1;
    A[o + 19] = 0;
  }
  // they walk while the picture is drawn anyway, and ask for ten pictures a second of their own
  function ameisenTakt(jetzt) {
    const R = AM.road;
    if (!R || !MESH || !MESH.me.visible || !AM.n || jetzt - AM.letzt < 95) return;
    AM.letzt = jetzt;
    const t = jetzt / 1000;
    for (let k = 0; k < AM.n; k++) ameise(R, k, t, MESH.D, (AM.i0 + k) * ST);
    if (MESH.B.updateRanges.length < 4) MESH.B.addUpdateRange(AM.i0 * ST, AM.n * ST);
    MESH.B.needsUpdate = true;
    markDirty(false, true);
  }
  // the buffers: what lies round the eye, layer by layer over all things
  function fuelle() {
    const a = performance.now(),
      M = netz(),
      x = cam.position.x,
      y = cam.position.y,
      z = cam.position.z,
      k = bereich(),
      kp = pflanzenweit();
    // what a switch keeps dark now (no dew at noon) is not even copied
    const aus = [0, 0, S.tau, S.nass, S.morgen].map((v, i) => i > 1 && v <= 0);
    const lege = (T, A, i, e, o) => {
      const D = T.D,
        voll = T.max * ST;
      for (; i < e && o < voll; i += ST) {
        const c = A[i + 3];
        if (c >= 20 && aus[Math.floor(c / 10)]) continue;
        const dx = A[i] - x,
          dy = A[i + 1] - y,
          dz = A[i + 2] - z,
          r = A[i + 11] * (c % 10 > 1 ? kp : k) + 0.75;
        if (dx * dx + dy * dy + dz * dz > r * r) continue;
        for (let j = 0; j < ST; j++) D[o + j] = A[i + j];
        o += ST;
      }
      return o;
    };
    const L = [...Q.values()].filter(q => q.P && q.an).sort((p, q) => p.d - q.d);
    let o = 0,
      g = 0;
    for (let l = 0; l <= LAGEN; l++) for (const q of L) o = lege(M, q.P.A, q.P.ab[l] * ST, q.P.ab[l + 1] * ST, o);
    for (const q of L) if (q.G) g = lege(PFL, q.G.A, 0, q.G.n * ST, g);
    // the ants last: they move
    if (RENDER.tier !== 'schnell' && y - (KERN.ground(x, -z) || 0) < 2.4) ameisen(x, -z);
    else AM.road = null;
    AM.i0 = o / ST;
    AM.n = AM.road ? Math.min(AM.road.n, MAXN - AM.i0) : 0;
    for (let i = 0; i < AM.n; i++, o += ST) ameise(AM.road, i, performance.now() / 1000, M.D, o);
    zeige(M, o);
    zeige(PFL, g);
    for (const q of Q.values()) for (const b of q.B || []) b.visible = q.an && q.d < WEIT;
    if (o || g || S.n || S.p) markDirty();
    S.n = o / ST;
    S.p = g / ST;
    S.dinge = L.length;
    S.fuellungen++;
    S.ms.fuelle = +Math.max(S.ms.fuelle, performance.now() - a).toFixed(2);
    letzt.copy(cam.position);
  }
  function zeige(T, o) {
    T.B.clearUpdateRanges();
    if (o) {
      T.B.addUpdateRange(0, o);
      T.B.needsUpdate = true;
    }
    T.n = T.g.instanceCount = o / ST;
    T.me.visible = o > 0 && S.an && S.bereit;
  }
  const verberge = () => {
    if (!MESH || !(MESH.me.visible || PFL.me.visible)) return;
    MESH.me.visible = PFL.me.visible = false;
    for (const q of Q.values()) for (const b of q.B || []) b.visible = false;
    markDirty();
  };
  const bereich = () => (RENDER.tier === 'schnell' ? 0.55 : RENDER.tier === 'mittel' ? 0.92 : 1),
    pflanzenweit = () => (RENDER.tier === 'hoch' ? 1 : 0.74);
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
        }),
      ST = window.STIMMUNG;
    // v26: one dew – in the garden mode webs and leaves near the eye wear what lies on the meadow (render/stimmung.js: by the height of the sun, the cold of the night)
    if (!PROBE && ST && ST.aktiv()) w.tau = ST.S.tau;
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
  // the finer grain of wood and stone (core/assets.js): with the layer, not on the fast tier
  const korn = () => (NAHAN.value = S.an && RENDER.tier !== 'schnell' ? 1 : 0);
  function takt() {
    korn();
    if (!aktiv()) {
      verberge();
      return;
    }
    const jetzt = performance.now(),
      weit = letzt.distanceToSquared(cam.position) > 0.36;
    U.nah.value.x = bereich();
    U.pf.value = pflanzenweit();
    U.px.value = Math.tan((cam.fov * Math.PI) / 360) / Math.max(1, R.domElement.height);
    if (weit || jetzt - t0 > 400) {
      t0 = jetzt;
      if (suche()) schmutz = true;
      if (wetterJetzt()) markDirty();
    }
    if (arbeite(BUDGET)) schmutz = true;
    if (weit || schmutz || (MESH && !MESH.me.visible && S.n)) {
      schmutz = false;
      fuelle();
    } else if (AM.n) ameisenTakt(jetzt);
  }
  // everything near worked out and drawn now (tests, pictures)
  function fertig() {
    if (!S.an) return S;
    if (!S.bereit) lade();
    suche();
    wetterJetzt();
    for (let i = 0; i < 2000 && [...Q.values()].some(q => q.job); i++) arbeite(50);
    U.nah.value.x = bereich();
    U.pf.value = pflanzenweit();
    U.px.value = Math.tan((cam.fov * Math.PI) / 360) / Math.max(1, R.domElement.height);
    fuelle();
    return S;
  }
  function schalte(an) {
    S.an = !!an;
    schmutz = true;
    korn();
    if (!S.an) verberge();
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
        warmUp(netz().me); // the one program, before it is needed
        NAHTUER.warm();
      } catch (e) {
        S.err = String(e);
      }
      lade();
    });
  KERN.tick(takt, 'render/nah');
  const stand = () => ({
    ...S,
    max: MAXN,
    ameisen: AM.n,
    strasse: AM.road ? AM.road.p[7] : null,
    bereich: bereich(),
    quellen: [...Q.values()].map(q => ({
      id: q.id,
      x: q.x, // (v26-stimmig)
      y: q.y,
      d: +q.d.toFixed(1),
      n: q.P ? q.P.n : -1,
      netze: q.netze || [],
      zahl: q.zahl || null,
      an: q.an,
    })),
  });
  // the ants' road nearest to a place (tests, pictures): the middle of it, or null
  function strasse(x, y) {
    const B = NAHBODEN.BLOCK,
      o = boden();
    let best = null,
      bd = 1e9;
    for (let i = Math.floor(x / B) - 4; i <= Math.floor(x / B) + 4; i++)
      for (let j = Math.floor(y / B) - 4; j <= Math.floor(y / B) + 4; j++) {
        const R = NAHBODEN.strasse(i, j, o),
          d = R ? Math.hypot(R.p[7][0] - x, R.p[7][1] - y) : 1e9;
        if (d < bd) {
          bd = d;
          best = R;
        }
      }
    return best && best.p[7];
  }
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
    strasse,
    neu: () => (schmutz = true),
    monat,
    get mesh() {
      return MESH && MESH.me;
    },
  };
})();
window.NAH = NAH;
