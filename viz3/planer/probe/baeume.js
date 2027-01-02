// probe: „Das habe ich gefunden“ on an invented aerial photo, with a stand-in for the map (…/planer/probe/baeume.html?garten=2). No service is asked for anything.
//   ?finder=wahrheit   the suggestions are the truth of the invented garden, every fourth one uncertain (for the test of the page)     ?unterlage=0   there is no photo
//   ?finder=netz       the finder with the net that sees hedges, as the planner uses it (baeume/hecken_netz.js)     ?dauer=5   looking takes five seconds longer
//   ?finder=auge       … and the second look, which brings yards, ways and sheds a moment later (baeume/auge.js), and the trees as that net sees them (&baum=0: without)
//   ?boden=1           the photo shows a drive and a shed no map knows
//   ?spaeter=5         … that moment takes five seconds longer
// window.PROBE: { karte, funde, paket, wahrheit, fertig: the packet „Weiter“ has handed over, noch(paket): the step once more with that packet,
//   unterlage(): from now on there is a photo, lies }
import { GRUND } from '../../src/grund/grund_schema.js';
import { MUSTERKARTE } from '../../src/grund/baeume/musterkarte.js';
import { MUSTER } from '../../src/grund/baeume/baeume_muster.js';
import { FUNDE } from '../../src/grund/baeume/funde.js';
import { BAEUME } from '../../src/grund/baeume/baeume_finde.js';
import { HECKENNETZ } from '../../src/grund/baeume/hecken_netz.js';
import { AUGE } from '../../src/grund/baeume/auge.js';
const Q = new URLSearchParams(location.search),
  { bild, paket, wahrheit } = MUSTER.garten(+(Q.get('garten') || 1), { boden: Q.has('boden') }),
  feld = document.body.appendChild(document.createElement('main')),
  seite = document.body.appendChild(document.createElement('aside'));
document.body.style.cssText = 'display:flex;overflow:hidden';
feld.style.cssText = 'flex:1;min-width:0;position:relative';
seite.style.cssText = 'flex:none;width:320px;height:100%';
const karte = MUSTERKARTE.baue(feld, { ort: paket.ort, bild });
const hatBild = karte.bild;
if (Q.get('unterlage') === '0') karte.bild = async () => null;
const gruen = wahrheit.filter(d => /^(baum|strauch|hecke)$/.test(d.typ)),
  o = { fertig: p => (PROBE.fertig = p) };
if (Q.get('finder') === 'wahrheit')
  o.finde = () => gruen.map((d, i) => ({ ...d, quelle: 'luftbild', sicher: i % 4 === 1 ? 0.3 : 0.85 }));
else if (Q.get('finder') === 'netz') o.finde = (b, f) => HECKENNETZ.finde(b, { ...f, holen: p => fetch('../' + p) });
else if (Q.get('finder') === 'auge') {
  const holen = p => fetch('../' + p),
    wissen = async () => (await new Promise(ok => setTimeout(ok, 1000 * (Q.get('spaeter') || 0))), { wege: [{ typ: 'weg', linie: [[-30, 27], [30, 27]], breite: 6 }] }); // prettier-ignore
  const mit = Q.get('baum') !== '0';
  o.finde = AUGE.samt((b, f) => HECKENNETZ.finde(b, { ...f, holen, ...(mit && { baum: AUGE.baeume(b, { grenze: f.grenze, infrarot: f.infrarot, holen }) }) }), wissen, { holen }); // prettier-ignore
}
if (Q.get('dauer')) {
  const f = o.finde || BAEUME.finde;
  o.finde = async (...a) => (await new Promise(ok => setTimeout(ok, 1000 * Q.get('dauer'))), f(...a));
}
const PROBE = (window.PROBE = { karte, paket, wahrheit, fertig: null, lies: GRUND.lies });
PROBE.unterlage = () => void (karte.bild = hatBild);
PROBE.noch = p => {
  if (PROBE.funde) PROBE.funde.weg();
  PROBE.funde = FUNDE.baue(seite, karte, p, o);
  return PROBE.funde.gesucht;
};
await PROBE.noch(paket);
window.PROBE_FERTIG = true;
