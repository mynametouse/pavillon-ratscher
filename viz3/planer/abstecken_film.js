// planer: what the pegs are good for, on the page with the list of them (abstecken.js). Falko, 1.1.2027: he had never worked with a plan or with pegs, and the list began at once with lengths.
// So the film stands above the list when it is opened for the first time, with two sentences beside it; afterwards it is a button at the end of the list. Nothing of it is fetched before the
// click but the question whether it is there; without a film, or without a net, the picture and the sentences stand alone.
//   const W = WOZU(E, { neu })   neu: nothing is ticked yet          W.el (or null)   W.knopf   for the end of the list: shows it, large, and plays it   W.an = what stands above changes its place
import { FILMSPIEL } from '../src/grund/ablage/film_spiel.js';
import { PFLOCKFILM as FILM } from '../src/grund/zeigen/pflock_film.js';

const MERK = 'gp-wozu-pflock',
  gesehen = () => {
    try {
      return !!localStorage.getItem(MERK);
    } catch {
      return false;
    }
  },
  merke = () => {
    try {
      localStorage.setItem(MERK, '1');
    } catch {
      /* a full or closed store: then it greets again */
    }
  };
export function WOZU(E, { neu = true, wohin }) {
  const zeit = `${Math.floor(FILM.dauer / 60)}:${String(Math.round(FILM.dauer % 60)).padStart(2, '0')}`,
    img = E('img', { src: 'zeigen/pfloecke.webp', alt: '', decoding: 'async' }),
    los = E('button', { type: 'button', class: 'los', hidden: true, onclick: () => spiele() }, E('i', { 'aria-hidden': 'true', html: '<svg viewBox="0 0 16 16"><path d="M4 2.500v11L13.500 8z"/></svg>' }), 'Film ansehen', E('small', {}, zeit)), // prettier-ignore
    bild = E('div', { class: 'film' }, img, los),
    sagt = E('p', { class: 'leise', role: 'status', hidden: true }),
    el = E(
      'aside',
      { class: 'wozu', 'aria-label': 'Wozu Pflöcke?' },
      bild,
      E('h2', {}, 'Wozu Pflöcke?'),
      E('p', {}, 'Mit Pflöcken und Schnur siehst du auf dem Rasen, wie groß alles wird, bevor du gräbst. Passt etwas nicht, steckst du den Pflock um.'), // prettier-ignore
      E('p', {}, 'Du brauchst zwei Maßbänder: Jeder Pflock steht dort, wo sich seine zwei Längen treffen.'),
      sagt,
      E('button', { type: 'button', class: 'gut', onclick: () => zu() }, 'Alles klar')
    );
  let stopp = null,
    da = null; // is there a film? asked once
  const frage = () =>
    (da ||= fetch(FILM.datei, { method: 'HEAD' })
      .then(r => r.ok)
      .catch(() => false)
      .then(ja => {
        if (ja) img.src = FILM.poster;
        los.hidden = !ja;
        return ja;
      }));
  function spiele() {
    if (stopp) return;
    const sprache = document.documentElement.lang || 'de',
      v = E('video', { controls: true, playsinline: true, preload: 'none', poster: FILM.poster, 'aria-label': 'Wozu Pflöcke?' }, FILM.untertitel.map(([s, name, vtt]) => E('track', { kind: 'subtitles', srclang: s, label: name, src: vtt, default: s === sprache && s !== 'de' }))); // prettier-ignore
    bild.replaceChildren(v);
    v.focus({ preventScroll: true });
    stopp = FILMSPIEL.spiele(v, FILMSPIEL.welche(FILM), (was, p) => {
      sagt.hidden = !was;
      sagt.textContent = was === 'holt' ? 'Der Film wird geholt: {p} %'.replace('{p}', p) : was ? 'Der Film lässt sich in diesem Browser nicht abspielen.' : ''; // prettier-ignore
    });
  }
  function zu() {
    if (stopp) stopp();
    stopp = null;
    bild.replaceChildren(img, los);
    el.remove();
    knopf.hidden = false;
  }
  const knopf = E('button', { type: 'button', hidden: true, onclick: async () => { const ja = frage(); knopf.hidden = true; wohin(el); el.scrollIntoView({ block: 'start' }); if (await ja) spiele(); } }, 'Wozu Pflöcke?'); // prettier-ignore
  const oben = neu && !gesehen();
  if (oben) (merke(), frage());
  else knopf.hidden = false;
  return { el: oben ? el : null, knopf, zu, offen: () => el.isConnected };
}
