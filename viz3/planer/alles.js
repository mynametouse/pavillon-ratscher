// planer: „Was alles geht“ (…/planer/alles.html): everything there is to try, each with a click into a garden made for it (src/grund/pruefer/alles_seite.js)
import { ALLESSEITE } from '../src/grund/pruefer/alles_seite.js';
import { T } from '../src/grund/grund_text.js';
document.title = T('Was alles geht') + ' · ' + (window.PLANER_NAME || T('Gartenplaner'));
ALLESSEITE.baue(document.body, { beispiel: 'beispiele/hang.json' });
