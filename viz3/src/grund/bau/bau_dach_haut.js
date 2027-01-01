// ===================== bau3d: what lies on a roof (BAUHAUT, pure) =====================
// Puts the faces of a roof (bau_dach.js) into a bag of triangles: tiles, underside, boards, gutters and downpipes, ridge, hips, valleys, chimney, roof windows, parapet.
//   BAUHAUT.male(N, D, haus, look, { z0, fein, boden(x, y) })
// What nobody measured (chimney, roof windows, where the downpipes run) follows from look.saat and is always the same for the same house.
import { BAUNETZ } from './bau_netz.js';
import { FOTO } from '../tempo/foto.js';
export const BAUHAUT = (() => {
  const { abs, min, max, hypot, sin, cos, floor, ceil, round, exp, PI } = Math,
    { plus, minus, mal, punkt, kreuz, eins, normale, farbe } = BAUNETZ;

  // ---------------- materials ----------------
  // the picture gives the grain only: divided by its mean it takes the colour the roof has (as the roofs of today's planner, world/village.js roofMat)
  function satt(S, THREE, o) {
    const m = new THREE.MeshStandardMaterial({
      roughness: o.rau ?? 1,
      metalness: o.metall ?? 0,
      envMapIntensity: o.glanz ?? 0.8,
      vertexColors: true,
      side: o.beide ? THREE.DoubleSide : THREE.FrontSide,
    });
    m.map = S.gelegt(S.datei(o.tex, 0), { farbe: true }, o.kachel, o.dreh);
    m.normalMap = S.gelegt(S.datei(o.tex, 1), {}, o.kachel, o.dreh);
    m.normalScale.set(o.relief ?? 1, o.relief ?? 1);
    m.roughnessMap = m.aoMap = S.gelegt(S.datei(o.tex, 2), {}, o.kachel, o.dreh);
    m.aoMapIntensity = o.ao ?? 0.8;
    FOTO.kleide(m, { bunt: o.bunt ?? 0.5 });
    return m;
  }
  const bild = o => ({ mach: (S, THREE) => satt(S, THREE, o) });
  // bricks out of the uv alone (metres): courses of 8.3 cm, stretchers of 25 cm
  const klinker = {
    mach(S, THREE) {
      const m = new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.7, vertexColors: true });
      m.defines = { USE_UV: '' };
      m.onBeforeCompile = sh => {
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <map_fragment>',
          `{ vec2 q = vUv; float aa = smoothstep( 0.012, 0.05, fwidth( q.y ) ), r = floor( q.y / 0.083 ), x = q.x / 0.25 + mod( r, 2.0 ) * 0.5;
            float f = max( step( 0.86, fract( q.y / 0.083 ) ), step( 0.955, fract( x ) ) ) * ( 1.0 - aa ), h = fract( sin( dot( vec2( r, floor( x ) ), vec2( 12.99, 78.23 ) ) ) * 43758.5 );
            diffuseColor.rgb = mix( diffuseColor.rgb * mix( 0.8 + 0.4 * h, 1.0, aa ), vec3( 0.36, 0.34, 0.31 ), f ); }`
        );
      };
      m.customProgramCacheKey = () => 'bau-klinker';
      return m;
    },
  };
  // glass on the roof; a window whose uv.x lies beyond 500 is a lit room in the evening
  const glas = {
    mach(S, THREE) {
      const m = new THREE.MeshStandardMaterial({
          roughness: 0.06,
          metalness: 0.1,
          envMapIntensity: 1.4,
          vertexColors: true,
        }),
        u = { value: 0 };
      FOTO.abend(THREE, m, u, 'dach');
      S.beiZeit(z => (u.value = z.nacht || 0));
      return m;
    },
  };
  const STOFFE = {
    ziegel: bild({ tex: 'rooftiles', kachel: [2.6, 2.6], relief: 1.2, bunt: 0.75 }),
    // (the picture's tiles are red, no two alike: on a grey roof that would be pink and blue)
    ziegelgrau: bild({ tex: 'rooftiles', kachel: [2.6, 2.6], relief: 1.2, bunt: 0.15 }),
    dachschiefer: bild({ tex: 'slate', kachel: [1.3, 1.3], rau: 0.8, bunt: 0.3, relief: 1.4 }),
    eternit: bild({ tex: 'fibrecement', kachel: [1.8, 1.8], bunt: 0.6 }),
    dachblech: bild({ tex: 'roofmetal', kachel: [1.12, 1.12], rau: 0.55, metall: 0.25, bunt: 0.2 }),
    wellblech: bild({ tex: 'corrugated', kachel: [1.8, 1.8], rau: 0.7, metall: 0.2, bunt: 0.8 }),
    bitumen: bild({ tex: 'asphalt', kachel: [2.5, 2.5], relief: 0.6, bunt: 0 }),
    dachkies: bild({ tex: 'gravel', kachel: [1.6, 1.6], bunt: 0.5 }),
    dachholz: bild({ tex: 'paintwood', kachel: [1.8, 1.8], rau: 0.9, bunt: 0.3 }),
    zink: { farbe: '#ffffff', rau: 0.42, metall: 0.55, glanz: 1 },
    kamin: klinker,
    dachglas: glas,
  };
  // (slate and sheet stand on walls, too, gravel lies on ways: the roof's own have names of their own)
  const WIRD = { schiefer: 'dachschiefer', blech: 'dachblech', kies: 'dachkies' },
    // (no colour, or white: as the material is by itself)
    ohne = f => !f || min(...f) > 0.88,
    stoffVon = L => {
      const s = WIRD[L.dach.stoff] || L.dach.stoff,
        f = L.dach.farbe;
      if (STOFFE[s] && s !== 'ziegel') return s;
      return !ohne(f) && min(...f) > 0.65 * max(...f) ? 'ziegelgrau' : 'ziegel';
    };
  const WIE = { ziegel: '#8c4a31', dachschiefer: '#3c4046', eternit: '#7a766e', dachblech: '#757c7f', wellblech: '#8b8d8c', bitumen: '#57575a', dachkies: '#8f8c84' }; // prettier-ignore
  const ZINK = farbe('#8d9496'),
    DUNKEL = farbe('#34373a'),
    GLAS = farbe('#2b3942');
  function hautfarbe(L) {
    const f = L.dach.farbe;
    return ohne(f) ? farbe(WIE[stoffVon(L)] || '#8a6a58') : f;
  }
  const heller = (f, k) => [f[0] * k, f[1] * k, f[2] * k];

  // ---------------- small tools ----------------
  const h2 = (x, y) => {
    const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - floor(s);
  };
  // soft random field, 0 … 1
  function rausch(x, y) {
    const i = floor(x),
      j = floor(y),
      a = x - i,
      b = y - j,
      u = a * a * (3 - 2 * a),
      v = b * b * (3 - 2 * b);
    return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
  }
  function wuerfel(s) {
    let a = s >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // four corners that face the way n points, whatever their order
  function vier(N, stoff, P, n, o = {}) {
    const M = o.n && Array.isArray(o.n[0]) ? o.n : null;
    if (punkt(normale(P), n) < 0)
      N.viereck(stoff, P[3], P[2], P[1], P[0], { ...o, ...(M ? { n: [M[3], M[2], M[1], M[0]] } : {}), ...(o.uv ? { uv: [o.uv[3], o.uv[2], o.uv[1], o.uv[0]] } : {}) }); // prettier-ignore
    else N.viereck(stoff, P[0], P[1], P[2], P[3], o);
  }
  const hoch = (p, z) => [p[0], p[1], p[2] + z],
    flaeche = P => abs(P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0)) / 2, // prettier-ignore
    LEICHT = 0.17; // rise per metre: less than ten degrees

  function male(N, D, d, L, { z0 = 0, fein = true, boden = null } = {}) {
    const z = p => [p[0], p[1], p[2] + z0],
      W = wuerfel((L.saat || 1) ^ 0x5bd1e995),
      gedeckt = stoffVon(L),
      eigen = hautfarbe(L),
      // tiles and slates need ten degrees. What is flatter has a skin of felt, and of sheet where the photo shows it red – unless somebody has chosen its tiles
      leicht = f => hypot(f.e[0], f.e[1]) < LEICHT,
      ohneZiegel = /^(ziegel|ziegelgrau|dachschiefer)$/.test(gedeckt) && !(d.aussehen && d.aussehen.dach && d.aussehen.dach.stoff), // prettier-ignore
      matte = d.dachfarbe && eigen[0] > 1.6 * eigen[2] ? 'dachblech' : 'bitumen',
      matt = d.dachfarbe ? eigen : farbe(WIE.bitumen),
      meist = ohneZiegel && D.mit.reduce((s, f) => s + (leicht(f) ? 1 : -1) * flaeche(f.P), 0) > 0,
      haut = meist ? matte : gedeckt,
      ton = meist ? matt : eigen,
      holz = L.holz || farbe('#5a4634'),
      dick = D.dicke;
    // ---------------- the skin ----------------
    for (const f of D.mit) {
      const n = eins([-f.e[0], -f.e[1], 1]),
        flachF = hypot(f.e[0], f.e[1]) < 0.06,
        kies = flachF && !D.neben && gedeckt !== 'bitumen' && gedeckt !== 'dachblech',
        stoff = kies ? (fein ? 'dachkies' : 'bitumen') : ohneZiegel && leicht(f) ? matte : haut,
        f0 = kies ? farbe(WIE[stoff]) : stoff === haut ? ton : matt;
      if (!fein) {
        N.vieleck(stoff, f.P.map(z), { farbe: heller(f0, 0.95 + 0.1 * h2(f.i, L.saat % 97)) });
      } else {
        const [U, V] = BAUNETZ.achsen(n),
          unten = min(...f.P.map(p => punkt(p, V))),
          Q = f.P.map(p => [punkt(p, U), punkt(p, V)]),
          c0 = punkt(f.P[0], n);
        for (const K of D.konvex(Q)) {
          const u0 = min(...K.map(p => p[0])),
            u1 = max(...K.map(p => p[0])),
            v1 = max(...K.map(p => p[1])),
            nu = max(1, min(14, round((u1 - u0) / 1.3))),
            G = [unten];
          for (const s of [0.4, 1.1, 2.1]) G.push(unten + s);
          while (G[G.length - 1] < v1) G.push(G[G.length - 1] + 1.25);
          for (let i = 0; i < nu; i++)
            for (let j = 0; j + 1 < G.length; j++) {
              const Z = D.schnitte(K, [
                [1, 0, -(u0 + ((u1 - u0) * i) / nu)],
                [-1, 0, u0 + ((u1 - u0) * (i + 1)) / nu],
                [0, 1, -G[j]],
                [0, -1, G[j + 1]],
              ]);
              if (Z.length < 3) continue;
              N.vieleck(
                stoff,
                Z.map(q => z(plus(plus(mal(U, q[0]), V, q[1]), n, c0))),
                {
                  n,
                  farbe: Z.map(q => {
                    const k =
                      (0.86 +
                        0.2 * rausch(q[0] * 0.42 + f.i * 7.3, q[1] * 0.42) +
                        0.1 * rausch(q[0] * 1.6, q[1] * 1.6)) *
                      (flachF ? 1 : 1 - 0.24 * exp(-(q[1] - unten) / 0.45));
                    return [f0[0] * k, f0[1] * (k + 0.012), f0[2] * k];
                  }),
                }
              );
            }
        }
      }
      // ---------------- underside and edges ----------------
      const attika = flachF && D.attika;
      if (!attika)
        N.vieleck('dachholz', f.P.map(p => z(hoch(p, -dick))).reverse(), { farbe: heller(holz, fein ? 0.85 : 0.6) });
      f.P.forEach((a, i) => {
        const b = f.P[(i + 1) % f.P.length],
          k = f.K[i],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        if (!['traufe', 'ortgang', 'hochkante', 'rand', 'stoss', 'stufe'].includes(k.art) || l < 0.01) return;
        if (attika) return;
        const rand = fein ? min(0.05, dick * 0.4) : 0;
        if (rand) N.viereck(haut, z(hoch(a, -rand)), z(hoch(b, -rand)), z(b), z(a), { farbe: heller(ton, 0.72) });
        if (!k.zu)
          N.viereck('dachholz', z(hoch(a, -dick)), z(hoch(b, -dick)), z(hoch(b, -rand)), z(hoch(a, -rand)), {
            farbe: holz,
          });
      });
    }
    // ---------------- walls between two roofs of different height ----------------
    for (const k of D.kanten) {
      if (k.art !== 'stufe' || k.fenster) continue; // (with windows: BAUWAND.absaetze)
      const f = D.flaechen[k.f],
        oben = f.m < 0.06 && D.attika ? D.attika : -dick * 0.5,
        a = k.a,
        b = k.b;
      N.viereck(
        L.wand.stoff,
        [a[0], a[1], k.unten[0] + z0 - 0.25],
        [b[0], b[1], k.unten[1] + z0 - 0.25],
        [b[0], b[1], b[2] + z0 + oben],
        [a[0], a[1], a[2] + z0 + oben],
        { farbe: L.wand.farbe }
      );
    }
    if (D.attika) brustung(N, D, L, z0, fein);
    if (fein) {
      rinnen(N, D, z0, boden, L);
      firste(N, D, z0, haut, ton);
      kehlen(N, D, z0);
      if (D.dicke > 0.1 && !D.flach && W() < 0.62) sparren(N, D, z0, holz);
    }
    if (!fein) einfach(N, D, z0, haut, ton, boden);
    const belegt = [];
    if (L.kamin && !D.neben) kamin(N, D, L, z0, fein, W, belegt);
    if (fein && !D.neben) fenster(N, D, L, z0, W, belegt);
  }

  // ---------------- flat roofs: a parapet with a sheet on top ----------------
  function brustung(N, D, L, z0, fein) {
    const d = 0.24,
      h = D.attika,
      blech = fein ? 'zink' : 'dachholz',
      grau = fein ? ZINK : farbe('#8b8f90');
    for (const f of D.flaechen) {
      if (f.m >= 0.06) continue;
      const frei = f.K.map(k => ['rand', 'stufe', 'traufe', 'ortgang'].includes(k.art) && !k.zu);
      if (!frei.some(Boolean)) continue;
      const I = D.weiter(f, frei.map(q => (q ? -d : 0))),
        A = D.weiter(f, frei.map(q => (q ? 0.03 : 0))); // prettier-ignore
      if (I.P.length !== f.P.length || A.P.length !== f.P.length) continue;
      f.P.forEach((_, i) => {
        if (!frei[i]) return;
        const j = (i + 1) % f.P.length,
          s = (P, k, dz) => [P[k][0], P[k][1], P[k][2] + z0 + dz],
          n = eins([I.P[i][0] + I.P[j][0] - A.P[i][0] - A.P[j][0], I.P[i][1] + I.P[j][1] - A.P[i][1] - A.P[j][1], 0]);
        vier(N, fein ? L.wand.stoff : blech, [s(I.P, i, 0), s(I.P, j, 0), s(I.P, j, h), s(I.P, i, h)], n, { farbe: fein ? heller(L.wand.farbe, 0.8) : grau }); // prettier-ignore
        vier(N, blech, [s(A.P, i, h + 0.03), s(A.P, j, h + 0.02), s(I.P, j, h), s(I.P, i, h)], [0, 0, 1], { farbe: grau }); // prettier-ignore
        vier(N, blech, [s(A.P, i, h - 0.06), s(A.P, j, h - 0.06), s(A.P, j, h + 0.02), s(A.P, i, h + 0.03)], mal(n, -1), { farbe: grau }); // prettier-ignore
      });
    }
  }

  // ---------------- lines along the edges, put together where they go straight on ----------------
  function zuege(D, arten, wo) {
    const S = [];
    for (const f of D.mit)
      f.P.forEach((a, i) => {
        const k = f.K[i];
        if (!arten.includes(k.art) || (k.g >= 0 && k.f !== f.i) || k.zu) return;
        S.push({ a, b: f.P[(i + 1) % f.P.length], k, f: f.i, K: [k] });
      });
    for (let neu = true; neu;) {
      neu = false;
      for (let i = 0; i < S.length && !neu; i++)
        for (let j = 0; j < S.length && !neu; j++) {
          if (i === j) continue;
          const p = S[i],
            q = S[j],
            u = eins(minus(p.b, p.a)),
            passt = (x, y) => hypot(...minus(x, y)) < 0.03;
          if (passt(p.b, q.a) && punkt(u, eins(minus(q.b, q.a))) > 0.9995) p.b = q.b;
          else if (wo === 'egal' && passt(p.b, q.b) && punkt(u, eins(minus(q.a, q.b))) > 0.9995) p.b = q.a;
          else if (wo === 'egal' && passt(p.a, q.a) && punkt(u, eins(minus(q.a, q.b))) > 0.9995) p.a = q.b;
          else continue;
          p.K.push(...q.K);
          S.splice(j, 1);
          neu = true;
        }
    }
    return S.filter(s => hypot(...minus(s.b, s.a)) > 0.25);
  }

  // ---------------- gutters and downpipes ----------------
  function rinnen(N, D, z0, boden, L) {
    const R = D.neben ? 0.05 : 0.065,
      P = D.grundriss;
    if (abs(D.flaeche(P)) < 9) return;
    for (const s of zuege(D, ['traufe'])) {
      const l = hypot(...minus(s.b, s.a)),
        t = eins(minus(s.b, s.a));
      if (l < 1.2 || abs(t[2]) > 0.06) continue;
      const o = [t[1], -t[0], 0], // outwards
        A = plus(plus([s.a[0], s.a[1], s.a[2] + z0 - 0.045], o, R + 0.012), t, -0.03),
        B = plus(plus([s.b[0], s.b[1], s.b[2] + z0 - 0.045], o, R + 0.012), t, 0.03),
        n = 7,
        ring = (M, r) =>
          Array.from({ length: n + 1 }, (_, i) => {
            const w = (PI * i) / n;
            return plus(plus(M, o, r * cos(w)), [0, 0, -1], r * sin(w));
          }),
        nor = Array.from({ length: n + 1 }, (_, i) => plus(mal(o, cos((PI * i) / n)), [0, 0, -1], sin((PI * i) / n)));
      const a = ring(A, R),
        b = ring(B, R),
        a1 = ring(A, R - 0.008),
        b1 = ring(B, R - 0.008);
      for (let i = 0; i < n; i++) {
        const m = plus(nor[i], nor[i + 1]);
        vier(N, 'zink', [a[i], b[i], b[i + 1], a[i + 1]], m, { farbe: ZINK, n: [nor[i], nor[i], nor[i + 1], nor[i + 1]] }); // prettier-ignore
        const r = nor.map(q => mal(q, -1));
        vier(N, 'zink', [a1[i], b1[i], b1[i + 1], a1[i + 1]], mal(m, -1), { farbe: heller(ZINK, 0.55), n: [r[i], r[i], r[i + 1], r[i + 1]] }); // prettier-ignore
      }
      // the rolled front rim, the ends, the straps that carry it
      N.rohr('zink', [plus(A, o, R), plus(B, o, R)], 0.009, { n: 5, farbe: ZINK });
      for (const [M, w] of [
        [A, -1],
        [B, 1],
      ]) {
        const q = ring(M, R),
          c = mal(t, w);
        for (let i = 1; i < n; i++) {
          const T = [q[0], q[i], q[i + 1]];
          if (punkt(normale(T), c) < 0) T.reverse();
          N.dreieck('zink', T[0], T[1], T[2], { farbe: ZINK });
        }
      }
      const zahl = max(2, ceil(l / 0.9));
      for (let i = 0; i <= zahl; i++) {
        const M = plus(A, minus(B, A), 0.04 + (0.92 * i) / zahl),
          q = ring(M, R + 0.004),
          b2 = mal(t, 0.014);
        for (let j = 0; j < n; j += 1)
          vier(N, 'zink', [plus(q[j], b2, -1), plus(q[j], b2), plus(q[j + 1], b2), plus(q[j + 1], b2, -1)], plus(nor[j], nor[j + 1]), { farbe: heller(ZINK, 0.8) }); // prettier-ignore
      }
      // downpipes at the corners of the house (both ends of a long gutter)
      if (!boden) continue;
      const ecken = [];
      for (const k of s.K) {
        if (k.seite < 0) continue;
        const p = P[k.seite],
          q = P[(k.seite + 1) % P.length];
        for (const [e, w] of [
          [p, 1],
          [q, -1],
        ])
          // prettier-ignore
          if (min(hypot(k.a[0] - e[0], k.a[1] - e[1]), hypot(k.b[0] - e[0], k.b[1] - e[1])) < 0.3 && gewoelbt(P, w > 0 ? k.seite : (k.seite + 1) % P.length)) // prettier-ignore
            ecken.push({ e, w, tief: boden(e[0], e[1]) });
      }
      if (!ecken.length) continue;
      ecken.sort((x, y) => x.tief - y.tief);
      for (const E of l > 11 ? ecken.slice(0, 2) : ecken.slice(0, 1)) {
        const r = D.neben ? 0.035 : 0.045,
          w = plus([E.e[0], E.e[1], 0], [t[0], t[1], 0], 0.22 * E.w), // on the wall
          an = plus(w, o, r + 0.035), // the pipe's axis at the wall
          weitO = max(0, punkt(minus(A, w), o)), // how far out the gutter hangs
          g = plus(w, o, weitO),
          zr = A[2] - R + 0.01,
          zw = min(zr - 0.12, zr - max(0.1, weitO * 0.75)),
          zb = boden(an[0], an[1]);
        if (zw < zb + 0.6) continue;
        N.rohr('zink', [[g[0], g[1], zr], [g[0], g[1], zr - 0.07], [an[0], an[1], zw], [an[0], an[1], zw - 0.12], [an[0], an[1], zb - 0.1]], r, { n: 8, farbe: ZINK }); // prettier-ignore
        for (let h = zb + 0.45; h < zw - 0.3; h += 1.9)
          N.rohr('zink', [[an[0], an[1], h], [an[0], an[1], h + 0.035]], r + 0.006, { n: 8, farbe: heller(ZINK, 0.8) }); // prettier-ignore
      }
    }
  }
  const gewoelbt = (P, i) => {
    const a = P[(i + P.length - 1) % P.length],
      b = P[i],
      c = P[(i + 1) % P.length];
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0;
  };

  // ---------------- the same for houses further away: a few faces each ----------------
  function einfach(N, D, z0, haut, ton, boden) {
    for (const s of zuege(D, ['first', 'grat'], 'egal')) {
      const t = eins(minus(s.b, s.a)),
        q = eins([t[1], -t[0], 0]),
        auf = kreuz(q, t),
        [a, b] = [s.a, s.b].map(p => plus([p[0], p[1], p[2] + z0], auf, 0.07));
      for (const w of [-1, 1])
        vier(N, haut, [a, b, plus(plus(b, q, 0.13 * w), auf, -0.13), plus(plus(a, q, 0.13 * w), auf, -0.13)], plus(auf, q, w), { farbe: heller(ton, 0.82) }); // prettier-ignore
    }
    if (D.neben) return;
    const P = D.grundriss,
      grau = farbe('#7f8587');
    let rohre = 0;
    for (const s of zuege(D, ['traufe'])) {
      const t = eins(minus(s.b, s.a)),
        o = [t[1], -t[0], 0];
      if (abs(t[2]) > 0.06 || hypot(...minus(s.b, s.a)) < 2) continue;
      const [a, b] = [s.a, s.b].map(p => [p[0], p[1], p[2] + z0 - 0.03]),
        [c, d] = [a, b].map(p => plus(p, o, 0.12));
      vier(N, 'dachholz', [hoch(c, -0.08), hoch(d, -0.08), hoch(d, 0.01), hoch(c, 0.01)], o, { farbe: grau });
      vier(N, 'dachholz', [a, b, hoch(d, -0.02), hoch(c, -0.02)], [0, 0, 1], { farbe: heller(grau, 0.45) });
      for (const k of s.K) {
        if (k.seite < 0 || !boden || rohre > 1) continue;
        const e = P[k.seite];
        if (min(hypot(k.a[0] - e[0], k.a[1] - e[1]), hypot(k.b[0] - e[0], k.b[1] - e[1])) > 0.3 || !gewoelbt(P, k.seite)) continue; // prettier-ignore
        const w = plus([e[0], e[1], 0], t, 0.25),
          m = plus(w, o, 0.05),
          u = boden(m[0], m[1]) - 0.1,
          h = a[2] - 0.35;
        if (h < u + 1) continue;
        rohre++;
        for (const x of [-1, 1])
          vier(N, 'dachholz', [[...plus(w, t, 0.05 * x).slice(0, 2), u], [...m.slice(0, 2), u], [...m.slice(0, 2), h], [...plus(w, t, 0.05 * x).slice(0, 2), h]], plus(o, t, x), { farbe: grau }); // prettier-ignore
      }
    }
  }

  // ---------------- ridge and hips: half-round tiles, each lying over the next ----------------
  function firste(N, D, z0, haut, ton) {
    const rund = /^(ziegel|ziegelgrau|eternit|dachschiefer)$/.test(haut),
      n = 6,
      f1 = heller(ton, 0.92);
    const Z = zuege(D, ['first', 'grat'], 'egal'),
      stueck = 0.4 * max(1, Z.reduce((q, s) => q + hypot(...minus(s.b, s.a)), 0) / 34); // (a large roof: fewer, longer pieces)
    for (const s of Z) {
      let [A, B] = [s.a, s.b].map(p => [p[0], p[1], p[2] + z0]);
      if (A[2] > B[2] + 0.02) [A, B] = [B, A]; // (from below: the upper tile lies over the lower one)
      const l = hypot(...minus(B, A)),
        t = eins(minus(B, A)),
        q = eins([t[1], -t[0], 0]),
        auf = kreuz(q, t),
        zahl = rund ? max(1, round(l / stueck)) : 1,
        r0 = D.neben ? 0.075 : 0.105,
        ring = (M, r) =>
          Array.from({ length: n + 1 }, (_, i) => {
            const w = -0.12 * PI + (1.24 * PI * i) / n,
              v = plus(mal(q, cos(w)), auf, sin(w));
            return [plus(M, v, r), v];
          });
      for (let i = 0; i < zahl; i++) {
        const a = plus(plus(A, t, (l * i) / zahl), auf, -0.035),
          b = plus(plus(A, t, (l * (i + 1)) / zahl + (rund ? 0.03 : 0)), auf, -0.035),
          x = ring(a, r0),
          y = ring(b, r0 * (rund ? 0.86 : 1)),
          k = 0.9 + 0.2 * h2(i, s.f + 3);
        for (let j = 0; j < n; j++) {
          vier(N, haut, [x[j][0], y[j][0], y[j + 1][0], x[j + 1][0]], plus(x[j][1], x[j + 1][1]), { farbe: heller(f1, k), n: [x[j][1], y[j][1], y[j + 1][1], x[j + 1][1]] }); // prettier-ignore
          if (rund && (i || abs(t[2]) > 0.02 || !i)) {
            const m = ring(a, r0 - 0.022);
            vier(N, haut, [x[j][0], x[j + 1][0], m[j + 1][0], m[j][0]], mal(t, -1), { farbe: heller(f1, 0.55 * k) });
          }
        }
        if (i === zahl - 1)
          for (let j = 1; j < n; j++) {
            const T = [y[0][0], y[j][0], y[j + 1][0]];
            if (punkt(normale(T), t) < 0) T.reverse();
            N.dreieck(haut, T[0], T[1], T[2], { farbe: heller(f1, 0.7) });
          }
      }
    }
  }
  // ---------------- valleys: a sheet that both faces run into ----------------
  function kehlen(N, D, z0) {
    for (const f of D.mit)
      f.P.forEach((a, i) => {
        const k = f.K[i];
        if (k.art !== 'kehle') return;
        const b = f.P[(i + 1) % f.P.length],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.3) return;
        const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
          m = 0.1,
          an = p => [p[0] + n[0] * m, p[1] + n[1] * m, p[2] + (f.e[0] * n[0] + f.e[1] * n[1]) * m];
        N.viereck('zink', ...[a, b, an(b), an(a)].map(p => [p[0], p[1], p[2] + z0 + 0.012]), { farbe: heller(ZINK, 0.62) }); // prettier-ignore
      });
  }
  // ---------------- the ends of the rafters under the eaves ----------------
  function sparren(N, D, z0, holz) {
    for (const s of zuege(D, ['traufe'])) {
      const l = hypot(...minus(s.b, s.a)),
        f = D.flaechen[s.f],
        Q = D.mit[s.f].P,
        t = eins(minus(s.b, s.a)),
        n = [-t[1], t[0], 0],
        m = f.e[0] * n[0] + f.e[1] * n[1],
        weit = D.ueberstand(s.k);
      if (l < 1.5 || weit < 0.25 || m <= 0) continue;
      const rein = eins([n[0], n[1], m]),
        lang = (weit + 0.05) * hypot(1, m),
        quer = kreuz(t, rein),
        zahl = max(2, round(l / 0.78));
      for (let i = 0; i <= zahl; i++) {
        const p = plus(s.a, minus(s.b, s.a), 0.02 + (0.96 * i) / zahl);
        if (
          ![-0.2, 0.2].every(q =>
            D.innen(Q, p[0] + t[0] * q + n[0] * (weit + 0.2), p[1] + t[1] * q + n[1] * (weit + 0.2))
          )
        )
          continue; // (not through a hip) prettier-ignore
        const M = plus(plus([p[0], p[1], p[2] + z0 - D.dicke], rein, lang / 2 + 0.05), quer, -0.05);
        N.kasten('dachholz', M, mal(rein, lang / 2), mal(t, 0.04), mal(quer, 0.06), { farbe: heller(holz, 0.9), ohne: 'A+ C+', u: quer }); // prettier-ignore
      }
    }
  }

  // ---------------- chimney ----------------
  // where it stands: beside the highest, longest ridge, near the high side of a lean-to roof, in the middle of the largest face otherwise
  function kaminplatz(D, W, a, b) {
    const F = zuege(D, ['first'], 'egal')
        .map(q => ({ a: q.a, b: q.b, l: hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) }))
        .filter(q => q.l > 1.5)
        .sort((p, q) => q.l + 3 * q.a[2] - p.l - 3 * p.a[2])[0],
      H = D.kanten.filter(k => k.art === 'hochkante' && k.l > 1.5).sort((p, q) => q.l - p.l)[0],
      G = D.flaechen.reduce((p, q) => (D.flaeche(q.P) > D.flaeche(p.P) ? q : p)),
      R = F || H || { a: G.P[0], b: G.P[1] },
      t = eins([R.b[0] - R.a[0], R.b[1] - R.a[1], 0]),
      q = [-t[1], t[0], 0];
    for (let versuch = 0; versuch < 8; versuch++) {
      const w = W(),
        s = W() < 0.5 ? -1 : 1;
      let M;
      if (F) {
        const o = F.l * (0.22 + 0.24 * w),
          x = W() < 0.5 ? o : F.l - o;
        M = [F.a[0] + t[0] * x + q[0] * s * (b + 0.24), F.a[1] + t[1] * x + q[1] * s * (b + 0.24)];
      } else if (H) {
        const x = H.l * (0.15 + 0.7 * w);
        M = [H.a[0] + t[0] * x + q[0] * 0.7, H.a[1] + t[1] * x + q[1] * 0.7];
      } else {
        const K = [0, 1].map(k => G.P.reduce((z, p) => z + p[k], 0) / G.P.length);
        M = [K[0] + (w - 0.5) * 2.4, K[1] + (W() - 0.5) * 2.4];
      }
      const ecke = (x, y) => [M[0] + t[0] * x + q[0] * y, M[1] + t[1] * x + q[1] * y],
        E = [ecke(-a, -b), ecke(a, -b), ecke(a, b), ecke(-a, b)].map(p => [p[0], p[1], D.hoehe(p[0], p[1])]),
        z = E.map(p => p[2]);
      if (z.every(Number.isFinite) && max(...z) - min(...z) < (F || H ? 1.1 : 0.25)) return { M, t, q, ecke, E };
    }
    return null;
  }
  function kamin(N, D, L, z0, fein, W, belegt) {
    const a = 0.3 + 0.08 * W(),
      b = 0.22,
      ort = kaminplatz(D, W, a, b);
    if (!ort) return;
    const { M, t, q, ecke, E } = ort;
    const unten = min(...E.map(p => p[2])) - 0.3,
      oben = max(D.first, ...E.map(p => p[2])) + (D.flach ? 0.9 : 0.55 + 0.35 * W()),
      art = W(),
      dunkel = L.dach.stoff === 'schiefer' || (L.dach.stoff === 'ziegel' && art < 0.16),
      stoff = fein ? (dunkel ? 'dachschiefer' : art < 0.62 ? 'kamin' : 'putz') : 'dachholz',
      f = dunkel ? farbe('#54585d') : art < 0.62 ? farbe(['#8d4a35', '#a0573f', '#7c4030'][floor(W() * 3)]) : farbe('#cbc3b4'), // prettier-ignore
      mitte = (x, y) => [M[0], M[1], (x + y) / 2 + z0];
    belegt.push([M[0], M[1], 1.1]);
    N.kasten(stoff, mitte(unten, oben), mal(t, a), mal(q, b), [0, 0, (oben - unten) / 2], { farbe: f, ohne: 'C-' });
    if (!fein) return;
    // a slab with a drip, two flues, the sheet around its foot
    N.kasten('zink', mitte(oben, oben + 0.07), mal(t, a + 0.06), mal(q, b + 0.06), [0, 0, 0.035], { farbe: farbe('#8f8b83') }); // prettier-ignore
    for (const x of [-0.42, 0.42]) {
      const p = ecke(a * x, 0);
      N.rohr('zink', [[p[0], p[1], oben + z0 + 0.05], [p[0], p[1], oben + z0 + 0.2]], 0.085, { n: 10, farbe: farbe('#6e4a3a'), zu: true }); // prettier-ignore
    }
    const g = 0.012,
      auf = (x, y, h) => {
        const p = ecke(x, y);
        return [p[0], p[1], D.hoehe(p[0], p[1]) + z0 + h];
      };
    for (const [x0, y0, x1, y1, n] of [
      [-1, -1, 1, -1, mal(q, -1)],
      [1, -1, 1, 1, t],
      [1, 1, -1, 1, q],
      [-1, 1, -1, -1, mal(t, -1)],
    ]) {
      const i0 = auf(x0 * (a + g), y0 * (b + g), 0.17),
        i1 = auf(x1 * (a + g), y1 * (b + g), 0.17),
        u0 = auf(x0 * (a + g), y0 * (b + g), 0.01),
        u1 = auf(x1 * (a + g), y1 * (b + g), 0.01),
        s0 = auf(x0 * (a + 0.15), y0 * (b + 0.15), 0.014),
        s1 = auf(x1 * (a + 0.15), y1 * (b + 0.15), 0.014);
      if (![i0, i1, s0, s1].every(p => Number.isFinite(p[2]))) continue;
      vier(N, 'zink', [u0, u1, i1, i0], n, { farbe: heller(ZINK, 0.85) });
      vier(N, 'zink', [s0, s1, u1, u0], [0, 0, 1], { farbe: heller(ZINK, 0.85) });
    }
  }

  // ---------------- windows in the roof, solar panels ----------------
  function fenster(N, D, L, z0, W, belegt) {
    const wohnen = !/scheune|kirche|gewerbe|halle|turm|garage|schuppen/.test(String(L.art));
    const F = D.flaechen
      .filter(f => f.m > 0.5 && f.m < 2.2 && D.flaeche(f.P) > 12)
      .sort((a, b) => D.flaeche(b.P) - D.flaeche(a.P))
      .slice(0, 3);
    if (!wohnen || !F.length) return;
    const passt = (f, M, U, V, a, b, luft) => {
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        // prettier-ignore
        const p = plus(plus(M, U, x * (a + luft)), V, y * (b + luft));
        if (!D.innen(f.P, p[0], p[1])) return false;
        if (abs(D.hoehe(p[0], p[1]) - p[2]) > 0.02) return false; // (something stands above it: a dormer)
      }
      return belegt.every(q => hypot(q[0] - M[0], q[1] - M[1]) > q[2] + a);
    };
    const lage = f => {
      const n = eins([-f.e[0], -f.e[1], 1]),
        [U, V] = BAUNETZ.achsen(n),
        u = f.P.map(p => punkt(p, U)),
        v = f.P.map(p => punkt(p, V));
      return { n, U, V, u0: min(...u), u1: max(...u), v0: min(...v), v1: max(...v), c: punkt(f.P[0], n) };
    };
    const an = (Q, u, v) => plus(plus(mal(Q.U, u), Q.V, v), Q.n, Q.c);
    // solar panels on the side that sees the sun – nobody guesses them: they stand on a roof when the packet says so
    W(); // (a fixed row of chance: the windows stay where they were)
    if (L.solar) {
      const f = F.find(g => g.e[1] > 0.3 * g.m) || null; // it falls to the south
      if (f) {
        const Q = lage(f),
          nu = min(9, floor((Q.u1 - Q.u0 - 1.6) / 1.06)),
          nv = min(3, floor((Q.v1 - Q.v0 - 1.4) / 1.74)),
          neu = [];
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) {
            const M = an(Q, (Q.u0 + Q.u1) / 2 + (i - (nu - 1) / 2) * 1.06, Q.v1 - 1.5 - j * 1.74);
            if (!passt(f, M, Q.U, Q.V, 0.51, 0.85, 0.25)) continue;
            const m = [M[0], M[1], M[2] + z0];
            N.kasten('dachglas', plus(m, Q.n, 0.11), mal(Q.U, 0.51), mal(Q.V, 0.85), mal(Q.n, 0.02), { farbe: farbe('#1b2433'), ohne: 'C-' }); // prettier-ignore
            neu.push([M[0], M[1], 0.9]);
          }
        belegt.push(...neu);
      }
    }
    const zahl = 1 + floor(W() * 2.4);
    for (let i = 0, da = 0; i < 9 && da < zahl; i++) {
      const f = F[floor(W() * min(2, F.length))],
        Q = lage(f),
        a = 0.39,
        b = W() < 0.7 ? 0.59 : 0.7,
        M = an(Q, Q.u0 + (Q.u1 - Q.u0) * (0.16 + 0.68 * W()), Q.v0 + (Q.v1 - Q.v0) * 0.52);
      if (!passt(f, M, Q.U, Q.V, a, b, 0.45)) continue;
      da++;
      belegt.push([M[0], M[1], 1.1]);
      const m = [M[0], M[1], M[2] + z0];
      N.kasten('zink', plus(m, Q.n, 0.012), mal(Q.U, a + 0.1), mal(Q.V, b + 0.1), mal(Q.n, 0.012), { farbe: DUNKEL, ohne: 'C-' }); // prettier-ignore
      N.kasten('zink', plus(m, Q.n, 0.045), mal(Q.U, a), mal(Q.V, b), mal(Q.n, 0.045), { farbe: DUNKEL, ohne: 'C-' });
      const g = plus(m, Q.n, 0.092),
        u = W() < 0.45 ? 1000 : 0, // (a lit room)
        E = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // prettier-ignore
      N.viereck('dachglas', ...E.map(([x, y]) => plus(plus(g, Q.U, x * (a - 0.06)), Q.V, y * (b - 0.08))), {
        farbe: GLAS,
        uv: E.map(([x, y]) => [u + x, y > 0 ? 1 : 0]),
      });
    }
  }
  return { male, STOFFE, vier, rausch };
})();
