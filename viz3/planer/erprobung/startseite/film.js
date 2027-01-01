// „Film mit Ton ansehen“ on the public start page: the product film in a window over it, played by the same piece as on the planner's own first page (src/grund/ablage/film_spiel.js) from where
// viz3/planer/film.js says it lies. Packed into start/film.js by setzen.py, and only where the film lies beside the page; nothing of the film is fetched before the click.
import { FILM } from '../../film.js';
import { FILMSPIEL } from '../../../src/grund/ablage/film_spiel.js';
const ort = f => 'planer/' + f,
  mach = (art, q, ...kinder) => {
    const e = Object.assign(document.createElement(art), q);
    e.append(...kinder);
    return e;
  };
export function auf() {
  const v = mach('video', { controls: true, playsInline: true, preload: 'none', poster: ort(FILM.poster) }, ...FILM.untertitel.map(([srclang, label, f]) => mach('track', { kind: 'subtitles', srclang, label, src: ort(f) }))), // prettier-ignore
    sagt = mach('p', { role: 'status' }),
    zu = mach('button', { type: 'button', textContent: 'Schließen', onclick: () => d.close() }),
    d = mach('dialog', { className: 'film', onclick: e => e.target === d && d.close() }, v, mach('div', {}, sagt, zu)); // (a click beside it closes it, too)
  for (const e of [d, v]) e.setAttribute('aria-label', 'Der Film mit Ton');
  document.body.append(d);
  d.showModal();
  const halt = FILMSPIEL.spiele(v, ort(FILMSPIEL.welche(FILM)), (was, n) => {
    sagt.textContent = was === 'holt' ? `Der Film wird geholt: ${n} %` : was ? 'Der Film lässt sich in diesem Browser nicht abspielen.' : ''; // prettier-ignore
  });
  d.addEventListener('close', () => (halt(), d.remove()), { once: true });
}
