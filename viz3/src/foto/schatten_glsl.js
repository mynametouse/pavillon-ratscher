// ===================== feat/fotorealismus: the sun's shadow in cascades – the shader side (SCHATTEN, foto/schatten.js) =====================
// Until now the sun cast shadows only inside its own box (±16 m around the walker, garden/env.js): a tree 30 m away, every house of the
// village and the whole land beyond stood without a shadow – the largest single reason why wide views looked like a model on a table
// (Falko's brief of 18.11.2026, reference views in viz3/test/fotoref.py). Now the sun's shadow map is an atlas: its own box as before on
// the left, on the right two tiles that are drawn rarely – a far one (about ±100 m) and a wide one (±640 m). No new texture (the ground's
// program is at the 16 a GPU must allow, core/detail.js GLCHECK), no new light, no new shader program: every lit material of three reads
// the sun's shadow through sunShadow() below instead of getShadow().
//
// This module only prepares the shader text and must run before core/assets.js (its patchSV copies three's lights chunk when it loads):
//   – shadowmap_pars_fragment gets sunShadow() and the tile lookup;
//   – lights_fragment_begin calls sunShadow() for the directional light (the sun is the only one that casts, garden/env.js);
//   – the uniforms csmM, csmN, csmP, csmQ (and csmL, csmH for the land's field) are added to three's lit shaders. Their values are typed arrays: three copies a material's
//     uniforms from the library when it builds the program (UniformsUtils.clone) and keeps anything that is not one of its own math
//     types by reference – so every material shares these four arrays, and foto/schatten.js writes into them (WebGLUniforms accepts a
//     Float32Array for a mat4 or vec4 and compares it with what the program has). viz3/test/fotorealismus.py checks that this still
//     holds.
// The hills' shadows at a low sun (foto/schatten_land.js) are a third thing in the atlas: a strip of 256 texels right of the tiles that
// holds, for every cell of the land around the walker, the height below which the land towards the sun hides it. sunLand() reads it for
// every lit material – also for one that receives no shadow otherwise (three asks receiveShadow as a uniform, so each lit program has the
// sun's map): in the evening the whole valley is in the shadow of its hills, trees and all, and their tops still in the light.
// Without a graphics card (SwiftShader, Windows' „Microsoft Basic Render Driver“ – the same test as render/render.js GLINFO, which loads
// later) the chunks stay as they were: there every line of a shader is paid for at every pixel and again when it is compiled (the first
// picture took a fifth longer with them, viz3/test/softgl.py), and such a machine could never afford the tiles. ?kaskade=an patches
// them all the same (the tests' browser has no graphics card either), ?nokaskade leaves them alone everywhere.
import * as THREE from 'three';
import { QS, R } from '../core/head.js';
export const CSMU = {
  // near shadow coordinate (x, y 0–1 across the sun's own box, z its depth) → the far tile's and the wide tile's
  M: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  N: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  // x: tiles in use (0 none, 1 far, 2 far and wide), y: the own box's share of the atlas' width (1 without tiles; with them the
  // sun's map of 1½ maps and the land's strip – a tile is half as wide as the own box), z, w: depth bias of the far and of the
  // wide tile (in their depth range)
  P: new Float32Array([0, 1, 0, 0]),
  // x: 4 – a tile read with four taps (bilinear; a small map), z: 9 – with nine (a soft box; maps from 2048²), both 0 with the tiles
  // off; y: 1 shows which cascade answers (red own box, green far, blue wide; magenta where a hill's shadow lies – tests)
  // w: the first of the lamps that is lit (v25-fluss: render/werte.js, core/head.js)
  Q: new Float32Array([0, 0, 0, 0]),
  // the land's field (foto/schatten_land.js). L: near shadow coordinate → the field (x, y in its cells, z the height above its floor, m);
  // H: x cells a side, y metres a step of the packed heights, z the edge's softness at least (m), w how much of it shows (0: not read)
  L: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  H: new Float32Array([0, 0, 0, 0]),
};
// three's own shadow pass, before core/assets.js wraps it (its wrapper counts the sun's maps and sets the trees' levels): the tiles are
// drawn with this one
export const SM_RENDER0 = R.shadowMap.render.bind(R.shadowMap);
const GLSL = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	// feat/fotorealismus (foto/schatten_glsl.js): the sun's shadow map is an atlas – its own box on the left, a far and a wide tile on the right
	uniform mat4 csmM;
	uniform mat4 csmN;
	uniform vec4 csmP;
	uniform vec4 csmQ;
	#define PAV_KASKADE
	vec3 csmDbg = vec3( 1.0 );
	// (textureLod: the map has one level, and a lookup without screen derivatives may stay inside a branch – Direct3D runs both sides
	// of a branch that holds a derivative, so every pixel would pay for both tiles)
	float csmCmp( sampler2D map, vec2 uv, float z ) { return step( z, unpackRGBAToDepth( textureLod( map, uv, 0.0 ) ) ); }
	// one tile of the atlas (rect: its place, uv) at the tile coordinate c (xy 0–1, z depth), filtered as a bilinear lookup (2 × 2 texels) or a soft box
	// (3 × 3) – as a loop whose rounds are uniforms (csmQ.x: 4 or 0, csmQ.z: 9 or 0): with the tiles off nothing is read, also where a branch costs both
	// its sides (software graphics run every branch for every pixel; a loop of no rounds costs nothing). v25-fluss: one loop for both – a texel counts by
	// how much of it the box of 1 or 2 texels around the point covers, which is what the two sets of weights were
	float csmTile( sampler2D map, vec2 size, vec4 rect, vec3 c, float bias ) {
		vec2 tpx = rect.zw * size;
		vec2 q = clamp( c.xy, 2.0 / tpx, 1.0 - 2.0 / tpx ) * tpx + rect.xy * size;
		vec2 ct = floor( q ), f = q - ct, t = 1.0 / size, o = step( 0.5, f ) * 2.0 - 1.0;
		float z = c.z - bias, s = 0.0;
		bool vier = csmQ.x > 0.5;
		int n = int( csmQ.x + csmQ.z );
		for ( int i = 0; i < n; i ++ ) {
			float k = float( i ), r = floor( k * ( vier ? 0.5 : 0.3334 ) );
			vec2 g = vier ? vec2( k - 2.0 * r, r ) * o : vec2( k - 3.0 * r, r ) - 1.0;
			vec2 w = clamp( ( vier ? 1.0 : 1.5 ) - abs( g + 0.5 - f ), 0.0, 1.0 );
			s += w.x * w.y * csmCmp( map, ( ct + 0.5 + g ) * t, z );
		}
		return vier ? s : 0.25 * s;
	}
	float sunShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		vec3 p = shadowCoord.xyz / shadowCoord.w;
		vec2 size = vec2( textureSize( shadowMap, 0 ) );
		vec2 e = min( p.xy, 1.0 - p.xy );
		// the own box: all of it inside, fading out over its last 6 % (about a metre – it ended with a hard edge), nothing behind its far plane
		float wN = smoothstep( 0.0, 0.06, min( e.x, e.y ) ) * step( p.z, 1.0 );
		// the far tile, then the wide one for what the far one leaves open (frei) at its edge and beyond. v25-fluss: through one loop, the tile's lookup stands
		// in the text once – Direct3D's compiler wrote it out for each, a quarter of its time for every lit material
		float sh = 0.0, frei = 1.0;
		vec2 teil = vec2( 0.0 );
		int n = wN < 1.0 ? int( csmP.x ) : 0;
		for ( int k = 0; k < n; k ++ ) {
			bool weit = k > 0;
			vec3 c = ( ( weit ? csmN : csmM ) * vec4( p, 1.0 ) ).xyz;
			vec2 g = min( c.xy, 1.0 - c.xy );
			float w = frei * smoothstep( 0.0, weit ? 0.1 : 0.08, min( g.x, g.y ) ) * step( c.z, 1.0 ) * step( 0.0, c.z );
			if ( w > 0.0 ) {
				sh += w * csmTile( shadowMap, size, vec4( csmP.y, weit ? 0.5 : 0.0, csmP.y * 0.5, 0.5 ), c, weit ? csmP.w : csmP.z );
				frei -= w;
				if ( weit ) teil.y = w;
				else teil.x = w;
			}
		}
		sh = mix( 1.0, sh + frei, shadowIntensity );
		if ( wN > 0.0 ) sh = mix( sh, getShadow( shadowMap, size, shadowIntensity, shadowBias, shadowRadius, vec4( p.x * csmP.y, p.y, p.z, 1.0 ) ), wN );
		if ( csmQ.y > 0.5 ) csmDbg = mix( vec3( 0.3, 1.0, 0.3 ) * teil.x + vec3( 0.3, 0.3, 1.0 ) * teil.y + frei, vec3( 1.0, 0.3, 0.3 ), wN );	// tests: which cascade answers
		return sh;
	}
	// the hills' shadows: the land's field in its strip of the atlas (right of the tiles, from the bottom). A texel holds two heights of
	// 16 bit – below the first nothing of the sun is seen, above the first plus the second all of it; read at the four cells around the
	// point and weighted (the heights, not a comparison: the edge runs straight through the cells). Nothing is read while it is off (csmH.w: how much
	// of the field shows; v25-fluss: a branch – as a loop of one round or none it cost Direct3D's compiler a tenth of its time for a lit material).
	uniform mat4 csmL;
	uniform vec4 csmH;
	float sunLand( sampler2D map, vec4 shadowCoord ) {
		float s = 1.0;
		if ( csmH.w > 0.0 ) {
			vec3 g = ( csmL * vec4( shadowCoord.xyz / shadowCoord.w, 1.0 ) ).xyz;
			vec2 q = g.xy - 0.5;
			float last = csmH.x - 1.0;
			vec2 c = clamp( floor( q ), 0.0, last - 1.0 ), f = clamp( q - c, 0.0, 1.0 );
			ivec2 o = ivec2( c ) + ivec2( ( textureSize( map, 0 ).y * 3 ) / 2, 0 );
			vec4 t = mix( mix( texelFetch( map, o, 0 ), texelFetch( map, o + ivec2( 1, 0 ), 0 ), f.x ), mix( texelFetch( map, o + ivec2( 0, 1 ), 0 ), texelFetch( map, o + ivec2( 1, 1 ), 0 ), f.x ), f.y );
			float lo = dot( t.xy, vec2( 65280.0, 255.0 ) ) * csmH.y, hi = lo + dot( t.zw, vec2( 65280.0, 255.0 ) ) * csmH.y;
			vec2 e = min( q, last - q );
			// (nothing beyond the field, fading in over its outer ten cells)
			s = 1.0 - csmH.w * smoothstep( 0.0, 10.0, min( e.x, e.y ) ) * ( 1.0 - smoothstep( lo - csmH.z, hi + csmH.z, g.z ) );
			if ( csmQ.y > 0.5 ) { csmDbg *= mix( vec3( 3.0, 0.4, 3.0 ), vec3( 1.0 ), s ); s = 1.0; }	// tests: the hill's shadow as a magenta light
		}
		return s;
	}
