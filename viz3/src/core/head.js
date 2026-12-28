// ===================== Pavillon Ratscher · Modell v3 (fotorealistisch, begehbar) =====================
// local site coords: x = east, y = north, z = up  ->  three: X = x, Y = z, Z = -y
import * as THREE from 'three';
import { OHNE3D } from '../boot/ohne_3d.js';
import { SAVE } from './save.js';
// three.js addons, n8ao and ez-tree: every module imports what it uses straight from the source (ES modules since refactor phase 1)
window.THREE = THREE;
THREE.Cache.enabled = true;
export const OFFLINE = !!window.OFFLINE;
export const COARSE = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
// content density is fixed at load (phones and tablets get fewer grass clumps and a smaller shadow map); the render tier (resolution, AO) is chosen by a short GPU test, see 09_render
export let QUALITY = window.QUALITY || (COARSE || OHNE3D.einfach ? 'low' : 'high');
export const HQ0 = QUALITY === 'high';
export const DPR = window.devicePixelRatio || 1;
// design variant: 'B' = no tower, ladder stairs through a trapdoor and a roof hatch, OG cantilevered on all four sides (default);
// 'A' = slim spiral stair tower on the east. Both are built into the scene, only the active one is shown (switch: chips "Leiter"/"Turm").
export let VARIANT = (() => {
  const h = (location.hash || '').slice(1).toLowerCase();
  if (h === 'turm') return 'A';
  if (h === 'leiter') return 'B';
  try {
    const v = SAVE.raw('pav-variant');
    if (v === 'A' || v === 'B') return v;
  } catch (e) {}
  return 'B';
})();
window.VARIANT = VARIANT;
export function setVariantId(v) {
  VARIANT = v; // pavilion/variant.js switches (setVariant)
  window.VARIANT = v;
}
export const varOk = v => !v || v === VARIANT;
// point lights: skip the lighting maths for lamps that do not reach a fragment (switched off or out of range) – most of the picture is outside every lamp's radius
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
  'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
  'if ( directLight.visible ) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
);
// farb-buendel (22.12.2026): the lamps as a real loop. three writes the body out once per lamp – nine times the lighting maths in every
// shader; Direct3D's compiler took a third of its time for them (630 → 430 ms per shader on Falko's laptop, some 160 shaders at the start).
// v25-fluss (23.12.2026): … and the spotlight and the sun through that very loop: what three reckons for them – colour, direction, the shadows on it – is noted
// first, the lighting maths stand in the text once instead of three times. The sun comes last as before (garden/baum_licht.js reads what is left in
// directLight). Only while no lamp casts a shadow (a shadow map can only be chosen by a constant number) and there is one spotlight and one sun at most:
// else three's own way. Two things a pixel need not reckon: the sun's shadows on a surface turned away from it (what lets light through from behind –
// leaves, garden/baum_licht.js, gbau/gb_staude.js – says PAV_DURCH and keeps them), and the lamps before the first one that is lit (csmQ.w,
// render/werte.js: by day none of the nine is, and every pixel went through all of them).
{
  const C = THREE.ShaderChunk,
    k = C.lights_fragment_begin,
    RUF =
      'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    teil = n => k.indexOf(`#if ( NUM_${n}_LIGHTS > 0 ) && defined( RE_Direct`),
    [p, s, d, e] = ['POINT', 'SPOT', 'DIR', 'RECT_AREA'].map(teil),
    rufe = (t, neu) => (t.split(RUF).length === 2 ? t.replace(RUF, neu) : ''),
    HIN = 'getDirectionalLightInfo( directionalLight, directLight );',
    schein = p > 0 && s > p ? rufe(k.slice(s, d), 'pavSC = directLight.color; pavSL = directLight.direction;') : '',
    sonne =
      d > s && e > d
        ? rufe(
            k.slice(d, e),
            'pavDC = directLight.visible ? directLight.color : vec3( 0.0 ); pavDL = directLight.direction;'
          ).replace(
            HIN,
            `${HIN}
		#if ! defined( PAV_DURCH ) && ! defined( USE_CLEARCOAT ) && ! defined( TOON )
		directLight.visible = dot( geometryNormal, directLight.direction ) > 0.0;
		#endif`
          )
        : '';
  if (schein && sonne && k.slice(p, s).includes('getPointLightInfo( pointLight, geometryPosition, directLight );'))
    C.lights_fragment_begin =
      k.slice(0, p) +
      `#if defined( RE_Direct ) && NUM_POINT_LIGHTS > 0 && NUM_POINT_LIGHT_SHADOWS == 0 && NUM_SPOT_LIGHTS < 2 && NUM_DIR_LIGHTS < 2
	vec3 pavSC = vec3( 0.0 ), pavSL = vec3( 0.0, 1.0, 0.0 ), pavDC = pavSC, pavDL = pavSL;
${schein}${sonne}	PointLight pointLight;
	int pavAb = 0;
	#ifdef PAV_KASKADE
	pavAb = int( csmQ.w );
	#endif
	for ( int i = pavAb; i < NUM_POINT_LIGHTS + 2; i ++ ) {
		if ( i < NUM_POINT_LIGHTS ) {
			pointLight = pointLights[ i ];
			getPointLightInfo( pointLight, geometryPosition, directLight );
		} else {
			bool pavSonne = i > NUM_POINT_LIGHTS;
			directLight.color = pavSonne ? pavDC : pavSC;
			directLight.direction = pavSonne ? pavDL : pavSL;
			directLight.visible = directLight.color != vec3( 0.0 );
		}
		if ( directLight.visible ) ${RUF}
	}
#else
${k.slice(p, e)}#endif
` +
      k.slice(e);
  else console.warn('Lampen als Schleife: three-Shader geändert, aus');
}
// v25-fluss (23.12.2026): a shadow map has one level – read without screen derivatives its lookups may stay inside their branch. With them Direct3D has to
// run both sides: every pixel of the village paid for the lookups of a shadow box that ends sixteen metres from the walker (the same picture, 140 shaders)
{
  const C = THREE.ShaderChunk,
    t = 'unpackRGBAToDepth( texture2D( depths, uv ) )';
  if (C.shadowmap_pars_fragment.includes(t))
    C.shadowmap_pars_fragment = C.shadowmap_pars_fragment
      .split(t)
      .join('unpackRGBAToDepth( textureLod( depths, uv, 0.0 ) )');
  else console.warn('Schatten ohne Ableitung: three-Shader geändert, aus');
}
export const BASE = window.ASSET_BASE || '';
export const V = (x, y, z) => new THREE.Vector3(x, z, -y);
let _s = 12345;
export const rnd = () => {
  _s = (_s * 16807) % 2147483647;
  return (_s - 1) / 2147483646;
};
export const rr = (a, b) => a + (b - a) * rnd();
export const $ = id => document.getElementById(id);
export const stage = $('stage') || document.body;
export const scene = new THREE.Scene();
export const R = OHNE3D.maler(
  () =>
    new THREE.WebGLRenderer({
      antialias: false,
      preserveDrawingBuffer: OFFLINE,
      powerPreference: 'high-performance',
    })
);
R.setPixelRatio(OFFLINE ? 1 : Math.min(DPR, 1.0));
R.shadowMap.enabled = true;
R.shadowMap.type = HQ0 || OFFLINE ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
R.shadowMap.autoUpdate = false;
export const QS = new URLSearchParams(location.search);
// the simple view (boot/ohne_3d.js): one shadow map, no layer of small things at one's feet, no kept picture
if (OHNE3D.einfach) for (const k of ['nokaskade', 'nonah', 'nostandbild']) QS.set(k, '');
R.toneMapping =
  { agx: THREE.AgXToneMapping, neutral: THREE.NeutralToneMapping, aces: THREE.ACESFilmicToneMapping }[
    QS.get('tm') || window.TONEMAP || 'agx'
  ] || THREE.AgXToneMapping; // AgX: photographic highlight roll-off, no cartoon saturation
R.toneMappingExposure = 1.0;
R.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(R.domElement);
export const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 12000); // near plane ≥ 0.1 m: enough depth precision that nothing z-fights while turning
