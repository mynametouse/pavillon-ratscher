// ===================== natur-klang 6: listening to another hour (KLANGPROBE) =====================
// Who comes to the garden on a night in December hears next to nothing – rightly so. Under the volume sliders (Menü → Einstellungen → Ton) stands what is
// to be heard right now, and below it „Reinhören“: a morning in May, an evening in June, steady rain, a storm in October … Only the sound changes, the
// garden stays as it is. After three minutes, or when somebody turns the clock, it is now again.
//   KLANGPROBE.waehle(id)   'jetzt' | 'mai' | 'juni' | 'regen' | 'sturm' | 'nacht' | 'schnee'     KLANGPROBE.SZENEN, .aktiv()
import { LATE } from '../core/late.js';
import { CLOCK } from '../time/clock.js';
import { audio, setSound } from './audio.js';
import { KLANG } from './klang.js';
export const KLANGPROBE = (() => {
  const DAUER = 180; // s
  // a calm, dry hour; each scene says what is different (doy, min: day of the year and minute; auf, unter: sunrise and sunset here on that day)
  const RUHE = {
    regen: 0,
    gewitter: false,
    wind: 0.9,
    gust: 2,
    schnee: 0,
    frost: 0,
    nass: 0,
    temp: 12,
    sicht: 60000,
  };
  const SZENEN = [
    { id: 'jetzt', name: 'Jetzt' },
    { id: 'mai', name: 'Morgen im Mai', o: { doy: 135, min: 312, auf: 322, unter: 1254, nass: 0.2, temp: 8 } },
    { id: 'juni', name: 'Abend im Juni', o: { doy: 170, min: 1268, auf: 299, unter: 1291, temp: 19 } },
    {
      id: 'regen',
      name: 'Landregen',
      o: { doy: 200, min: 800, auf: 318, unter: 1276, regen: 3.4, wind: 2.2, gust: 4, nass: 1 },
    },
    {
      id: 'sturm',
      name: 'Herbststurm',
      o: { doy: 298, min: 780, auf: 480, unter: 1076, wind: 10, gust: 17, nass: 0.4, temp: 7 },
    },
    { id: 'nacht', name: 'Nacht im Oktober', o: { doy: 286, min: 1300, auf: 460, unter: 1100, temp: 5 } },
    { id: 'schnee', name: 'Wintertag', o: { doy: 20, min: 660, auf: 490, unter: 1008, schnee: 0.95, temp: -4 } },
  ];
  const NACH = Object.fromEntries(SZENEN.map(s => [s.id, s]));
  let an = 'jetzt',
    bis = 0,
    uhr = 0;
  const zeile = () => {
    const v = audio.vols(),
      z = v.gesamt * v.umgebung * v.natur > 0.005 ? KLANG.zeile() : '';
    if (an === 'jetzt' || !z) return z;
    return 'Nur der Ton: ' + NACH[an].name + '. ' + z;
  };
  function waehle(id) {
    const s = NACH[id];
    if (!s) return false;
    // (whoever wants to listen wants the sound on)
    if (s.o && !audio.ready()) setSound(true);
    an = id;
    bis = performance.now() + DAUER * 1000;
    uhr = CLOCK.t;
    KLANG.probe(s.o ? { ...RUHE, ...s.o } : null);
    zeigen();
    return true;
  }
  // ---------------- the line and the buttons under the sliders ----------------
  const box = document.querySelector('#volbox');
  let p = null,
    seg = null;
  if (box && !KLANG.S.aus) {
    p = document.createElement('p');
    p.className = 'mnote';
    p.id = 'naturnote';
    const row = document.createElement('div');
    row.className = 'mrow';
    row.innerHTML =
      '<span title="Nur der Ton wechselt, der Garten bleibt, wie er ist. Nach drei Minuten ist wieder jetzt.">Reinhören</span>';
    seg = document.createElement('div');
    seg.className = 'mseg';
    seg.id = 'hoerseg';
    seg.style.cssText = 'flex-wrap:wrap;border-radius:20px';
    for (const s of SZENEN) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.hoer = s.id;
      b.textContent = s.name;
      b.setAttribute('aria-pressed', String(s.id === an));
      b.addEventListener('click', () => waehle(s.id));
      seg.append(b);
    }
    row.append(seg);
    box.after(p, row);
    setInterval(() => {
      if (an !== 'jetzt') {
        // the clock turned by hand (it runs up to six minutes in a second by itself)
        const dreht = Math.abs(CLOCK.t - uhr) > 12;
        uhr = CLOCK.t;
        if (dreht || performance.now() > bis) waehle('jetzt');
      }
      if (p.offsetParent !== null) zeigen(); // (else the menu is shut)
    }, 700);
  }
  function zeigen() {
    if (!p) return;
    const z = zeile();
    if (p.textContent !== z) p.textContent = z;
    for (const b of seg.children) {
      const s = String(b.dataset.hoer === an);
      if (b.getAttribute('aria-pressed') !== s) b.setAttribute('aria-pressed', s);
    }
  }
  const API = { SZENEN, waehle, zeile, aktiv: () => an };
  LATE.KLANGPROBE = API;
  return API;
})();
window.KLANGPROBE = KLANGPROBE;
