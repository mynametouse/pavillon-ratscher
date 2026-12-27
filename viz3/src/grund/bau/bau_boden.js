// ===================== bau3d: ways, water, areas and the ground itself (BAUBODEN, pure) =====================
import { BAUNETZ } from './bau_netz.js';
export const BAUBODEN = (() => {
  const STOFFE = {};
  function netz(d, H) {
    return BAUNETZ.neu();
  }
  function gelaende(paket, H) {
    return BAUNETZ.neu();
  }
  return { netz, gelaende, STOFFE };
})();
