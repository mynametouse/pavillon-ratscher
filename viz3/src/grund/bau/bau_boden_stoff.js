// ===================== bau3d: what the ground is made of (BODENSTOFFE) =====================
// The table of materials of bau_boden.js. Lawn, gravel, soil and water have programs of their own (made in the browser only); the rest are pictures of today's planner.
import { LAUBREIN } from '../../garden/laub_jahr_rein.js';
import { STRASSENHAUT } from './bau_strasse_glsl.js';
export const BODENSTOFFE = (() => {
  const RAUSCH = `
float boH( vec2 p ) { vec3 a = fract( vec3( p.xyx ) * 0.1031 ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
float boN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( boH( i ), boH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( boH( i + vec2( 0.0, 1.0 ) ), boH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
const mat2 boA = mat2( 0.8, -0.6, 0.6, 0.8 ), boB = mat2( 0.6, 0.8, -0.8, 0.6 );
`;
  const umbau = (m, schluessel, U, teile) => {
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + RAUSCH + teile.kopf);
      for (const k of [
        'map_fragment',
        'color_fragment',
        'normal_fragment_maps',
        'roughnessmap_fragment',
        'aomap_fragment',
      ])
        if (teile[k] !== undefined) sh.fragmentShader = sh.fragmentShader.replace(`#include <${k}>`, teile[k]);
    };
    m.customProgramCacheKey = () => schluessel;
    return m;
  };

  // ---------------- lawn and meadow (after garden/boden_glsl.js: dry and lush places, clover, moss, the grain from the photo at two sizes) ----------------
  function wiese(S, THREE) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true, map: S.bild(S.datei('lawn', 0), { farbe: true }), normalMap: S.bild(S.datei('lawn', 1)) }), // prettier-ignore
      U = { uJahr: { value: new THREE.Vector4(1.15, 1.03, 0.55, 0) }, uDuerr: { value: 0.6 } };
    S.beiZeit(({ tag }) => {
      const B = LAUBREIN.boden(tag);
      U.uJahr.value.set(B.ton[0], B.ton[1], B.ton[2], B.k);
      U.uDuerr.value = tag < 130 ? 0.35 : tag < 215 ? 0.35 + (0.65 * (tag - 130)) / 85 : Math.max(0.35, Math.min(1, 1 - (0.65 * (tag - 235)) / 45)); // prettier-ignore
    });
    return umbau(m, 'bau-wiese', U, {
      kopf: `uniform vec4 uJahr; uniform float uDuerr;`,
      map_fragment: `{
  vec2 q = vMapUv, w = q / 1.4; float d = length( vViewPosition ), fw = length( fwidth( q ) );
  vec3 n = vec3( boN( q * 0.23 + 3.7 ), boN( boA * q * 1.1 ), mix( boN( boB * q * 4.3 ), 0.5, smoothstep( 0.06, 0.2, fw ) ) );
  n.y = mix( n.y, 0.5, smoothstep( 0.3, 0.9, fw ) );
  float weit = 0.6 * boN( q * 0.041 + 11.3 ) + 0.4 * boN( boA * q * 0.012 + 5.1 );
  vec3 c = mix( texture2D( map, w ).rgb, texture2D( map, boA * w * 0.87 + 0.17 ).rgb, smoothstep( 0.35, 0.65, n.x ) );
  c = mix( c, texture2D( map, boB * w * 0.37 + 0.43 ).rgb, 0.6 * smoothstep( 4.0, 14.0, d ) );
  vec3 korn = c / max( textureLod( map, vec2( 0.5 ), 12.0 ).rgb, vec3( 0.015 ) );
  vec3 t = vec3( 0.134, 0.188, 0.033 );
  float f = ( weit - 0.5 ) * 1.5 + ( n.x - 0.5 ) * 0.7 + ( n.y - 0.5 ) * 0.45, trocken = clamp( f, 0.0, 1.0 ) * uDuerr, feucht = clamp( - f, 0.0, 1.0 );
  t = mix( t, vec3( 0.222, 0.206, 0.066 ), 0.8 * trocken );
  t = mix( t, vec3( 0.066, 0.120, 0.020 ), 0.6 * feucht );
  float klee = smoothstep( 0.54, 0.74, 0.42 * n.x + 0.4 * n.y + 0.18 * n.z + 0.05 );
  t = mix( t, vec3( 0.088, 0.152, 0.033 ), 0.6 * klee );
  t *= mix( vec3( 0.87, 0.9, 0.86 ), vec3( 1.14, 1.1, 1.05 ), smoothstep( 0.15, 0.85, 0.45 * n.y + 0.55 * n.z ) );
  // far from the property: fields and meadows, each a little different (a backdrop)
  float fern = smoothstep( 150.0, 330.0, length( q ) );
  if ( fern > 0.0 ) { vec2 u = boB * q + 14.0 * vec2( boN( q * 0.02 ), boN( q * 0.02 + 40.0 ) ), z = vec2( 85.0, 150.0 ), i = floor( u / z ), r = min( fract( u / z ), 1.0 - fract( u / z ) ) * z;
    float a = boH( i + 3.1 ), b = boH( i.yx + 17.9 );
    vec3 fe = mix( vec3( 0.8, 0.92, 0.75 ), vec3( 1.3, 1.1, 1.0 ), a ); fe = mix( fe, vec3( 1.75, 1.18, 1.35 ), step( 0.78, b ) );
    t *= mix( vec3( 1.0 ), fe * mix( 0.72, 1.0, smoothstep( 0.0, 3.0 + 0.8 * fw, min( r.x, r.y ) ) ), 0.8 * fern ); }
  float g = dot( t, vec3( 0.2126, 0.7152, 0.0722 ) ), k = clamp( uJahr.a * 1.25 - 0.25 * n.y - 0.15 * n.x * ( 1.0 - uJahr.a ), 0.0, 1.0 );
  t = mix( t, uJahr.rgb * g * 1.12, 0.86 * k );
  diffuseColor.rgb *= t * vec3( 0.95, 0.95, 0.8 ) * pow( max( korn, vec3( 0.02 ) ), vec3( mix( 1.35, 0.9, smoothstep( 20.0, 90.0, d ) ) ) );
}`,
    });
  }

  // ---------------- gravel, soil, sand: a photo of the grain with its height; the edge frays: the nearer to it, the higher a grain has to stand ----------------
  //   kachel: metres of a picture, ton: factor on its colour, saum: width of the thinning edge, moos: green and humus between the grains at the edge, hoehe: 1 – the picture has the height in its alpha
  const LOSE = {
    kies: { bild: 'natur/kies', kachel: 1.1, ton: [0.74, 0.7, 0.62], saum: 0.26, moos: 0.75, hoehe: 1 },
    splitt: { bild: 'natur/splitt', kachel: 1, ton: [1, 1, 1], saum: 0.2, moos: 0.6, hoehe: 1 },
    mulch: { bild: 'natur/mulch', kachel: 1.2, ton: [1, 1, 1], saum: 0.24, moos: 0.4, hoehe: 1 },
    erde: { bild: 'natur/erde', kachel: 1.4, ton: [0.86, 0.83, 0.78], saum: 0.3, moos: 0.7, hoehe: 1 },
    bett: { bild: 'natur/kies', kachel: 1.5, ton: [0.42, 0.4, 0.33], saum: 0, moos: 0, hoehe: 1 },
    sand: { bild: 'natur/kies', kachel: 0.32, ton: [1.3, 1.05, 0.74], saum: 0.16, moos: 0.25, hoehe: 1, relief: 0.35 },
    acker: { bild: 'natur/erde', kachel: 1.9, ton: [0.78, 0.76, 0.7], saum: 0.5, moos: 0.6, hoehe: 1, furchen: 1 },
    wald: { bild: 'tex/forestfloor', art: 'jj', kachel: 3, ton: [0.4, 0.47, 0.42], saum: 0.9, moos: 0.8, hoehe: 0 },
    gras: { gras: 1, saum: 0.42 },
  };
  function lose(S, THREE, name) {
    const E = LOSE[name],
      ext = E.art === 'jj' ? ['jpg', 'jpg'] : ['webp', 'webp'],
      U = { uLo: { value: new THREE.Vector4(E.kachel, E.saum || 1e-3, E.moos, E.hoehe) }, uTon: { value: new THREE.Vector3(...E.ton) }, uJahr: { value: 0 } }, // prettier-ignore
      m = new THREE.MeshStandardMaterial({
        roughness: 0.96,
        metalness: 0,
        vertexColors: true,
        map: S.bild(`${E.bild}_col.${ext[0]}`, { farbe: true }),
        normalMap: S.bild(`${E.bild}_nrm.${ext[1]}`),
      });
    m.normalScale.setScalar(E.relief ?? 1);
    S.beiZeit(({ tag }) => (U.uJahr.value = LAUBREIN.boden(tag).k));
    return umbau(m, 'bau-lose' + (E.furchen ? '-furchen' : ''), U, {
      kopf: `uniform vec4 uLo; uniform vec3 uTon; uniform float uJahr; float loM = 0.0;`,
      map_fragment: `{
  vec2 q = vMapUv, w = q / uLo.x; float fw = length( fwidth( q ) );
  vec4 a = texture2D( map, w ), b = texture2D( map, vec2( - w.y, w.x ) * 0.71 + 0.37 );
  float n1 = boN( q * 0.9 + 1.7 ), n2 = mix( boN( boA * q * 3.9 ), 0.5, smoothstep( 0.08, 0.3, fw ) ), n3 = mix( boN( boB * q * 11.0 ), 0.5, smoothstep( 0.03, 0.1, fw ) );
  loM = smoothstep( 0.42, 0.6, n1 + ( b.a - a.a ) * 0.3 * uLo.w );
  vec4 c = mix( a, b, loM );
  c.rgb = mix( c.rgb, textureLod( map, vec2( 0.5 ), 12.0 ).rgb, 0.8 * smoothstep( 0.03, 0.14, fw / uLo.x ) );
  float h = uLo.w > 0.5 ? clamp( ( c.a - 0.35 ) / 0.65, 0.0, 1.0 ) : clamp( dot( c.rgb, vec3( 1.4 ) ), 0.0, 1.0 );
  float s = vColor.g + ( ( n1 - 0.5 ) * 0.5 + ( n2 - 0.5 ) * 0.42 + ( n3 - 0.5 ) * 0.2 ) * uLo.y, duenn = uLo.y < 0.01 ? 0.0 : 1.0 - smoothstep( 0.0, uLo.y, s );
  if ( duenn > 0.0 && h < duenn * 1.04 - 0.03 ) discard;
  c.rgb *= uTon * vColor.r * mix( 0.9, 1.1, n1 ) * ( 0.6 + 0.66 * h );
  float gruen = uLo.z * smoothstep( 0.0, 0.9, duenn + 0.35 * ( n2 - 0.5 ) ) * ( 1.0 - 0.7 * h );
  c.rgb = mix( c.rgb, mix( vec3( 0.075, 0.095, 0.022 ), vec3( 0.1, 0.085, 0.045 ), uJahr ), gruen );
  ${E.furchen ? 'c.rgb *= 0.78 + 0.34 * smoothstep( -0.6, 0.8, sin( q.x * 8.4 + 0.5 * n1 ) );' : ''}
  diffuseColor.rgb *= c.rgb;
}`,
      color_fragment: '',
      normal_fragment_maps: `{ vec2 w = vNormalMapUv / uLo.x;
  vec3 a = texture2D( normalMap, w ).xyz * 2.0 - 1.0, b = texture2D( normalMap, vec2( - w.y, w.x ) * 0.71 + 0.37 ).xyz * 2.0 - 1.0;
  vec3 mapN = mix( a, vec3( b.y, - b.x, b.z ), loM ); mapN.xy *= normalScale; normal = normalize( tbn * mapN ); }`,
    });
  }
  // a mown or a taller piece of lawn, a trodden strip: the lawn itself in another tone, its edge fading into the rest
  function gras(S, THREE, name) {
    const m = wiese(S, THREE),
      alt = m.onBeforeCompile;
    m.transparent = true;
    m.depthWrite = false;
    m.onBeforeCompile = (sh, r) => {
      alt(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.r * vec3( 1.0, 1.0, 0.98 ); diffuseColor.a = smoothstep( 0.0, 0.4, vColor.g + 0.25 * ( boN( vMapUv * 2.7 ) - 0.5 ) );`); // prettier-ignore
    };
    m.customProgramCacheKey = () => 'bau-gras';
    return m;
  }

  // ---------------- what has been laid: the picture, and slow patches over it so that it does not repeat ----------------
  // verband: [length, width, joint] of a stone (m) in half bond: every stone has its own tone, the picture gives only the grain; no picture of stones repeats
  function fest(E) {
    const V = E.verband,
      z = v => v.toFixed(4);
    return (S, THREE, name) => {
      const m = new THREE.MeshStandardMaterial({
        color: E.farbe || '#ffffff',
        roughness: E.rau ?? 1,
        metalness: 0,
        vertexColors: true,
        map: S.gelegt(S.datei(E.tex, 0), { farbe: true }, E.kachel, E.dreh),
        normalMap: S.gelegt(S.datei(E.tex, 1), {}, E.kachel, E.dreh),
        roughnessMap: E.matt ? null : S.gelegt(S.datei(E.tex, 2), {}, E.kachel, E.dreh),
      });
      m.normalScale.setScalar(E.relief ?? 1);
      const teile = {
        kopf: V
          ? `vec2 feR = vec2( 0.0 ), feId = vec2( 0.0 ); float feNah = 0.0; // feR: towards the nearest edge of the stone, where it is worn round
vec4 feStein( vec2 q ) { // x tone, y joint 0 … 1, zw the direction of the edge
  float zeile = floor( q.y / ${z(V[1])} ), x = q.x / ${z(V[0])} + 0.5 * mod( zeile, 2.0 ) + 0.03 * boH( vec2( zeile, 3.1 ) );
  vec2 id = vec2( floor( x ), zeile ), p = vec2( fract( x ) * ${z(V[0])}, q.y - zeile * ${z(V[1])} ), m = vec2( ${z(V[0] / 2)}, ${z(V[1] / 2)} ), r = m - abs( p - m );
  float fw = length( fwidth( q ) ), nah = 1.0 - smoothstep( ${z(V[1] * 0.35)}, ${z(V[1])}, fw ), rand = min( r.x, r.y );
  float w = max( 0.9 * fw, 0.0025 ), fuge = mix( ${z((V[2] * 2) / V[1] + (V[2] * 2) / V[0])}, ( 1.0 - smoothstep( ${z(V[2])}, ${z(V[2])} + w, rand ) ) * min( 1.0, ${z(V[2] * 3.2)} / ( ${z(V[2] * 1.6)} + w ) ), nah );
  vec2 e = ( r.x < r.y ? vec2( sign( p.x - m.x ), 0.0 ) : vec2( 0.0, sign( p.y - m.y ) ) ) * ( 1.0 - smoothstep( ${z(V[2])}, ${z(V[2] * 3.2)}, rand ) ) * nah;
  feId = id; feNah = nah;
  return vec4( mix( 1.0, ${z(1 - (E.stein ?? 0.17))} + ${z(2 * (E.stein ?? 0.17))} * boH( id ), nah ), fuge, e ); }`
          : E.kopf || '',
        map_fragment: `${V ? 'vec4 st = feStein( vMapUv * vec2( ' + E.kachel.map(z) + ' ) ); feR = st.zw + 0.05 * feNah * ( vec2( boH( feId + 3.7 ), boH( feId + 9.1 ) ) - 0.5 );\n  diffuseColor.rgb *= textureGrad( map, vMapUv + 0.37 * floor( 16.0 * vec2( boH( feId + 1.3 ), boH( feId + 5.9 ) ) ), dFdx( vMapUv ), dFdy( vMapUv ) ).rgb;' : '#include <map_fragment>'}
  { vec2 q = vMapUv * vec2( ${E.kachel[0].toFixed(3)}, ${E.kachel[1].toFixed(3)} ); float a = boN( q * 0.31 + 2.1 ), b = boN( boA * q * 1.7 ), c = boN( boB * q * 0.07 );
  ${E.mehr || ''}
  diffuseColor.rgb *= mix( vec3( ${(1 - (E.fleck ?? 0.16)).toFixed(3)} ), vec3( ${(1 + (E.fleck ?? 0.16)).toFixed(3)} ), 0.45 * a + 0.3 * b + 0.25 * c );
  ${V ? 'diffuseColor.rgb = mix( diffuseColor.rgb * st.x * mix( vec3( 1.0 ), vec3( 1.05, 1.0, 0.94 ), ( boH( feId + 7.7 ) - 0.3 ) * feNah ), vec3( 0.05, 0.047, 0.038 ), 0.86 * st.y );' : ''} }`,
      };
      if (E.kopf) teile.color_fragment = '';
      if (V)
        teile.normal_fragment_maps = `{ vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0; mapN.xy *= normalScale; mapN.xy += 0.55 * feR; normal = normalize( tbn * mapN ); }`; // prettier-ignore
      return umbau(m, 'bau-fest-' + name, {}, teile);
    };
  }

  // ---------------- water: dark, still, it mirrors the sky the flatter one looks at it ----------------
  function wasser(S, THREE) {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.07, metalness: 0, transparent: true, vertexColors: true, envMapIntensity: 1.9 }), // prettier-ignore
      U = { uUhr: { value: 0 }, uAus: { value: new THREE.Vector2(1e6, 2e6) } };
    // (aus: [from, to] metres from the middle: there it fades away over a land that has the water in its own picture, grund/ferne/)
    S.beiZeit(z => {
      U.uUhr.value = z.uhr || 0;
      if (z.aus) U.uAus.value.set(...z.aus);
    });
    // (the ripples need a frame of their own: uv along the water in metres)
    m.defines = { USE_UV: '' };
    return umbau(m, 'bau-wasser', U, {
      kopf: `uniform float uUhr; uniform vec2 uAus;
float waH( vec2 p ) { return boN( p * vec2( 1.1, 2.6 ) - vec2( uUhr * 0.35, 0.0 ) ) * 0.6 + boN( boA * p * vec2( 3.1, 5.0 ) - vec2( uUhr * 0.6, uUhr * 0.1 ) ) * 0.3 + boN( boB * p * 9.0 + uUhr * 0.4 ) * 0.1; }`,
      color_fragment: `{ float tief = vColor.r; vec3 klar = mix( vec3( 0.075, 0.42, 0.5 ), vec3( 0.011, 0.042, 0.043 ), vColor.g );
  diffuseColor.rgb = mix( vec3( 0.045, 0.05, 0.032 ), klar, tief ); diffuseColor.a = mix( 0.3, 0.86, smoothstep( 0.0, 1.0, tief ) );
  vec3 ort = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; diffuseColor.a *= 1.0 - smoothstep( uAus.x, uAus.y, max( abs( ort.x ), abs( ort.z ) ) ); }`,
      normal_fragment_maps: `{ vec2 p = vUv; float e = 0.03, k = 0.075 * ( 1.0 - smoothstep( 0.08, 0.5, length( fwidth( p ) ) ) );
  float h = waH( p ); vec2 g = vec2( waH( p + vec2( e, 0.0 ) ) - h, waH( p + vec2( 0.0, e ) ) - h ) / e;
  vec3 up = normal, r = normalize( dFdx( vViewPosition ) ), s = normalize( cross( up, r ) ); normal = normalize( up + k * ( g.x * r + g.y * s ) ); }`,
    });
  }

  // ---------------- blades, reeds, perennials: plain colours that turn to straw in winter ----------------
  function halm(S, THREE) {
    const m = new THREE.MeshStandardMaterial({
        roughness: 0.85,
        metalness: 0,
        vertexColors: true,
        side: THREE.DoubleSide,
      }),
      U = { uJahr: { value: 0 } };
    S.beiZeit(({ tag }) => (U.uJahr.value = LAUBREIN.schilf(tag)));
    return umbau(m, 'bau-halm', U, {
      kopf: 'uniform float uJahr;',
      color_fragment: `diffuseColor.rgb *= mix( vColor, vec3( 0.42, 0.33, 0.19 ) * ( 0.55 + 1.6 * dot( vColor, vec3( 0.3, 0.6, 0.1 ) ) ), 0.85 * uJahr );`,
      normal_fragment_maps: 'normal = normalize( vNormal );', // (a blade is lit alike from both sides)
    });
  }

  const STOFFE = {
    halm: { mach: halm, schatten: false },
    wiese: { mach: wiese },
    // (the colours of a road say where on it one is, bau_boden.js fest)
    asphalt: { mach: fest({ tex: 'asphalt', matt: true, rau: 0.93, relief: 0.6, kachel: [2.5, 2.5], farbe: '#ffffff', fleck: 0.22, kopf: STRASSENHAUT('bo'), mehr: 'diffuseColor.rgb = boStrasse( ( diffuseColor.rgb * 1.5 + 0.012 ) * vec3( 1.02, 1.0, 0.95 ), q, vColor, length( fwidth( q ) ) );' }) }, // prettier-ignore
    pflaster: { mach: fest({ tex: 'concrete', kachel: [2, 2], farbe: '#ffffff', fleck: 0.14, relief: 0.8, stein: 0.2, verband: [0.2, 0.1, 0.0035], mehr: `diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.33, 0.305, 0.27 ), 0.6 );` }) }, // prettier-ignore
    platten: { mach: fest({ tex: 'concrete', kachel: [2, 2], farbe: '#e9e4da', fleck: 0.1, relief: 0.8, stein: 0.22, verband: [0.55, 0.4, 0.004], mehr: `diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.4, 0.36 ), 0.42 );` }) }, // prettier-ignore
    bord: { mach: fest({ tex: 'concrete', kachel: [2, 2], farbe: '#ffffff', fleck: 0.12, mehr: 'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.5 ), 0.5 );' }) }, // prettier-ignore
    bohlen: { mach: fest({ tex: 'deck', kachel: [1, 1], fleck: 0.14 }) },
    // (the plaster of the houses is there already; the grain of the stone is reckoned)
    bachstein: { mach: fest({ tex: 'plaster_ext', kachel: [0.9, 0.9], fleck: 0.2, relief: 1.4, mehr: `diffuseColor.rgb *= vec3( 0.39, 0.375, 0.285 ) * mix( 0.62, 1.42, 0.6 * boN( q * 23.0 ) + 0.4 * boN( boA * q * 61.0 ) );` }) }, // prettier-ignore
    wasser: { mach: wasser, schatten: false, zuletzt: 1 },
    gras: { mach: gras, schatten: false },
  };
  for (const n in LOSE) if (!STOFFE[n]) STOFFE[n] = { mach: lose, schatten: false };
  return STOFFE;
})();
