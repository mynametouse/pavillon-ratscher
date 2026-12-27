// ===================== tempo: one shader program for everything that wears a photo (FOTO) =====================
// The walls and roofs of a house divide their photo by its mean and take the colour from the corners. Those numbers stood in the shader's text, so every kind of wall and roof
// had a program of its own: nine in a village, each about 450 ms of Direct3D's compiler on a laptop. Here they are uniforms, and the program is one.
//   FOTO.kleide(m, { mittel: [r, g, b] | null (linear; null: read from the picture's smallest level), kraft: how strongly its light and dark shows (1), bunt: how much of its own hues (1) })
//   FOTO.auch(m)           a plain material with photo, relief and shine joins them, its picture unchanged; any other is left alone
//   FOTO.weiss(THREE, m)   white in place of the shine a picture does not have – the program asks for one
export const FOTO = (() => {
  const TEXT = `{ vec3 fM = uFoto.x > 0.0 ? uFoto.rgb : max( textureLod( map, vec2( 0.5 ), 12.0 ).rgb, vec3( 0.02 ) ), fQ = texture2D( map, vMapUv ).rgb / fM;
      fQ = mix( vec3( dot( fQ, vec3( 0.3333 ) ) ), fQ, uFotoB );
      diffuseColor.rgb *= max( mix( vec3( 1.0 ), fQ, uFoto.w ), 0.0 ); }`,
    SCHLUESSEL = () => 'foto';
  function kleide(m, { mittel, kraft = 1, bunt = 1 } = {}) {
    const [r, g, b] = mittel || [0, 0, 0],
      u = { uFoto: { value: new Float32Array([r, g, b, kraft]) }, uFotoB: { value: bunt } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec4 uFoto;\nuniform float uFotoB;')
        .replace('#include <map_fragment>', TEXT);
    };
    m.customProgramCacheKey = SCHLUESSEL;
    return m;
  }
  const auch = m =>
    m.map && m.normalMap && m.roughnessMap && m.aoMap && !Object.hasOwn(m, 'onBeforeCompile')
      ? kleide(m, { mittel: [1, 1, 1] })
      : m;
  let W = null;
  function weiss(THREE, m) {
    if (!W) {
      W = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      W.needsUpdate = true;
    }
    m.roughnessMap = m.roughnessMap || W;
    m.aoMap = m.aoMap || W;
    return m;
  }
  return { kleide, auch, weiss };
})();
