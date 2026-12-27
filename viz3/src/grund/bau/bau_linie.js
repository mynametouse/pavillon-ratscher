// ===================== bau3d: hedges, fences, walls (BAULINIE, pure) =====================
import { BAUNETZ } from './bau_netz.js';
export const BAULINIE = (() => {
  const STOFFE = {};
  function netz(d, H) {
    return BAUNETZ.neu();
  }
  return { netz, STOFFE };
})();
