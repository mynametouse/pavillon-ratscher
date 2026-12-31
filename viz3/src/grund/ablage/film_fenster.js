// ===================== planer: „Film ansehen“ on the first page (FILMFENSTER) =====================
// The product film of the planner in a window over the page: with sound, because somebody asked for it, with subtitles to switch on. Nothing of it is fetched before the click but its length,
// which is written down (viz3/planer/film.js says where the film lies; as long as there is none, there is no button either).
//   FILMFENSTER.knopf(film, W, klein) → the button, or null without a film       W: GPFENSTER.auf(…); klein: as a line of text, beside other links
//   film: { datei, klein (for a small screen), dauer (seconds), poster, untertitel: [[language, its name, file.vtt] …] }
import { T } from '../grund_text.js';
import { GPFENSTER } from './gaerten_fenster.js';
export const FILMFENSTER = (() => {
  const { E, zeichen } = GPFENSTER;
  const lang = s => ((s = Math.round(s)), `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  // Safari plays a film only from a server that hands out parts of a file, and Cloudflare's hands out whole ones: then all of it is fetched first, and one sees how far it is.
  // → an address to play from (blob: – to be given back), or the film's own where parts are to be had
  async function holen(datei, signal, sag) {
    const a = await fetch(datei, { headers: { Range: 'bytes=0-1' }, signal });
    if (a.status !== 200 || !a.body) return datei;
    const soll = +a.headers.get('content-length') || 0,
      teile = [];
    let n = 0;
    for (const leser = a.body.getReader(); ;) {
      const { done, value } = await leser.read();
      if (done) break;
      teile.push(value);
      n += value.length;
      if (soll) sag(Math.min(90, 10 * Math.floor((10 * n) / soll)));
    }
    return URL.createObjectURL(new Blob(teile, { type: 'video/mp4' }));
  }
  function auf(film, W) {
    const sprache = document.documentElement.lang || 'de',
      klein =
        film.klein &&
        (matchMedia('(max-width: 700px)').matches || (navigator.connection && navigator.connection.saveData)),
      datei = klein ? film.klein : film.datei,
      hinweis = E('p', { class: 'gp-klein', role: 'status', hidden: true }),
      sag = satz => {
        hinweis.textContent = satz;
        hinweis.hidden = !satz;
      },
      ende = new AbortController(),
      v = E(
        'video',
        { controls: true, playsinline: true, preload: 'none', poster: film.poster || null, 'aria-label': T('Der Gartenplaner im Film') }, // prettier-ignore
        // (the voice speaks German: who reads the page in another language finds his subtitles switched on)
        ...(film.untertitel || []).map(([s, name, vtt]) => E('track', { kind: 'subtitles', srclang: s, label: name, src: vtt, default: s === sprache && s !== 'de' })) // prettier-ignore
      ),
      d = W.fenster(T('Der Gartenplaner im Film'), v, hinweis);
    let blob = '';
    const spiel = url => {
      if (ende.signal.aborted) return url.startsWith('blob:') && URL.revokeObjectURL(url);
      if (url.startsWith('blob:')) blob = url;
      sag('');
      v.src = url;
      v.play().catch(() => 0); // (then there is the button in its middle)
    };
    v.addEventListener(
      'error',
      () => v.getAttribute('src') && sag(T('Der Film lässt sich in diesem Browser nicht abspielen.'))
    );
    d.classList.add('gp-filmfenster');
    d.addEventListener('close', () => {
      ende.abort();
      v.pause();
      v.replaceChildren();
      v.removeAttribute('src');
      v.load();
      if (blob) URL.revokeObjectURL(blob);
    });
    v.focus();
    if (/Apple/.test(navigator.vendor)) {
      v.load(); // (within the tap: from here on the page may start it, even after a while)
      holen(datei, ende.signal, p => sag(T('Der Film wird geholt: {p} %', { p }))).then(spiel, () => spiel(datei));
    } else spiel(datei);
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
