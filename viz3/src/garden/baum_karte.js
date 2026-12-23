// ===================== v25-blick: a tree far off is one card that faces the viewer (BAUMKARTE) =====================
// Every wood one sees from the garden is cards: one picture a tree out of an atlas (world/ratscher.js, weltwald/, stadtgruen/, the towns, the
// Klinge's spruces in world/forest.js). They were crosses of two fixed planes, and a wood of them looked like painted paper: a plane seen at an
// angle is squeezed to a few pixels, the texture unit takes a small mip level for it and the crown is drawn as vertical smears; every crown had
// a dark rim (the atlas' clear colour, mixed in by the mip levels), all of them the same olive, lit alike from top to foot. Now
//   the place     (STELLE) the first plane of the cross turns to the viewer, the second folds up – one crown a tree instead of two slices, half
//                 the pixels. Nearer than 34 to 50 m the cross stands as before (a card that turns while one walks past it is worse). Seen from above
//                 the card leans back by six tenths of the angle: a wood from the balcony or the jetpack is crowns, not lines. Level planes (weltwald,
//                 suhl, the Klinge: the crown from above) stay level and open between 24 and 40° (seen from the side they were bright dashes across the wood); trees a car has
//                 tipped over stay as they lie
//   mirrored      every other tree (by its place): a row of oaks is not one oak
//   the picture   (BILD) the atlas is cleared to nothing (black, no alpha) and the colour divided by how much leaf there is: no rim at any size.
//                 A grain about a pixel and a half large, fixed to the card, stands for the leaves the mip levels average away (as garden/baum_licht.js
//                 does near by) – brighter, darker, and in the outline a leaf or a gap (TEST)
//   the light     (NORMAL, LICHT) a crown is a ball: its side towards the sun is lit, the other in shade, its top light, its foot under the boughs
//                 dark. The atlas itself is drawn under a sky (licht(): bright from above, dim from below): clumps with a light and a dark side
//   the tint      (ton()) lighter and darker, yellower and bluer greens from tree to tree
// No program more: the lines go into the card materials there are (keys 'geotree', 'forest_far'); no draw call more, beyond 50 m one plane a tree to fill instead
// of two. The atlas has 512 pixels a tree instead of 256 (phones: 256) and is stored as sRGB: 7 MB with its levels, before 1.7.
//   BAUMKARTE.stoff(mat, n)     patches a MeshStandardMaterial with map, alphaTest and the attribute aKind (which of the n columns), returns it
//   BAUMKARTE.licht()           the light an atlas is drawn under; faerbe(l, [r, g, b]) tints it (garden/dorf_jahr.js: the leaves' season)
//   BAUMKARTE.ziel(w, h)        the atlas' render target
//   BAUMKARTE.GRUND             its clear colour
//   BAUMKARTE.ton(c, hs, con)   the tint of a tree (hs 0 … 1 by its place, con: a conifer) into the THREE.Color c
import * as THREE from 'three';
export const BAUMKARTE = (() => {
  const OBEN = [1.22, 1.22, 1.2],
    UNTEN = [0.55, 0.58, 0.52];
  const VKOPF = 'varying vec4 vGt;\n';
  // (the line with aKind stays as it is: zukunft/zk_zeitwelt_hang.js puts its own kind there)
  const uv = n => `#include <uv_vertex>
  if ( fract( dot( instanceMatrix[ 3 ].xz, vec2( 0.731, 1.913 ) ) ) > 0.5 ) vMapUv.x = 1.0 - vMapUv.x;
  vMapUv.x = ( aKind + vMapUv.x ) / ${n.toFixed(1)};`;
  // vGt: the card's axis across (view space) times how far out (-1 … 1), and how far up (0 … 1; 2: a level plane)
  const STELLE = `#include <begin_vertex>
  {
    vec3 gtO = ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xyz, gtX = mat3( modelMatrix ) * instanceMatrix[ 0 ].xyz, gtZ = mat3( modelMatrix ) * instanceMatrix[ 2 ].xyz;
    vec2 gtE = normalize( gtX.xz ), gtG = normalize( gtZ.xz ), gtD = cameraPosition.xz - gtO.xz;
    float gtR = length( gtD ), gtS = length( gtX ), gtV = length( instanceMatrix[ 1 ].xyz );
    gtD /= max( gtR, 0.01 );
    vec2 gtQ = vec2( gtD.y, - gtD.x );
    bool gtB = abs( position.z ) > 0.01, gtL = gtB && abs( position.x ) > 0.01;
    float gtU = gtB ? - transformed.z : transformed.x, gtF = ! isOrthographic && abs( instanceMatrix[ 1 ].y ) > 0.98 * gtV ? smoothstep( 34.0, 50.0, gtR ) : 0.0;
    float gtA = isOrthographic ? 1.57 : atan( cameraPosition.y - gtO.y, gtR ); // (the plan looks straight down: there everything is as before)
    if ( gtL ) { vGt = vec4( 0.0, 0.0, 0.0, 2.0 ); transformed.xz *= smoothstep( 0.42, 0.7, gtA ); }
    else {
      float gtW = gtF * atan( gtE.x * gtQ.y - gtE.y * gtQ.x, dot( gtE, gtQ ) ), gtT = gtF * 0.62 * max( gtA - 0.2, 0.0 );
      vec2 gtN = mat2( cos( gtW ), sin( gtW ), - sin( gtW ), cos( gtW ) ) * gtE;
      if ( gtB ) { gtN = vec2( gtN.y, - gtN.x ); gtU *= 1.0 - gtF; }
      vec2 gtH = gtN * gtU - gtD * ( transformed.y * sin( gtT ) * gtV / max( gtS, 0.001 ) );
      transformed = vec3( dot( gtH, gtE ), transformed.y * cos( gtT ), dot( gtH, gtG ) );
      vGt = vec4( ( viewMatrix * vec4( gtN.x, 0.0, gtN.y, 0.0 ) ).xyz * 2.0 * gtU, position.y );
    }
  }`;
  const FKOPF = `varying vec4 vGt;
float gtHash( vec2 p ) { uvec2 q = uvec2( ivec2( p ) ) * uvec2( 1597334673u, 3812015801u ); return float( ( q.x ^ q.y ) * 1597334673u ) * 2.3283064e-10; }
`;
  const MARKE = '/* BAUMKARTE: the picture is read */'; // (who tints the picture itself puts its lines here)
  const BILD = `#include <map_fragment>
  diffuseColor.rgb /= max( sampledDiffuseColor.a, 0.04 );
  ${MARKE}
  vec2 gtT = vMapUv * vec2( textureSize( map, 0 ) ), gtI = dFdx( gtT ), gtJ = dFdy( gtT );
  float gtK = max( 0.5 * log2( max( dot( gtI, gtI ), dot( gtJ, gtJ ) ) + 1e-6 ) + 0.75, 0.0 ), gtF = fract( gtK );
  gtT *= exp2( - floor( gtK ) );
  float gtG = clamp( ( mix( gtHash( floor( gtT ) ), gtHash( floor( gtT * 0.5 ) ), gtF ) - 0.5 ) / sqrt( 1.0 - 2.0 * gtF + 2.0 * gtF * gtF ) + 0.5, 0.0, 1.0 );
  diffuseColor.rgb *= 0.72 + 0.56 * gtG;`;
  // (a share of what is left above alphaTest: the border's November of 1989 thins the crowns by raising it – grenzland/gl_1989_welt.js)
  const TEST = `if ( diffuseColor.a < alphaTest + 0.6 * ( 1.0 - alphaTest ) * ( 1.0 - gtG ) ) discard;`;
  const NORMAL = `#include <normal_fragment_begin>
  normal = normalize( vNormal );
  if ( vGt.w < 1.5 ) {
    vec3 gtC = normalize( vViewPosition ), gtS = gtC - normal * dot( gtC, normal );
    normal = normalize( vGt.xyz * 0.9 + normal * mix( 0.1, 1.2, smoothstep( 0.2, 1.0, vGt.w ) ) + gtS / max( length( gtS ), 0.001 ) * 0.75 );
  }
  nonPerturbedNormal = normal;`;
  const LICHT = `#include <lights_fragment_end>
  { float gtH = mix( 0.6, 1.0, smoothstep( 0.1, 0.8, vGt.w ) ); reflectedLight.directDiffuse *= 0.86 * gtH; reflectedLight.indirectDiffuse *= 0.66 * gtH; reflectedLight.indirectSpecular *= 0.2 * gtH; }`;
  function stoff(m, n) {
    m.onBeforeCompile = sh => {
      sh.vertexShader =
        'attribute float aKind;\n' +
        VKOPF +
        sh.vertexShader.replace('#include <uv_vertex>', uv(n)).replace('#include <begin_vertex>', STELLE);
      sh.fragmentShader =
        FKOPF +
        sh.fragmentShader
          .replace('#include <map_fragment>', BILD)
          .replace('#include <alphatest_fragment>', TEST)
          .replace('#include <normal_fragment_begin>', NORMAL)
          .replace('#include <lights_fragment_end>', LICHT);
    };
    return m;
  }
  function licht() {
    const l = new THREE.HemisphereLight(0xffffff, 0xffffff, Math.PI);
    faerbe(l, [1, 1, 1]);
    return l;
  }
  function faerbe(l, f) {
    l.color.setRGB(OBEN[0] * f[0], OBEN[1] * f[1], OBEN[2] * f[2]);
    l.groundColor.setRGB(UNTEN[0] * f[0], UNTEN[1] * f[1], UNTEN[2] * f[2]);
  }
  const ziel = (w, h) =>
    new THREE.WebGLRenderTarget(w, h, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      colorSpace: THREE.SRGBColorSpace, // (dark greens in eight linear bits are steps)
      anisotropy: 4, // (for the cross near by, whose planes are seen at an angle)
    });
  function ton(c, hs, con) {
    const a = (hs * 7.13) % 1,
      w = (((hs * 31.7) % 1) - 0.4) * (con ? 0.1 : 0.3),
      f = (0.78 + 0.4 * a) * (con ? 0.8 : 1);
    return c.setRGB(f * (1 + w), f * (1 + 0.28 * w), f * (1 - 0.55 * w));
  }
  return {
    stoff,
    licht,
    faerbe,
    ziel,
    ton,
    GRUND: 0x000000,
    MARKE,
    VKOPF,
    uv,
    STELLE,
    FKOPF,
    BILD,
    TEST,
    NORMAL,
    LICHT,
  };
})();
