// ===================== MELDUNG: the short notice at the edge of the picture (#toast) =====================
// One place, one notice at a time: the next one takes the place of the one before. But a word that must be read (muss: „this browser keeps nothing, save
// your plan as a file“) stands its time. Otherwise the hint that comes by itself a moment after the start pushed it away before anybody could read it, and
// it is said only once. Until its time is over a hint waits for its turn, a mere „done“ is left out: what it tells is seen in the garden. A tap closes it.
//   MELDUNG.zeig(text, ms, muss)      MELDUNG.zu()
// What takes a while has a line of its own above it, with a bar: it changes all the time and pushes no notice away.
//   MELDUNG.fort(text, 0 … 1)         MELDUNG.fort() when it is done
const HINWEIS = 6000; // ms: who stands longer than this is written to be read
let T = null,
  bis = 0; // until then the notice that must be read stands
const platz = () => document.getElementById('toast');
function zeig(msg, ms = 3600, muss = false) {
  const t = platz();
  if (!t) return;
  const rest = bis - Date.now();
  if (rest > 0 && !muss) {
    if (ms >= HINWEIS) setTimeout(() => zeig(msg, ms), rest + 200);
    return;
  }
  bis = muss ? Date.now() + ms : 0;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(T);
  T = setTimeout(() => {
    t.hidden = true;
  }, ms);
}
function zu() {
  const t = platz();
  bis = 0;
  clearTimeout(T);
  if (t) t.hidden = true;
}
let F = null;
function fort(msg = '', anteil = 0) {
  if (!F) {
    const t = msg && platz();
    if (!t) return;
    F = document.createElement('div');
    F.id = 'toast-fort';
    F.className = 'ov toast';
    F.setAttribute('role', 'progressbar');
    t.before(F);
  }
  F.hidden = !msg;
  if (msg && F.textContent !== msg) F.textContent = msg;
  F.style.setProperty('--fort', anteil);
  F.setAttribute('aria-valuenow', Math.round(anteil * 100));
}
export const MELDUNG = { zeig, zu, fort };
