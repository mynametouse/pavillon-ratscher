"""The seam of the package „ferne“ (docs/planer/ferne.md): the land from the near ground to the horizon. Added to planer/naht.py, whose lines come first."""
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
    vec3 landDetail( vec2 p, vec3 c, float d ) { float aa = length( fwidth( p ) );
      return c * ( 1.0 + 0.12 * ( jgN( p * 0.23 + 3.7 ) - 0.5 ) * ( 1.0 - smoothstep( 1.5, 5.0, aa ) ) + 0.14 * ( jgN( p * 0.9 ) - 0.5 ) * ( 1.0 - smoothstep( 0.4, 1.4, aa ) )
        + 0.18 * ( jgN( p * 3.1 + 1.3 ) - 0.5 ) * ( 1.0 - smoothstep( 0.12, 0.4, aa ) ) ); }
"""),
    ],
}
