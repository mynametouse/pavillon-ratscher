// ===================== natur-insekten: where the flowers of lawn and meadow really stand (INSWIESE) =====================
// The daisies, the clover and the wildflowers are placed by the graphics card alone (bewuchs/bw_blume.js: each slot of a square metre asks the area
// map, the calendar and its own chance what stands there, if anything) – the processor never learns where. So a bumblebee sat on bare grass beside the
// clover. Here the card is asked: the very same vertex program (taken from the flowers' own material, so whatever changes there holds here too) runs once
// for every slot of the squares round one, but instead of a plant it draws the plant's place, height, direction and picture as two pixels of a tiny
// picture of numbers, and that is read back without waiting for it (a fence, a few frames later). One small program, one draw of 6300 dots every few
// metres one walks – and only while somebody is about who wants flowers. On each plant the heads are found in its picture by the flower's colour
// (tiere/insekten_orte.js blueten): the upper edge of a head is where an insect stands.
//   INSWIESE.frag(x, y, dann)   ask for the flowers round (x, y); dann(list) when they are there: [{ x, y, z, n, r, art, oben, wiese,
//                               fx, fy, fz, fh (the plant's middle and height) }], or null
//   INSWIESE.halme()            the tips of the tall plants there (over 35 cm), as asked last: [{ x, y, z, n, wt }]
//   INSWIESE.deckung(map, dann) what of a picture is to be seen: { n, A }, null until the card has answered, undefined where it cannot
//   INSWIESE.geht()             false where the card cannot tell (no float targets, no flowers drawn): then insekten.js goes by the table
//   INSWIESE.stand()            { geht, gefragt, pflanzen, orte, ms, err }
import * as THREE from 'three';
import { R } from '../core/head.js';
import { leseSpaeter } from '../core/bild_lesen.js';
import { LADESHADER } from '../boot/laden_shader.js'; // altlasten
import { BWBLUME } from '../bewuchs/bw_blume.js';
import { BWHALM } from '../bewuchs/bw_halm.js';
import { INSORTE } from './insekten_orte.js';
import { INSREIN } from './insekten_rein.js';
export const INSWIESE = (() => {
  const S = { geht: true, gefragt: 0, pflanzen: 0, orte: 0, ms: 0, err: '', laeuft: false, L: null, H: [] },
    KANTE = 15, // squares of a metre each way
    NT = KANTE * KANTE;
  let A = null; // the pass: { rt, mesh, scene, cam, buf, F, iT, iU, von }
  const strich = (s, a, b) => {
    const i = s.indexOf(a);
    if (i < 0) throw new Error('Vorlage geändert: ' + a.slice(0, 40));
    return s.slice(0, i) + b + s.slice(i + a.length);
  };
  function bau(M) {
    // the flowers' own program: what stands before its main(), with its attributes and varyings as plain variables where we set them ourselves
    const sh = { uniforms: {}, vertexShader: '/*ENDE*/', fragmentShader: '' };
    M.mesh.material.onBeforeCompile(sh, R);
    delete sh.uniforms.map;
    let vs = sh.vertexShader.slice(
      sh.vertexShader.indexOf('uniform highp sampler2D tBwK'),
      sh.vertexShader.indexOf('/*ENDE*/')
    );
    vs = strich(vs, 'attribute vec3 aQ;', 'vec3 aQ;');
    vs = strich(
      vs,
      'varying vec2 vFlUv; varying vec3 vFlL; varying vec4 vFlTint;',
      'vec2 vFlUv; vec3 vFlL; vec4 vFlTint; attribute vec3 aE; varying vec4 vO;'
    );
    // (which picture it takes: said by the program itself – once it was worked out from the place on the sheet, and the sheet was laid out anew)
    // (and how tall it is)
    vs = strich(vs, 'vFlUv = flBlatt( cell,', 'flZelle = cell;\n  flHoch = hf;\n  vFlUv = flBlatt( cell,');
    vs = 'float flZelle = - 1.0, flHoch = 0.0;\n' + vs;
    vs += `
void main() {
  vec3 A, B;
  vO = vec4( 0.0 );
  aQ = vec3( 0.0, 0.0, aE.x );
  flPlant( A );
  vec2 uv = vFlUv;
  if ( uv.y > 0.0 || uv.x > 0.0 ) {
    if ( aE.y < 0.5 ) {
      // where it stands, how tall its card is
      aQ = vec3( 0.0, 1.0, aE.x );
      flPlant( B );
      vO = vec4( A.x, - A.z, A.y, B.y - A.y );
    } else {
      // which way the card looks, which picture it has, how tall the plant is
      aQ = vec3( 1.0, 0.0, aE.x );
      flPlant( B );
      vO = vec4( B.x - A.x, A.z - B.z, flZelle, flHoch );
    }
  }
  vec2 p = ( vec2( float( gl_InstanceID ), aE.z ) + 0.5 ) / vec2( ${NT}.0, ${M.F * 2}.0 );
  gl_Position = vec4( p * 2.0 - 1.0, 0.0, 1.0 );
  gl_PointSize = 1.0;
}`;
    const F = M.F,
      q = M.mesh.geometry.attributes,
      g = new THREE.InstancedBufferGeometry(),
      aF = new Float32Array(F * 2 * 4),
      aE = new Float32Array(F * 2 * 3);
    for (let f = 0; f < F; f++)
      for (let k = 0; k < 2; k++) {
        const o = f * 2 + k;
        for (let c = 0; c < 4; c++) aF[o * 4 + c] = q.aF.array[f * 8 * 4 + c];
        aE.set([q.aQ.array[f * 8 * 3 + 2], k, o], o * 3);
      }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(F * 2 * 3), 3));
    g.setAttribute('aF', new THREE.BufferAttribute(aF, 4));
    g.setAttribute('aE', new THREE.BufferAttribute(aE, 3));
    const iT = new THREE.InstancedBufferAttribute(new Float32Array(NT * 4), 4).setUsage(THREE.DynamicDrawUsage),
      iU = new THREE.InstancedBufferAttribute(new Float32Array(NT * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iT', iT);
    g.setAttribute('iU', iU);
    g.instanceCount = NT;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.ShaderMaterial({
      uniforms: sh.uniforms,
      vertexShader: vs,
      fragmentShader: 'varying vec4 vO; void main() { gl_FragColor = vO; }',
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    m.name = 'insekten-wiese';
    const P = new THREE.Points(g, m),
      scene = new THREE.Scene();
    P.frustumCulled = false;
    scene.add(P);
    A = {
      rt: new THREE.WebGLRenderTarget(NT, F * 2, {
        type: THREE.FloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: false,
        generateMipmaps: false,
      }),
      scene,
      cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      buf: new Float32Array(NT * F * 2 * 4),
      F,
      iT,
      iU,
      mat: m,
      von: M.mesh,
    };
  }
  // a pass's program (its target is set): made beside the page where the browser can. Marked as made at a time of its own, as render/render.js warmUp does: a
  // test that counts the programs of its topic leaves it out
  function mache(Q) {
    const vorher = new Set(R.info.programs);
    R.compile(Q.scene, Q.cam);
    for (const p of R.info.programs) if (!vorher.has(p)) p.pavAnkunft = true;
    Q.warm = performance.now();
  }
  // (after three seconds whatever the browser says; it was the sixth time it was asked, a tenth of a second – then the page waited for the rest)
  function fertig(Q) {
    const p = R.properties.get(Q.mat).currentProgram;
    return !p || !p.isReady || p.isReady() || performance.now() - Q.warm > 3000;
  }
  // altlasten: both programs made with the page's others. Before, the first bumblebee over the lawn and the first dragonfly at the brook asked for them, in the
  // middle of a walk or a drive
  LADESHADER.dazu(() => {
    const rt0 = R.getRenderTarget(),
      M = (BWBLUME.meshes || []).find(m => m.R.near);
    try {
      if (S.geht && M && !A) {
        bau(M);
        R.setRenderTarget(A.rt);
        mache(A);
      }
      if (!D) {
        deckBau();
        R.setRenderTarget(D.rt);
        mache(D);
      }
    } finally {
      R.setRenderTarget(rt0);
    }
  });
  function frag(x, y, dann) {
    if (!S.geht || S.laeuft) return false;
    const M = (BWBLUME.meshes || []).find(m => m.R.near);
    if (!M || !M.mesh.visible || !BWBLUME.arten) return false;
    const t0 = performance.now();
    try {
      // (the flowers were made anew for another tier: a pass of its own again)
      if (A && A.von !== M.mesh) {
        A.rt.dispose();
        A = null;
      }
      if (!A) bau(M);
      const i0 = Math.floor(x) - (KANTE >> 1),
        j0 = Math.floor(y) - (KANTE >> 1),
        T = A.iT.array,
        U = A.iU.array;
      for (let k = 0; k < NT; k++) {
        const i = i0 + (k % KANTE),
          j = j0 + Math.floor(k / KANTE),
          o = k * 4;
        T[o] = i;
        T[o + 1] = j;
        T[o + 2] = BWHALM.zAt(i, j, 1);
        T[o + 3] = BWHALM.zAt(i + 1, j, 1);
        U[o] = BWHALM.zAt(i, j + 1, 1);
        U[o + 1] = BWHALM.zAt(i + 1, j + 1, 1);
        U[o + 2] = 1;
        U[o + 3] = 0;
      }
      A.iT.needsUpdate = A.iU.needsUpdate = true;
      // (far above: right before the eye no tall plant is drawn, but whoever walks on is soon somewhere else – who may sit where is asked then, INSREIN.vorLinse)
      A.cam.position.set(x, 500, -y);
      A.cam.updateMatrixWorld(true);
      const rt0 = R.getRenderTarget(),
        ac = R.autoClear;
      R.setRenderTarget(A.rt);
      if (!A.bereit) {
        // the program first, in the background where the browser can; asked again a moment later
        if (!A.warm) mache(A);
        if (!fertig(A)) {
          R.setRenderTarget(rt0);
          return false;
        }
        A.bereit = true;
      }
      R.autoClear = true;
      R.render(A.scene, A.cam);
      R.setRenderTarget(rt0);
      R.autoClear = ac;
      S.laeuft = true;
      S.gefragt++;
      const Q = A;
      leseSpaeter(Q.rt, 0, 0, NT, Q.F * 2, Q.buf).then(
        () => {
          S.laeuft = false;
          if (Q !== A) return;
          const t1 = performance.now();
          try {
            const L = lies(Q);
            S.L = L;
            dann(L);
          } catch (e) {
            aus(e);
          }
          S.ms = +(performance.now() - t1).toFixed(2);
        },
        e => {
          S.laeuft = false;
          aus(e);
        }
      );
    } catch (e) {
      aus(e);
      return false;
    }
    S.msFrag = +(performance.now() - t0).toFixed(2);
    return true;
  }
  // how much of a picture is to be seen, place by place: the models' pictures may lie on the card packed (KTX2, core/assets.js), where the processor cannot
  // look – so the card draws the opacity alone into a small picture, once for each. { n, A } (INSREIN.spitzen), null until it is there (dann() is
  // called then; or asked again), undefined where the card cannot tell
  const DECK = new WeakMap(),
    LEER = new WeakMap(),
    DN = 256;
  let D = null;
  function deckBau() {
    const mat = new THREE.ShaderMaterial({
        uniforms: { t: { value: null } },
        vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy * 2.0, 0.0, 1.0 ); }',
        fragmentShader:
          'uniform sampler2D t; varying vec2 u; void main() { gl_FragColor = vec4( texture2D( t, u ).a ); }',
        blending: THREE.NoBlending,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
      P = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat),
      scene = new THREE.Scene();
    mat.name = 'insekten-deckung';
    P.frustumCulled = false;
    scene.add(P);
    D = {
      mat,
      scene,
      cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      rt: new THREE.WebGLRenderTarget(DN, DN, { depthBuffer: false, generateMipmaps: false }),
      buf: new Uint8Array(DN * DN * 4),
      warm: 0,
      bereit: false,
      laeuft: false,
    };
  }
  function deckung(map, dann) {
    const da = DECK.get(map);
    if (da !== undefined) return da || undefined;
    if (!map.image || (D && D.laeuft)) return null;
    try {
      if (!D) deckBau();
      D.mat.uniforms.t.value = map;
      const rt0 = R.getRenderTarget(),
        ac = R.autoClear;
      R.setRenderTarget(D.rt);
      if (!D.bereit) {
        // (its program first, in the background where the browser can)
        if (!D.warm) mache(D);
        if (!fertig(D)) {
          R.setRenderTarget(rt0);
          return null;
        }
        D.bereit = true;
      }
      R.autoClear = true;
      R.render(D.scene, D.cam);
      R.setRenderTarget(rt0);
      R.autoClear = ac;
      D.laeuft = true;
      leseSpaeter(D.rt, 0, 0, DN, DN, D.buf).then(
        () => {
          D.laeuft = false;
          const A = new Uint8Array(DN * DN);
          let z = 0;
          for (let k = 0; k < A.length; k++) if ((A[k] = D.buf[k * 4]) > 127) z++;
          // (nothing or all of it: the picture itself is not there yet – asked again, not for ever)
          const leer = z && z < A.length ? 0 : (LEER.get(map) || 0) + 1;
          LEER.set(map, leer);
          if (!leer) DECK.set(map, { n: DN, A });
          else if (leer > 20) DECK.set(map, false);
          if (dann) dann();
        },
        () => {
          D.laeuft = false;
          DECK.set(map, false);
        }
      );
    } catch (e) {
      DECK.set(map, false);
      return undefined;
    }
    return null;
  }
  function aus(e) {
    S.err = String((e && e.message) || e).slice(0, 160);
    S.geht = false;
  }
  // which picture is whose blossom: cell of the flowers' atlas → { id, farbe }
  let ZELLE = null,
    ver = -1;
  function zellen() {
    if (ZELLE && ver === BWBLUME.ver) return ZELLE;
    ver = BWBLUME.ver;
    ZELLE = new Map();
    for (const s of BWBLUME.SP) {
      const b = s.frames && s.frames.bluete;
      if (!b || !(b.cell >= 0) || s.grass || s.crop) continue;
      ZELLE.set(b.cell, { id: s.id.replace(/^beet:/, ''), farbe: s.col });
    }
    return ZELLE;
  }
  function lies(Q) {
    const d = Q.buf,
      L = [],
      Z = zellen(),
      tex = BWBLUME.U.map.value || BWBLUME.U.map,
      im = tex && tex.image,
      reihen = BWBLUME.U.uFlRows.value,
      // (the heights of the ground at the corners of the squares, as they were asked)
      T = Q.iT.array,
      U = Q.iU.array;
    let n = 0;
    S.H = [];
    if (!im || !im.width) return L;
    for (let t = 0; t < NT; t++)
      for (let f = 0; f < Q.F; f++) {
        const a = (f * 2 * NT + t) * 4,
          b = ((f * 2 + 1) * NT + t) * 4,
          H = d[a + 3];
        if (!(H > 0.012) || !(d[b + 3] > 0)) continue;
        n++;
        const c = Math.round(d[b + 2]),
          z = Z.get(c),
          // the plant's height and its middle, as its own program reckons them (INSREIN.vorLinse): over the ground between the square's corners
          fh = d[b + 3],
          bx = d[a] - T[t * 4],
          by = d[a + 1] - T[t * 4 + 1],
          fz =
            (T[t * 4 + 2] * (1 - bx) + T[t * 4 + 3] * bx) * (1 - by) +
            (U[t * 4] * (1 - bx) + U[t * 4 + 1] * bx) * by +
            fh / 2,
          // where on the sheet that picture lies
          [sp, ze, zs, zz] = INSREIN.zelle(c, reihen);
        // (all of them: ninety, as it was, can already stand in the lawn's south-west corner)
        if (H > 0.35 && S.H.length < 2000) {
          const q = INSORTE.spitze('w' + c, im, sp, ze, zs, zz),
            p = q && q[(t + f) % q.length],
            l = Math.hypot(d[b], d[b + 1]) || 1;
          if (p)
            S.H.push({
              x: d[a] + (d[b] / l) * (p.u - 0.5) * H,
              y: d[a + 1] + (d[b + 1] / l) * (p.u - 0.5) * H,
              z: d[a + 2] + p.v * H,
              n: [0, 0, 1],
              wt: H * p.v * p.v,
              frei: 0,
              // (the plant's middle and height)
              fx: d[a],
              fy: d[a + 1],
              fz,
              fh,
            });
        }
        if (!z) continue;
        const K = INSORTE.blueten('w' + c, im, sp, ze, zs, zz, z.farbe);
        if (!K || !K.length) continue;
        const l = Math.hypot(d[b], d[b + 1]) || 1,
          ux = d[b] / l,
          uy = d[b + 1] / l,
          x = d[a],
          y = d[a + 1],
          z0 = d[a + 2];
        // on small plants one place, on big ones up to three; now one of the two crossed cards, now the other
        const m = Math.min(K.length, H > 0.3 ? 3 : 1);
        for (let k = 0; k < m; k++) {
          const p = K[(k * 3 + f + t) % K.length],
            s = (f + k) % 2 ? 1 : 0,
            [vx, vy] = INSREIN.karte(ux, uy, s),
            q = (p.u - 0.5) * H,
            seite = (t + k) % 2 ? 1 : -1;
          L.push({
            x: x + vx * q,
            y: y + vy * q,
            z: z0 + p.v * H,
            n: p.oben ? [-vy * 0.22 * seite, vx * 0.22 * seite, 0.95] : [-vy * seite, vx * seite, 0.12],
            r: Math.min(0.016, Math.max(0.002, p.b * H * 0.42)),
            art: z.id,
            oben: p.oben ? 1 : 0,
            // (how far the wind bends it there: insekten.js lets who sits on it sway along)
            wt: H * p.v * p.v,
            wiese: 1,
            frei: 0,
            fx: x,
            fy: y,
            fz,
            fh,
          });
          if (L.length > 700) break;
        }
      }
    S.pflanzen = n;
    S.orte = L.length;
    return L;
  }
  return {
    S,
    frag,
    deckung,
    halme: () => S.H,
    geht: () => S.geht,
    stand: () => ({
      geht: S.geht,
      gefragt: S.gefragt,
      pflanzen: S.pflanzen,
      orte: S.orte,
      halme: S.H.length,
      ms: [S.msFrag || 0, S.ms],
      err: S.err,
    }),
  };
})();
if (typeof window !== 'undefined') window.INSWIESE = INSWIESE;
