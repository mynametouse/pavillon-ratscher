// ===================== EINFACH: the simple view – every surface with a light of a few lines (pure) =====================
// A driver that gives up over a large program takes all of 3D with it (docs/planer/grafik.md: 28.12.2026, a new laptop with an Intel card). Most of a program is the light: lamps,
// sun, reflections and shadows of a physical material, some twelve thousand characters for each surface. The simple view replaces that part by one sun with its shadow, the sky's
// light and the lamps without gloss: a fifth of the text, the same colours, the same garden. boot/ohne_3d.js loads it after a crash; ?einfach shows it (comparisons, tests).
//   EINFACH.text(glsl)  → the program's text with the short light; one without that part (the sky, a shadow map, a finished picture) stays as it is
// Imports nothing: it works on the text that goes to the graphics card, whoever wrote it.
export const EINFACH = (() => {
  const ANFANG = 'PhysicalMaterial material;',
    ENDE = /vec3 outgoingLight\s*=[^;]*;/g;
  // (a leaf is lit from behind as well: what has two sides is never quite dark on the one turned away)
  // (cloth and clear lacquer, a few lines further down, add to a light that is no longer reckoned: there they no longer count)
  // (what is written after the light, the water of a pond, looks for the place and the direction of the look under three's names)
  const LICHT = `vec3 geometryPosition = - vViewPosition;
	vec3 geometryNormal = normal;
	vec3 geometryViewDir = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : normalize( vViewPosition );
	vec3 o3L = ambientLightColor;
	#if NUM_HEMI_LIGHTS > 0
	o3L += getHemisphereLightIrradiance( hemisphereLights[ 0 ], normal );
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
	o3L += getIBLIrradiance( normal );
	#endif
	#if NUM_DIR_LIGHTS > 0
	float o3S = dot( normal, directionalLights[ 0 ].direction );
	#ifdef DOUBLE_SIDED
	o3S = max( o3S, 0.35 * abs( o3S ) + 0.1 );
	#endif
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	if ( o3S > 0.0 && receiveShadow ) o3S *= getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
	#endif
	o3L += directionalLights[ 0 ].color * max( o3S, 0.0 );
	#endif
	#if NUM_POINT_LIGHTS > 0
	IncidentLight o3P;
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		getPointLightInfo( pointLights[ i ], - vViewPosition, o3P );
		if ( o3P.visible ) o3L += o3P.color * max( dot( normal, o3P.direction ), 0.0 );
	}
	#endif
	vec3 outgoingLight = diffuseColor.rgb * ( 1.0 - 0.6 * metalnessFactor ) * RECIPROCAL_PI * o3L + totalEmissiveRadiance;
#undef USE_SHEEN
#undef USE_CLEARCOAT
`;
  // how many of each there are: three has already written the numbers in the place of these names
  const ANZAHL = {
    NUM_HEMI_LIGHTS: /uniform HemisphereLight hemisphereLights\[\s*(\d+)/,
    NUM_DIR_LIGHTS: /uniform DirectionalLight directionalLights\[\s*(\d+)/,
    NUM_DIR_LIGHT_SHADOWS: /uniform sampler2D directionalShadowMap\[\s*(\d+)/,
    NUM_POINT_LIGHTS: /uniform PointLight pointLights\[\s*(\d+)/,
  };
  function text(t) {
    const a = t.indexOf(ANFANG);
    if (a < 0) return t;
    ENDE.lastIndex = a;
    if (!ENDE.exec(t)) return t;
    const e = ENDE.lastIndex,
      licht = LICHT.replace(/\bNUM_\w+/g, n => (t.match(ANZAHL[n]) || [0, 0])[1]);
    return t.slice(0, a) + licht + t.slice(e);
  }
  return { text };
})();
