// The first page of the product test (seiten/index.html): who agrees gets a random number and goes on to the planner; before that nothing is kept and nothing is sent.
//   /freunde, /verein, /probelauf, /offen lead here as ?von=… (bauen.py _redirects)          ?vorab  opens the test before it begins (for looking at it)
import { POST } from './post.js';
import { GAERTEN } from './aufgaben.js';
import { FILM } from '../film.js';
import { FILMSPIEL } from '../../src/grund/ablage/film_spiel.js';
const $ = id => document.getElementById(id),
  P = POST.mach({ lager: localStorage, holen: (...a) => fetch(...a) }),
  Q = new URLSearchParams(location.search),
  da = P.da();
for (const [k, t] of GAERTEN) {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  Object.assign(i, { type: 'radio', name: 'garten', value: k, checked: !!da && k === da.garten, onchange: () => sag(false) });
  s.textContent = t;
  l.append(i, s);
  $('gaerten').append(l);
}
// What is still missing is said when somebody wants to begin. Before that the button was grey until both answers were there: a grey button says nothing, and when Safari loads the page again it brings back
// the answers one sees, but not what the program knew of them – both were there and the button stayed grey (Apple's simulator, 2.1.2027). So the page itself is asked, at the moment it counts
const wahl = () => (document.querySelector('#gaerten input:checked') || {}).value || '';
function sag(laut = true) {
  const t = !wahl() ? 'Wähl noch aus, welchen Garten du planst.' : !$('ja').checked ? 'Setz bitte noch den Haken, dann geht es los.' : '';
  // (once it has been said it goes on with the answers, but never comes by itself)
  if (!laut && $('fehlt').hidden) return t;
  $('fehlt').hidden = !t;
  if ($('fehlt').textContent !== t) $('fehlt').textContent = t;
  return t;
}
$('ja').onchange = () => sag(false);
// browsers inside other apps keep nothing for long, and some draw no 3D
if (/FBAN|FBAV|Instagram|Line\/|MicroMessenger|GSA\//.test(navigator.userAgent)) $('app').hidden = false;
// open, not yet, or over: Falko's switch in the evaluation. No answer (a train, a tunnel) says nothing about the test: then one may begin, what one writes waits in the browser until there is a connection
async function stand() {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch('api/stand', { signal: AbortSignal.timeout(5000) });
      if (r.ok) return (await r.json()).frei;
    } catch (e) {
      // (once more)
    }
    await new Promise(ok => setTimeout(ok, 600));
  }
  return 'ja';
}
stand().then(frei => ($(frei === 'ja' || Q.has('vorab') ? 'form' : frei === 'aus' ? 'aus' : 'zu').hidden = false));
// somebody comes back: straight on
if (da && !da.ende) {
  $('hin').hidden = false;
}
// the product film, before anybody has to decide anything (<main data-film>: bauen.py says whether it lies beside the page); nothing of it is fetched before the click
if (FILM.da && document.querySelector('main').dataset.film) {
  const k = $('film'), d = document.createElement('dialog'), zu = document.createElement('button'), p = document.createElement('p'), fuss = document.createElement('div'), ort = f => 'planer/' + f;
  k.querySelector('small').textContent = `${Math.floor(FILM.dauer / 60)}:${String(FILM.dauer % 60).padStart(2, '0')}`;
  k.hidden = false;
  d.className = 'film';
  d.setAttribute('aria-label', 'Der Gartenplaner im Film');
  Object.assign(zu, { type: 'button', className: 'taste', textContent: 'Schließen', onclick: () => d.close() });
  Object.assign(p, { className: 'leise', role: 'status' });
  fuss.append(p, zu);
  k.onclick = () => {
    const v = Object.assign(document.createElement('video'), { controls: true, playsInline: true, preload: 'none', poster: ort(FILM.poster) });
    v.setAttribute('aria-label', 'Der Gartenplaner im Film');
    for (const [s, name, vtt] of FILM.untertitel) v.append(Object.assign(document.createElement('track'), { kind: 'subtitles', srclang: s, label: name, src: ort(vtt) }));
    d.replaceChildren(v, fuss);
    if (!d.isConnected) document.body.append(d);
    d.showModal();
    d.addEventListener('close', FILMSPIEL.spiele(v, ort(FILMSPIEL.welche(FILM)), (was, n) => (p.textContent = was === 'holt' ? `Der Film wird geholt: ${n} %` : was ? 'Der Film lässt sich in diesem Browser nicht abspielen.' : '')), { once: true });
  };
  d.onclick = e => e.target === d && d.close(); // (a click beside it)
}
$('form').onsubmit = e => {
  e.preventDefault();
  if (sag()) return $(wahl() ? 'ja' : 'gaerten').closest('label, fieldset').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const garten = wahl();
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
