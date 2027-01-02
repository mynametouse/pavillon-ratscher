// What moves on the landing page (docs/planer/landingpage.md): one place in the garden, four pictures exactly over each other, and a lath to draw the years along. It goes by itself once, from
// today to the evening, until somebody takes hold of it. The film: kino.js.
import './kino.js';
const $ = s => document.querySelector(s),
  ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches,
  B = $('#buehne'),
  R = $('#tag'),
  WAS = ['Heute: das Haus und Rasen', 'Geplant: Terrasse, Stufen, Blumenwiese, Apfelbaum', 'Am Abend: Lichterkette und Kerzen brennen', 'Im Winter: Schnee liegt auf den Stufen'],
  weich = f => f * f * (3 - 2 * f),
  warte = ms => new Promise(r => setTimeout(r, ms));
let w = 0, // where it stands: 0 today, 1 planned, 2 evening, 3 winter, and everything in between
  ziel = 0,
  bild = 0,
  selbst = false, // (somebody has taken it into his own hands)
  gezogen = false;
function stelle(v, regler = true) {
  w = v;
  B.style.setProperty('--w', v.toFixed(3));
  if (regler) R.value = v;
  R.classList.toggle('faehrt', Math.abs(v - Math.round(v)) > 0.04); // (between two stops its arrows would lie on the words)
  R.setAttribute('aria-valuetext', WAS[Math.round(v)]);
}
function fahre(bis, ms, regler = true) {
  cancelAnimationFrame(bild);
  ziel = bis;
  const von = w,
    t0 = performance.now();
  return new Promise(ok => {
    const takt = t => {
      const f = ruhig ? 1 : Math.max(0, Math.min(1, (t - t0) / ms));
      stelle(von + (bis - von) * weich(f), regler);
      if (f < 1) bild = requestAnimationFrame(takt);
      else ok();
    };
    bild = requestAnimationFrame(takt);
  });
}
const halt = () => ((selbst = true), cancelAnimationFrame(bild));
R.addEventListener('pointerdown', () => (halt(), (gezogen = false)));
// (drawn, the picture follows at once; pressed somewhere else on the lath, it goes there)
R.addEventListener('input', () => ((gezogen = true), halt(), Math.abs(+R.value - w) > 0.35 ? fahre(+R.value, 500, false) : stelle(+R.value, false)));
R.addEventListener('change', () => fahre(Math.round(+R.value), 450));
// (an iPhone moves the frame only where one takes hold of it: there a tap on a word comes as a click alone)
R.addEventListener('click', e => {
  if (gezogen) return;
  const k = R.getBoundingClientRect(),
    rahmen = 92; // (--rahmen in landung.css)
  halt();
  fahre(Math.max(0, Math.min(3, Math.round(((e.clientX - k.left - rahmen / 2) / (k.width - rahmen)) * 3))), 900);
});
R.addEventListener('keydown', e => {
  const um = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key],
    hin = e.key === 'Home' ? 0 : e.key === 'End' ? 3 : um ? Math.max(0, Math.min(3, Math.round(ziel) + um)) : null;
  if (hin === null) return;
  e.preventDefault();
  halt();
  fahre(hin, 900);
});
if (ruhig) stelle((ziel = 2));
else
  Promise.all([...B.querySelectorAll('img')].slice(0, 3).map(i => i.decode().catch(() => 0))).then(async () => {
    for (const [pause, bis, ms] of [[1100, 1, 2600], [900, 2, 2800]]) {
      await warte(pause);
      if (selbst) return;
      await fahre(bis, ms);
    }
  });
