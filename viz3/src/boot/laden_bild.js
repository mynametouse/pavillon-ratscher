// ===================== LADEBILD: the calm loading screen (natur-laden, 23.12.2026) =====================
// A picture of the garden, a bar, one short sentence about what comes next (shell/panel_3d.html #ladebild, shell/css/laden.css). A small script in the
// page starts the bar before any of the model's code has arrived; from here on it follows the sections of the start (boot/laden_zeit.js): the bar runs
// towards the end of each section in the time that section took here last time. Bar, picture and sentences move by transform and opacity: they go on
// while the page computes. The technical line (#loading) keeps its texts for the tests and lies hidden behind the picture; a message that matters – the
// model could not be loaded, the graphics were reset – is shown instead of the picture.
import { LADEZEIT } from './laden_zeit.js';
export const LADEBILD = (() => {
  const $ = id => document.getElementById(id),
    el = $('ladebild'),
    bar = $('lb-bar'),
    satzEl = $('lb-satz'),
    line = $('loading');
  const SATZ = {
    Module: 'Häuser, Zäune und Wege werden aufgebaut …',
    Dateien: 'Holz, Blätter und Steine kommen dazu …',
    Aufbau: 'Dorf, Bach und Hügel werden aufgestellt …',
    Shader: 'Licht und Schatten werden eingerichtet …',
    Texturen: 'Die Farben werden aufgetragen …',
    'erstes Bild': 'Gleich ist der Garten da …',
    'Grafikkarte testen': 'Die Bildqualität wird eingestellt …',
    Vorlauf: 'Gleich geht es los …',
  };
  // how long each section takes (ms): as last time on this machine, else as on a laptop
  const NORM = [
    ['Seite', 5000],
    ['Module', 11000],
    ['Dateien', 9000],
    ['Aufbau', 7000],
    ['Shader', 7000],
    ['Texturen', 4000],
    ['erstes Bild', 3000],
    ['Grafikkarte testen', 1500],
    ['Vorlauf', 1500],
  ];
  const Z0 = window.LB0 && window.LB0.z,
    ZEIT = Z0 && Array.isArray(Z0.a) && Z0.g > 4000 ? Z0.a.map(a => [String(a[0]), Math.max(100, +a[1] || 0)]) : NORM;
  const S = { satz: 'Der Garten wird geholt …', anteil: 0, name: '', weg: !el };
  const summe = ZEIT.reduce((s, a) => s + a[1], 0);
  // (in steps, about two a second: what moves sixty times a second takes the graphics card from the garden, css/laden.css)
  function balken(ziel, ms) {
    if (!bar) return;
    let jetzt = 0;
    try {
      jetzt = new DOMMatrix(getComputedStyle(bar).transform).a;
    } catch (e) {}
    bar.style.transition = 'none';
    bar.style.transform = `scaleX(${jetzt.toFixed(4)})`;
    void bar.offsetWidth;
    bar.style.transition = `transform ${Math.round(ms)}ms steps(${Math.max(1, Math.round(ms / 600))})`;
    bar.style.transform = `scaleX(${Math.max(jetzt, Math.min(1, ziel)).toFixed(4)})`;
  }
  function satz(txt) {
    if (!txt || txt === S.satz) return;
    S.satz = txt;
    if (!satzEl) return;
    satzEl.classList.add('js');
    for (const o of [...satzEl.children]) {
      o.className = '';
      setTimeout(() => o.remove(), 700);
    }
    const s = document.createElement('span');
    s.textContent = txt;
    satzEl.appendChild(s);
    void s.offsetWidth;
    s.className = 'an';
  }
  // a section begins
  function abschnitt(name) {
    S.name = name;
    let vor = 0,
      ms = 1500;
    for (const [n, d] of ZEIT) {
      if (n === name) {
        ms = d;
        break;
      }
      vor += d;
    }
    const da = ZEIT.some(a => a[0] === name);
    S.anteil = Math.min(0.97, vor / summe);
    if (S.weg) return;
    // (while the modules run nothing can be painted: that sentence comes by itself, css/laden.css)
    if (name !== 'Module') satz(SATZ[name]);
    if (da) balken(Math.min(0.97, (vor + ms) / summe), ms * 1.1);
  }
  LADEZEIT.bei(abschnitt);
  // the page opens: the bar is full, the picture fades out over the garden
  function fertig() {
    S.anteil = 1;
    if (S.weg) return;
    S.weg = true;
    balken(1, 200);
    el.classList.add('fertig');
    setTimeout(() => {
      el.hidden = true;
      el.style.display = 'none';
    }, 800);
  }
  // messages of the technical line that must be read
  const MELDUNG = /konnte nicht geladen|zurückgesetzt|abgestürzt/;
  if (line && typeof MutationObserver === 'function')
    new MutationObserver(() =>
      document.body.classList.toggle('lade-meldung', !line.hidden && MELDUNG.test(line.textContent))
    ).observe(line, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden'],
    });
  return { fertig, satz, S };
})();
window.LADEBILD = LADEBILD;
