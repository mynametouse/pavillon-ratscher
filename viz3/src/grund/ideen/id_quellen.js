// ===================== planer: where the pictures come from (IDQUELLEN) =====================
// Two ways to a picture without leaving the garden (Falko, 1.1.2027, 13:17: „ich würde natürlich gern direkt auf mein Instagram- oder Pinterest-Board zugreifen können, um dann auszuwählen“):
//   'suche'       a search for pictures right here, in collections that are free to use (SUCHE.von, id_suche.js): its field is the first thing on the first page
//   'pinterest'   one's own boards by one's name there: everything public, asked from this browser (id_pinterest.js). The name is kept in this browser
// Whatever was found elsewhere is copied there and put in here, or uploaded (Falko, 19:34: „strg c und strg v … und upload reichen eigentlich“). Links that lead away, and the picture taken out
// of another window, were here for a day: nobody understood them, and people stayed away (19:20, 19:25).
//   IDQUELLEN.haenge({ el, knopf, male, zu, nimm, brett, bild })      what the window (ideen.js) lends: its builder, a key, draw again, go to a page, take what was brought, a board, a picture
//   IDQUELLEN.feld()      the field of the search on the first page        IDQUELLEN.tuer()      the key to one's own boards        IDQUELLEN.leer()      the next search begins anew
//   IDQUELLEN.SEITEN      their pages        IDQUELLEN.klick(what, v)      IDQUELLEN.los(form, words)      → true: it was theirs
import { T } from '../grund_text.js';
import { IDBILD } from './id_bild.js';
import { IDPIN } from './id_pinterest.js';
import { IDQUELLE } from './id_quelle.js';
export const IDQUELLEN = (() => {
  const NAME = 'gp-pinterest',
    // wer: the name at Pinterest      P: what came of it { von, url, bretter, pins } or { grund }      wort, L, seite, mehr: the search
    S = { wer: '', P: null, fragt: false, wort: '', L: null, seite: 0, mehr: false, sucht: false, fehlt: '', tipp: {} }; // prettier-ignore
  // von(words, { seite }) → [{ klein, gross, titel, von, lizenz, url }]
  // (haus: Pixabay, Pexels, if pictures came from there – both want to be named then, with a link)
  const SUCHE = { von: null, haus: new Set() },
    HAUS = { Pixabay: 'https://pixabay.com/', Pexels: 'https://www.pexels.com/' };
  let D = null;
  try {
    S.wer = localStorage.getItem(NAME) || '';
  } catch {}
  const form = (art, wert, platz, knopf, name) =>
    D.el(
      'form',
      { class: 'gp-id-wort', 'data-form': art },
      D.el('input', { type: 'text', ['data-f' + art]: '', value: S.tipp[art] ?? wert, placeholder: platz, 'aria-label': name, autocomplete: 'off', spellcheck: 'false', maxlength: '120' }), // prettier-ignore
      D.el('button', { type: 'submit', class: 'gg-btn' }, knopf)
    );
  // ---------------- what stands of them on the first page ----------------
  const sucher = wort => form('suche', wort, T('Orangerie, Pergola aus Holz …'), T('Suchen'), T('Wonach suchst du?'));
  const tuer = () => D.knopf('quelle', { 'data-w': 'pinterest', class: 'gp-id-zu' }, D.zeichen(D.Z.pin, 18), D.el('span', {}, T('Deine Pinnwände bei Pinterest'))); // prettier-ignore
  // (whoever looks for the next thing begins with an empty field, without the last one's pictures: Falko, 1.1.2027, 19:20)
  function leer() {
    Object.assign(S, { wort: '', L: null, seite: 0, mehr: false, sucht: false, fehlt: '' });
    delete S.tipp.suche;
  }

  // (many small pictures at once, and a collection refuses some of them for a moment: asked again twice, or for a smaller one where there is one; what does not come then has no tile.
  // Until it is there the tile stays plain: no torn picture, no words in it)
  function nochmal(ev) {
    const m = ev.target,
      n = (m.dataset.mal = +(m.dataset.mal || 0) + 1),
      { sonst } = m.dataset;
    if (n > 2) return void m.closest('li')?.remove();
    m.style.opacity = '0';
    m.addEventListener('load', () => (m.style.opacity = ''), { once: true });
    delete m.dataset.sonst;
    setTimeout(() => m.isConnected && (m.src = sonst || m.src), sonst ? 0 : 900 * n);
  }
  // (an old photograph without colour, an engraving: nobody makes a thing for the garden out of that. It is seen on the small picture, and its tile goes)
  function grau(ev) {
    const m = ev.target,
      g = IDBILD.flaeche(12, 12).getContext('2d', { willReadFrequently: true });
    try {
      g.drawImage(m, 0, 0, 12, 12);
      if (IDBILD.einfarbig(g.getImageData(0, 0, 12, 12).data)) m.closest('li')?.remove();
    } catch {}
  }
  function bildchen(p) {
    const offen = p.bunt && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(p.klein), // (these may be read)
      m = D.el('img', { ...(offen ? { crossorigin: 'anonymous' } : {}), ...(p.sonst ? { 'data-sonst': p.sonst } : {}), src: p.klein, alt: p.text || '', loading: 'lazy', referrerpolicy: 'no-referrer' }); // prettier-ignore
    m.addEventListener('error', nochmal);
    if (offen) m.addEventListener('load', grau);
    return m;
  }
  const kacheln = (art, L) => D.el('ul', { class: 'gp-id-brett' }, L.map((p, i) => D.el('li', {}, D.knopf(art, { 'data-w': String(i), title: p.text || T('Diese Idee ansehen') }, bildchen(p))))); // prettier-ignore
  const wartet = s => D.el('div', { class: 'gp-id-warte laeuft', role: 'status' }, s);

  // ---------------- Pinterest: one's own boards ----------------
  async function person(name) {
    delete S.tipp.pin;
    S.wer = name;
    S.P = null;
    if (!name) {
      try {
        localStorage.removeItem(NAME);
      } catch {}
      return void D.male();
    }
    S.fragt = true;
    D.male();
    const r = await IDPIN.person(name);
    if (S.wer !== name) return;
    S.fragt = false;
    S.P = r;
    if (!r.grund)
      try {
        localStorage.setItem(NAME, name);
      } catch {}
    D.male();
  }
  function pinterest() {
    const { P } = S;
    if (S.wer && !P && !S.fragt) person(S.wer);
    if (!S.wer || (P && P.grund))
      return [
        D.el('h3', {}, T('Deine Pinnwände')),
        D.el('p', {}, T('Wie heißt du bei Pinterest?')),
        form('pin', S.wer, T('Name oder Link zu deinem Profil'), T('Zeigen'), T('Dein Name bei Pinterest')),
        P && P.grund && D.el('p', { class: 'gp-id-hin', role: 'alert' }, P.grund === 'netz' || P.grund === 'zeit' ? T('Pinterest antwortet gerade nicht. Versuch es gleich noch einmal.') : P.grund === 'leer' ? T('Dort ist nichts öffentlich zu sehen.') : T('Diesen Namen gibt es dort nicht. Er steht im Link zu deinem Profil, gleich nach pinterest.de/')), // prettier-ignore
        D.el('p', { class: 'leise' }, T('Zu sehen ist, was dort öffentlich ist. Dein Browser fragt Pinterest selbst, der Name bleibt auf diesem Gerät.')), // prettier-ignore
      ];
    if (!P) return [D.el('h3', {}, T('Deine Pinnwände')), wartet(T('Fragt Pinterest …'))];
    return [
      D.el('div', { class: 'gp-id-zeile' }, D.el('h3', {}, P.von || S.wer), D.knopf('pinweg', { class: 'gp-id-link' }, T('Anderer Name'))), // prettier-ignore
      D.el('p', { class: 'leise' }, T('Tippe ein Bild an, dann auf das Ding darin, das du haben möchtest.')),
      P.bretter.length > 0 && D.el('ul', { class: 'gp-id-pinnwaende' }, P.bretter.map((b, i) => D.el('li', {}, D.knopf('pinbrett', { 'data-w': String(i) }, D.el('img', { src: b.klein, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }), D.el('span', {}, D.el('b', {}, b.name), D.el('small', {}, T('{n} Bilder', { n: b.zahl }))))))), // prettier-ignore
      D.el('h4', {}, T('Zuletzt gemerkt')),
      kacheln('pinbild', P.pins),
      D.el('p', { class: 'leise' }, T('Fehlt eine Pinnwand? Füge ihren Link ein. Geheime Pinnwände zeigt Pinterest hier nicht.')), // prettier-ignore
    ];
  }

  // ---------------- a search for pictures ----------------
  async function suche(wort, mehr = false) {
    wort = wort.trim();
    if (!wort) return;
    delete S.tipp.suche;
    const seite = mehr ? S.seite + 1 : 1;
    Object.assign(S, { wort, seite, sucht: true, fehlt: '', ...(mehr ? {} : { L: null }) });
    D.male();
    const L = await SUCHE.von(wort, { seite }).catch(() => null);
    if (S.wort !== wort || S.seite !== seite) return;
    S.sucht = false;
    if (!L) S.fehlt = T('Die Bildsuche antwortet gerade nicht. Versuch es gleich noch einmal.');
    else {
      S.L = mehr && S.L ? [...S.L, ...L] : L;
      S.mehr = L.length >= 10;
      if (!S.L.length)
        S.fehlt = T(
          'Dazu gibt es dort kein freies Bild. Ein anderes Wort hilft oft: „Gartenhaus Glas“ statt „Orangerie“.'
        );
    }
    D.male();
  }
  const aussen = (name, adr) => D.el('a', { class: 'gp-id-link', href: adr, target: '_blank', rel: 'noopener noreferrer' }, name + ' ↗'); // prettier-ignore
  function sucht() {
    return [
      sucher(S.wort),
      S.sucht && !S.L && wartet(T('Sucht Bilder …')),
      S.L && S.L.length > 0 && D.el('p', { class: 'leise' }, T('Tippe ein Bild an, dann auf das Ding darin, das du haben möchtest.')), // prettier-ignore
      S.L && S.L.length > 0 && kacheln('suchbild', S.L.map(e => ({ klein: e.klein, sonst: e.winzig, bunt: true, text: [e.titel || e.name, e.von, e.lizenz].filter(Boolean).join(' · ') }))), // prettier-ignore
      S.fehlt && D.el('p', { class: 'gp-id-hin', role: 'status' }, S.fehlt),
      S.L && S.mehr && D.knopf('suchmehr', { class: 'gg-btn', 'aria-busy': String(S.sucht) }, S.sucht ? T('Sucht Bilder …') : T('Mehr zeigen')), // prettier-ignore
      SUCHE.haus.size
        ? D.el('p', { class: 'leise' }, T('Die Bilder kommen von') + ' ', ...[...SUCHE.haus].sort().flatMap((n, i) => [i ? ', ' : '', aussen(n, HAUS[n])]), ' ' + T('und aus freien Sammlungen (Wikimedia Commons, Openverse).')) // prettier-ignore
        : D.el('p', { class: 'leise' }, T('Gesucht wird in freien Sammlungen (Openverse, Wikimedia Commons).')),
    ];
  }

  // ---------------- clicks and words ----------------
  function klick(w, v) {
    if (w === 'quelle') D.zu(v);
    else if (w === 'pinweg') person('');
    else if (w === 'pinbrett') D.brett({ ...S.P.bretter[+v] });
    else if (w === 'pinbild') D.bild({ ...S.P.pins[+v] });
    else if (w === 'suchbild') {
      const e = S.L[+v];
      D.bild({
        url: e.url,
        adr: e.gross || e.klein,
        text: e.titel || '',
        von: [e.von, e.lizenz].filter(Boolean).join(', '),
      });
    } else if (w === 'suchmehr') suche(S.wort, true);
    else return false;
    return true;
  }
  function los(art, wort) {
    if (art === 'suche') {
      // (a link somebody wrote or put into the field is no word to look for)
      if (IDQUELLE.link(wort.trim())) D.nimm({ text: wort.trim() });
      else if (wort.trim()) (D.zu('suche'), suche(wort));
      return true;
    }
    if (art !== 'pin') return false;
    const q = IDQUELLE.link(wort),
      name = q && q.nutzer ? q.nutzer : wort.trim().replace(/^@/, '');
    if (q && q.art === 'brett') D.brett(q);
    else if (/^[\w.-]{2,60}$/.test(name)) person(name);
    else {
      S.wer = wort;
      S.P = { grund: 'geheim' };
      D.male();
    }
    return true;
  }
  return {
    S,
    SUCHE,
    person: name => (D.zu('pinterest'), person(name)),
    SEITEN: { pinterest, suche: sucht },
    feld: () => sucher(''),
    tuer,
    leer,
    klick,
    los,
    haenge: d => void (D = d),
    liest: () => !!IDBILD.tuer(), // what a board shows can be read here, too
  };
})();
