// ===================== planer: one thing out of a picture (IDDING) =====================
// The picture large over the garden; what somebody taps in it is cut out on this device and the rest steps back. The window beside it (ideen.js) says what it is and offers it twice:
// this very thing as a body (id_form.js, id_eigen.js), or what the library has of its kind, in the colours of the picture. One button, and it is in the hand.
//   IDDING.auf(I)                         the picture large                IDDING.zu(): away with it
//   await IDDING.tippe(I, x, y, was)      the thing at this point (0 … 1); was: the concept, when a find was clicked
//   IDDING.zeig(R)                        one that was made before, or came as a file (id_modell.js): no picture behind it, everything else the same
//   IDDING.feld({ el, knopf, platz })     the window's part about it       IDDING.klick(what, button) → true when the click was one of its own
//   IDDING.S  { I, M, was, name, wahl, art, hoehe, karten, fertig … }      IDDING.hoer(fn): something changed
// What a body from one picture cannot be is said, not hidden: a chair with legs one looks through is better taken from the library, and it is offered first.
import { $, stage } from '../../core/head.js';
import { GPLAN } from '../../gplan/gplan.js';
import { GBSZENEN } from '../../gbau/gb_szenen.js';
import { GGSZENEN } from '../../gg/gg_szenen.js';
import { T } from '../grund_text.js';
import { IDALTGLAS } from './id_altglas_bau.js';
import { IDWORTE } from './id_worte.js';
import { IDBILD } from './id_bild.js';
import { IDAUGE } from './id_auge.js';
import { IDFARBE } from './id_farbe.js';
import { IDFORM } from './id_form.js';
import { IDECKE } from './id_ecke.js';
import { IDEIGEN } from './id_eigen.js';
import { IDWERK } from './id_werk.js';
export const IDDING = (() => {
  const LEER = { I: null, punkte: [], maske: null, M: null, was: '', name: '', wahl: 'form', art: '', hoehe: 0, karten: [], toene: {}, laeuft: false, leer: '', dazu: false, fertig: false, echter: false, R: null, Z: null }; // prettier-ignore
  const S = { ...LEER, v: 0 },
    // what one had better take from the library: things one looks through, plants, buildings
    REGAL = new Set(['sitzen', 'bau', 'pflanze', 'boden']),
    KEINS = new Set(['stil', 'zeit', 'stoff']);
  let neu = () => {},
    G = null; // the large picture
  const setze = q => Object.assign(S, q);

  // ---------------- what it is ----------------
  // the piece with a little around it, looked at once more; what the whole picture showed at this place counts too
  async function wasIst(c, M, x, y, blick) {
    const w = M.x1 - M.x0,
      h = M.y1 - M.y0,
      r = 0.12,
      x0 = Math.max(0, M.x0 - w * r),
      y0 = Math.max(0, M.y0 - h * r),
      b = Math.min(1, M.x1 + w * r) - x0,
      g = Math.min(1, M.y1 + h * r) - y0,
      k = IDBILD.flaeche(b * c.width, g * c.height);
    k.getContext('2d').drawImage(c, x0 * c.width, y0 * c.height, b * c.width, g * c.height, 0, 0, k.width, k.height);
    const q = await IDAUGE.schau(k, { eng: true }),
      P = {};
    for (const [id, v] of Object.entries((q && q.w) || {})) P[id] = v;
    if (blick)
      for (const [id, K] of Object.entries(blick.karten || {})) {
        const n = Math.round(Math.sqrt(K.length)),
          hier = K[Math.min(n - 1, (y * n) | 0) * n + Math.min(n - 1, (x * n) | 0)] / 255;
        P[id] = (P[id] || 0) + 0.45 * hier * (blick.w[id] || 0);
      }
    const L = Object.entries(P)
      .filter(([id]) => IDWORTE.von(id) && !KEINS.has(IDWORTE.von(id).g))
      .sort((p, s) => s[1] - p[1]);
    return L.length && L[0][1] > 0.3 ? L[0][0] : '';
  }
  // what the library has of this kind
  function regal(was, name) {
    const w = (IDWORTE.von(was) || {}).was || {},
      db = GPLAN.data && GPLAN.data.db,
      I = window.GBINNEN,
      url = (art, id) => (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '',
      L = [];
    // (the one of old windows first where that is what is seen; beside every other greenhouse it is offered too)
    const alt = {
      art: 'moebel',
      id: IDALTGLAS.id(S.I ? IDALTGLAS.aus(S.I) : {}),
      name: IDALTGLAS.NAME,
      bild: IDALTGLAS.BILD,
    };
    if (w.haus) L.push(alt);
    for (const d of w.ding || [])
      if (I && I.ding(d)) L.push({ art: 'moebel', id: d, name: I.ding(d).name, bild: url('moebel', d) });
    for (const b of [w.bau, w.grenze].flat().filter(Boolean)) {
      const t = window.GBKAT && window.GBKAT.typ(b);
      if (t) L.push({ art: 'bau', id: b, name: t.name, bild: url('bau', b) });
    }
    if (was === 'gewaechshaus') L.push(alt);
    if (db) for (const p of (w.pflanze || []).filter(q => db.byId.get(q)).slice(0, 3)) L.push({ art: 'pflanze', id: p, name: GPLAN.M.fullName(db.byId.get(p)), bild: url('pflanze', p) }); // prettier-ignore
    return L.slice(0, name ? 3 : 0);
  }
  function farben(c, M) {
    const k = IDBILD.flaeche(M.b, M.h);
    k.getContext('2d', { willReadFrequently: true }).drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h); // prettier-ignore
    const P = IDFARBE.palette(IDBILD.px(k), M.b, M.h, {
        maske: Float32Array.from(M.a, v => (v > 200 ? v / 255 : 0)),
        n: 7,
      }),
      teil = fn => P.filter(fn).reduce((s, e) => s + e.teil, 0),
      // (cut out exactly, so what is mostly white or mostly black is so itself, and not its surroundings)
      an = { weiss: teil(e => e.lab[0] > 0.8 && IDFARBE.satt(e.lab) < 0.04) > 0.45, dunkel: teil(e => e.lab[0] < 0.34) > 0.5 }; // prettier-ignore
    return { ...IDFARBE.toene(P, an), holz: (IDFARBE.holz(P, an) || {}).farbe || '' };
  }

  // ---------------- a tap ----------------
  async function tippe(I, x, y, was = '') {
    const c = (IDWERK.lauf(I).bild || {}).c,
      dazu = S.dazu && S.I === I && S.M && !was,
      v = S.v + 1;
    if (!c) return;
    if (!dazu) setze({ ...LEER, I, was });
    setze({ v, laeuft: true, leer: '', R: null });
    auf(I);
    neu();
    const r = await IDAUGE.tipp(c, x, y);
    if (S.v !== v) return;
    if (!r) return void (setze({ laeuft: false, leer: 'auge' }), male(), neu());
    const punkte = [...S.punkte, [x, y]],
      maske = dazu && S.maske ? { ...r, m: r.m.map((q, i) => Math.max(q, S.maske.m[i])) } : r,
      M = IDFORM.schneide(maske, punkte, c.width, c.height, 360);
    if (!M) return void (setze({ laeuft: false, leer: S.M ? '' : 'nichts', dazu: false }), male(), neu());
    setze({ punkte, maske, M });
    male();
    if (!S.was) {
      const w = await wasIst(c, M, x, y, IDWERK.lauf(I).blick);
      if (S.v !== v) return;
      S.was = w;
    }
    const e = IDWORTE.von(S.was),
      karten = regal(S.was, e && e.name);
    setze({
      name: e && S.was !== 'ding' ? T(e.name) : '',
      karten,
      toene: farben(c, M),
      art: IDFORM.art(M, S.was),
      hoehe: S.hoehe || IDFORM.hoehe(S.was),
      wahl: karten.length && e && REGAL.has(e.g) ? karten[0].id : 'form',
      laeuft: false,
      dazu: false,
      leer: S.was === 'mensch' ? 'mensch' : '',
    });
    male();
    neu();
  }

  function zeig(R) {
    zu();
    setze({ ...LEER, v: S.v + 1, R, fertig: true, was: R.was || '', name: R.name || '', art: R.art, hoehe: R.hoehe });
    neu();
  }

  // ---------------- the picture large ----------------
  const D = (art, k, ...L) => {
    const e = document.createElement(art);
    if (k) e.className = k;
    e.append(...L);
    return e;
  };
  function auf(I) {
    const R = IDWERK.lauf(I);
    if (!R.bild) return;
    if (G && G.I === I) return;
    zu(); // (the post one took it from goes)
    const c = IDBILD.klein(R.bild.c, 768),
      k = D('canvas', 'k'),
      f = D('div', 'f', c, k),
      x = D('button', 'zu', '×'),
      e = D('div', '', f, x, D('p', 'wink', T('Tippe an, was du haben möchtest.')));
    e.id = 'gpideengross';
    c.className = 'b';
    x.type = 'button';
    x.setAttribute('aria-label', T('Bild schließen'));
    x.addEventListener('click', () => (zu(), neu()));
    for (const t of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart']) e.addEventListener(t, ev => ev.stopPropagation(), { passive: true }); // prettier-ignore
    f.addEventListener('click', ev => {
      const r = c.getBoundingClientRect();
      tippe(I, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
    });
    e.addEventListener('click', ev => ev.target === e && (zu(), neu()));
    G = { I, e, c, k, wink: e.lastChild };
    ($('p-3d') || stage).append(e);
    groesse();
    male();
  }
  // a page of somebody else at the same place (a post of Instagram): only shown
  function seite(url, name) {
    zu();
    const f = document.createElement('iframe'),
      x = D('button', 'zu', '×'),
      e = D('div', 'fremd', f, x);
    e.id = 'gpideengross';
    for (const [k, v] of [['sandbox', 'allow-scripts allow-same-origin allow-popups'], ['referrerpolicy', 'no-referrer'], ['title', name], ['src', url]]) f.setAttribute(k, v); // prettier-ignore
    x.type = 'button';
    x.setAttribute('aria-label', T('Schließen'));
    x.addEventListener('click', zu);
    G = { I: null, e, fremd: true };
    ($('p-3d') || stage).append(e);
  }
  function groesse() {
    if (!G || G.fremd) return;
    // (as large as it fits between the edges, the window „Ideen“ stays beside it)
    const r = G.e.getBoundingClientRect(),
      f = Math.min((r.width - 40) / G.c.width, (r.height - 84) / G.c.height, 1.6);
    G.e.style.setProperty('--b', Math.round(G.c.width * f) + 'px');
    G.e.style.setProperty('--h', Math.round(G.c.height * f) + 'px');
  }
  function zu() {
    if (!G) return;
    G.e.remove();
    G = null;
  }
  const maskenbild = M => {
    const c = IDBILD.flaeche(M.b, M.h),
      g = c.getContext('2d'),
      d = g.createImageData(M.b, M.h);
    for (let i = 0; i < M.a.length; i++) d.data.set([255, 255, 255, M.a[i]], i * 4);
    g.putImageData(d, 0, 0);
    return c;
  };
  // the piece alone, long side n (halved step by step: one large step makes its edge ragged)
  function ausgeschnitten(c, M, n) {
    let k = IDBILD.flaeche(M.b, M.h);
    const g = k.getContext('2d');
    g.drawImage(maskenbild(M), 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h);
    while (Math.max(k.width, k.height) > n) {
      const f = Math.max(0.5, n / Math.max(k.width, k.height)),
        t = IDBILD.flaeche(k.width * f, k.height * f),
        q = t.getContext('2d');
      q.imageSmoothingQuality = 'high';
      q.drawImage(k, 0, 0, t.width, t.height);
      if (t.width === k.width) break;
      k = t;
    }
    return k;
  }
  // the rest of the picture steps back, a light line runs round the thing
  function male() {
    if (!G || G.fremd) return;
    const { k, c } = G,
      n = Math.min(2, window.devicePixelRatio || 1),
      r = c.getBoundingClientRect(),
      M = S.I === G.I ? S.M : null;
    k.width = Math.max(1, Math.round(r.width * n));
    k.height = Math.max(1, Math.round(r.height * n));
    const g = k.getContext('2d');
    G.e.classList.toggle('sucht', S.laeuft);
    G.wink.textContent = S.laeuft ? T('Schneidet es aus …') : S.dazu ? T('Tippe an, was noch dazugehört.') : M ? T('Tippe etwas anderes an, oder nimm dieses.') : T('Tippe an, was du haben möchtest.'); // prettier-ignore
    if (!M) return;
    const B = maskenbild(M),
      ort = [M.x0 * k.width, M.y0 * k.height, (M.x1 - M.x0) * k.width, (M.y1 - M.y0) * k.height],
      t = IDBILD.flaeche(k.width, k.height),
      q = t.getContext('2d');
    q.shadowColor = '#fff';
    q.shadowBlur = 5 * n;
    for (let i = 0; i < 3; i++) q.drawImage(B, ...ort);
    q.shadowBlur = 0;
    q.globalCompositeOperation = 'destination-out';
    q.drawImage(B, ...ort);
    g.fillStyle = 'rgba(20,18,14,.66)';
    g.fillRect(0, 0, k.width, k.height);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(B, ...ort);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(t, 0, 0);
  }
  addEventListener('resize', () => G && (groesse(), male()));

  // ---------------- into the garden ----------------
  const hand = () => (S.Z && GGSZENEN.faengt() && GGSZENEN.S.id === S.Z.id ? 'hand' : S.Z && !GGSZENEN.faengt() && GGSZENEN.frisch() && GGSZENEN.S.letzte.id === S.Z.id ? 'steht' : ''); // prettier-ignore
  let nr = 0;
  async function rezept() {
    const q = { id: `idee-ding-${S.I ? S.I.id : S.R.nr}-${++nr}`, name: S.name || T('Ding aus einem Bild') };
    if (S.wahl === 'form') {
      const R = (S.R = S.R || (await IDEIGEN.neu({ c: IDWERK.lauf(S.I).bild.c, M: S.M, was: S.was, name: S.name, url: S.I.url || S.I.adr || '' }))); // prettier-ignore
      [R.art, R.hoehe] = [S.art, S.hoehe];
      IDEIGEN.merke(R);
      return GBSZENEN.dazu(IDECKE.einzeln({ ...q, ding: IDEIGEN.id(R) }));
    }
    const k = S.karten.find(e => e.id === S.wahl),
      { ts, ta, th, holz } = S.toene;
    return GBSZENEN.dazu(
      IDECKE.einzeln({
        ...q,
        name: k.name,
        ...(k.art === 'bau' ? { bau: k.id, o: { ...(holz ? { farbe: holz } : {}), ...(th ? { th } : {}) } } : { ding: k.id, o: Object.fromEntries(Object.entries({ ts, ta, th }).filter(e => e[1])) }), // prettier-ignore
      })
    );
  }
  async function hin() {
    const k = S.karten.find(e => e.id === S.wahl);
    if (k && k.art === 'pflanze') {
      zu();
      window.GG.arm('pflanze', k.id);
      return;
    }
    if (hand() === 'hand') return void GGSZENEN.setze();
    S.Z = await rezept();
    zu();
    GGSZENEN.waehle(S.Z.id);
    GGSZENEN.dorthin();
    neu();
  }
  // form or height changed while it is in the hand or stands since a moment ago
  async function anders() {
    if (!hand()) return;
    S.Z = await rezept();
    GGSZENEN.anders(S.Z.id);
    neu();
  }

  // ---------------- its part of the window ----------------
  const FORMEN = [['rund', 'Rund', 'Ein Topf, eine Laterne, eine Kugel: rundum gleich'], ['figur', 'Gewölbt', 'Eine Figur, ein Tier, ein Stein: vorn gewölbt, hinten glatt'], ['flach', 'Flach', 'Ein Tor, ein Gitter, ein Schild: was offen ist, bleibt offen']], // prettier-ignore
    mass = h =>
      h < 1
        ? Math.round(h * 100) + ' cm'
        : (Math.round(h * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' m',
    // the slider runs evenly from 10 cm to 5 m in steps that feel alike
    zuS = h => Math.round((1000 * Math.log(h / 0.1)) / Math.log(50)),
    vonS = s => {
      const h = 0.1 * 50 ** (s / 1000);
      return h < 1 ? Math.round(h * 50) / 50 : Math.round(h * 20) / 20;
    };
  const SAGT = {
    auge: 'Ausschneiden geht in diesem Browser nicht.',
    nichts: 'Hier lässt sich nichts ausschneiden. Tippe mitten auf das Ding.',
    mensch: 'Das ist jemand. Menschen kommen nicht als Ding in den Garten, tippe etwas anderes an.',
  };
  // the ones made before: their picture, kept as long as the page is open
  const VOR = new WeakMap();
  function vorschau(R) {
    if (!VOR.has(R)) {
      VOR.set(R, null);
      IDEIGEN.bild(R, 420).then(c => c && (VOR.set(R, c), neu()));
    }
    return VOR.get(R);
  }
  // what this device cannot do: its other sides as they really are. A finished model has them, and it is taken from any file. Whether a service that makes one out of a picture is named
  // here is for the owner of the planner to say, because the picture goes to others there (docs/planer/ideen.md): '' = none, or 'https://huggingface.co/spaces/microsoft/TRELLIS.2'
  const DIENST = '';
  function echter({ el, knopf }) {
    if (!S.echter) return knopf('dechter', { class: 'gp-id-mehr' }, T('Noch echter, mit allen Seiten?'));
    const sichern = knopf('dbild', {}, T('Ausschnitt speichern'));
    if (!DIENST) return el('div', { class: 'gp-id-echter' }, el('p', {}, T('Dafür braucht es ein fertiges 3D-Modell. Hast du eine GLB-Datei davon, zieh sie hier herein.')), el('p', {}, sichern)); // prettier-ignore
    return el(
      'div',
      { class: 'gp-id-echter' },
      el('p', {}, T('Ein KI-Dienst macht aus dem Ausschnitt ein ganzes 3D-Modell. Das Bild geht an ihn, wenn du es dort hochlädst.')), // prettier-ignore
      el('ol', {}, el('li', {}, sichern), el('li', {}, el('a', { href: DIENST, target: '_blank', rel: 'noopener noreferrer' }, 'TRELLIS.2 ↗'), ' ' + T('öffnen (offen, von Microsoft, ohne Konto) oder einen anderen Dienst, Bild hochladen, GLB laden')), el('li', {}, T('Die GLB-Datei hier hineinziehen'))) // prettier-ignore
    );
  }
  function feld({ el, knopf, platz }) {
    if (S.fertig) return fertiges({ el, knopf, platz });
    if (!S.I) return [];
    const leer = S.leer && el('p', { class: 'leise' }, T(SAGT[S.leer]));
    if (S.laeuft || S.leer || !S.M)
      return [el('div', { class: 'gp-id-name' }, el('h3', {}, S.laeuft ? T('Schneidet es aus …') : T('Tippe ein Ding an')), leer)]; // prettier-ignore
    const form = S.wahl === 'form',
      wo = hand(),
      stueck = ausgeschnitten(IDWERK.lauf(S.I).bild.c, S.M, 150);
    const karte = (id, name, bild) =>
      el('li', {}, knopf('dwahl', { 'data-w': id, class: S.wahl === id ? 'on' : '', 'aria-pressed': String(S.wahl === id), title: name }, bild, el('span', {}, name))); // prettier-ignore
    const regler = el('input', { type: 'range', min: '0', max: '1000', step: '5', value: String(zuS(S.hoehe)), 'data-dhoehe': '', 'aria-label': T('Höhe') }); // prettier-ignore
    return [
      el('div', { class: 'gp-id-name' }, el('input', { type: 'text', 'data-dname': '', value: S.name, placeholder: T('Wie heißt es?'), 'aria-label': T('Name'), maxlength: '60', autocomplete: 'off', spellcheck: 'false' })), // prettier-ignore
      el(
        'ul',
        { class: 'gp-id-wahl' },
        karte('form', T('Genau dieses'), stueck),
        S.karten.map(k => karte(k.id, T(k.name), k.bild ? el('img', { src: k.bild, alt: '' }) : el('i', {}))),
        el('li', {}, knopf('dmehr', { class: 'mehr' }, el('i', {}, '…'), el('span', {}, T('Mehr davon'))))
      ),
      form &&
        el(
          'div',
          { class: 'gp-id-form' },
          el('div', { class: 'gp-id-gr', role: 'group', 'aria-label': T('Form') }, FORMEN.map(([id, name, sagt]) => knopf('dart', { 'data-w': id, class: S.art === id ? 'on' : '', 'aria-pressed': String(S.art === id), title: T(sagt) }, T(name)))), // prettier-ignore
          el('label', {}, regler, el('output', {}, mass(S.hoehe)))
        ),
      form
        ? el(
            'p',
            { class: 'leise' },
            T('Das Bild zeigt nur eine Seite. Die anderen ergänzt der Planer in denselben Farben.')
          )
        : el('p', { class: 'leise' }, T('Aus der Bibliothek, gleich in den Farben vom Bild.')),
      form && !wo && echter({ el, knopf }),
      wo && platz(wo === 'hand'),
      el(
        'div',
        { class: 'gp-id-tu' },
        wo === 'steht'
          ? knopf('ganz', { class: 'gg-btn' }, T('Noch etwas aus diesem Bild'))
          : knopf('dhin', { class: 'gg-btn pri' }, wo ? T('Hier hinstellen') : T('In meinen Garten')),
        !wo && form && knopf('ddazu', { class: 'gg-btn' + (S.dazu ? ' on' : ''), 'aria-pressed': String(S.dazu), title: T('Es fehlt ein Stück? Tippe es im Bild an.') }, T('Teil dazu')), // prettier-ignore
        wo === 'hand' && knopf('leg', { class: 'gg-btn' }, T('Weglegen'))
      ),
    ];
  }
  function fertiges({ el, knopf, platz }) {
    const R = S.R,
      wo = hand(),
      datei = R.art === 'modell',
      regler = el('input', { type: 'range', min: '0', max: '1000', step: '5', value: String(zuS(S.hoehe)), 'data-dhoehe': '', 'aria-label': T('Höhe') }); // prettier-ignore
    return [
      el('div', { class: 'gp-id-stueck' }, vorschau(R) || el('span', { class: 'leer' }, '…')),
      el('div', { class: 'gp-id-name' }, el('input', { type: 'text', 'data-dname': '', value: S.name, placeholder: T('Wie heißt es?'), 'aria-label': T('Name'), maxlength: '60', autocomplete: 'off', spellcheck: 'false' })), // prettier-ignore
      el(
        'div',
        { class: 'gp-id-form' },
        !datei && el('div', { class: 'gp-id-gr', role: 'group', 'aria-label': T('Form') }, FORMEN.map(([id, name, sagt]) => knopf('dart', { 'data-w': id, class: S.art === id ? 'on' : '', 'aria-pressed': String(S.art === id), title: T(sagt) }, T(name)))), // prettier-ignore
        datei && el('span', {}, T('Höhe')),
        el('label', {}, regler, el('output', {}, mass(S.hoehe)))
      ),
      el('p', { class: 'leise' }, datei ? T('Aus deiner Datei. Sie bleibt in diesem Browser, in geteilten Gärten steht an ihrer Stelle eine schlichte Form.') : T('Aus einem Bild gemacht. Es bleibt in diesem Browser.')), // prettier-ignore
      wo && platz(wo === 'hand'),
      el(
        'div',
        { class: 'gp-id-tu' },
        wo === 'steht' ? knopf('fertig', { class: 'gg-btn' }, T('Weitere Idee')) : knopf('dhin', { class: 'gg-btn pri' }, wo ? T('Hier hinstellen') : T('In meinen Garten')), // prettier-ignore
        wo === 'hand' && knopf('leg', { class: 'gg-btn' }, T('Weglegen'))
      ),
    ];
  }
  // the piece as a file of its own: large, square, clear around it – what such services like best
  function speichere() {
    const c = IDWERK.lauf(S.I).bild.c,
      M = S.M,
      b = (M.x1 - M.x0) * c.width,
      h = (M.y1 - M.y0) * c.height,
      n = 1024,
      f = (n * 0.84) / Math.max(b, h),
      k = IDBILD.flaeche(n, n),
      g = k.getContext('2d'),
      ort = [(n - b * f) / 2, (n - h * f) / 2, b * f, h * f];
    g.imageSmoothingQuality = 'high';
    g.drawImage(maskenbild(M), ...ort);
    g.globalCompositeOperation = 'source-in';
    g.drawImage(c, M.x0 * c.width, M.y0 * c.height, b, h, ...ort);
    IDBILD.blob(k, 'image/png').then(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download =
        (S.name || T('Ding aus einem Bild'))
          .replace(/[^\p{L}\p{N} -]/gu, '')
          .trim()
          .replace(/ +/g, '-') + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  }
  function klick(w, b) {
    const v = b.dataset.w;
    if (w === 'dwahl') ((S.wahl = v), anders(), neu());
    else if (w === 'dart') ((S.art = v), anders(), neu());
    else if (w === 'dhin') hin();
    else if (w === 'dechter') {
      S.echter = true;
      neu();
      // (all of it to be seen, above the buttons that stay at the foot)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const e = document.querySelector('#gpideen .gp-id-echter');
        if (e) e.scrollIntoView({ block: 'end', behavior: 'smooth' });
      })); // prettier-ignore
    } else if (w === 'dbild') speichere();
    else if (w === 'ddazu') ((S.dazu = !S.dazu), auf(S.I), male(), neu());
    else if (w === 'dmehr') {
      const e = IDWORTE.von(S.was),
        L = window.GG && window.GG.bibliothek;
      zu();
      if (L && L.suche) L.suche(e ? T(e.suche || e.name) : '');
    } else if (w === 'ganz') weg();
    else return false;
    return true;
  }
  function regle(e, fertig) {
    S.hoehe = vonS(+e.value);
    const o = e.parentNode.querySelector('output');
    if (o) o.textContent = mass(S.hoehe);
    if (fertig) anders();
  }
  function nenne(name) {
    S.name = name.trim();
    if (S.R) ((S.R.name = S.name), IDEIGEN.merke(S.R));
  }
  function weg() {
    zu();
    setze({ ...LEER, v: S.v + 1 });
    neu();
  }
  return {
    S,
    auf,
    seite,
    zu,
    tippe,
    zeig,
    feld,
    klick,
    regle,
    nenne,
    weg,
    hand,
    hin,
    hoer: fn => void (neu = fn),
    offen: () => !!G,
  };
})();
