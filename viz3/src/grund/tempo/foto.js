// ===================== tempo: one shader program for every plain surface of a house, photo or not (FOTO) =====================
// The walls and roofs of a house divide their photo by its mean and take the colour from the corners. Those numbers stood in the shader's text, so every kind of wall and roof
// had a program of its own: nine in a village, each about 450 ms of Direct3D's compiler on a laptop. Here they are uniforms, and the program is one. Since 1.1.2027 paint, zinc,
// glass and the leaves of hedges seen from afar wear it as well (before the first picture stood four programs more): what they have no picture of is one white point.
//   FOTO.kleide(m, { mittel: [r, g, b] | null (linear; null: read from the picture's smallest level), kraft: how strongly its light and dark shows (1; 0: not at all),
//                    bunt: how much of its own hues (1), blatt: [how much it shines, how much light comes through from behind] ([1, 1]) })
//   FOTO.auch(THREE, m)    a plain surface joins them, with a photo, relief and shine or with no picture at all, and looks as before; any other is left alone
//   FOTO.weiss(THREE, m)   white in place of the pictures a surface does not have – the program asks for each (no relief: a flat one that counts for nothing)
//   FOTO.abend(THREE, m, { value }, 'scheibe' | 'zimmer' | 'dach')   glass and the rooms behind it; value: how much of the evening's light burns
export const FOTO = (() => {
  // (uFarbe: 0 a pane, its corners say nothing of its colour; 1 everything else; 2 glass in a roof. A colour below zero at the corners is a lamp of that colour; by day such a
  // room is as grey as the others. In a roof the lamp stands in the uv: x over 500, y its strength)
  const KOPF = `#include <common>
uniform vec4 uFoto;
uniform vec2 uBlatt;
uniform float uFotoB, uAbend, uFarbe;`,
    TEXT = [
      [
        '#include <map_fragment>',
        `{ vec3 fM = uFoto.x > 0.0 ? uFoto.rgb : max( textureLod( map, vec2( 0.5 ), 12.0 ).rgb, vec3( 0.02 ) ), fQ = texture2D( map, vMapUv ).rgb / fM;
      fQ = mix( vec3( dot( fQ, vec3( 0.3333 ) ) ), fQ, uFotoB );
      diffuseColor.rgb *= max( mix( vec3( 1.0 ), fQ, uFoto.w ), 0.0 ); }`,
      ],
      [
        '#include <color_fragment>',
        'if ( uFarbe > 0.5 ) diffuseColor.rgb *= vColor.r < 0.0 ? vec3( dot( vColor.rgb, vec3( -0.4, -0.4, -0.2 ) ) ) : vColor.rgb;',
      ],
      [
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
if ( uFarbe > 1.5 ) { if ( vMapUv.x > 500.0 ) totalEmissiveRadiance += uAbend * vec3( 1.0, 0.56, 0.24 ) * ( 0.8 + 0.5 * vMapUv.y ); }
else if ( vColor.r < 0.0 ) totalEmissiveRadiance -= vColor.rgb * uAbend;`,
      ],
      [
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
reflectedLight.directSpecular *= uBlatt.x; reflectedLight.indirectSpecular *= uBlatt.x; reflectedLight.indirectDiffuse *= uBlatt.y;`,
      ],
    ],
    SCHLUESSEL = () => 'foto',
    ARTEN = ['scheibe', 'zimmer', 'dach'],
    NIE = { value: 0 };
  function kleide(m, { mittel, kraft = 1, bunt = 1, blatt = [1, 1], uAbend = NIE, farbe = 1 } = {}) {
    const [r, g, b] = mittel || [0, 0, 0],
      u = {
        uFoto: { value: new Float32Array([r, g, b, kraft]) },
        uFotoB: { value: bunt },
        uBlatt: { value: new Float32Array(blatt) },
        uAbend,
        uFarbe: { value: farbe },
      };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = TEXT.reduce(
        (t, [a, n]) => t.replace(a, n),
        sh.fragmentShader.replace('#include <common>', KOPF)
      );
    };
    m.customProgramCacheKey = SCHLUESSEL;
    return m;
  }
  const punkt = (THREE, ...c) => {
    const t = new THREE.DataTexture(new Uint8Array(c), 1, 1);
    t.needsUpdate = true;
    return t;
  };
  let W = null,
    F = null;
  function weiss(THREE, m) {
    W = W || punkt(THREE, 255, 255, 255, 255);
    F = F || punkt(THREE, 128, 128, 255, 255);
    m.map = m.map || W;
    if (!m.normalMap) {
      m.normalMap = F;
      m.normalScale.set(0, 0);
    }
    m.roughnessMap = m.roughnessMap || W;
    m.aoMap = m.aoMap || W;
    return m;
  }
  const SCHLICHT = {
      transparent: false,
      alphaTest: 0,
      alphaMap: null,
      side: 0,
      vertexColors: true,
      flatShading: false,
    },
    BILDER = ['map', 'normalMap', 'roughnessMap', 'aoMap'],
    FREMD = ['metalnessMap', 'emissiveMap', 'bumpMap', 'displacementMap', 'lightMap'];
  function auch(THREE, m) {
    if (!m.isMeshStandardMaterial || Object.hasOwn(m, 'onBeforeCompile')) return m;
    const da = BILDER.filter(k => m[k]).length;
    if (da === 4) return kleide(m, { mittel: [1, 1, 1] });
    if (da || FREMD.some(k => m[k]) || Object.keys(SCHLICHT).some(k => m[k] !== SCHLICHT[k])) return m;
    return kleide(weiss(THREE, m), { mittel: [1, 1, 1], kraft: 0 });
  }
  const abend = (THREE, m, uAbend, art) =>
    kleide(weiss(THREE, m), { mittel: [1, 1, 1], kraft: 0, uAbend, farbe: ARTEN.indexOf(art) });
  return { kleide, auch, weiss, abend };
})();
