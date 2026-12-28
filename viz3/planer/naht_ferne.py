"""The seam of the package „ferne“ (docs/planer/ferne.md): the land from the near ground to the horizon. Added to planer/naht.py, whose lines come first."""
LAZY = ['ferne']  # (src/grund/lazy/ferne.js: a worker makes it beside the page)
DAZU = {'grund/ferne/ferne.js': 'garden/boden_jahr.js', 'grund/ferne/ferne_koerper.js': 'grund/welt/haeuser.js'}
TEXT = {
    'garden/env.js': [
        # haze that grows evenly with the way through the air, as over the other garden's land (world/ratscher.js): time/daynight.js and foto/luft.js know what to do with it
        ('scene.fog = new THREE.Fog(0xe4dccd, 500, 7000);', """THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace(
  'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
  'float fogFactor = 1.0 - exp( - fogDensity * vFogDepth );'
);
scene.fog = new THREE.FogExp2(0xe4dccd, 3.4e-5);"""),
        # beyond the near ground lies grund/ferne/ferne.js (?noferne: the plain ring)
        ('for (const geo of [GELAENDE.netz(), GELAENDE.ring()]) {', "for (const geo of QS.has('noferne') ? [GELAENDE.netz(), GELAENDE.ring()] : [GELAENDE.netz()]) {"),
        # the last metres of the near ground run out into the picture the far land wears, along a crooked line – not on the property. In a slot of its own: uGeoTex is the aerial photo's (welt/luftboden.js)
        ('  uGeoTex: { value: null },\n', '  uGeoTex: { value: null },\n  uFernT: { value: null },\n  uFernK: { value: 0 },\n'),
        ("'uniform sampler2D uMask, uGravN, uGeoTex; ", "'uniform sampler2D uMask, uGravN, uGeoTex, uFernT; uniform float uFernK; float fernW = 0.0; "),
        # (the grain is reckoned once, for the photo and for the far land: its derivatives stand outside of every branch)
        ('        if ( uGeoOn > 0.5 ) {   // the real land', '        float lK = landKorn( gW );\n        if ( uGeoOn > 0.5 ) {   // the real land'),
        ('// V16b: roads and paths, also the modelled field path and its connector\n', """// V16b: roads and paths, also the modelled field path and its connector
        if ( uFernK > 0.0 ) { vec4 f4 = texture2D( uFernT, gW * uFernK + 0.5 ); vec3 fc = f4.rgb; float fr = 120.0 - max( abs( gW.x ), abs( gW.y ) );   // (metres to the edge)
          fc *= mix( vec3( 1.0 ), vec3( 1.1, 1.04, 0.74 ), clamp( ( fc.g - fc.r ) * 16.0 + 0.1, 0.0, 1.0 ) );   // (as geoAlbN)
          gCol = mix( gCol, fc * lK, ( 1.0 - gMsk.g ) * ( 1.0 - smoothstep( 2.0, 24.0, fr * ( 0.45 + 1.1 * jgN( gW * 0.07 ) ) ) ) );
          // a lake that goes on beyond the edge: its bed takes on the far water's own look bit by bit (grund/ferne/ferne.js: fWas), or one saw through the water where it ends
          fernW = ( 1.0 - smoothstep( 0.1, 0.32, f4.a ) ) * ( 1.0 - smoothstep( 12.0, 75.0, fr ) );
          gCol = mix( gCol, fc * lK * vec3( 0.21, 0.445, 0.47 ), fernW ); }
"""),
        ('        reflectedLight.indirectSpecular *= 0.4;   // grass blades scatter', '        reflectedLight.indirectSpecular *= mix( 0.4, 1.0, fernW );   // grass blades scatter'),
        ('mix( 0.3, 1.0, max( gRdCov, gRdPud ) );   // feat/fotorealismus', 'mix( 0.3, 1.0, max( fernW, max( gRdCov, gRdPud ) ) );   // feat/fotorealismus'),
        ("        diffuseColor.rgb *= gCol;`\n        )\n", "        diffuseColor.rgb *= gCol;`\n        )\n        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\\n roughnessFactor = mix( roughnessFactor, 0.13, fernW );')\n"),
    ],
    # one sees as far as there is land
    'game/camera.js': [
        ('(window.RATSCHER && LATE.RATSCHER.ready ? 30000 : 12000)', '(window.FERNE && window.FERNE.on ? 40000 : 12000)'),
        # the bird's-eye view steps back until the village is in it, and never into a hill (the rest of the line is naht_pruefer.py's)
        ('export const ORBMAX = () => (', 'export const ORBMAX = () => window.FERNE && window.FERNE.on ? 420 : ('),
        ('gz = window.RATSCHER && LATE.RATSCHER.ready ? KERN.terrain(ox, oy) + 3 : 0.6;', 'gz = window.FERNE && window.FERNE.on ? window.FERNE.hoehe(ox, oy) + Math.min(4, 0.6 + 0.03 * P.r) : 0.6;'),
    ],
    # the grain of meadow and field from near by: the near ground's edge and the far land wear the same
    'world/roads.js': [
        ('vec3 landDetail( vec2 p, vec3 c, float d ) { return c; } vec3 landHi', 'vec3 landHi'),
        ('uJahr.rgb, 0.8 * w * g ); }\n', """uJahr.rgb, 0.8 * w * g ); }
    float landKorn( vec2 p ) { float aa = length( fwidth( p ) );
      return ( 1.0 + 0.12 * ( jgN( p * 0.23 + 3.7 ) - 0.5 ) * ( 1.0 - smoothstep( 1.5, 5.0, aa ) ) + 0.14 * ( jgN( p * 0.9 ) - 0.5 ) * ( 1.0 - smoothstep( 0.4, 1.4, aa ) )
        + 0.18 * ( jgN( p * 3.1 + 1.3 ) - 0.5 ) * ( 1.0 - smoothstep( 0.12, 0.4, aa ) ) ); }
    vec3 landDetail( vec2 p, vec3 c, float d ) { return c * landKorn( p ); }
"""),
    ],
}
