// ===================== bau3d: trees and shrubs from the models of today's planner (BAUBAUM) =====================
export const BAUBAUM = (() => {
  const STOFFE = {};
  function neu({ THREE, S, hoehe, paket }) {
    return {
      einzeln: (d, o) => null, // → Object3D of one tree or shrub { typ, x, y, krone, hoehe, art }
      viele: L => null, // → Object3D of many [[x, y, krone, hoehe, art?] …], few draw calls
      weg() {},
    };
  }
  return { neu, STOFFE };
})();
