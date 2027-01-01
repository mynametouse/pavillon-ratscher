// ===================== V60: what kind of device is this (GERAET) =====================
// Falko, 30.12.2026, 0:54: „Arbeite parallel auch an einer vollständigen Version, die fürs Handy geeignet ist, z. B. für iPhone 12 mini“. Up to V59 a phone got the garden mode's old windows of
// October. The general planner had meanwhile learnt to be used with fingers (gg/gg_finger.js: tap for click, a button for every key; shell/css/ruhig.css: its windows on a narrow screen) – here
// Falko's own garden says, before anything else runs, that it wants the same: on whatever is used with fingers only. A laptop gets nothing of it, with a touch screen neither: its mouse counts.
//   GERAET.finger   no mouse, no trackpad: a phone or a tablet      GERAET.handy   … with the narrower side under 600 points: a phone
//   GERAET.leicht   V63 (Falko, 30.12.2026, 10:30: „Läuft es am Handy gut? … Ggf. eigene Handy Version bauen soweit wie nötig“): on a phone or a tablet the garden takes less memory. Safari
//                   closes a page on an iPhone at about 1.5 GB, the pictures and nets of the graphics card counted in (webkit.org, bug 268816); the garden stood at 1.4 while it loaded.
//                   So: the largest pictures at half their size – a phone has a quarter of a laptop's points –, no village green with its lime trees 250 m away, and what is on the
//                   graphics card does not lie in the page's own memory as well (core/netz_leicht.js). ?leicht=0|1 (docs/features/auf-dem-handy.md, „Die leichte Fassung“)
//   GERAET.portion  V71: what is given to the graphics goes there in helpings, and nothing waits for it in a loop (boot/laden_portion.js): a phone, a tablet – and Safari on a Mac. Its process
//                   that draws is ended as well when it does not answer for fifteen seconds. Asked on a Mac of GitHub (1.1.2027, tools/handy/zeichnet.js): Chrome drew the garden there, Safari
//                   beside it an empty sky, and opened the page again and again. ?haeppchen=0|1
import { FINGERWORT } from '../grund/sprache/finger.js';
export const GERAET = (() => {
  const mq = q => !!(window.matchMedia && matchMedia(q).matches),
    finger = mq('(hover: none) and (pointer: coarse)'),
    handy = finger && Math.min(window.innerWidth, window.innerHeight) < 600,
    wahl = (location.search.match(/[?&]leicht=(\d)/) || [])[1],
    leicht = wahl ? wahl === '1' : finger,
    haeppchen = (location.search.match(/[?&]haeppchen=(\d)/) || [])[1],
    portion = haeppchen ? haeppchen === '1' : finger || /^Apple/.test(navigator.vendor || ''),
    D = document.documentElement.dataset;
  // (the general planner says it in its page's head for everybody: viz3/planer/bauen3d.py)
  // V64: here the calm windows and the free place to stand are for everybody, too – one base for both gardens (Falko, 28.12.2026, 9:18: „Verbesserungen, die der allgemeine Gartenplaner
  // entwickelt … sollen auch im Privatgartenprojekt zur Verfügung stehen“). data-spiele: this page has games as well, they keep their own letters (shell/css/ruhig.css). ?look=alt: as before
  if (!D.look && !/[?&]look=alt/.test(location.search))
    Object.assign(D, { look: 'ruhig', figur: D.figur || 'frei' }, finger ? {} : { spiele: '1' });
  if (finger && !D.finger) {
    D.finger = 'an';
    // (every sentence of the program that speaks of clicking is read for fingers as it comes; there its own layer does it, in two languages: grund/sprache/sprache.js)
    FINGERWORT.an();
  }
  // V64: data-hand says what somebody has in hand here. (data-finger="an" only says that a page may be used with fingers: the general planner's says so on every laptop, and since V60 the
  // names of its keys were gone there)
  if (finger) D.hand = 'finger';
  if (handy) D.handy = '1';
  return { finger, handy, leicht, portion };
})();
window.GERAET = GERAET;
