// ===================== natur: more things for outside (AUSSEN2, pure – gathered by gb_mehr.js) =====================
// Two sections, two hands: what is fun to build and to use (agent spass – gb_spass*.js), what furnishes the garden outside (agent aussen).
// Each hand writes only into its own section; the last lines put the two together.
// ================================================ section fun (natur-spass) ================================================
import { GBSPASS } from './gb_spass.js';
const SPASS = GBSPASS.eintrag;
// ============================================ end of the section fun ============================================

// ============================================== section outside (natur-aussen) ==============================================
const DRAUSSEN = { typen: () => [], klein: {}, ganz: {} };
// ========================================== end of the section outside ==========================================

export const AUSSEN2 = {
  typen: (H, KLEIN) => [...SPASS.typen(H, KLEIN), ...DRAUSSEN.typen(H, KLEIN)],
  klein: { ...SPASS.klein, ...DRAUSSEN.klein },
  ganz: { ...SPASS.ganz, ...DRAUSSEN.ganz },
};
