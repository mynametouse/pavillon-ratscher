// ===================== feat/bewuchs: grass blades in rings around the camera, made on the graphics card (BWHALM) =====================
// Falko, 17.11.2026 20:19: the lawn is „noch 2D, komplett flach“; „Rasen, Gras, Wildblumen … wobei es trotzdem im Browser weiterhin
// flüssig laufen können soll“. Two rings follow the camera: near (to ~14 m) single curved blades of three triangles, in tiles of 1 m;
// beyond it (to ~40 m) simple blades of one triangle in tiles of 2 m, only where the grass is tall enough to show. A tile is one instance
// of a fixed patch of K blades (its pattern turned and mirrored by the tile's hash, so no grid shows); everything a blade needs it reads on
// the card at its foot: the kind of area and its vigour (BWKARTE's textures), its height today (the class table of BWPHAENO: grown since the
// field was cut, each field on its own day), the garden's mowing (GRASS.MOW: cut cells are short and carry the mower's stripe), the
// orthophoto (no blades where it is not green – paths, bare soil, roofs –, the colour leaning towards it), the wind (WXWIND, the same
// waves as the garden's lawn had) and the distance (blades shrink to nothing at a ring's edge – no popping). The processor only lists the
// tiles in view of each ring (nearest first) and their corner heights (KERN.ground, cached on a lattice) when the camera has moved or turned.
// One draw call per ring, one program per ring compiled at load (MeshStandardMaterial with patchSV like the other plants: sky
// visibility, baked light, the figures' shadows), receives the sun's shadow and casts none.
//   BWHALM.build(spec)   (re)make the rings for a tier: { near: { r, k }, mid: { r, k }, turf: { r, k } } (bewuchs.js picks it; turf: v25-blick,
//                        the short leaves that close the sward at one's feet)
//   BWHALM.update(force, dt) list the tiles for the camera now (cheap when nothing moved); dt the frame's seconds (the camera's speed)
//   BWHALM.U             the shared uniforms (class table, mowing, orthophoto, day, density)
//   BWHALM.stats()       { rings: [{ tiles, blades, tris }], blades, tris, z }
import * as THREE from 'three';
import { cam, scene } from '../core/head.js';
import { markDirty, patchSV } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { WXWIND } from '../wetter/wx_wind.js';
import { FOREST } from '../world/forest.js';
import { BWKARTE } from './bw_karte.js';
import { BWPHAENO } from './bw_phaeno.js';
import { BODENGLSL } from '../garden/boden_glsl.js'; // natur-boden
import { sun } from '../garden/env.js'; // v25-blick
export const BWHALM = (() => {
  const S = { rings: [], spec: null, z: new Map(), zq: 0, last: null, err: '' };
  // ---------- uniforms shared by the rings ----------
  const KT = new THREE.DataTexture(
    new Float32Array(BWPHAENO.TW * 32 * 4),
    BWPHAENO.TW,
    32,
    THREE.RGBAFormat,
    THREE.FloatType
  );
  KT.magFilter = KT.minFilter = THREE.NearestFilter;
  KT.generateMipmaps = false;
  KT.needsUpdate = true;
  const one = new THREE.DataTexture(new Uint8Array([255, 128, 0, 255]), 1, 1, THREE.RGBAFormat);
  one.needsUpdate = true;
  const U = {
    tBwK: { value: KT },
    tBwM: { value: one },
    uBwM: { value: new THREE.Vector4(0, 0, 0, 0) }, // x0, y0, 1/w, 1/h of the mowing grid (0: none)
    tBwF: { value: one },
    uBwF: { value: new THREE.Vector4(0, 0, 0, 0) }, // orthophoto box (as world/ratscher.js: ex − e0, ey − n0, 1/w), w = on
    uBwAB: { value: new THREE.Vector2(1, 0) },
    // natur-pfade: what feet did to the sward (gg/gg_pfade.js) – a texture over the garden's drawing: r trodden 0–1, gb the way the grass is bent, a dew
    // swept off; uBwTa, uBwTb: model point → its u, v (xyz), w of a: on, of b: dew lying; uBwTr: cos, sin of the garden's turn
    tBwT: { value: one },
    uBwTa: { value: new THREE.Vector4(0, 0, 0, 0) },
    uBwTb: { value: new THREE.Vector4(0, 0, 0, 0) },
    uBwTr: { value: new THREE.Vector2(1, 0) },
    uBwP: { value: new THREE.Vector4(150, 1, 0, 0) }, // day of year, density scale, snow lying (0–1), hoarfrost (0–1)
    uBwL: { value: new THREE.Vector2(0, 1) }, // v25-blick: where the sun (or the moon) stands, on the level, in model axes
    // stage 5a: the crops a field of each map class may carry (9, 19, 20, 21, 22): per class two vec4 (row, cumulative share) × 4
    uBwCr: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 2, 0, 2)) },
  };
  // the crop choices (BWPHAENO.cropChoice) into the uniform; the rows' heights for the tiles' test
  let CROPCH = {};
  function crops(ch) {
    CROPCH = ch || {};
    [9, 19, 20, 21, 22].forEach((c, i) => {
      const L = (CROPCH[c] || []).slice(0, 4);
      while (L.length && L.length < 4) L.push([L[L.length - 1][0], 2]);
      const a = U.uBwCr.value[i * 2],
        b = U.uBwCr.value[i * 2 + 1];
      if (!L.length) {
        a.set(0, 2, 0, 2);
        b.set(0, 2, 0, 2);
        return;
      }
      a.set(L[0][0], L[0][1], L[1][0], L[1][1]);
      b.set(L[2][0], L[2][1], L[3][0], 2);
    });
  }
  // stage 5a: a field of the crop classes of the maps (or unclear arable land, 9) carries one crop – the same over the field (~140 m, its
  // edges wavy), by the shares of its class. One text for the blades and the crops' plants (bw_blume.js: its own hash of the same formula).
  // bwCropRow: the plants of a crop sown in rows (k6.w of its row: the spacing, m) – the point onto the middle of its row, the rows of a
  // field all one way (its direction from the field's hash)
  const cropGlsl = h => `uniform vec4 uBwCr[ 10 ];
vec2 bwCropField( vec2 q ) { return floor( q / 140.0 + 0.35 * vec2( sin( q.y * 0.011 ), sin( q.x * 0.013 ) ) ); }
int bwCrop( int c, vec2 q ) {
  int i = c == 9 ? 0 : c - 18;
  float r = ${h}( bwCropField( q ) + 31.7 );
  vec4 a = uBwCr[ i * 2 ], b = uBwCr[ i * 2 + 1 ];
  if ( r <= a.y ) return int( a.x + 0.5 );
  if ( r <= a.w ) return int( a.z + 0.5 );
  if ( r <= b.y ) return int( b.x + 0.5 );
  return int( b.z + 0.5 );
}
vec2 bwCropRow( vec2 q, float sp ) {
  float a = ${h}( bwCropField( q ) + 5.3 ) * 3.14159;
  vec2 v = vec2( - sin( a ), cos( a ) );
  float s = dot( q, v );
  return q + v * ( ( floor( s / sp ) + 0.5 ) * sp - s );
}`;
  // feat/fotorealismus (foto-wald): under trees. One text for the blades and the plants (bw_blume.js, with its own hash):
  // bwField – the soft field a wood's herb layer stands in patches by (0 … 1; s: the patches' size in m, o: which field): the value
  //   noise at that size and, weaker, at about a third of it (ragged outlines); BWPHAENO.fieldT has its quantiles.
  // bwLight – what reaches a plant at q: x the share of the direct sun, y of the open sky, z the crowns over it (0–1, where known).
  //   In the forest at the Klinge (w: the tile lies in it – FOREST.owns, fill() below) from its canopy map, exactly as its ground
  //   takes it (world/forest.js S.LIGHT: the sun dimmed under the crowns, less of it inside the sun's shadow box, where the trees
  //   cast their own shadows); everywhere else the constants of the plant's kind of area (kl – a wood's floor: the row's k 7).
  // (fieldGlsl alone for the ground's shaders, bw_ferne.js: the same patches in the floor's colour far away)
  const fieldGlsl = h => `float bwFn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( ${h}( i ), ${h}( i + vec2( 1.0, 0.0 ) ), f.x ), mix( ${h}( i + vec2( 0.0, 1.0 ) ), ${h}( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float bwField( vec2 q, float s, vec2 o ) { return 0.7 * bwFn( q / s + o ) + 0.3 * bwFn( q / ( s * 0.37 ) + o.yx + 3.3 ); }`;
  const woodGlsl = h => `uniform sampler2D tCan; uniform vec4 bCan, uSunBox;
${fieldGlsl(h)}
vec3 bwLight( vec2 q, vec2 kl, float w ) {
  if ( w < 0.5 ) return vec3( kl, 0.0 );
  float can = texture( tCan, ( q - bCan.xy ) * bCan.zw ).r;
  float ob = max( smoothstep( uSunBox.z - 3.0, uSunBox.z, max( abs( q.x - uSunBox.x ), abs( q.y - uSunBox.y ) ) ), uSunBox.w );
  return vec3( 1.0 - 0.86 * can * ob, 1.0 - can, can );
}`;
  // the fragment shaders' lines after the lights (vL: bwLight's x, y): the sun dimmed, the sky's light less and green-brown – the
  // numbers of the forest's ground (world/forest.js S.LIGHT)
  const woodLight = vL =>
    `reflectedLight.directDiffuse *= ${vL}.x; reflectedLight.directSpecular *= ${vL}.x * ${vL}.x; reflectedLight.indirectDiffuse *= mix( vec3( 0.46, 0.5, 0.36 ), vec3( 1.0 ), ${vL}.y ); reflectedLight.indirectSpecular *= 0.2 + 0.8 * ${vL}.y;`;
  // the forest's canopy map and the sun's shadow box (its own uniforms – the same objects); without the forest: nothing lies in it
  const WU = (FOREST && FOREST.CU) || {
    tCan: { value: one },
    bCan: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSunBox: { value: new THREE.Vector4(0, 0, 16, 0.8) },
  };
  // ---------- the patch of one tile: K blades, each 5 vertices (near: two segments and the tip) or 3 (one triangle) ----------
  function mulberry(a) {
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function patch(K, near, cap, turf) {
    const V =
        near && !turf
          ? [
              [-1, 0],
              [1, 0],
              [-1, 0.45],
              [1, 0.45],
              [0, 1],
            ]
          : [
              [-1, 0],
              [1, 0],
              [0, 1],
            ],
      I = near && !turf ? [0, 1, 2, 1, 3, 2, 2, 3, 4] : [0, 1, 2],
      nv = V.length,
      R = mulberry(near ? 7331 + K : 9173 + K),
      // tufts: grass grows in clumps – C centres on a jittered grid, the blades of each around it, leaning out from it
      C = Math.max(1, Math.round(K / (near ? (turf ? 4 : 6) : 3))),
      m = Math.ceil(Math.sqrt(C)),
      cen = [];
    for (let c = 0; c < C; c++) cen.push([((c % m) + R()) / m, ((Math.floor(c / m) % m) + R()) / m]);
    const pos = new Float32Array(K * nv * 3),
      aB = new Float32Array(K * nv * 4),
      aV = new Float32Array(K * nv * 3),
      idx = new Uint32Array(K * I.length);
    for (let b = 0; b < K; b++) {
      // a blade of tuft b % C: within ~4 cm (near) of its centre, facing out from it; the thresholds in random order (thinning takes
      // blades evenly, whole tufts last); rR the facing (0–1 of a turn)
      const [cx, cy] = cen[b % C],
        a = R() * 6.2832,
        rr = (near ? 0.045 : 0.07) * Math.sqrt(R()),
        bx = (((cx + Math.cos(a) * rr) % 1) + 1) % 1,
        by = (((cy + Math.sin(a) * rr) % 1) + 1) % 1,
        rT = R(),
        rH = R(),
        rR = ((a + (R() - 0.5) * 0.9) / 6.2832 + 1) % 1;
      for (let v = 0; v < nv; v++) {
        const o = b * nv + v;
        aB.set([bx, by, rT, rH], o * 4);
        aV.set([V[v][0], V[v][1], rR], o * 3);
      }
      for (let k = 0; k < I.length; k++) idx[b * I.length + k] = b * nv + I[k];
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(aB, 4));
    g.setAttribute('aV', new THREE.BufferAttribute(aV, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const iT = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4),
      iU = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    iT.setUsage(THREE.DynamicDrawUsage);
    iU.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iT', iT);
    g.setAttribute('iU', iU);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e5, -1e5, -1e5), new THREE.Vector3(1e5, 1e5, 1e5));
    return { g, iT, iU, cap, tris: (I.length / 3) * K };
  }
  // natur-pfade: one text for the blades and the flowers (bw_blume.js) – x trodden 0–1, yz bent to where (model axes), w dew swept
  const trittGlsl = `uniform sampler2D tBwT; uniform vec4 uBwTa, uBwTb; uniform vec2 uBwTr;
vec4 bwTritt( vec2 q ) {
  if ( uBwTa.w < 0.5 ) return vec4( 0.0 );
  vec2 u = vec2( dot( uBwTa.xyz, vec3( q, 1.0 ) ), dot( uBwTb.xyz, vec3( q, 1.0 ) ) );
  if ( u.x <= 0.0 || u.y <= 0.0 || u.x >= 1.0 || u.y >= 1.0 ) return vec4( 0.0 );
  vec4 t = texture( tBwT, u );
  vec2 b = ( t.gb * 255.0 - 128.0 ) / 127.0;
  return vec4( t.r, uBwTr.x * b.x - uBwTr.y * b.y, uBwTr.y * b.x + uBwTr.x * b.y, t.a );
}`;
  // ---------- the blade in the vertex shader ----------
  const VS = `uniform highp sampler2D tBwK, tBwG, tBwS, tBwM, tBwF;
uniform vec4 uBwG, uBwS, uBwM, uBwF, uBwR, uBwP, uBwQ;
uniform vec2 uBwAB, uBwL;
uniform vec4 wxSw; uniform vec2 wxSwD; uniform vec2 wxGr;
attribute vec4 aB; attribute vec3 aV; attribute vec4 iT; attribute vec4 iU;
varying vec3 vBwC; varying vec2 vBwL;
float bwHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
${woodGlsl('bwHash')}
${trittGlsl}
float bwNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( bwHash( i ), bwHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( bwHash( i + vec2( 0.0, 1.0 ) ), bwHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
// the code (class | vigour << 5) at model point q: the site's (0.25 m) inside the modelled site, else the guide's (0.5 m)
float bwDing = 0.0; // natur-stauden: 1 before a door, round a step, under a table (bw_frei.js): short lawn
float bwCode( vec2 q, out float site ) {
  vec2 s = ( q - uBwS.xy ) * uBwS.zw;
  float c = 0.0; // (v25-fluss: one way out – Direct3D cannot follow several, X4000)
  site = 0.0;
  if ( s.x > 0.0 && s.y > 0.0 && s.x < 1.0 && s.y < 1.0 ) { site = 1.0; vec4 t = texture( tBwS, s ); bwDing = t.g; c = t.r; }
  else { vec2 g = ( q - uBwG.xy ) * uBwG.zw; if ( g.x > 0.0 && g.y > 0.0 && g.x < 1.0 && g.y < 1.0 ) c = texture( tBwG, g ).r; }
  return floor( c * 255.0 + 0.5 );
}
${BODENGLSL.TEXT}
float k0h( int c ) { return texelFetch( tBwK, ivec2( 0, c ), 0 ).y; }
${cropGlsl('bwHash')}
// the height of class c at q today: the stand uncut this year, or what has grown since this field was cut (its days from its hash)
float bwHeight( int c, vec2 q ) {
  vec4 k0 = texelFetch( tBwK, ivec2( 0, c ), 0 ), k1 = texelFetch( tBwK, ivec2( 1, c ), 0 ), k4 = texelFetch( tBwK, ivec2( 4, c ), 0 );
  float hs = k0.y, doy = uBwP.x, g = k0.z;
  float sc = k1.x > 0.5 && k1.x < 12.0 ? 17.0 : 65.0;
  vec2 fw = q / sc + 0.4 * vec2( sin( q.y * 0.043 ), sin( q.x * 0.037 ) );
  vec2 fc = floor( fw ) + float( c ) * 7.13;
  float fh = bwHash( fc ), fs = bwHash( fc + 17.7 );
  float h = hs;
  if ( k1.x > 0.5 ) {
    // mown every k1.x days between k1.y and k1.z, this field on its own day
    float a = k1.y + ( fh - 0.5 ) * 4.0;
    h = min( hs, k0.x + g * max( mod( doy - a + fh * k1.x, k1.x ), 0.05 ) );
  } else if ( k1.y > 0.5 ) {
    // cut on up to three days (± spread per field), each on its share of the fields
    float off = ( fh - 0.5 ) * 2.0 * k1.w, last = -1.0;
    if ( doy >= k1.y + off && fs < k4.y ) last = k1.y + off;
    if ( k1.z > 0.5 && doy >= k1.z + off && fs < k4.z ) last = k1.z + off;
    if ( k4.x > 0.5 && doy >= k4.x + off && fs < k4.w ) last = k4.x + off;
    if ( last > 0.0 ) h = min( hs, k0.x + g * ( doy - last ) );
  }
  return h;
}
void bwBlade( out vec3 P, out vec3 N ) {
  float Sz = iU.z;
  vec2 t0 = iT.xy;
  float th = bwHash( t0 * 0.731 + 3.1 );
  vec2 b = aB.xy;
  int sy = int( th * 8.0 );
  if ( ( sy & 1 ) == 1 ) b = b.yx;
  if ( ( sy & 2 ) == 2 ) b.x = 1.0 - b.x;
  if ( ( sy & 4 ) == 4 ) b.y = 1.0 - b.y;
  vec2 q = t0 + b * Sz;
  float zr = mix( mix( iT.z, iT.w, b.x ), mix( iU.x, iU.y, b.x ), b.y );
  float rT = fract( aB.z + th * 7.31 ), rH = fract( aB.w + th * 3.17 ), rR = fract( aV.z + th * 5.13 );
  vec2 cm = vec2( cameraPosition.x, - cameraPosition.z );
  float d = distance( q, cm );
  // a ring comes and goes by thinning (blades drop out evenly), the outermost also by shrinking into the ground
  float fade = smoothstep( uBwR.x, uBwR.y, d ) * ( 1.0 - smoothstep( uBwR.z, uBwR.w, d ) ) * uBwQ.z;
  // v25-blick: what has thinned out here is done with at once, before the maps are asked (the outer half of a ring holds most of its blades; no density is over 1.6)
  if ( rT > 1.6 * fade ) { P = vec3( q.x, zr - 0.05, - q.y ); N = vec3( 0.0, 1.0, 0.0 ); vBwC = vec3( 0.0 ); vBwL = vec2( 1.0 ); return; }
  float site;
  float code = bwCode( q, site );
  int cls = int( mod( code, 32.0 ) );
  if ( cls == 9 || ( cls >= 19 && cls <= 22 ) ) cls = bwCrop( cls, q );
  float vig = floor( code / 32.0 ) / 7.0;
  vec4 k2 = texelFetch( tBwK, ivec2( 2, cls ), 0 ), k3 = texelFetch( tBwK, ivec2( 3, cls ), 0 );
  vec4 k5 = texelFetch( tBwK, ivec2( 5, cls ), 0 ), k6 = texelFetch( tBwK, ivec2( 6, cls ), 0 );
  // the vigour of the place: a poor sward thinner (and lower), a rich one full
  float dens = k2.w * mix( k5.x, k5.y, vig ) * uBwP.y;
  // bare spots of the kind of area (their share of it, their size): no blades, a soft edge
  if ( k6.z > 0.0 ) dens *= smoothstep( k6.z - 0.025, k6.z + 0.025, bwNoise( q / max( k6.w, 0.15 ) + vec2( 23.7, 7.1 ) ) );
  // feat/fotorealismus (foto-wald): under trees – the grass of a wood's floor in patches of several metres with bare litter between
  // them (the field of its row), little of it under closed crowns; and the stand's light instead of the open sky's
  vec4 k7 = texelFetch( tBwK, ivec2( 7, cls ), 0 );
  vec3 wl = bwLight( q, k7.xy, iU.w );
  dens *= 1.0 - 0.5 * smoothstep( 0.72, 1.0, wl.z );
  if ( k7.z > 0.0 ) {
    dens *= smoothstep( k7.w - 0.05, k7.w + 0.05, bwField( q, k7.z, vec2( 23.7, 7.1 ) ) );
    // … and in tussocks: a thin sward of single blades everywhere stands like hairs on the litter – here whole tufts stand or are
    // missing (cells of a foot, turned and offset row by row: no grid shows), the root of the density each way
    vec2 qc = vec2( 0.8 * q.x + 0.6 * q.y, 0.8 * q.y - 0.6 * q.x ) / 0.31;
    qc.x += 0.5 * floor( qc.y );
    float dc = sqrt( clamp( dens, 0.0, 1.0 ) );
    dens = bwHash( floor( qc ) + 11.3 ) > dc ? 0.0 : dc;
  }
  vBwL = wl.xy;
  vec3 col = k2.rgb;
  // natur-boden: the garden's own lawn is not one carpet – worn where one walks, long where the mower does not get, clover, moss; its colour
  // is the ground's under it (garden/boden_glsl.js), so the blades end without a ring
  vec4 bM = vec4( 0.0, 0.0, 0.0, 0.502 ); vec3 bZ = vec3( 0.0 ), bN;
  if ( site > 0.5 && ( cls == 18 || cls == 1 ) ) {
    bM = boKarte( q );
    vec3 bt = boTon( q, bM, bZ, bN );
    dens = mix( dens, 1.0, 0.7 * bM.b ) * ( 1.0 - 0.85 * smoothstep( 0.25, 0.7, bM.g ) ) * ( 1.0 - 0.9 * bZ.y );
    col = mix( col * bt / ${BODENGLSL.BASIS}, bt * 1.12, 0.75 * ( 1.0 - uBoJ.w ) );
  }
  // the orthophoto at the foot (outside the modelled site): no blades where it is not green, the colour a little towards it
  // (feat/fotorealismus: not for a crop – its field is what the crop table says, whatever the photo showed there in its April; the
  // ground under it takes the crop's colours too, bw_ferne.js)
  float crop = cls >= ${BWPHAENO.CROP0} ? 1.0 : 0.0;
  if ( uBwF.w > 0.5 && site < 0.5 && crop < 0.5 ) {
    vec2 uv = vec2( uBwAB.x * q.x - uBwAB.y * q.y + uBwF.x, uBwAB.y * q.x + uBwAB.x * q.y + uBwF.y ) * uBwF.z;
    if ( uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0 ) {
      vec3 pc = texture( tBwF, uv ).rgb;
      float gr = clamp( ( pc.g - pc.r ) * 12.0 + 0.7, 0.0, 1.0 ), lp = dot( pc, vec3( 0.3, 0.59, 0.11 ) );
      dens *= smoothstep( 0.25, 0.8, gr ) * smoothstep( 0.012, 0.03, lp );
      col = mix( col, pc * ( dot( col, vec3( 0.3, 0.59, 0.11 ) ) / max( lp, 0.01 ) ), 0.3 );
    }
  }
  dens *= fade;
  float h = bwHeight( cls, q ) * mix( 0.55, 1.35, rH ) * mix( 0.72, 1.22, bwNoise( q * 0.37 + 5.3 ) ) * mix( k5.z, k5.w, vig );
  h *= ( 1.0 - 0.62 * smoothstep( 0.05, 0.6, bM.g ) ) * ( 1.0 + 0.8 * bM.b ) * ( 1.0 - 0.4 * bZ.x ) + ( h > 0.004 ? bM.b * mix( 0.05, 0.42, rH * ( 0.5 + 0.5 * rH ) ) * ( 1.0 - 0.5 * uBoJ.w ) : 0.0 ); // natur-boden
  if ( bwDing > 0.75 ) h = min( h, mix( 0.025, 0.07, rH ) ); // natur-stauden: trodden short
  if ( uBwQ.x > 0.5 ) h *= smoothstep( 0.0, 0.5, fade );
  // v25-blick: the turf – the low leaves the sward is closed with (uBwQ.y: this ring draws them). The few long blades above stood on a flat picture of grass
  // like hairs on felt; now thousands of short ones lie over each other every way, dark at the foot, light at the tip. Thinner over clover
  float turf = uBwQ.y, rL = fract( rH * 5.71 + rT * 3.3 );
  if ( turf > 0.5 ) { h = clamp( 0.5 * h + 0.012, 0.022, 0.13 ) * mix( 0.62, 1.3, rL ); dens *= 1.0 - 0.45 * bZ.x; }
  else if ( cls == 18 || cls == 1 || ( cls >= 15 && cls <= 17 ) ) dens *= mix( 0.42, 1.0, smoothstep( 0.02, 0.3, bM.b ) );
  // snow lying (wetter/wetter.js): the short grass under it, the tall sticks out of it, bowed
  h = max( 0.0, h - 0.07 * uBwP.z ) * ( 1.0 - 0.3 * uBwP.z );
  float stripe = 0.0;
  vec2 robLean = vec2( 0.0 ); // v25-roboter: pressed the way it drove
  if ( uBwM.z > 0.0 ) {
    vec2 mu = ( q - uBwM.xy ) * uBwM.zw;
    if ( mu.x > 0.0 && mu.y > 0.0 && mu.x < 1.0 && mu.y < 1.0 ) {
      vec4 mw = texture( tBwM, mu );
      h *= mix( 0.3, 1.0, max( mw.r, bM.b ) ); // natur-boden: the mower does not get to the wall
      stripe = ( mw.g * 2.0 - 1.0 ) * ( 1.0 - mw.r );
      // v25-roboter: the lanes of the robot mower, three to a stripe, straight whatever the grid; without lanes: here and there a track
      if ( mw.b > 0.99 ) stripe = 1.5 * ( bwNoise( q * vec2( 0.9, 2.3 ) + 11.7 ) - 0.5 ) * ( 1.0 - mw.r );
      else if ( mw.b > 0.0 ) {
        float ra = ( mw.b * 255.0 - 1.0 ) * 0.0174533, ru = q.x * cos( ra ) - q.y * sin( ra );
        stripe = clamp( 9.0 * sin( ru * 4.18879 ), - 1.0, 1.0 ) * ( 1.0 - mw.r );
        robLean = vec2( sin( ra ), cos( ra ) ) * stripe;
      }
    }
  }
  // natur-pfade: trodden – first lower and paler, then thinner, tuft by tuft, at last bare
  vec4 tr = bwTritt( q );
  float tt = tr.x <= 0.004 ? 0.0 : clamp( tr.x + ( bwNoise( q * 7.0 + 3.7 ) - 0.5 ) * 0.34 * smoothstep( 0.05, 0.3, tr.x ), 0.0, 1.0 );
  dens *= ( 1.0 - 0.45 * smoothstep( 0.1, 0.45, tt ) ) * ( 1.0 - smoothstep( 0.5, 0.86, tt ) );
  h *= 1.0 - 0.66 * smoothstep( 0.03, 0.45, tt );
  col = mix( col, vec3( 0.3, 0.27, 0.11 ) * mix( 0.8, 1.15, rH ), 0.62 * smoothstep( 0.06, 0.45, tt ) );
  if ( cls == 0 || rT > dens || h < 0.004 ) { P = vec3( q.x, zr - 0.05, - q.y ); N = vec3( 0.0, 1.0, 0.0 ); vBwC = vec3( 0.0 ); return; }
  float a = rR * 6.2832;
  vec2 dir = vec2( cos( a ), sin( a ) ), sd = vec2( - dir.y, dir.x );
  float t = aV.y;
  float w = k3.x * mix( 0.75, 1.35, fract( rH * 7.3 ) ) * ( Sz > 1.5 ? 1.7 : 1.0 ) * ( 1.0 + 0.5 * bM.b );
  float bend = k3.y * ( 0.45 + fract( rT * 13.1 ) ) * ( 1.0 + 0.5 * bM.b );
  float kurz = 1.0 - smoothstep( 0.1, 0.32, h );
  if ( turf > 0.5 ) { bend = mix( 0.5, 2.6, fract( rT * 13.1 ) ); w = mix( 0.0042, 0.0074, fract( rH * 7.3 ) ) * mix( 1.5, 1.0, kurz ); }
  else {
    bend *= 1.0 + 1.5 * kurz;   // (and the few that stand above it bow, none a needle)
    // tall grass: finer the nearer one looks (a blade a centimetre wide was a bamboo stick), one in four hangs over in a wide arc
    bend *= mix( 1.0, mix( 0.75, 2.7, smoothstep( 0.6, 1.0, fract( rT * 29.7 ) ) ), ( 1.0 - kurz ) * ( 1.0 - crop ) );
    w *= mix( 1.0, mix( 0.55, 1.0, smoothstep( 1.2, 7.0, d ) ), 1.0 - uBwQ.x );
  }
  vec2 wd = vec2( wxSwD.x, - wxSwD.y );
  float al = dot( q, wd );
  float wave = 0.62 + 0.38 * sin( wxSw.z * 1.9 - al * 0.7 ) * sin( wxSw.z * 0.73 - al * 0.23 + 1.3 );
  float wb = wxGr.x * wave + wxGr.y * sin( wxSw.z * 8.3 + q.x * 3.7 + q.y * 2.9 );
  float tb = min( 1.0, length( tr.yz ) ); // natur-pfade: pressed down by a foot, away from it
  vec2 lean = dir * bend * 0.6 + wd * wb * 1.4 * ( 1.0 - tb ) + tr.yz * 0.95 + robLean * 0.55;
  float ll = min( dot( lean, lean ), 1.0 );
  float zt = h * t * ( 1.0 - 0.3 * ll * t ) * ( 1.0 - 0.62 * tb );
  vec2 xy = q + lean * h * t * t + sd * aV.x * w * ( 1.0 - 0.8 * t ) * 0.5;
  if ( turf > 0.5 ) zt = max( zt, 0.004 * t );
  P = vec3( xy.x, zr + zt, - xy.y );
  // the blade's face, turned up a little more towards its tip (the light shades it blade by blade)
  // (a short sward faces the sky like the ground under it; tall grass stands, its sides shade it)
  float tall = smoothstep( 0.1, 0.5, h );
  // (feat/fotorealismus: a crop is a closed stand lit from above – its blades face the sky like the surface the ground shows of it
  // further away, or they would stand as dark hairs on it)
  // (v25-blick: a short blade is lit as the ground it closes, or it stands there dark; the turf's leaves a little each their own way)
  // v25-blick: a blade is thin, the sun shines through it. Lit from its front alone, half of a tall stand stood before the light as black sticks. So the light
  // finds every one of them; from the side away from the sun one sees what comes through the leaf, a little darker and yellower
  float duenn = tall * ( 1.0 - crop );
  vec2 nd = dir - 2.0 * min( dot( dir, uBwL ), 0.0 ) * duenn * uBwL;
  N = normalize( mix( vec3( nd.x, 0.0, - nd.y ), vec3( 0.0, 1.0, 0.0 ), turf > 0.5 ? 0.76 : mix( mix( mix( 0.55, 0.86, kurz ), 0.22, tall ), 0.66, crop ) + ( 0.28 - 0.18 * kurz ) * t ) );
  // a little variety, a few dry blades in tall grass, darker at the foot (the sward shades itself), the mower's stripe, seed heads
  col *= mix( 0.78, 1.14, fract( rH * 3.7 + th ) );
  col *= mix( vec3( 1.0 ), dot( nd, cm - q ) < 0.0 ? vec3( 0.84, 0.8, 0.5 ) : vec3( 0.9 ), duenn );
  float dry = step( 1.0 - ( k0h( cls ) > 0.2 ? 0.1 : 0.025 ), fract( rH * 11.3 + th * 2.1 ) );
  col = mix( col, vec3( 0.34, 0.29, 0.12 ), dry * 0.8 );
  // (a crop's foot: dark close by, where one looks into the stand; in the outer ring, where few blades stand for many, hardly)
  // (natur-boden: the garden's sward is short and thin, the light reaches its foot – dark feet made hairs of it)
  float bw18 = cls == 18 ? 1.0 : 0.0;
  // v25-blick: no blade like the next – some yellower, some bluer; the turf from the shade between its leaves to their tips; tall grass has light at its foot, too,
  // where one looks into the stand from its edge
  vec3 art = mix( vec3( 1.12, 1.03, 0.7 ), vec3( 0.86, 0.99, 1.16 ), fract( rL * 9.7 + th ) );
  // (as bright, taken together, as the lawn beyond their ring: they lay round one's feet as a darker disc that walked along)
  if ( turf > 0.5 ) col *= mix( 0.95, 1.78, t ) * art;
  else col *= mix( mix( mix( mix( 0.55, 0.72, bw18 ), 0.42, tall ), mix( 0.4, 0.8, uBwQ.x ), crop ), mix( 1.12, 1.0, tall ), smoothstep( 0.0, 0.85, t ) ) * mix( vec3( 1.0 ), art, 0.8 * ( 1.0 - crop ) );
  col *= 1.0 + 0.14 * stripe + 0.2 * tb; // (natur-pfade: a bent blade shows its bright side)
  float seed = k3.w * step( 0.72, fract( rT * 5.3 ) ) * smoothstep( 0.72, 1.0, t );
  vBwC = mix( col, vec3( 0.3, 0.24, 0.17 ), seed * 0.7 );
  // hoarfrost on the tips, a little snow caught in tall grass
  vBwC = mix( vBwC, vec3( 0.7, 0.74, 0.79 ), max( uBwP.w, 0.6 * uBwP.z ) * smoothstep( 0.35, 1.0, t ) * 0.75 );
  // natur-pfade: dew on the tips in the early morning, wiped off where somebody went
  vBwC = mix( vBwC, vec3( 0.55, 0.62, 0.58 ), uBwTb.w * 0.6 * smoothstep( 0.15, 1.0, t ) * ( 1.0 - tr.w ) );
}
`;
  function material(tag, ringU) {
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.6,
    });
    m.userData.leak = true;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, BWKARTE.U, WU, BODENGLSL.U, ringU, {
        wxSw: WXWIND.U.wxSw,
        wxSwD: WXWIND.U.wxSwD,
        wxGr: WXWIND.UG.wxGr,
      });
      sh.vertexShader =
        VS +
        sh.vertexShader
          .replace('#include <beginnormal_vertex>', 'vec3 bwP; vec3 objectNormal; bwBlade( bwP, objectNormal );')
          .replace('#include <begin_vertex>', 'vec3 transformed = bwP;');
      sh.fragmentShader =
        'varying vec3 vBwC; varying vec2 vBwL;\n' +
        sh.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vBwC;')
          // feat/fotorealismus: the blades' glitter against a low sun a little calmer (thin bright blades flicker in motion), and
          // nearer to the sheen the ground beyond them keeps (world/ratscher.js)
          // (and of the sky's a quarter: the blades are lit from above like the ground, so across a meadow each one mirrored the
          // pale sky at the horizon – a milky veil over the green)
          .replace(
            '#include <lights_fragment_end>',
            '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.6; reflectedLight.indirectSpecular *= 0.25;\n  ' +
              woodLight('vBwL') // feat/fotorealismus (foto-wald): under trees
          )
          .replace(
            '#include <normal_fragment_begin>',
            'float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;\n  vec3 normal = normalize( vNormal );\n  vec3 nonPerturbedNormal = normal;'
          );
    };
    m.customProgramCacheKey = () => 'bwhalm'; // (v25-blick: the same text for every ring – one program instead of three)
    return patchSV(m);
  }
  // ---------- the rings ----------
  function makeRing(tag, near, K, r, rIn, size, cap, turf) {
    const P = patch(K, near, cap, turf),
      ringU = {
        uBwR: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBwQ: { value: new THREE.Vector4(near ? 0 : 1, turf ? 1 : 0, 1, 0) }, // x the outer ring, y the turf, z how much of it stands
      },
      mat = material(tag, ringU),
      mesh = new THREE.Mesh(P.g, mat);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.noMerge = true;
    mesh.name = 'bewuchs-' + tag;
    mesh.renderOrder = -1; // drawn early: the ground behind the blades is hidden sooner
    // fades: the dense ring and the near ring thin out over their last quarter; the ring beyond thins in where the near one thins out
    // and shrinks into the ground at its end (w: shrink as well)
    if (near) ringU.uBwR.value.set(-2, -1, r * (turf ? 0.45 : 0.72), r);
    else ringU.uBwR.value.set(rIn * 0.72, rIn, r * 0.78, r);
    scene.add(mesh);
    const R = {
      tag,
      near,
      K,
      r,
      rIn,
      size,
      P,
      mesh,
      mat,
      ringU,
      n: 0,
      cx: NaN,
      cy: NaN,
      yaw: NaN,
      minH: near ? 0 : 0.1,
    };
    // the tiles' distances (nearest first): how many lie within d (the flowers on the same tiles stop sooner)
    R.dist = new Float32Array(P.cap);
    R.within = d => {
      let lo = 0,
        hi = R.n;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (R.dist[m] <= d) lo = m + 1;
        else hi = m;
      }
      return lo;
    };
    return R;
  }
  function build(spec) {
    for (const R of S.rings) {
      scene.remove(R.mesh);
      R.P.g.dispose();
      R.mat.dispose();
    }
    S.rings = [];
    S.spec = spec;
    if (!spec) return;
    const cap = (r, s) => Math.ceil((Math.PI * (r + 1.5 * s) ** 2) / (s * s));
    S.rings.push(makeRing('dicht', true, spec.dense.k, spec.dense.r, 0, 1, cap(spec.dense.r, 1)));
    S.rings.push(makeRing('nah', true, spec.near.k, spec.near.r, 0, 1, cap(spec.near.r, 1)));
    S.rings.push(
      makeRing('mittel', false, spec.mid.k, spec.mid.r, spec.near.r, spec.mid.s, cap(spec.mid.r, spec.mid.s))
    );
    // v25-blick: the turf at one's feet; the ground between its leaves lies in their shade (garden/boden_glsl.js: uBoR)
    const T = spec.turf;
    if (T) S.rings.push(makeRing('rasen', true, T.k, T.r, 0, 1, cap(T.r, 1), true));
    BODENGLSL.U.uBoR.value.set(T ? T.r * 0.45 : 0, T ? T.r : 1, 0, 0);
    update(true);
    if (S.onBuild) S.onBuild(); // the flowers on the same tiles (bw_blume.js)
    markDirty();
  }
  // ---------- tile lists ----------
  const zKey = (i, j, s) => (i + 32768) * 65536 + (j + 32768) + s * 4294967296;
  function zAt(i, j, s) {
    const k = zKey(i, j, s);
    let z = S.z.get(k);
    if (z === undefined) {
      z = KERN.ground(i * s, j * s, -100);
      if (!Number.isFinite(z)) z = 0;
      S.z.set(k, z);
      S.zq++;
    }
    return z;
  }
  const hNow = new Float32Array(32);
  function heightsNow() {
    const doy = U.uBwP.value.x;
    for (let c = 0; c < 32; c++) {
      const k = BWPHAENO.K[c];
      if (!k || !(k.dens > 0) || k.crop) {
        hNow[c] = 0;
        continue;
      }
      const hs = BWPHAENO.seasonH(k, doy);
      // a regularly mown sward is about its mown height (plus a cycle's growth); cut meadows may be either – the uncut height
      // (every: a number, or 12 by month – BWPHAENO.everyNow)
      const ev = k.mow && k.mow.every ? BWPHAENO.everyNow(k.mow, doy) : 0;
      hNow[c] =
        (ev ? Math.min(hs, k.h0 + BWPHAENO.rate(k, doy) * ev) : hs) * Math.max(1, ...((k.kraft && k.kraft.h) || [1]));
    }
    // the crops' rows: today's height of their phase; the map classes of the fields: the highest of their crops
    const T = BWPHAENO.table(doy);
    for (let c = BWPHAENO.CROP0; c < 32; c++)
      if (BWPHAENO.K[c] && BWPHAENO.K[c].crop) hNow[c] = T[c * BWPHAENO.TW * 4 + 1];
    for (const [c, L] of Object.entries(CROPCH)) hNow[c] = Math.max(0, ...L.map(([r]) => hNow[r] || 0));
  }
  // does anything that the ring draws grow in the tile at (x0, y0) of size s? (corners and middle)
  function tileOn(x0, y0, s, minH) {
    for (const [u, v] of [
      [0.5, 0.5],
      [0.1, 0.1],
      [0.9, 0.1],
      [0.1, 0.9],
      [0.9, 0.9],
    ]) {
      const c = BWKARTE.codeAt(x0 + u * s, y0 + v * s) & 31;
      if (c && hNow[c] > minH) return true;
    }
    return false;
  }
  const v3 = new THREE.Vector3();
  const list = [];
  function fill(R, cx, cy, fx, fy, cosH, camH) {
    const s = R.size,
      r = R.r,
      i0 = Math.floor((cx - r) / s),
      i1 = Math.floor((cx + r) / s),
      j0 = Math.floor((cy - r) / s),
      j1 = Math.floor((cy + r) / s),
      rIn = R.near ? 0 : R.rIn * 0.7 - s;
    list.length = 0;
    if (camH < (R.near ? 30 : 70))
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const x0 = i * s,
            y0 = j * s,
            dx = x0 + s / 2 - cx,
            dy = y0 + s / 2 - cy,
            d = Math.hypot(dx, dy);
          if (d > r + s * 0.71 || d < rIn) continue;
          // in view: within the horizontal angle (with a margin), or close to the camera's foot
          if (d > 2.5 + s && (dx * fx + dy * fy) / d < cosH) continue;
          if (!tileOn(x0, y0, s, R.minH)) continue;
          list.push(d, i, j);
        }
    // nearest first (fewer pixels drawn twice)
    const n = list.length / 3,
      ord = new Array(n);
    for (let k = 0; k < n; k++) ord[k] = k;
    ord.sort((a, b) => list[a * 3] - list[b * 3]);
    const cap = Math.min(n, R.P.cap),
      T = R.P.iT.array,
      Uu = R.P.iU.array,
      wood = !!(FOREST && FOREST.ready && FOREST.CU && FOREST.owns);
    for (let k = 0; k < cap; k++) {
      const q = ord[k] * 3,
        i = list[q + 1],
        j = list[q + 2],
        o = k * 4;
      R.dist[k] = list[q];
      T[o] = i * s;
      T[o + 1] = j * s;
      T[o + 2] = zAt(i, j, s);
      T[o + 3] = zAt(i + 1, j, s);
      Uu[o] = zAt(i, j + 1, s);
      Uu[o + 1] = zAt(i + 1, j + 1, s);
      Uu[o + 2] = s;
      // feat/fotorealismus (foto-wald): the tile lies in the forest at the Klinge – its canopy map says what light its plants get
      Uu[o + 3] = wood && FOREST.owns((i + 0.5) * s, (j + 0.5) * s) ? 1 : 0;
    }
    R.P.iT.needsUpdate = true;
    R.P.iU.needsUpdate = true;
    R.P.g.instanceCount = cap;
    R.n = cap;
  }
  // the camera's speed (m/s, smoothed over the frames' time dt): driving fast, the dense ring is left out (nobody sees single blades
  // at 50 km/h). A jump of the camera (a new view, a teleport, the map) is no speed: it starts again from rest.
  const SP = { x: NaN, y: NaN, v: 0 };
  function update(force, dt) {
    if (!S.rings.length) return;
    const p = cam.position,
      cx = p.x,
      cy = -p.z;
    if (Number.isFinite(SP.x)) {
      const d = Math.hypot(cx - SP.x, cy - SP.y),
        t = Math.min(0.25, Math.max(0.008, dt || 0.016));
      if (d > 15 || d / t > 90) SP.v = 0;
      else SP.v += (d / t - SP.v) * Math.min(1, t * 4);
    }
    SP.x = cx;
    SP.y = cy;
    v3.subVectors(sun.position, sun.target.position);
    if (v3.x || v3.z) U.uBwL.value.set(v3.x, -v3.z).normalize();
    cam.getWorldDirection(v3);
    let fx = v3.x,
      fy = -v3.z;
    const fl = Math.hypot(fx, fy);
    if (fl < 1e-3) {
      fx = 0;
      fy = 1;
    } else {
      fx /= fl;
      fy /= fl;
    }
    const yaw = Math.atan2(fx, fy),
      // half the horizontal field of view, a margin for the blades' lean and the tiles' size
      hf = Math.atan(Math.tan(((cam.fov || 60) * Math.PI) / 360) * (cam.aspect || 1.6)) + 0.35,
      cosH = Math.cos(Math.min(Math.PI, hf)),
      camH = p.y - zAt(Math.floor(cx), Math.floor(cy), 1);
    let ch = false;
    // (the forest at the Klinge built since the tiles were listed: list them again – they carry whether they lie in it)
    const fr = !!(FOREST && FOREST.ready);
    if (fr !== S.forest) {
      S.forest = fr;
      force = true;
    }
    for (const R of S.rings) {
      const mv = R.near ? 0.25 : 1.2,
        tw = R.near ? 0.05 : 0.08;
      let dy = Math.abs(yaw - R.yaw);
      if (dy > Math.PI) dy = 2 * Math.PI - dy;
      // with a little hysteresis (no flicker of the ring at the edge)
      const fast = (R.tag === 'dicht' || R.tag === 'rasen') && SP.v > (R.fast ? 7 : 9);
      if (
        !force &&
        fast === !!R.fast &&
        Math.hypot(cx - R.cx, cy - R.cy) < mv &&
        dy < tw &&
        Math.abs(camH - R.camH) < 2
      )
        continue;
      R.fast = fast;
      R.cx = cx;
      R.cy = cy;
      R.yaw = yaw;
      R.camH = camH;
      fill(R, cx, cy, fx, fy, cosH, fast ? 1e9 : camH);
      ch = true;
    }
    // the lattice of heights: forget the far points now and then
    if (S.z.size > 60000) {
      for (const [k, z] of S.z) {
        const s = Math.floor(k / 4294967296),
          r = k - s * 4294967296,
          i = Math.floor(r / 65536) - 32768,
          j = (r % 65536) - 32768;
        if (Math.hypot(i * s - cx, j * s - cy) > 90) S.z.delete(k);
      }
    }
    // v25-blick: from higher up single blades are finer than a pixel: the turf goes first (3 to 6 m), then the near rings (10 to 18 m; their tiles stay listed –
    // the flowers stand on them); in a moving car the turf thins out before its ring is left out. The ground gets its light back as the turf goes
    // (the outer ring from 12 to 22 m: from the garden mode's height its blades were strings of black dots on the neighbour's meadow)
    for (const R of S.rings) {
      const turf = R.tag === 'rasen',
        z =
          1 -
          THREE.MathUtils.smoothstep(camH, turf ? 3 : R.near ? 10 : 12, turf ? 6 : R.near ? 18 : 22) -
          (turf ? THREE.MathUtils.smoothstep(SP.v, 5, 8.5) : 0);
      R.hoch = camH;
      R.ringU.uBwQ.value.z = Math.max(0, z);
      R.P.g.instanceCount = z > 0.01 ? R.n : 0;
      if (turf)
        BODENGLSL.U.uBoR.value.z =
          R.mesh.visible && !R.fast ? Math.max(0, z) * Math.min(1, U.uBwP.value.y) * (1 - U.uBwP.value.z) : 0;
    }
    if (ch) markDirty();
  }
  // the class table for a day (BWPHAENO) → the texture; the heights for the tile test
  function day(doy) {
    U.uBwP.value.x = doy;
    BWPHAENO.table(doy, KT.image.data);
    KT.needsUpdate = true;
    heightsNow();
    for (const R of S.rings) R.cx = NaN; // list again (a field may have come or gone)
    markDirty();
  }
  function stats() {
    const drawn = R => R.P.g.instanceCount, // (v25-blick: from high up the near rings are listed, not drawn)
      rings = S.rings.map(R => ({ tag: R.tag, tiles: R.n, blades: drawn(R) * R.K, tris: drawn(R) * R.P.tris, r: R.r }));
    return {
      rings,
      blades: rings.reduce((a, r) => a + r.blades, 0),
      tris: rings.reduce((a, r) => a + r.tris, 0),
      z: S.z.size,
      zq: S.zq,
      speed: +SP.v.toFixed(1),
    };
  }
  heightsNow();
  Object.assign(S, {
    build,
    update,
    day,
    stats,
    U,
    zAt,
    crops,
    cropGlsl,
    fieldGlsl,
    woodGlsl,
    woodLight,
    WU,
    trittGlsl,
  });
  return S;
})();
if (typeof window !== 'undefined') window.BWHALM = BWHALM;
