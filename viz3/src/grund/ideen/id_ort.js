// ===================== planer: where the files of the ideas lie (IDORT) =====================
// The small models, the pictures of the materials and the frame that asks Pinterest lie beside the pages of the general planner (…/planer/blick/, …/planer/pinnwand.html). Falko's garden,
// one floor higher on the same website, borrows them from there: nothing lies twice, and whoever knows one of the two pages has them in his browser already (LAGER, one store for both).
//   IDORT.zu('blick/liste.json') → its whole address
import { SAVE } from '../../core/save.js';
export const IDORT = {
  LAGER: 'gp-blick',
  zu: p => new URL((SAVE.raum ? '' : 'planer/') + p, document.baseURI).href,
};
