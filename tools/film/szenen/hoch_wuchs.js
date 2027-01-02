// The upright film of the loading screen (docs/planer/tempo.md, „Der hochkante Film“): a garden that comes the way gardens do. Falko: nothing may simply appear – things grow, are laid, are
// set down. This file runs before the page's own code (viz3/test/film_hoch.py: add_init_script): every drawing program gets a few lines more, which do nothing until a mesh is told how it
// comes. Then a wave runs over the garden, and behind it each mesh
//   HW.art(mesh, 1, delay, seconds)          rises: hedges, flowers, meadows, from the ground to their height, a little beyond it and back
//   HW.art(mesh, 2, delay, seconds)          is laid: ways, squares, soil, grain by grain along the front
//   HW.art(mesh, 3, delay, seconds, metres)  is set down: furniture, from so many metres above, softly
//   HW.art(mesh, 4, delay, seconds)          grows as a whole: trees and shrubs, each from its own foot (instanced meshes)
// (the names in it begin with w: some programs have macros called n or k)
//   HW.welle = { x, y, tempo, t, z }         it begins at (x, y) (metres of the world, ground at z), runs `tempo` metres a second, and t seconds have passed
(() => {
  const HW = (window.HW = { welle: { x: 0, y: 0, z: 0, tempo: 9, t: 1e6 }, an: true, programme: 0 }),
    G = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
  if (!G) return;
  const KOPF = `
uniform highp vec4 wA; // kind, front (metres from the middle), metres of the wave one thing takes to come, height it is set down from
uniform highp vec4 wB; // middle of the wave (x, z of the scene), height of the ground
`,
    V = `
out highp vec4 wP_;
void main() {
  wMain();
  wP_ = vec4(0.);
  if (wA.x < .5) return;
  mat4 wVP = projectionMatrix * viewMatrix;
  vec4 wQ = inverse(wVP) * gl_Position;
  wQ /= wQ.w;
  vec2 wFuss = wQ.xz;
  #ifdef USE_INSTANCING
  if (wA.x > 3.5) wFuss = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xz;
  #endif
  float wD = distance(wFuss, wB.xy), wK = clamp((wA.y - wD) / wA.z, 0., 1.);
  wP_ = vec4(wQ.x, wK, wQ.z, wD);
  if (wA.x < 1.5 || wA.x > 3.5) {
    float wE = wK - 1., wS = wK <= 0. ? 0. : 1. + 2.3 * wE * wE * wE + 1.3 * wE * wE; // (a little beyond its height, then back)
    if (wA.x > 3.5) wQ.xz = wFuss + (wQ.xz - wFuss) * wS;
    wQ.y = wB.z + (wQ.y - wB.z) * wS - (wK <= 0. ? 3. : 0.);
  } else if (wA.x > 2.5) wQ.y += wA.w * pow(1. - wK, 2.4);
  gl_Position = wVP * wQ;
}
`,
    F = `
in highp vec4 wP_;
float wKorn(vec2 wO) { wO = fract(wO * vec2(123.34, 456.21)); wO += dot(wO, wO + 45.32); return fract(wO.x * wO.y); }
void main() {
  if (wA.x > 1.5 && wA.x < 3.5) {
    float wN = wKorn(floor(wP_.xz * 24.)) * .65 + wKorn(floor(wP_.xz * 7.)) * .35;
    if (wA.x < 2.5) { if (wA.y - wP_.w < wN * wA.z) discard; }
    else if (wP_.y < .02 + wN * .32) discard;
  }
  wMain();
}
`;
  const quelle = G.shaderSource,
    nimm = G.useProgram;
  G.shaderSource = function (s, t) {
    const vs = this.getShaderParameter(s, this.SHADER_TYPE) === this.VERTEX_SHADER;
    if (
      /^\s*#version 300 es/.test(t) &&
      /void\s+main\s*\(/.test(t) &&
      (vs ? /uniform mat4 projectionMatrix;/ : /uniform mat4 viewMatrix;/).test(t)
    ) {
      // (behind the last of the first lines: extensions, precisions and defines have to come first)
      const Z = t.split('\n'),
        n = Z.findIndex(z => /^\s*(uniform|in|out|varying|attribute|vec|float|void|struct|layout)\b/.test(z));
      Z.splice(n, 0, KOPF);
      t = Z.join('\n').replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void wMain()') + (vs ? V : F);
      HW.programme++;
    }
    return quelle.call(this, s, t);
  };
  let prog = null,
    akt = null;
  const ORT = new WeakMap(),
    wo = (gl, p) => {
      let o = ORT.get(p);
      if (!o) ORT.set(p, (o = { a: gl.getUniformLocation(p, 'wA'), b: gl.getUniformLocation(p, 'wB'), war: false }));
      return o;
    };
  G.useProgram = function (p) {
    prog = p;
    return nimm.call(this, p);
  };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
    const alt = G[n];
    G[n] = function (...q) {
      const o = (akt || HW.war) && prog && wo(this, prog);
      if (o && o.a && (akt || o.war)) {
        const W = HW.welle;
        if (akt) {
          this.uniform4f(o.a, akt.art, (W.t - akt.spaet) * W.tempo, Math.max(0.01, akt.dauer * W.tempo), akt.hoch);
          if (o.b) this.uniform4f(o.b, W.x, -W.y, W.z || 0, 0);
          HW.war = true;
        } else this.uniform4f(o.a, 0, 0, 1, 0);
        o.war = !!akt;
      }
      return alt.apply(this, q);
    };
  }
  const MESH = new Map();
  HW.art = (m, art, spaet = 0, dauer = 0.6, hoch = 0.9) => {
    if (!MESH.has(m))
      MESH.set(m, {
        onBeforeRender: m.onBeforeRender,
        onAfterRender: m.onAfterRender,
        onBeforeShadow: m.onBeforeShadow,
        onAfterShadow: m.onAfterShadow,
      });
    const alt = MESH.get(m),
      w = { art, spaet, dauer, hoch };
    m.onBeforeRender = function (...q) {
      alt.onBeforeRender.apply(this, q);
      akt = HW.an ? w : null;
    };
    m.onAfterRender = function (...q) {
      akt = null;
      alt.onAfterRender.apply(this, q);
    };
    m.onBeforeShadow = function (...q) {
      if (alt.onBeforeShadow) alt.onBeforeShadow.apply(this, q);
      akt = HW.an ? w : null;
    };
    m.onAfterShadow = function (...q) {
      akt = null;
      if (alt.onAfterShadow) alt.onAfterShadow.apply(this, q);
    };
  };
  HW.weg = () => {
    for (const [m, a] of MESH) Object.assign(m, a);
    MESH.clear();
  };
})();
