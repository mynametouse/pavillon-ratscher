// ===================== bau3d: trees and shrubs from the models of today's planner (BAUBAUM) =====================
// Shapes: bau_baum_kit.js; which kind, how it looks on a day, who is drawn how finely: bau_baum_rein.js; the leaves' material: garden/baum_licht.js, their colours and barks:
// gbau/gb_baumart_rein.js, blossom and fruit: gbau/gb_baumschmuck_rein.js – as gbau/gb_baumart.js dresses them today.
//   const B = BAUBAUM.neu({ THREE, S, hoehe, paket })
//   B.einzeln(thing, { fein }) → Object3D (userData.art): its foot on the ground at x, y; three levels (30 and 110 m), it wears the season (S.zeit)
//   B.viele([[x, y, krone, hoehe, art?] …], { max }) → Object3D: all of them in a few instanced meshes, no more than `max` triangles
//   B.zahlen → what was built      B.weg()
// Leaves morph from one level to the next only in instanced meshes (garden/baum_licht.js) – so a single tree is one, too: an instanced mesh of one.
import { BAUMLICHT } from '../../garden/baum_licht.js';
import { GBBAUMREIN } from '../../gbau/gb_baumart_rein.js';
import { GBBESTREIN } from '../../gbau/gb_bestand_rein.js';
import { GBSCHMUCK } from '../../gbau/gb_baumschmuck_rein.js';
import { BAUMKIT } from './bau_baum_kit.js';
import { BAUBAUMREIN } from './bau_baum_rein.js';
export const BAUBAUM = (() => {
  const { LOOK, BAU, stofffarbe } = GBBAUMREIN,
    { los } = BAUBAUMREIN,
    WEISS = 0xffffff;
  // the picture a kind's cards wear in summer (as gbau/gb_baumart.js kleide)
  function kleid(art) {
    const L = LOOK[art] || LOOK.tree,
      K = BAUMKIT.form(L.form),
      eigen = L.bild && !(BAU[L.form] && L.bild === 'pine') ? L.bild : K.bild,
      nenn = L.bild || { oakA: 'laub_eiche', oakB: 'laub_eiche', ash: 'laub_esche', birke: 'laub_birke', weide: 'laub_weide', pine: 'pine' }[L.form] || (K.strauch ? 'laub_hecke' : 'laub_rund'); // prettier-ignore
    return { L, K, bild: eigen, farbe: stofffarbe(nenn, L.laub) };
  }
  const datei = b => 'tree/' + (b.startsWith('laub_') ? b + '.webp' : b + '_color.png');
  function blattbild(S, b) {
    const t = S.bild(datei(b), { farbe: true, wiederholt: false });
    t.premultiplyAlpha = true; // (garden/baum_licht.js divides it out again: a crown keeps its colour from afar)
    return t;
  }
  const HOLZTON = `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
  if ( uv.x > 1.5 ) vColor.xyz = color.xyz;
#endif`;
  // what the leaves throw from one to the next falls on the boughs among them as well (garden/baum_licht.js lights only the leaves that way): no black wood in the shade
  const ABGLANZ = `#include <lights_fragment_end>
  reflectedLight.indirectDiffuse *= 1.8;
#if NUM_DIR_LIGHTS > 0
  reflectedLight.indirectDiffuse += directionalLights[ 0 ].color * diffuseColor.rgb * vec3( 0.1, 0.11, 0.08 ) * RECIPROCAL_PI;
#endif`;
  const STOFFE = {
    // laub:<kind>, laub:<kind>:fern (the trees round about: wood and leaves in one mesh), laub:putz (blossom and fruit)
    laub: {
      mach(S, THREE, name) {
        const art = name.split(':')[1],
          putz = art === 'putz',
          { K, bild, farbe } = putz ? { K: { test: 0.5, px: 512 }, bild: 'laub_rund', farbe: [1, 1, 1] } : kleid(art);
        const m = new THREE.MeshStandardMaterial({
          map: blattbild(S, bild),
          alphaTest: K.test,
          side: THREE.DoubleSide,
          roughness: 0.8,
          envMapIntensity: 0.6,
          vertexColors: true,
        });
        // a tree's own green and its autumn (the colour of its instance) are for its leaves: the wood in the same mesh keeps its brown
        m.onBeforeCompile = sh => {
          sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', HOLZTON);
        };
        m.customProgramCacheKey = () => 'holzton';
        BAUMLICHT.blatt(m, { px: K.px });
        m.color.setRGB(...farbe);
        m.userData.leaf = true;
        return m;
      },
    },
    rinde: {
      mach(S, THREE, name) {
        const { L, K } = kleid(name.split(':')[1]),
          [typ, ton, x, y] = L.rinde || [K.rinde.typ, K.rinde.ton, K.rinde.x, K.rinde.y],
          B = (k, farbe) => S.gelegt(`tree/${typ}_${k}_1k.jpg`, { farbe }, [1 / x, y]);
        const m = BAUMLICHT.holz(
          new THREE.MeshStandardMaterial({
            map: B('color', true),
            normalMap: B('normal'),
            roughnessMap: B('roughness'),
            aoMap: B('ao'),
            aoMapIntensity: 0.6,
            roughness: 1,
            envMapIntensity: 1.1,
            vertexColors: true,
          })
        );
        m.color.set(ton);
        const holz = m.onBeforeCompile;
        m.onBeforeCompile = (sh, r) => {
          holz.call(m, sh, r);
          sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', ABGLANZ);
        };
        m.customProgramCacheKey = () => 'laub, ab, ast, abglanz';
        return m;
      },
    },
  };

  function neu({ THREE, S, hoehe, paket }) {
    const SATZ = new Map(), // kind → its set: materials, shapes with draw ranges of their own, the trees that wear them
      TIEFE = new Map(),
      NETZE = [],
      EINS = new THREE.InstancedBufferAttribute(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 16),
      HELL = new THREE.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3),
      zahlen = { einzeln: 0, viele: 0, dreiecke: 0, ms: 0, arten: [] };
    let tag = (S.jetzt && S.jetzt.tag) || 172,
      weg = false;

    // the outline of the leaves in the shadow map (garden/trees.js leafDepthMats: the wood of a shrub lies beside the picture)
    function tiefe(bild, map, test) {
      let m = TIEFE.get(bild);
      if (!m) {
        m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: test });
        m.onBeforeCompile = sh => {
          sh.fragmentShader = sh.fragmentShader.replace(
            '#include <map_fragment>',
            '#include <map_fragment>\n if ( vMapUv.x > 1.5 ) diffuseColor.a = 1.0;'
          );
        };
        m.customProgramCacheKey = () => 'laub, holz';
        TIEFE.set(bild, m);
      }
      return m;
    }
    function satz(art, fern) {
      const k = art + (fern ? ':fern' : '');
      let g = SATZ.get(k);
      if (g) return g;
      const q = kleid(art);
      g = { art, fern, ...q, stoff: S.stoff('laub:' + k), wer: [], geos: [], putz: {} };
      g.grund = g.stoff.map;
      g.tiefe = tiefe(q.bild, g.grund, q.K.test);
      if (!fern) {
        g.rinde = S.stoff('rinde:' + art);
        g.geos = q.K.laub.map(BAUMKIT.zwilling);
      }
      SATZ.set(k, g);
      zahlen.arten.push(k);
      return g;
    }
    // ---------------- the season of a set ----------------
    function jahr(g) {
      const o = BAUBAUMREIN.jahr(g.L, tag),
        name = o.bild;
      g.stoff.map = name ? blattbild(S, name) : g.grund;
      if (g.stoff.userData.korn)
        g.stoff.userData.korn.value = name === 'laub_reisig' ? BAUMLICHT.KORN.reisig : BAUMLICHT.KORN.laub;
      const f = BAUBAUMREIN.faktor(o, g.farbe);
      for (const q of g.geos) q.setDrawRange(0, o.anteil >= 1 ? Infinity : (q.userData.holz | 0) + Math.round(q.userData.karten * o.anteil) * 6); // prettier-ignore
      for (const w of g.wer) w.jahr(o, f);
      g.jetzt = o;
    }
    const hell = (x, y) => {
      const h = 0.88 + los(x, y, 1) * 0.2,
        t = los(x, y, 3) * 2 - 1;
      return [h * (1 + 0.1 * t), h * (1 + 0.03 * t), h * (1 - 0.14 * t)];
    };
    // where its foot stands: a little in the ground, on a slope as deep as the lower side of its trunk
    const fuss = (x, y, h) => {
      const f = 0.025 * h;
      return (
        Math.min(hoehe(x, y), hoehe(x - f, y), hoehe(x + f, y), hoehe(x, y - f), hoehe(x, y + f)) - 0.03 - 0.004 * h
      );
    };
    // n trees with places of their own, or (n = 0) the one whose place is that of its parent
    function mesh(geo, stoff, n = 0) {
      const m = new THREE.InstancedMesh(geo, stoff, 1);
      m.instanceMatrix = n ? new THREE.InstancedBufferAttribute(new Float32Array(16 * n), 16) : EINS;
      m.count = n || 1;
      m.userData.geteilt = true; // (its shape is not its own: bau.js leaves it alone)
      m.receiveShadow = true;
      NETZE.push(m);
      return m;
    }

    // ---------------- one tree of the property ----------------
    // blossom and fruit: bunches at the tips of the twigs (gbau/gb_baumart.js putzNetz)
    function putzNetz(g, was) {
      if (g.putz[was]) return g.putz[was];
      const q = g.L[was],
        A = GBBESTREIN.ARTEN[g.art] || GBBESTREIN.ARTEN.tree,
        [form, w, hoch, je] = was === 'bl' ? GBSCHMUCK.BL[q.id] : [q.form, q.w, q.t, q.n],
        n = GBSCHMUCK.zahl(je, A.r, A.h),
        b = GBSCHMUCK.netz(BAUMKIT.spitzen(g.K.laub[0]), {
          form,
          w,
          t: hoch,
          n,
          ux: g.K.R / A.r,
          uy: g.K.H / A.h,
          hex: q.hex,
          uv: [2.02, 0.25],
          farbe: PUTZTON,
          los: A.h * 7,
        }),
        att = [
          ['position', b.pos, 3],
          ['normal', b.nor, 3],
          ['uv', b.uv, 2],
          ['color', b.col, 3],
        ].map(([k, a, i]) => [k, new THREE.BufferAttribute(a, i)]),
        geo = [0, 1].map(() => {
          const o = new THREE.BufferGeometry();
          for (const [k, a] of att) o.setAttribute(k, a);
          o.computeBoundingSphere();
          return o;
        });
      return (g.putz[was] = { geo, n: b.n, je: b.je });
    }
    function einzeln(d, o = {}) {
      const t0 = performance.now(),
        art = BAUBAUMREIN.art(d),
        g = satz(art),
        { r, h } = BAUBAUMREIN.masse(d, art),
        { x, y } = d,
        baum = new THREE.LOD(),
        ton = hell(x, y),
        farbe = new THREE.InstancedBufferAttribute(new Float32Array(3), 3),
        stufen = o.fein === false ? [1, 2] : [0, 1, 2],
        w0 = los(x, y, 1) * 6.283,
        neig = (0.2 + 0.8 * los(x, y, 2)) * (h > 9 ? 0.03 : 0.05);
      baum.name = d.id || art;
      baum.userData.art = art;
      baum.position.set(x, fuss(x, y, h), -y);
      // no tree stands like a post, none is turned as the next (garden/trees.js flushTreeInst)
      baum.quaternion
        .setFromAxisAngle(new THREE.Vector3(Math.cos(w0), 0, Math.sin(w0)), neig)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), los(x, y, 4) * 6.283));
      baum.scale.set(r / g.K.R, h / g.K.H, r / g.K.R);
      const L = stufen.map((s, i) => {
        const G = new THREE.Group(),
          b = mesh(g.K.holz[s], g.rinde),
          l = mesh(g.geos[s], g.stoff);
        l.instanceColor = farbe;
        l.customDepthMaterial = g.tiefe;
        b.castShadow = l.castShadow = s < 2;
        b.name = `${baum.name}/holz${s}`;
        l.name = `${baum.name}/laub${s}`;
        G.add(b, l);
        baum.addLevel(G, i ? [0, 30, 110][s] : 0);
        return { s, G, l, putz: {} };
      });
      g.wer.push({
        baum,
        jahr(o, f) {
          const e = o.eigen ? BAUBAUMREIN.eigen(g.L, tag, x, y) : f;
          farbe.array.set(ton.map((v, i) => v * e[i]));
          farbe.needsUpdate = true;
          for (const q of L) {
            q.l.visible = o.anteil > 0;
            q.l.castShadow = q.s < 2 && !o.kahl;
            for (const was of ['bl', 'frucht']) {
              const k = q.s < 2 ? o[was] : 0;
              if (k > 0 && !q.putz[was]) {
                const N = putzNetz(g, was),
                  m = mesh(N.geo[q.s], S.stoff('laub:putz'));
                m.instanceColor = HELL;
                m.name = `${baum.name}/${was}${q.s}`;
                q.G.add((q.putz[was] = m));
              }
              if (q.putz[was]) q.putz[was].visible = k > 0;
            }
          }
          for (const was in g.putz) {
            const N = g.putz[was];
            N.geo.forEach((q, i) => q.setDrawRange(0, Math.round(N.n * o[was] * (i ? 0.5 : 1)) * N.je));
          }
        },
      });
      jahr(g);
      zahlen.einzeln++;
      zahlen.ms += performance.now() - t0;
      return baum;
    }

    // ---------------- the trees round about ----------------
    function abstand(x, y) {
      const P = (paket && paket.grenze) || [[0, 0]];
      let drin = false,
        d = Infinity;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [ax, ay] = P[j],
          [bx, by] = P[i];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) drin = !drin;
        const ex = bx - ax,
          ey = by - ay,
          t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
        d = Math.min(d, Math.hypot(x - ax - t * ex, y - ay - t * ey));
      }
      return drin ? 0 : d;
    }
    function viele(liste, { max = 140000 } = {}) {
      if (!liste.length) return null;
      const t0 = performance.now(),
        G = new THREE.Group(),
        tri = q => q.index.count / 3,
        N = BAUBAUMREIN.nachbarn(
          liste,
          abstand,
          a => {
            const K = kleid(a).K;
            return [...[0, 1, 2].map(s => tri(K.laub[s]) + tri(K.holz[s])), tri(K.holz[3]), tri(K.laub[2])];
          },
          max
        ),
        M = new THREE.Matrix4(),
        Q = new THREE.Quaternion(),
        P = new THREE.Vector3(),
        V = new THREE.Vector3(),
        AUF = new THREE.Vector3(0, 1, 0);
      G.name = 'nachbarbaeume';
      N.arten.forEach((art, nr) => {
        const g = satz(art, true),
          K = g.K;
        for (const s of [0, 1]) {
          const W = N.dinge.filter((_, i) => N.je[i][0] === nr && N.je[i][1] === s);
          if (!W.length) continue;
          const st = N.stufe[s],
            laub = st < 3 ? K.laub[st] : BAUMKIT.fernst(K, 0.22 * N.keep),
            // (the wood is painted a dark brown there; a birch stays white)
            geo = BAUMKIT.zwilling(BAUMKIT.einNetz(K.holz[st], laub, art === 'birch' ? [4.4, 5.2, 6.4] : null));
          g.geos.push(geo);
          const m = mesh(geo, g.stoff, W.length),
            farbe = (m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(W.length * 3), 3));
          W.forEach((d, i) => {
            const { r, h } = BAUBAUMREIN.masse(d, d.a);
            M.compose(P.set(d.x, fuss(d.x, d.y, h), -d.y), Q.setFromAxisAngle(AUF, los(d.x, d.y, 4) * 6.283), V.set(r / K.R, h / K.H, r / K.R)); // prettier-ignore
            M.toArray(m.instanceMatrix.array, i * 16);
          });
          m.computeBoundingSphere();
          m.customDepthMaterial = g.tiefe;
          m.castShadow = s === 0;
          m.name = `nachbarn/${art}${st}`;
          G.add(m);
          zahlen.dreiecke += tri(geo) * W.length;
          g.wer.push({
            jahr(o, f) {
              m.castShadow = s === 0 && !o.kahl;
              W.forEach((d, i) => {
                const e = o.eigen ? BAUBAUMREIN.eigen(g.L, tag, d.x, d.y) : f;
                hell(d.x, d.y).forEach((v, k) => (farbe.array[i * 3 + k] = v * e[k]));
              });
              farbe.needsUpdate = true;
            },
          });
        }
        jahr(g);
      });
      zahlen.viele += liste.length;
      zahlen.ms += performance.now() - t0;
      return G;
    }
    if (S.beiZeit)
      S.beiZeit(z => {
        if (weg || z.tag === tag) return;
        tag = z.tag;
        for (const g of SATZ.values()) jahr(g);
      });
    return {
      einzeln,
      viele,
      zahlen,
      weg() {
        weg = true;
        for (const g of SATZ.values())
          for (const q of [...g.geos, ...Object.values(g.putz).flatMap(p => p.geo)]) q.dispose();
        for (const m of [...NETZE, ...TIEFE.values()]) m.dispose();
        SATZ.clear();
        NETZE.length = 0;
      },
    };
  }
  // blossom and fruit lie beside the leaf picture, where the leaves' material paints wood: what makes white of that (gplan/gp_bluete_form.js FARBE)
  const PUTZTON = (() => {
    const x = Math.imul(Math.floor(2.02 * 26), 1597334673),
      y = Math.imul(Math.floor(0.25 * 2), 3812015801),
      streu = 0.78 + 0.44 * ((Math.imul(x ^ y, 1597334673) >>> 0) * 2.3283064e-10);
    return [0.142, 0.114, 0.086].map(v => 1 / (v * streu));
  })();
  return { neu, STOFFE, WEISS };
})();