#endif
`;
// the call for the directional light (one line in three's chunk; core/assets.js matches it for the figures' shadows)
const CALL = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize,',
  TAIL = 'vDirectionalShadowCoord[ i ] ) : 1.0;',
  OK =
    THREE.ShaderChunk.lights_fragment_begin.includes(CALL) &&
    THREE.ShaderChunk.lights_fragment_begin.includes(TAIL) &&
    THREE.ShaderChunk.shadowmap_pars_fragment.includes('float getShadow( sampler2D shadowMap, vec2 shadowMapSize,');
const SOFT = (() => {
  try {
    const gl = R.getContext(),
      d = gl.getExtension('WEBGL_debug_renderer_info');
    return /swiftshader|basic render|llvmpipe|softpipe|software/i.test(
      String((d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '')
    );
  } catch (e) {
    return false;
  }
})();
const WANT = QS.get('kaskade') === 'an' || (!SOFT && !QS.has('nokaskade'));
// false: three's shader text is not what this was written for (r169), or no graphics card – then nothing changes and the sun keeps its
// one box
CSMU.ok = OK && WANT;
CSMU.soft = SOFT;
if (OK && WANT) {
  THREE.ShaderChunk.shadowmap_pars_fragment += GLSL;
  THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin
    .split(CALL) // (v25-fluss: every place – the sun stands there twice, core/head.js)
    .join('sunShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize,')
    .split(TAIL)
    .join(
      TAIL +
        ' if ( directLight.visible ) directLight.color *= sunLand( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ] ); directLight.color *= csmDbg;'
    );
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) {
    const L = THREE.ShaderLib[k];
    if (!L || !L.uniforms) continue;
    L.uniforms.csmM = { value: CSMU.M };
    L.uniforms.csmN = { value: CSMU.N };
    L.uniforms.csmP = { value: CSMU.P };
    L.uniforms.csmQ = { value: CSMU.Q };
    L.uniforms.csmL = { value: CSMU.L };
    L.uniforms.csmH = { value: CSMU.H };
  }
} else if (!OK) console.warn('Schatten in der Ferne: three-Shader geändert, aus');
