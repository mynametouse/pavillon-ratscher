// ===================== planer: where the pictures come from (IDQUELLEN) =====================
// Three ways to a picture without leaving the garden (Falko, 1.1.2027, 13:17: „ich würde natürlich gern direkt auf mein Instagram- oder Pinterest-Board zugreifen können, um dann auszuwählen,
// oder zumindest innerhalb des Planers dann die Google-Bildsuche aktivieren“):
//   'pinterest'   one's own boards by one's name there: everything public, asked from this browser (id_pinterest.js). The name is kept in this browser
//   'suche'       a search for pictures right here, in free collections (SUCHE.von, id_suche.js)
//   'fenster'     what another window shows just now: Instagram, a secret board, Google's own search (id_fenster.js)
//   IDQUELLEN.haenge({ el, knopf, male, zu, nimm, oeffne, pin, brett, finger })      what the window (ideen.js) lends: its builder, a key, draw again, go to a page, take files, …
//   IDQUELLEN.leiste()      the row of keys on the first page        IDQUELLEN.SEITEN      their pages        IDQUELLEN.klick(what, v)      IDQUELLEN.los(form, words)      → true: it was theirs
import { toast } from '../../audio/audio.js';
import { T } from '../grund_text.js';
import { IDBILD } from './id_bild.js';
import { IDFENSTER } from './id_fenster.js';
import { IDPIN } from './id_pinterest.js';
import { IDQUELLE } from './id_quelle.js';
export const IDQUELLEN = (() => {
  const NAME = 'gp-pinterest',
    // wer: the name at Pinterest      P: what came of it { von, url, bretter, pins } or { grund }      wort, L, seite, mehr: the search
    S = { wer: '', P: null, fragt: false, wort: '', L: null, seite: 0, mehr: false, sucht: false, fehlt: '', holt: false, tipp: {} }; // prettier-ignore
  // von(words, { seite }) → [{ klein, gross, titel, von, lizenz, url }]      (null: no search of our own yet, only the others')
  // (pixabay(): its pictures are among them – it wants to be named then)
  const SUCHE = { von: null, pixabay: () => false };
  let D = null;
  try {
    S.wer = localStorage.getItem(NAME) || '';
  } catch {}
  const LUPE = '<circle cx="7" cy="7" r="4.4"/><path d="m10.3 10.3 3.5 3.5"/>',
    FENSTER =
      '<rect x="1.8" y="2.6" width="9.4" height="8" rx="1.4"/><path d="M13.9 6v6a1.4 1.4 0 0 1-1.4 1.4H5.6M1.8 5.2h9.4"/>';
  const Z = { lupe: LUPE, fenster: FENSTER };
  // ---------------- the row on the first page ----------------
  function leiste() {
    const L = [
      ['pinterest', 'Pinterest', 'pin'],
      ...(SUCHE.von || IDFENSTER.kann() ? [['suche', T('Bildsuche'), 'lupe']] : []),
      ...(IDFENSTER.kann() ? [['instagram', 'Instagram', 'insta'], ['fenster', T('Anderes Fenster'), 'fenster']] : []), // prettier-ignore
    ];
    return D.el('div', { class: 'gp-id-quellen', role: 'group', 'aria-label': T('Bilder finden') }, L.map(([id, name, z]) => D.knopf('quelle', { 'data-w': id }, D.zeichen(Z[z] || D.Z[z], 18), D.el('span', {}, name)))); // prettier-ignore
  }
  const form = (art, wert, platz, knopf, name) =>
    D.el(
      'form',
      { class: 'gp-id-wort', 'data-form': art },
      D.el('input', { type: 'text', ['data-f' + art]: '', value: S.tipp[art] ?? wert, placeholder: platz, 'aria-label': name, autocomplete: 'off', spellcheck: 'false', maxlength: '120' }), // prettier-ignore
      D.el('button', { type: 'submit', class: 'gg-btn' }, knopf)
    );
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
    const P = S.P,
      fenster = IDFENSTER.kann() && [' ', D.knopf('quelle', { 'data-w': 'fenster', class: 'gp-id-link' }, T('So kommen auch geheime Pinnwände herein.'))]; // prettier-ignore
    if (S.wer && !P && !S.fragt) person(S.wer);
    if (!S.wer || (P && P.grund))
      return [
        D.el('h3', {}, T('Deine Pinnwände')),
        D.el('p', {}, T('Wie heißt du bei Pinterest?')),
        form('pin', S.wer, T('Name oder Link zu deinem Profil'), T('Zeigen'), T('Dein Name bei Pinterest')),
        P && P.grund && D.el('p', { class: 'gp-id-hin', role: 'alert' }, P.grund === 'netz' || P.grund === 'zeit' ? T('Pinterest antwortet gerade nicht. Versuch es gleich noch einmal.') : P.grund === 'leer' ? T('Dort ist nichts öffentlich zu sehen.') : T('Diesen Namen gibt es dort nicht. Er steht im Link zu deinem Profil, gleich nach pinterest.de/')), // prettier-ignore
        D.el('p', { class: 'leise' }, T('Zu sehen ist, was dort öffentlich ist. Dein Browser fragt Pinterest selbst, der Name bleibt auf diesem Gerät.'), fenster), // prettier-ignore
      ];
    if (!P) return [D.el('h3', {}, T('Deine Pinnwände')), wartet(T('Fragt Pinterest …'))];
    return [
      D.el('div', { class: 'gp-id-zeile' }, D.el('h3', {}, P.von || S.wer), D.knopf('pinweg', { class: 'gp-id-link' }, T('Anderer Name'))), // prettier-ignore
      D.el('p', { class: 'leise' }, T('Tippe ein Bild an, dann auf das Ding darin, das du haben möchtest.')),
      P.bretter.length > 0 && D.el('ul', { class: 'gp-id-pinnwaende' }, P.bretter.map((b, i) => D.el('li', {}, D.knopf('pinbrett', { 'data-w': String(i) }, D.el('img', { src: b.klein, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }), D.el('span', {}, D.el('b', {}, b.name), D.el('small', {}, T('{n} Bilder', { n: b.zahl }))))))), // prettier-ignore
      D.el('h4', {}, T('Zuletzt gemerkt')),
      kacheln('pinbild', P.pins),
      D.el('p', { class: 'leise' }, T('Fehlt eine Pinnwand? Füge ihren Link ein. Geheime Pinnwände zeigt Pinterest hier nicht.'), fenster), // prettier-ignore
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
  const ausser = wort => {
    const q = encodeURIComponent(wort || T('Garten Ideen'));
    return [
      ['Google', 'https://www.google.com/search?udm=2&q=' + q],
      ['Pinterest', 'https://www.pinterest.com/search/pins/?q=' + q],
    ];
  };
  const aussen = (name, adr, art = 'gg-btn') => D.el('a', { class: art, href: adr, target: '_blank', rel: 'noopener noreferrer' }, name + ' ↗'); // prettier-ignore
  function sucht() {
    return [
      SUCHE.von && form('suche', S.wort, T('Orangerie, Pergola aus Holz …'), T('Suchen'), T('Wonach suchst du?')),
      S.sucht && !S.L && wartet(T('Sucht Bilder …')),
      S.L && S.L.length > 0 && D.el('p', { class: 'leise' }, T('Tippe ein Bild an, dann auf das Ding darin, das du haben möchtest.')), // prettier-ignore
      S.L && S.L.length > 0 && kacheln('suchbild', S.L.map(e => ({ klein: e.klein, sonst: e.winzig, bunt: true, text: [e.titel || e.name, e.von, e.lizenz].filter(Boolean).join(' · ') }))), // prettier-ignore
      S.fehlt && D.el('p', { class: 'gp-id-hin', role: 'status' }, S.fehlt),
      S.L && S.mehr && D.knopf('suchmehr', { class: 'gg-btn', 'aria-busy': String(S.sucht) }, S.sucht ? T('Sucht Bilder …') : T('Mehr zeigen')), // prettier-ignore
      IDFENSTER.kann() && D.el('h4', {}, SUCHE.von ? T('Noch mehr Auswahl') : T('Bildsuche')),
      IDFENSTER.kann() && D.el('p', {}, T('Such dort weiter und hol das Bild dann hierher:')),
      IDFENSTER.kann() && D.el('div', { class: 'gp-id-tu frei' }, ausser(S.wort).map(([n, a]) => aussen(n, a)), holen()), // prettier-ignore
      SUCHE.von && SUCHE.pixabay() && D.el('p', { class: 'leise' }, T('Die Bilder kommen von') + ' ', aussen('Pixabay', 'https://pixabay.com/', 'gp-id-link'), ' ' + T('und aus freien Sammlungen (Wikimedia Commons, Openverse).')), // prettier-ignore
      SUCHE.von && !SUCHE.pixabay() && D.el('p', { class: 'leise' }, T('Gesucht wird in freien Sammlungen (Openverse, Wikimedia Commons). Google lässt seine Bildsuche seit dem 1. Januar 2027 in keiner anderen Seite mehr zu.')), // prettier-ignore
    ];
  }

  // ---------------- what another window shows ----------------
  const holen = () => D.knopf('holen', { class: 'gg-btn pri', 'aria-busy': String(S.holt) }, S.holt ? T('Das Bild kommt …') : IDFENSTER.an ? T('Nächstes Bild von dort holen') : T('Bild von dort holen')); // prettier-ignore
  function fenster() {
    const nr = (n, ...k) => D.el('li', {}, D.el('b', {}, String(n)), D.el('div', {}, ...k));
    return [
      D.el('h3', {}, S.insta ? T('Von Instagram') : T('Aus einem anderen Fenster')),
      S.insta && D.el('p', {}, T('Instagram gibt deine gespeicherten Beiträge an kein anderes Programm heraus. Mit zwei Klicks kommen sie trotzdem herein:')), // prettier-ignore
      D.el(
        'ol',
        { class: 'gp-id-schritte' },
        nr(1, T('Öffne dort dein Bild, am besten groß.'), D.el('div', { class: 'gp-id-tu frei' }, aussen('Instagram', 'https://www.instagram.com/'), !S.insta && aussen('Pinterest', 'https://www.pinterest.com/'), !S.insta && aussen(T('Google Bilder'), ausser(S.wort)[0][1]))), // prettier-ignore
        nr(2, T('Komm hierher zurück und hol es:'), D.el('div', { class: 'gp-id-tu frei' }, holen())),
        nr(3, T('Tippe im Bild auf das Ding, das du haben möchtest.'))
      ),
      IDFENSTER.an
        ? D.el('p', { class: 'gp-id-hin' }, T('Das Fenster ist verbunden. Blättere dort weiter und hol das nächste Bild.') + ' ', D.knopf('anderes', { class: 'gp-id-link' }, T('Anderes Fenster wählen')), ' · ', D.knopf('trennen', { class: 'gp-id-link' }, T('Trennen'))) // prettier-ignore
        : D.el('p', { class: 'leise' }, T('Beim ersten Mal fragt dein Browser, welches Fenster gemeint ist. Übernommen wird immer nur ein einzelnes Bild, wenn du klickst, und es bleibt in diesem Browser.')), // prettier-ignore
    ];
  }
  async function hole(anderes) {
    if (S.holt) return;
    S.holt = true;
    D.male();
    const f = await IDFENSTER.hole(anderes).catch(() => null);
    S.holt = false;
    if (f) return void D.nimm({ dateien: [f] });
    if (f === null) toast(T('Von dort kam kein Bild. Ist das Fenster noch offen und nicht ganz klein gemacht?'), 7000, true); // prettier-ignore
    D.male();
  }

  // ---------------- clicks and words ----------------
  function klick(w, v) {
    if (w === 'quelle') {
      S.insta = v === 'instagram';
      D.zu(v === 'instagram' ? 'fenster' : v);
    } else if (w === 'pinweg') person('');
    else if (w === 'pinbrett') D.brett({ ...S.P.bretter[+v] });
    else if (w === 'pinbild') D.bild({ ...S.P.pins[+v] });
    else if (w === 'suchbild') {
      const e = S.L[+v];
      D.bild({ url: e.url, adr: e.gross || e.klein, text: e.titel || '' });
    } else if (w === 'suchmehr') suche(S.wort, true);
    else if (w === 'holen') hole(false);
    else if (w === 'anderes') hole(true);
    else if (w === 'trennen') IDFENSTER.los();
    else return false;
    return true;
  }
  function los(art, wort) {
    if (art === 'suche') return (suche(wort), true);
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
    SEITEN: { pinterest, suche: sucht, fenster },
    leiste,
    klick,
    los,
    haenge(d) {
      D = d;
      IDFENSTER.hoer(() => D.male());
    },
    liest: () => !!IDBILD.tuer(), // what a board shows can be read here, too
  };
})();
