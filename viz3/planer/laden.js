// planer: before the program of the 3D garden starts (…/planer/garten.html): reads the packet of the property and puts it where the program finds it.
//   ?beispiel=eben|hang|l-form   one of the invented ones (beispiele/)          ?g=<id>   a garden kept in this browser
// Then window.GRUNDSTUECK = the packet, window.SITE = what the program calls the site, and the program (window.PLANER_PROGRAMM) follows.
import { GRUND } from '../src/grund/grund_schema.js';
import { ortVon } from '../src/grund/grund_ort.js';
const Q = new URLSearchParams(location.search);
const zeige = s => {
  const l = document.getElementById('loading');
  if (!l) return;
  l.hidden = false;
  l.textContent = s;
};
window.PAV_T0 = performance.now();
window.addEventListener('error', e => {
  if (window.PAV_LOADED || /ResizeObserver|^Script error/i.test(e.message || '')) return;
  zeige('Der Garten konnte nicht geladen werden (' + (e.message || 'Fehler') + ').');
});
async function hole() {
  const b = Q.get('beispiel') || 'eben',
    r = await fetch(`beispiele/${b.replace(/[^a-z-]/g, '')}.json`);
  if (!r.ok) throw Error('Dieses Beispiel gibt es nicht.');
  return r.text();
}
hole()
  .then(t => {
    const r = GRUND.lies(t);
    if (!r.paket) throw Error(r.fehler.join(' '));
    window.GRUNDSTUECK = r.paket;
    window.SITE = ortVon(r.paket);
    const s = document.createElement('script');
    s.type = 'module';
    s.src = window.PLANER_PROGRAMM;
    s.onerror = () => zeige('Das Programm konnte nicht geladen werden.');
    document.body.append(s);
  })
  .catch(e => zeige(e.message));
