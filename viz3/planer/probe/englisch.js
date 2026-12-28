// planer, to try: the second language (src/grund/sprache/). A field for German text, below it what stands on the screen in English and which words have none yet.
// The layer here has a table of its own (window.PROBE.SPRACHE, for viz3/test/planer_englisch.py); ?tafel=en-….json loads a finished one from the folder sprache/.
import { SPRACHE } from '../../src/grund/sprache/sprache.js';
import { UEBERSETZER } from '../../src/grund/sprache/uebersetzer.js';
const el = (t, o = {}, ...k) => {
  const e = Object.assign(document.createElement(t), o);
  e.append(...k);
  return e;
};
const feld = el('textarea', { rows: 6, style: 'width:100%;font:inherit', value: 'Die Terrasse hat 24,5 m² und kostet etwa 1.200 €.' }),
  aus = el('p', { style: 'white-space:pre-wrap;font-size:1.2em' }),
  fehlt = el('p', { style: 'color:#a33' });
aus.setAttribute('translate', 'no');
document.body.append(el('main', { style: 'max-width:760px;margin:24px auto;padding:0 16px;font:16px/1.5 system-ui' }, el('h1', { textContent: 'Deutsch → English' }), feld, aus, fehlt));
let u = UEBERSETZER.baue({});
const zeig = () => {
  aus.textContent = feld.value.split('\n').map(u).join('\n');
  fehlt.textContent = feld.value
    .split('\n')
    .filter(z => u.rest(z) >= 1)
    .join(' | ');
};
feld.oninput = zeig;
const t = new URLSearchParams(location.search).get('tafel');
if (t)
  fetch('../sprache/' + t.replace(/[^\w.-]/g, ''))
    .then(r => r.json())
    .then(T => ((u = UEBERSETZER.baue(T)), zeig()));
zeig();
window.PROBE = { SPRACHE };
