// ===================== planer: the trees and houses that stand on the far land (FERNEKOERPER) =====================
// Up to 700 m the woods, gardens and rows are trees one by one – cards out of pictures of the garden's own tree kinds (garden/baum_karte.js), eight nets whatever their number –
// and the houses walls and roofs with windows (ferne_dinge.js says where); beyond that ferne.js paints them. Built when the garden stands, a little at a time.
//   FERNEKOERPER.fertig   Promise      FERNEKOERPER.stand()   { baeume, haeuser, dreiecke, aufrufe, ms, err, nacht: 0 … 1 the lamps behind the windows } (tests)
import * as THREE from 'three';
import { R, scene } from '../../core/head.js';
import { GI, markDirty, patchSV, SV, whenLoaded } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { BAUMARTEN } from '../../garden/baum_arten.js';
import { BAUMKARTE } from '../../garden/baum_karte.js';
import { LAUBJAHR } from '../../garden/laub_jahr.js';
import { LAUBREIN } from '../../garden/laub_jahr_rein.js';
import { buildTreeKind, TREES } from '../../garden/trees.js';
import { GBBAUMREIN } from '../../gbau/gb_baumart_rein.js';
import { ABEND } from '../../time/abend.js';
import { BAUDACH } from '../bau/bau_dach.js';
import { FERNE } from './ferne.js';
import { FERNEDINGE } from './ferne_dinge.js';
export const FERNEKOERPER = (() => {
  const P = window.GRUNDSTUECK,
    U = P.umgebung || {},
    land = P.ort.bundesland || '',
    S = { baeume: 0, haeuser: 0, dreiecke: 0, aufrufe: 0, ms: {}, err: '', netze: [] };

  // ---------- pictures of trees ----------
  // which kind of the garden stands for which (FERNEDINGE.BAEUME), and whose days of the year it has
  const FORM = [['oakA', 'oakA'], ['ash', 'ash'], ['oakB', 'oakB'], ['alder', 'aspen'], ['pine'], ['kiefer']], // prettier-ignore
    N = FORM.length,
    PX = 384,
    A = { rt: null, sz: null, key: '', info: [] };
  function kind(k) {
    if (TREES[k]) return TREES[k];
    const B = GBBAUMREIN.BAU[k];
    return B ? buildTreeKind({ key: 'ferne_' + k, tint: 0xffffff, ...B, mod: o => B.mod(o, BAUMARTEN) }) : TREES.pine;
  }
  function szenen() {
    if (A.sz) return A.sz;
    const Ks = FORM.map(([k]) => kind(k));
    if (Ks.some(K => !K || !K.leaf.map || !K.leaf.map.image)) return null;
    return (A.sz = Ks.map((K, i) => {
      const zw = FORM[i][1] ? LAUBJAHR.zwillingNeu(K.lg) : null,
        sc = new THREE.Scene(),
        licht = BAUMKARTE.licht(),
        rinde = new THREE.Mesh(K.bg, K.bark),
        laub = new THREE.Mesh(zw || K.lg, K.leaf),
        bb = new THREE.Box3();
      sc.add(licht, rinde, laub);
      for (const g of [K.bg, K.lg]) {
        if (!g.boundingBox) g.computeBoundingBox();
        bb.union(g.boundingBox);
      }
      const sz = bb.getSize(new THREE.Vector3()),
        c = bb.getCenter(new THREE.Vector3()),
        w = Math.max(sz.x, sz.z) * 1.02,
        h = sz.y * 1.02,
        s = Math.max(w, h),
        vorn = new THREE.OrthographicCamera(-s / 2, s / 2, s, 0, 0.1, 400),
        oben = new THREE.OrthographicCamera(-s / 2, s / 2, s / 2, -s / 2, 0.1, 400);
      vorn.position.set(c.x, bb.min.y, c.z + 150);
      vorn.lookAt(c.x, bb.min.y, c.z);
      oben.position.set(c.x, bb.max.y + 100, c.z);
      oben.up.set(0, 0, -1);
      oben.lookAt(c.x, bb.min.y, c.z);
      A.info[i] = { w: w / s, h: h / s };
      return { K, sc, licht, rinde, laub, zw, kameras: [vorn, oben] };
    }));
  }
  // from the side (below) and from above, as they look on that day
  function male(tag) {
    const sz = szenen();
    if (!sz) return false;
    const Zs = FORM.map(([, a]) => (a ? LAUBREIN.zustand(tag, LAUBREIN.DORF[a] || {}) : null)),
      r = v => Math.round(v * 40),
      key = Zs.map(Z => (!Z ? '-' : Z.sichtbar ? [r(Z.anteil), r(Z.gelb), ...Z.farbe.map(r)].join() : 'kahl')).join(
        '|'
      );
    if (key === A.key) return true;
    if (!A.rt) A.rt = BAUMKARTE.ziel(PX * N, PX * 2);
    const alt = [
      SV.on.value,
      GI.on.value,
      R.getRenderTarget(),
      R.getClearColor(new THREE.Color()),
      R.getClearAlpha(),
      R.autoClear,
    ];
    SV.on.value = GI.on.value = 0;
    try {
      R.setClearColor(BAUMKARTE.GRUND, 0);
      A.rt.scissorTest = true;
      sz.forEach((q, i) => {
        const Z = Zs[i];
        let f = [1, 1, 1];
        if (Z && q.zw) {
          let anteil = Z.anteil;
          if (!Z.sichtbar) {
            const B = LAUBJAHR.bildMittel(q.K.leaf.map, q.K.leaf.color),
              c = q.K.leaf.color;
            f = B ? LAUBREIN.schleier([B.roh[0] * c.r, B.roh[1] * c.g, B.roh[2] * c.b]) : f;
            anteil = LAUBREIN.REISIG.anteil;
          } else f = LAUBREIN.faktor(Z, null).f;
          q.zw.setDrawRange(
            0,
            anteil >= 1 ? Infinity : Math.max(1, Math.round((q.zw.userData.laubKarten | 0) * anteil)) * 6
          );
        }
        q.kameras.forEach((cm, j) => {
          A.rt.viewport.set(i * PX, j * PX, PX, PX);
          A.rt.scissor.set(i * PX, j * PX, PX, PX);
          for (const nurLaub of [false, true]) {
            BAUMKARTE.faerbe(q.licht, nurLaub ? f : [1, 1, 1]);
            q.rinde.visible = !nurLaub;
            q.laub.visible = nurLaub;
            R.autoClear = !nurLaub;
            R.setRenderTarget(A.rt);
            R.render(q.sc, cm);
          }
        });
      });
      A.key = key;
    } finally {
      A.rt.scissorTest = false;
      A.rt.viewport.set(0, 0, PX * N, PX * 2);
      [SV.on.value, GI.on.value] = alt;
      R.setRenderTarget(alt[2]);
      R.setClearColor(alt[3], alt[4]);
      R.autoClear = alt[5];
    }
    markDirty();
    return true;
  }
  // two upright planes, and the crown from above for whoever looks down
  const karte = () => {
    const g = new THREE.BufferGeometry(),
      E = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], // prettier-ignore
      pos = [
        ...E.flatMap(([a, b]) => [a, b, 0]),
        ...E.flatMap(([a, b]) => [0, b, -a]),
        ...E.flatMap(([a, b]) => [a, 0.6, 0.5 - b]),
      ],
      uv = [...E, ...E].flatMap(([a, b]) => [a + 0.5, b * 0.5]).concat(E.flatMap(([a, b]) => [a + 0.5, 0.5 + b * 0.5]));
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        Array.from({ length: 36 }, (_, i) => (i % 3 === 1 ? 1 : 0)),
        3
      )
    );
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex([0, 4, 8].flatMap(o => [o, o + 1, o + 2, o, o + 2, o + 3]));
    return g;
  };
  async function baeume(T) {
    const mat = BAUMKARTE.stoff(
      new THREE.MeshStandardMaterial({
        map: A.rt.texture,
        alphaTest: 0.32,
        side: THREE.DoubleSide,
        roughness: 1,
        envMapIntensity: 1.25,
      }),
      N
    );
    // (leaves let light through: a crown between the eye and the sun is green, not black)
    const alt = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => {
      alt(sh);
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#if NUM_DIR_LIGHTS > 0
  reflectedLight.indirectDiffuse += directionalLights[ 0 ].color * diffuseColor.rgb * 0.075;
  #endif
  #include <lights_fragment_end>`
      );
    };
    mat.customProgramCacheKey = () => 'gp-ferne-baum';
    mat.name = 'ferne-baum';
    const J = Array.from({ length: 8 }, () => []),
      g = karte(),
      m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      auf = new THREE.Vector3(0, 1, 0),
      ort = new THREE.Vector3(),
      gr = new THREE.Vector3(),
      c = new THREE.Color();
    for (let i = 0; i < T.n; i++)
      J[Math.floor(((Math.atan2(T.lage[4 * i + 1], T.lage[4 * i]) + Math.PI) / (2 * Math.PI)) * 8) % 8].push(i);
    for (const L of J) {
      if (!L.length) continue;
      await FERNE.ruhe();
      const geo = g.clone(),
        art = new Float32Array(L.length),
        im = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach((i, k) => {
        const [x, y, z, h] = T.lage.subarray(4 * i, 4 * i + 4),
          [r, los] = T.mass.subarray(2 * i, 2 * i + 2),
          I = A.info[T.art[i]],
          b = Math.min(1.7, Math.max(0.75, (2 * r * I.h) / (h * I.w))) * h * (I.w / I.h);
        m4.compose(ort.set(x, z - 0.2, -y), q.setFromAxisAngle(auf, los * 6.283), gr.set(b / I.w, h / I.h, b / I.w));
        im.setMatrixAt(k, m4);
        im.setColorAt(k, BAUMKARTE.ton(c, los, T.art[i] > 3));
        art[k] = T.art[i];
      });
      geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(art, 1));
      im.userData.noMerge = true;
      im.name = 'ferne-baum';
      im.raycast = () => {};
      im.computeBoundingSphere();
      scene.add(im);
      S.netze.push(im);
      S.dreiecke += 6 * L.length;
    }
    S.baeume = T.n;
  }

  // ---------- houses ----------
  const NACHT = { value: 0 };
  function hausstoff() {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0,
      envMapIntensity: 0.8,
    });
    m.name = 'ferne-haus';
    m.onBeforeCompile = sh => {
      sh.uniforms.uFNacht = NACHT;
      sh.vertexShader =
        'attribute vec4 fen; varying vec4 vFen;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFen = fen;');
      sh.fragmentShader =
        'varying vec4 vFen; uniform float uFNacht; float fHell = 0.0;\n' +
        sh.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
        if ( vFen.z > 0.5 && vFen.y > 0.0 && vFen.y < vFen.z ) {
          vec2 q = fract( vFen.xy ), w = fwidth( vFen.xy ) * 0.7, a = smoothstep( vec2( 0.3, 0.32 ) - w, vec2( 0.3, 0.32 ) + w, q ) * ( 1.0 - smoothstep( vec2( 0.68, 0.8 ) - w, vec2( 0.68, 0.8 ) + w, q ) );
          float f = mix( a.x * a.y, 0.17, smoothstep( 0.35, 0.9, max( w.x, w.y ) ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.045, 0.055, 0.065 ), 0.85 * f );
          fHell = f * step( fract( sin( dot( floor( vFen.xy ), vec2( 12.99, 78.23 ) ) + floor( vFen.w * 1009.0 + 0.5 ) * 0.173 ) * 43758.5 ), 0.34 );
        }`
          )
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3( 1.0, 0.6, 0.27 ) * ( 0.9 * fHell * uFNacht );'
          );
    };
    m.customProgramCacheKey = () => 'gp-ferne-haus';
    return patchSV(m);
  }
  function haeuser({ netze, zahl }) {
    const mat = hausstoff();
    for (const { pos, nor, col, fen, ix } of netze) {
      const g = new THREE.BufferGeometry();
      for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['fen', fen, 4]]) g.setAttribute(n, new THREE.BufferAttribute(a, k)); // prettier-ignore
      g.setIndex(new THREE.BufferAttribute(ix, 1));
      const m = new THREE.Mesh(g, mat);
      m.rotation.x = -Math.PI / 2;
      m.castShadow = m.receiveShadow = true;
      m.userData.noMerge = true;
      m.name = 'ferne-haus';
      m.raycast = () => {};
      scene.add(m);
      S.netze.push(m);
      S.dreiecke += ix.length / 3;
    }
    S.haeuser = zahl;
  }

  // ---------- all of it ----------
  const miss = async (n, f) => {
    const t = performance.now(),
      r = await f();
    S.ms[n] = Math.round(performance.now() - t);
    return r;
  };
  async function los() {
    await FERNE.fertig;
    const F = FERNE.S;
    if (!FERNE.ready || !F.land) return;
    const nah = (P.bestand || []).filter(d => d.typ === 'haus').concat(U.haeuser || []);
    if (F.land.nah)
      haeuser(
        await miss('haeuser', () =>
          FERNE.nach(
            FERNEDINGE.haeuser({
              nah: F.land.nah,
              hoehe: FERNE.hoehe,
              land,
              ohne: (x, y) =>
                Math.hypot(x, y) < (U.radius || 0) * 0.98 || nah.some(d => BAUDACH.innen(d.grundriss, x, y)),
            })
          )
        )
      );
    await new Promise(whenLoaded);
    // (the leaves' pictures come with the first tree that is seen)
    for (let i = 0; i < 100 && !male(F.tag || 152); i++) await new Promise(r => setTimeout(r, 200));
    if (!A.rt) return;
    await miss('karten', () => baeume(F.baeume));
    LAUBJAHR.folge(d => (male(d), false));
    S.aufrufe = S.netze.length;
    markDirty(true);
    let alt = -1;
    KERN.tick(() => {
      const n = Math.round(ABEND.haus * 50) / 50;
      if (n === alt) return;
      NACHT.value = alt = n;
      markDirty();
    }, 'grund/ferne');
  }
  const fertig = FERNE.on
    ? los().catch(e => {
        S.err = String((e && e.stack) || e);
        console.warn('ferne:', e);
      })
    : Promise.resolve();
  return {
    fertig,
    stand: () => ({
      baeume: S.baeume,
      haeuser: S.haeuser,
      dreiecke: S.dreiecke,
      aufrufe: S.aufrufe,
      ms: S.ms,
      err: S.err,
      nacht: NACHT.value,
    }),
    S,
    A,
  };
})();
window.FERNEKOERPER = FERNEKOERPER;
