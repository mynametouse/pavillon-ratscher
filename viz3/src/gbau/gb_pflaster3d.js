// ===================== v65 dinge: paving, drawn (GBPFLASTER3D) =====================
// One program for all paving of gb_pflaster.js ('wegflur-pflaster'). The surface is a flat net whose picture coordinate is metres of the bond; every pixel works out
// which stone it lies on, how far it is from its edges and which joint is next. So a stone is as sharp as the screen, no two are alike and nothing repeats, on a
// path as in a yard of two hundred square metres. What is finer than a pixel is averaged by reckoning, not by chance: a joint covers the share of the pixel it
// takes (box filter), beyond that the bond runs into its mean tone – no moiré from the bird's eye, no shimmer when one walks.
// A stone: one of three tones, lighter or darker by a hair, clouded in itself (clinker more, from the fire), a chamfered and a little worn edge, tilted by a
// degree. A joint: sand, where feet and wheels run it stays clean, at the sides and in the damp places moss. The lattice of the grass pavers: openings with grass
// and soil in them, worn where wheels run.
//   GBPFLASTER3D.mat(key, rauschen)   the material of 'weg_pf_…'; rauschen(): the soft noise of gb_weg3d.js (r broad, g edge, b crumbs, a moss)
//   GBPFLASTER3D.KOPF, .FARBE …       the parts of the program (the test reads them)
import * as THREE from 'three';
import { ANISO, patchSV } from '../core/assets.js';
import { GBPFLASTER } from './gb_pflaster.js';
export const GBPFLASTER3D = (() => {
  // ---------------- the grain of a stone's surface: rg its slope, b light and dark grains, a pores; 256 pixels = 26 cm, without a seam ----------------
  function kornbild(N = 256) {
    let seed = 90127;
    const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
      H = new Float32Array(N * N),
      T = new Float32Array(N * N).fill(0.5),
      W = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) W[i] = r();
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let s = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += W[((y + j + N) % N) * N + ((x + i + N) % N)] * (i || j ? 0.09 : 0.28); // prettier-ignore
        H[y * N + x] = s;
      }
    const fleck = (n, r0, r1, hoch, ton) => {
      for (let q = 0; q < n; q++) {
        const cx = r() * N,
          cy = r() * N,
          rad = r0 + (r1 - r0) * r() * r(),
          h = hoch * (0.5 + r()),
          t = ton * (r() - 0.45),
          R = Math.ceil(rad);
        for (let j = -R; j <= R; j++)
          for (let i = -R; i <= R; i++) {
            const d = Math.hypot(i, j) / rad;
            if (d >= 1) continue;
            const k = ((Math.floor(cy) + j + N) % N) * N + ((Math.floor(cx) + i + N) % N),
              f = 1 - d * d;
            H[k] += h * f;
            T[k] += t * Math.min(1, f * 2.5);
          }
      }
    };
    fleck(1500, 1, 3.4, 0.22, 0.55); // grains of sand and grit that show at the surface
    fleck(420, 1, 2.2, -0.9, -0.3); // pores
    const px = new Uint8Array(N * N * 4),
      b = v => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const k = y * N + x,
          dx = H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)],
          dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
        px[k * 4] = b(0.5 - dx * 0.5);
        px[k * 4 + 1] = b(0.5 - dy * 0.5);
        px[k * 4 + 2] = b(T[k] + (H[k] - 0.5) * 0.5);
        px[k * 4 + 3] = b(H[k] * 0.6 + 0.2);
      }
    return { n: N, px };
  }
  let KORN = null;
  function korn() {
    if (KORN) return KORN;
    const B = kornbild();
    KORN = new THREE.DataTexture(B.px, B.n, B.n, THREE.RGBAFormat, THREE.UnsignedByteType);
    KORN.wrapS = KORN.wrapT = THREE.RepeatWrapping;
    KORN.magFilter = THREE.LinearFilter;
    KORN.minFilter = THREE.LinearMipmapLinearFilter;
    KORN.generateMipmaps = true;
    KORN.anisotropy = ANISO;
    KORN.needsUpdate = true;
    KORN.name = 'pflaster-korn';
    return KORN;
  }

  // ---------------- the program ----------------
  // pfA: a stone's length and width with its joint, half the joint, the kind of bond (gb_pflaster.js STEIN); pfB: the row along the edge: along, across; how wide the
  // chamfer is; clinker (1) or concrete; pfC …: its three tones; pfK: how far one stone differs from the next, how clouded it is in itself, grain
  const KOPF = `uniform sampler2D wgRausch;
uniform vec4 pfA, pfB;
uniform vec3 pfC1, pfC2, pfC3, pfK;
vec2 pfN = vec2( 0.0 );
float pfTief = 0.0, pfBlank = 0.0;
float pfH( vec2 p ) { vec3 a = fract( vec3( p.xyx ) * 0.1031 ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
// which stone: p from its middle, h half its size, id its number (the same sum as bond() in gb_pflaster.js)
void pfStein( vec2 q, vec4 A, out vec2 p, out vec2 h, out vec2 id ) {
  if ( A.w > 0.5 && A.w < 1.5 ) {
    float n = floor( A.x / A.y + 0.5 ); vec2 c = floor( q / A.y ); float m = mod( c.x - c.y, 2.0 * n );
    if ( m < n ) { id = vec2( c.x - m, c.y ); p = q - A.y * ( id + vec2( 0.5 * n, 0.5 ) ); h = vec2( 0.5 * n, 0.5 ) * A.y; }
    else { id = vec2( c.x, c.y + m - n - ( n - 1.0 ) ); p = q - A.y * ( id + vec2( 0.5, 0.5 * n ) ); h = vec2( 0.5, 0.5 * n ) * A.y; id += 0.5; }
  } else {
    float z = floor( q.y / A.y ), x = q.x / A.x + ( A.w > 1.5 ? 0.333333 : 0.5 ) * mod( z, 2.0 );
    id = vec2( floor( x ), z ); p = vec2( ( fract( x ) - 0.5 ) * A.x, ( q.y / A.y - z - 0.5 ) * A.y ); h = 0.5 * A.xy;
  }
}
`;
  const FARBE = `if ( vColor.a < 0.4985 ) discard;   // here it gives way to another covering
{ bool rnd = vNormalMapUv.x > 500.0;   // the row along the edge
  vec2 q = rnd ? vNormalMapUv - vec2( 1000.0, 0.0 ) : vNormalMapUv, p, h, id;
  vec4 A = rnd ? vec4( pfB.xy, pfA.z, 0.0 ) : pfA;
  pfStein( q, A, p, h, id );
  if ( rnd ) id += 517.0;
  vec2 gx = dFdx( vNormalMapUv ), gy = dFdy( vNormalMapUv ), w = max( abs( gx ) + abs( gy ), vec2( 0.0006 ) );   // what a pixel covers, along and across
  float wm = max( w.x, w.y ), fern = smoothstep( 0.35, 1.1, max( w.x / ( 2.0 * h.x ), w.y / ( 2.0 * h.y ) ) );
  float s = ( vColor.a - 0.5 ) * 1.2, tritt = vColor.b / max( vColor.r, 0.001 ), wagen = step( 0.99, tritt );   // metres inside the edge, how much it is walked or (1 added) driven on
  tritt = max( 0.0, tritt - wagen );
  vec4 weit = texture2D( wgRausch, q * 0.21 + 0.13 ), fein = texture2D( wgRausch, q * 2.9 );
  float h1 = pfH( id + 1.7 ), h2 = pfH( id.yx + 9.3 ), h3 = pfH( id + 23.9 );
  float rand = 1.0 - smoothstep( 0.0, 0.55, s + ( weit.r - 0.5 ) * 0.5 );
  float moos = smoothstep( 0.5, 0.74, weit.a + 0.3 * rand - 0.5 * tritt + ( fein.b - 0.5 ) * 0.4 );

  // the joint: worn edges, moss that swells over them; its share of the pixel
  float g = A.z + 0.0013 * moos * ( 1.0 - fern );
  vec2 r = h - abs( p ) + ( fein.b - 0.5 ) * 0.0021;
  vec2 f = clamp( min( r + 0.5 * w, vec2( g ) ) - max( r - 0.5 * w, vec2( - g ) ), vec2( 0.0 ), w ) / w;
  f = mix( f, g / h, smoothstep( vec2( 0.6 ), vec2( 1.2 ), w / ( 2.0 * h ) ) );
  float fuge = 1.0 - ( 1.0 - f.x ) * ( 1.0 - f.y );

  // the stone: one of three tones, clouded
  vec4 wolke = texture2D( wgRausch, p * 2.1 + vec2( h1, h2 ) * 7.0 );
  vec3 c = mix( mix( pfC1, pfC2, smoothstep( 0.3, 0.62, h1 ) ), pfC3, smoothstep( 0.62, 0.88, h2 ) );
  float wo = ( wolke.g + 0.5 * wolke.r - 0.78 ) * 2.4 * pfK.y;
  c = mix( c, wo > 0.0 ? pfC3 * 1.06 : pfC2 * 0.92, clamp( abs( wo ), 0.0, 0.85 ) );
  // (fired clay: darker towards the ends, where it stood in the flame)
  if ( pfB.w > 0.5 ) c *= mix( 1.0, 0.62 + 0.38 * smoothstep( 0.0, 0.05, min( r.x, r.y ) + 0.05 * wolke.r ), step( 0.62, h3 ) );
  c *= 1.0 + pfK.x * ( h3 - 0.5 ) * 2.0;
  c = mix( c, ( pfC1 * 1.1 + pfC2 + pfC3 * 0.9 ) / 3.0, fern );
  vec4 ko = textureGrad( normalMap, q * 3.9 + vec2( h2, h3 ), gx * 3.9, gy * 3.9 );
  c *= 1.0 + ( ko.b - 0.5 ) * pfK.z;
  // dust ground in where one walks, a film of algae at the sides
  c = mix( c, vec3( dot( c, vec3( 0.33 ) ) ) * vec3( 1.1, 1.03, 0.92 ), 0.2 * tritt * ( 1.0 - wagen ) );
  c *= 1.0 - wagen * tritt * ( 0.1 + 0.12 * weit.g );   // (tyres leave their black)
  c *= mix( vec3( 1.0 ), vec3( 0.7, 0.76, 0.58 ), rand * ( 0.25 + 0.55 * weit.a ) );

  // the chamfer: it leans into the joint, light on the side of the sun
  vec2 nah = 1.0 - smoothstep( vec2( 0.003 ), vec2( 0.011 ), w );
  vec2 fa = ( 1.0 - smoothstep( vec2( g ), vec2( g + pfB.z ), r ) ) * nah;
  pfN = sign( p ) * fa * 0.62 + ( vec2( h1, h2 ) - 0.5 ) * 0.055 * ( 1.0 - fern ) + ( ko.rg - 0.5 ) * 1.1 * ( 1.0 - smoothstep( 0.002, 0.01, wm ) );
  c *= 1.0 - 0.2 * max( fa.x, fa.y );

  // sand in the joints, darker as it lies deep, soil and moss where nobody walks
  vec3 fu = mix( vec3( 0.27, 0.23, 0.165 ), vec3( 0.075, 0.064, 0.047 ), smoothstep( 0.25, 0.75, weit.b * 0.5 + 0.5 * rand + 0.25 - 0.3 * tritt ) );
  fu = mix( fu, mix( vec3( 0.05, 0.072, 0.018 ), vec3( 0.105, 0.135, 0.036 ), fein.r ), moos ) * ( 0.62 + 0.5 * fein.b );

  if ( pfA.w > 1.5 && ! rnd ) {
    // the lattice: like the squares of one colour on a chess board, a third of a stone further in every other row
    float z = mod( floor( q.y / A.y ), 2.0 ); vec2 t = vec2( q.x + 0.2 * z, q.y ) / 0.1, i = floor( t ), o = ( fract( t ) - 0.5 ) * 0.1, a = abs( o );
    float d1 = max( a.x, a.y ) - ${GBPFLASTER.LOCH[0].toFixed(4)}, d2 = ( a.x + a.y - ${GBPFLASTER.LOCH[1].toFixed(4)} ) * 0.7071, d = max( d1, d2 );
    d -= ( textureGrad( wgRausch, q * 5.3, gx * 5.3, gy * 5.3 ).g - 0.5 ) * 0.016 * ( 1.0 - tritt );   // (what is not driven on creeps over the rim)
    float da = step( mod( i.x + i.y, 2.0 ), 0.5 ), weg = smoothstep( 0.05, 0.16, wm );
    float offen = mix( da * clamp( 0.5 - d / max( wm, 0.0015 ), 0.0, 1.0 ), 0.42, weg );
    vec2 e = d1 > d2 ? ( a.x > a.y ? vec2( sign( o.x ), 0.0 ) : vec2( 0.0, sign( o.y ) ) ) : sign( o ) * 0.7071;
    pfN -= e * da * ( 1.0 - smoothstep( 0.0, 0.004, abs( d ) ) ) * 0.7 * ( 1.0 - weg ) * step( 0.0, d );
    // grass: each opening greener or drier, the blades as light and dark strokes, soil where the wheels run
    float hi = pfH( i + 3.3 ); vec2 mr = vec2( 13.0, 9.0 ), ms = vec2( 21.0, 7.0 );   // (inside a branch a picture is asked with its steps told: docs/planer/grafik.md)
    vec4 gr = textureGrad( wgRausch, q * mr + hi * 5.0, gx * mr, gy * mr ), gs = textureGrad( wgRausch, q.yx * ms + hi * 3.0, gx.yx * ms, gy.yx * ms );
    vec3 gc = mix( vec3( 0.1, 0.138, 0.03 ), vec3( 0.2, 0.192, 0.066 ), hi * 0.6 + 0.4 * weit.g ) * mix( 0.5 + gs.b, 1.0, weg );
    // (the wheels wear the middle of an opening bare, along its rim the grass holds out)
    float kahl = smoothstep( 0.5, 1.05, tritt * 0.86 + ( hi - 0.5 ) * 0.4 + ( gr.b - 0.5 ) * 0.7 + 0.5 * ( smoothstep( 0.0, 0.034, - d ) - 0.62 ) * ( 1.0 - weg ) );
    gc = mix( gc, vec3( 0.128, 0.094, 0.044 ) * ( 0.55 + 0.8 * gr.b ), kahl * 0.9 );
    gc *= mix( mix( 0.55, 1.0, smoothstep( 0.0, 0.014, - d ) ), 0.9, weg );
    fuge *= 1.0 - offen;
    c = mix( c, gc, offen ); pfN = mix( pfN, ( gs.bg - 0.5 ) * 0.9 * ( 1.0 - weg ), offen ); pfTief = offen;
  }
  c = mix( c, fu, fuge );
  pfN *= 1.0 - 0.8 * fuge;
  pfTief = max( pfTief, fuge ); pfBlank = tritt;
  diffuseColor.rgb *= c * vec3( vColor.r, vColor.g, vColor.g * vColor.g / max( vColor.r, 0.001 ) ) * ( 0.93 + 0.14 * weit.r );
  diffuseColor.a = 1.0; }`;
  const RAUH = `float roughnessFactor = mix( roughness - 0.05 * pfBlank, 1.0, 0.8 * pfTief );`,
    NORMALE = `normal = normalize( tbn * normalize( vec3( pfN, 1.0 ) ) );`;

  function mat(key, rauschen) {
    const S = GBPFLASTER.stoff(key);
    if (!S) return null;
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: korn(),
      vertexColors: true,
      roughness: S.matt,
      metalness: 0,
      envMapIntensity: 0.8,
    });
    // over the ground, as the other coverings (gb_weg3d.js flur)
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    m.name = key;
    const U = {
      pfA: { value: new THREE.Vector4(...S.stein) },
      pfB: { value: new THREE.Vector4(S.zeile[0], S.zeile[1], S.klinker ? 0.0035 : 0.0045, S.klinker ? 1 : 0) },
      pfC1: { value: new THREE.Vector3(...S.c[0]) },
      pfC2: { value: new THREE.Vector3(...S.c[1]) },
      pfC3: { value: new THREE.Vector3(...S.c[2]) },
      pfK: { value: new THREE.Vector3(S.streu, S.wolke, S.klinker ? 0.3 : 0.42) },
    };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, { wgRausch: { value: rauschen() } });
      sh.fragmentShader =
        KOPF +
        sh.fragmentShader
          .replace('#include <map_fragment>', '')
          .replace('#include <color_fragment>', FARBE)
          .replace('#include <roughnessmap_fragment>', RAUH)
          .replace('#include <normal_fragment_maps>', NORMALE);
    };
    m.customProgramCacheKey = () => 'wegflur-pflaster'; // (white under snow like the other ways, wet when it rains: wetter/wx_boden.js)
    m.userData.pflaster = U;
    return patchSV(m);
  }
  return { mat, kornbild, KOPF, FARBE, RAUH, NORMALE };
})();
if (typeof window !== 'undefined') window.GBPFLASTER3D = GBPFLASTER3D;
