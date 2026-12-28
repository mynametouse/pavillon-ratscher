// probe: „Meine Gärten“ by itself (src/grund/ablage/). Opening a garden only says so here and keeps it, as the planner will after a change. …/planer/probe/teilen.html
import { ABLAGE } from '../../src/grund/ablage/ablage.js';
import { RAUM } from '../../src/grund/ablage/raum.js';
import { TEILEN } from '../../src/grund/ablage/teilen.js';
import { TEILFENSTER } from '../../src/grund/ablage/teilen_fenster.js';
import { MUSTER } from '../../src/grund/ablage/ablage_muster.js';
import { GAERTEN } from '../../src/grund/ablage/gaerten.js';
document.body.style.cssText = 'background:#eceee8;color:#23241f';
const P = (window.PROBE = { ABLAGE, RAUM, TEILEN, TEILFENSTER, MUSTER, neu: 0, offen: null, gespeichert: null });
P.schreib = () => (P.gespeichert = ABLAGE.schreib(P.offen));
const g = GAERTEN.baue(document.body, {
  beispiele: '../beispiele/',
  neu() {
    P.neu++;
    g.melde('Hier beginnt der Weg zu einem neuen Grundstück.');
  },
  oeffne(paket) {
    P.offen = paket;
    P.schreib();
    g.melde(`Hier öffnet sich „${paket.name}“ in 3D.`);
  },
});
await g.da;
window.PROBE_FERTIG = true;
