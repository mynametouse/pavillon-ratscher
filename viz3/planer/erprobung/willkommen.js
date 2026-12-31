// The first page of the product test (seiten/index.html): who agrees gets a random number and goes on to the planner; before that nothing is kept and nothing is sent.
//   /freunde, /verein, /probelauf, /offen lead here as ?von=… (bauen.py _redirects)          ?vorab  opens the test before it begins (for looking at it)
import { POST } from './post.js';
import { GAERTEN } from './aufgaben.js';
const $ = id => document.getElementById(id),
  P = POST.mach({ lager: localStorage, holen: (...a) => fetch(...a) }),
  Q = new URLSearchParams(location.search),
  da = P.da();
let garten = da ? da.garten : '';
for (const [k, t] of GAERTEN) {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  Object.assign(i, { type: 'radio', name: 'garten', value: k, checked: k === garten, onchange: () => ((garten = k), pruef()) });
  s.textContent = t;
  l.append(i, s);
  $('gaerten').append(l);
}
const pruef = () => ($('los').disabled = !($('ja').checked && garten));
$('ja').onchange = pruef;
// browsers inside other apps keep nothing for long, and some draw no 3D
if (/FBAN|FBAV|Instagram|Line\/|MicroMessenger|GSA\//.test(navigator.userAgent)) $('app').hidden = false;
// open, not yet, or over: Falko's switch in the evaluation
fetch('api/stand')
  .then(r => (r.ok ? r.json() : {}))
  .catch(() => ({}))
  .then(({ frei }) => ($(frei === 'ja' || Q.has('vorab') ? 'form' : frei === 'aus' ? 'aus' : 'zu').hidden = false));
// somebody comes back: straight on
if (da && !da.ende) {
  $('hin').textContent = 'Weitermachen';
  $('hin').href = 'planer/';
}
$('form').onsubmit = e => {
  e.preventDefault();
  if ($('los').disabled) return;
  if (P.da()) P.merk({ garten, aus: false });
  else {
    P.wer(Q.get('von') || 'offen', garten);
    P.sag('start', { garten, ua: navigator.userAgent.slice(0, 260), schirm: `${innerWidth}×${innerHeight} @${Math.round(devicePixelRatio * 100) / 100}`, touch: matchMedia('(pointer: coarse)').matches, speicher: navigator.deviceMemory || undefined, sprache: navigator.language });
    // (the browser may not clear the store by itself when it runs short of room)
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  // it is on its way, one second is enough: what does not arrive now goes from the next page
  Promise.race([P.schick(), new Promise(r => setTimeout(r, 1000))]).finally(() => (location.href = 'planer/'));
};
// „ohne Test“: who took part before does not any more
$('ohne').onclick = () => P.da() && P.merk({ aus: true });
