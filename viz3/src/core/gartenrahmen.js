// ===================== lage (22.12.2026): the garden at its real place (LAGE) =====================
// Falko, 22.12.2026: „… dass der Bach nicht wirklich da lang fließt, wo er in Wirklichkeit lang fließt … Eigentlich ist vom Haus etwas mehr
// Platz, da der nicht so schräg lang fließt, sondern etwas paralleler … und auch wie die Nachbargrundstücke angeordnet sind.“ The analysis
// (docs/features/lage.md; official aerial photo, terrain model, buildings) shows why: his drawing of the garden was set upright when it became
// site.json, so the whole garden – pavilion, slab, houses, trees, border – stands turned by 23.5° against the world around it (terrain,
// aerial photo, village, Hubert's yard, the brook and the track east of the gate), which is right.
// Here is the one place that knows the turn: everything that belongs to the garden goes about D by PHI (clockwise) and then to C.
//   nach(x, y)      a point of the garden as it was drawn (site.json, the numbers in the garden's modules) → where it really lies
//   zurueck(x, y)   … and back (a point of the world as the garden's own drawing had it: „in front of the bungalow“, a plan's axes)
//   az(a)           a compass heading (0 north, 90 east) of the drawing → the real one;  winkel(w) a counter-clockwise angle (degrees)
//   stelle(o)       turns a three.js object whose place and turn were written in the drawing's coordinates (its matrix, once)
//   kasten([x0, x1, y0, y1]) → { c, az, hx, hy } the turned box (core/geo.js inRect);  M: the turn as a Matrix4 (three's axes)
// The usual state for everybody since 22.12.2026 (Falko has looked at it: „Der scheint korrekt zu liegen“). ?lage=alt (or ?lage=zeichnung) shows the
// garden as it was drawn: then all of these hand back what they were given. On the test server (localhost), and in Node, that is the usual state –
// as with ?bauphase in boot/boot.js –, so the older tests of the garden keep their numbers; ?lage=echt turns it on there. LAGE.normal: what an
// address without the parameter gives. Never write the numbers of the turn anywhere else.
import * as THREE from 'three';

export const LAGE = (() => {
  const wahl = (/[?&]lage=(echt|alt|zeichnung)\b/.exec(location.search) || [])[1],
    normal = typeof location.hostname === 'string' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname),
    an = wahl ? wahl === 'echt' : normal;
  const PHI = -23.457, // degrees, counter-clockwise positive: the garden turns clockwise
    D = [2, 2], // the middle of the slab in the drawing …
    C = [1.401, 0.262]; // … and where it really lies
  const t = (PHI * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t);
  const nach = (x, y) =>
    an ? [C[0] + (x - D[0]) * c - (y - D[1]) * s, C[1] + (x - D[0]) * s + (y - D[1]) * c] : [x, y];
  const zurueck = (x, y) =>
    an ? [D[0] + (x - C[0]) * c + (y - C[1]) * s, D[1] - (x - C[0]) * s + (y - C[1]) * c] : [x, y];
  const az = a => (an ? (((a - PHI) % 360) + 360) % 360 : a);
  const winkel = w => (an ? w + PHI : w);
  // three's axes: x east, y up, z = −north
  const M = new THREE.Matrix4();
  if (an) {
    const e = nach(0, 0);
    M.makeRotationY(t).setPosition(e[0], 0, -e[1]);
  }
  const stelle = o => {
    if (an) o.applyMatrix4(M);
    return o;
  };
  const kasten = b => {
    const [x, y] = nach((b[0] + b[1]) / 2, (b[2] + b[3]) / 2);
    return { c: [x, y], az: az(90), hx: (b[1] - b[0]) / 2, hy: (b[3] - b[2]) / 2 };
  };
  // nord: the model's north lies this many degrees west of true north (UTM grid and GEOMAN.xf) – a sun's true azimuth + nord is its heading here
  return {
    an,
    normal,
    PHI: an ? PHI : 0,
    D,
    C: an ? C : D,
    nord: an ? 2.99 : 0,
    nach,
    zurueck,
    az,
    winkel,
    M,
    stelle,
    kasten,
  };
})();
window.LAGE = LAGE;
