// ===================== planer: „Film ansehen“ on the first page (FILMFENSTER) =====================
// The product film of the planner in a window over the page: with sound, because somebody asked for it, with subtitles to switch on. Nothing of it is fetched before the click but its length,
// which is written down (viz3/planer/film.js says where the film lies; as long as there is none, there is no button either).
//   FILMFENSTER.knopf(film, W, klein) → the button, or null without a film       W: GPFENSTER.auf(…); klein: as a line of text, beside other links
//   film: { datei, klein (for a small screen), dauer (seconds), poster, untertitel: [[language, its name, file.vtt] …] }
import { T } from '../grund_text.js';
import { FILMSPIEL } from './film_spiel.js';
import { GPFENSTER } from './gaerten_fenster.js';
export const FILMFENSTER = (() => {
  const { E, zeichen } = GPFENSTER;
  const lang = s => ((s = Math.round(s)), `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  function auf(film, W) {
    const sprache = document.documentElement.lang || 'de',
      hinweis = E('p', { class: 'gp-klein', role: 'status', hidden: true }),
      sag = (was, p) => {
        hinweis.textContent = was === 'holt' ? T('Der Film wird geholt: {p} %', { p }) : was ? T('Der Film lässt sich in diesem Browser nicht abspielen.') : ''; // prettier-ignore
        hinweis.hidden = !was;
      },
      v = E(
        'video',
        { controls: true, playsinline: true, preload: 'none', poster: film.poster || null, 'aria-label': T('Der Gartenplaner im Film') }, // prettier-ignore
        // (the voice speaks German: who reads the page in another language finds his subtitles switched on)
        ...(film.untertitel || []).map(([s, name, vtt]) => E('track', { kind: 'subtitles', srclang: s, label: name, src: vtt, default: s === sprache && s !== 'de' })) // prettier-ignore
      ),
      d = W.fenster(T('Der Gartenplaner im Film'), v, hinweis);
    d.classList.add('gp-filmfenster');
    v.focus();
    d.addEventListener('close', FILMSPIEL.spiele(v, FILMSPIEL.welche(film), sag));
    return d;
  }
  function knopf(film, W, klein) {
    if (!film || !film.datei) return null;
    const t = film.dauer ? lang(film.dauer) : '';
    if (klein) return E('button', { type: 'button', class: 'gp-text', 'data-tu': 'film', onclick: () => auf(film, W) }, T('Film ansehen') + (t && ` (${t})`)); // prettier-ignore
    return E(
      'button',
      { type: 'button', class: 'gp-film', 'data-tu': 'film', onclick: () => auf(film, W) },
      E('i', { 'aria-hidden': 'true' }, zeichen('<path d="M5 2.8v10.4L13.4 8z" fill="currentColor"/>')),
      T('Film ansehen'),
      t && E('small', {}, t)
    );
  }
  return { knopf, auf, lang };
})();
