// ===================== planer: „Mit meiner KI nachbauen“ (IDKI) =====================
// Many have an AI anyway – ChatGPT, Claude, Gemini – and it understands pictures better than anything that fits into a browser. So it looks, and the planner builds: the piece of the
// picture and what is asked of it (id_auftrag.js) go into the clipboard, somebody puts both into their own chat, and the answer comes back the same way (Ctrl + V, or a button). It costs
// nothing, needs no key and no account here, and the planner itself sends nothing anywhere: who the picture is shown to is decided by whoever puts it in.
// On a telephone the picture goes by „Teilen“, and what is asked lies in the clipboard.
// Whoever has a key of their own does not copy at all: then this part of the window belongs to id_direkt.js, and this way is one line there.
//   IDKI.haenge({ S, neu, gezeigt, plan … })   the thing at hand (id_ding.js): its state, „draw the window anew“, the piece and its outline, build after this text; the rest is for id_direkt.js
//   IDKI.feld({ el, knopf })                 its part of the window: a button, then three steps; when it stands built, a second round („Noch genauer?“)
//   IDKI.klick(what) → true                  when the click was one of its own
//   IDKI.meint(text) → true                  is what was put in meant for here: an answer while one waits for it, or our own question by mistake
//   await IDKI.nimm(text)                    builds it, or says in one sentence what to answer the chat
import { toast } from '../../audio/audio.js';
import { T } from '../grund_text.js';
import { IDAUFTRAG } from './id_auftrag.js';
import { IDBAU } from './id_bau.js';
import { IDBILD } from './id_bild.js';
import { IDDIREKT } from './id_direkt.js';
import { IDWERK } from './id_werk.js';
export const IDKI = (() => {
  const LEER = {
    auf: false,
    v: -1,
    weg: '',
    fehler: '',
    geht: false,
    feld: false,
    png: null,
    datei: null,
    zeig: '',
    M: null, // (what was cut out when the picture was made)
    wo: null, // (where the ring is in it)
  };
  const U = { ...LEER, letzter: '' };
  let H = null;
  const CHATS = [
    ['ChatGPT', 'https://chatgpt.com/'],
    ['Claude', 'https://claude.ai/new'],
    ['Gemini', 'https://gemini.google.com/app'],
  ];
  const sprache = () => document.documentElement.lang || 'de',
    finger = () => document.body.dataset.finger === '1' || matchMedia('(pointer:coarse)').matches,
    taste = () => (/Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘ V' : T('Strg') + ' + V'),
    teilbar = () => !!(finger() && U.datei && navigator.canShare && navigator.canShare({ files: [U.datei] })),
    // (the second round needs the photograph as well as what was built, and a chat that wrote the plan: for what came out of our own pattern book it is the first)
    zweite = () => !!(H.S.bau === 'da' && H.S.B && !H.S.B.muster && H.S.I && H.S.M && H.S.art === 'bau'),
    // (nothing could be cut out there: then the photograph goes as it is, with a ring where it was tapped)
    frei = () => !!(H.S.M && H.S.M.frei),
    frage = () => (zweite() ? IDAUFTRAG.besser({ sprache: sprache() }) : IDAUFTRAG.text({ sprache: sprache(), name: H.S.benannt ? H.S.name : '', ...(frei() ? { wo: U.wo || true, kurz: true } : {}) })); // prettier-ignore

  // ---------------- the picture that goes along ----------------
  // the piece in full colour and what is round it, faded: so nobody has to be told which one is meant, and what the tap left out – the frame of a swing, a wheel, a post – is still seen. The chat
  // knows better than the small model here what belongs to such a thing, and it is told so (id_auftrag.js)
  function gedaempft({ bild, umriss }, n = 1024) {
    // (a small piece is made larger: a chat looks at it in squares of a fixed size, and sees more in more of them)
    const f = Math.min(3, Math.max(1, n / Math.max(bild.width, bild.height))),
      b = Math.round(bild.width * f),
      h = Math.round(bild.height * f),
      k = IDBILD.flaeche(b, h),
      g = k.getContext('2d', { willReadFrequently: true }),
      weich = IDBILD.flaeche(Math.max(1, b / 14), Math.max(1, h / 14)),
      w = IDBILD.flaeche(b, h).getContext('2d', { willReadFrequently: true });
    weich.getContext('2d').drawImage(umriss, 0, 0, weich.width, weich.height);
    w.imageSmoothingQuality = 'high';
    w.drawImage(weich, 0, 0, b, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(bild, 0, 0, b, h);
    const P = g.getImageData(0, 0, b, h),
      p = P.data,
      m = w.getImageData(0, 0, b, h).data;
    for (let i = 0; i < p.length; i += 4) {
      const f = 0.5 * (1 - Math.min(1, m[i] / 90));
      if (f > 0) for (let j = 0; j < 3; j++) p[i + j] += (238 - p[i + j]) * f;
    }
    g.putImageData(P, 0, 0);
    return k;
  }
  // (a small piece is made larger, as above)
  const groesser = (c, n) => {
    const f = Math.min(3, n / Math.max(c.width, c.height));
    if (f < 1.15) return c;
    const k = IDBILD.flaeche(c.width * f, c.height * f),
      g = k.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, 0, 0, k.width, k.height);
    return k;
  };
  // (as thin as one still sees it: the thing under it is to be seen too)
  function ringe(k, L) {
    const g = k.getContext('2d'),
      r = Math.max(k.width, k.height) / 52;
    for (const [x, y] of L)
      for (const [b, f] of [
        [r / 3.4, '#fff'],
        [r / 6, '#ff2f92'],
      ]) {
        g.beginPath();
        g.arc(x * k.width, y * k.height, r, 0, 7);
        g.lineWidth = b;
        g.strokeStyle = f;
        g.stroke();
      }
  }
  const nebeneinander = (L, h, spalt) => {
    const k = IDBILD.flaeche(
        L.reduce((b, c) => b + c.width + spalt, -spalt),
        h
      ),
      g = k.getContext('2d');
    g.fillStyle = '#eeeeec';
    g.fillRect(0, 0, k.width, k.height);
    let x = 0;
    for (const c of L) (g.drawImage(c, x, (h - c.height) / 2), (x += c.width + spalt));
    return k;
  };
  // out of the file somebody brought, where it is still at hand: the planner itself keeps a smaller one. A tap often catches a part only (the shelves in a greenhouse), and who sees no more than
  // that builds no more than that: where the piece with its surroundings is less than most of the photograph, the whole of it stands on the left      (weit: one picture, with so much round the piece)
  // ring: for whoever is asked by the planner itself (id_direkt.js): the photograph as it is, nothing of it faded, and a thin ring where it was tapped. Leaves of a tree behind a roof, left in
  // full colour by a rough cut, had grown on that roof in two plans of two (1.1.2027). wo: the first tap, in the picture that goes (id_auftrag.js says it in words)
  async function foto(n, weit, ring = false) {
    const { roh, bild } = IDWERK.lauf(H.S.I),
      { M } = H.S,
      q = roh && (await createImageBitmap(roh, { imageOrientation: 'from-image' }).catch(() => null)),
      gross = q && q.width > bild.c.width && Math.abs(q.width / q.height / (bild.c.width / bild.c.height) - 1) < 0.02,
      c = gross ? q : bild.c,
      r = 0.5 * Math.max((M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height),
      teil = (a, e, g) => Math.min(1, e + r / g) - Math.max(0, a - r / g),
      fast = teil(M.x0, M.x1, c.width) * teil(M.y0, M.y1, c.height) > 0.6,
      // (no broader than 640: a chat makes a broad picture smaller before it looks)
      l = Math.round(Math.min(1024, (640 * Math.max(c.width, c.height)) / c.width));
    const P = H.S.punkte && H.S.punkte.length ? H.S.punkte : [[(M.x0 + M.x1) / 2, (M.y0 + M.y1) / 2]];
    const zeig = (g, r, m) => (ring ? groesser(H.gezeigt(g, c, r).bild, m) : gedaempft(H.gezeigt(g, c, r), m));
    let aus = fast || weit ? zeig(n, fast ? 9 : weit, 1024) : null;
    let L = fast ? P : [];
    if (!aus) {
      const alles = zeig(l, 9, l),
        nah = zeig(1024, 0.5, 1024);
      aus = nebeneinander([alles, nah], Math.max(alles.height, nah.height), 24);
      L = P.map(([x, y]) => [(x * alles.width) / aus.width, ((aus.height - alles.height) / 2 + y * alles.height) / aus.height]); // prettier-ignore
    }
    if (q) q.close();
    if (ring) ringe(aus, L);
    aus.wo = L[0];
    return aus;
  }
  // the photograph on the left, what was built on the right, from the same side
  async function daneben() {
    const B = H.S.B,
      n = 900,
      links = await foto(n, B.plan.cut === 'part' || frei() ? 9 : 1, frei()),
      bau = await IDBAU.bild(B, n),
      k = IDBILD.flaeche(2 * n + 20, n),
      g = k.getContext('2d');
    g.fillStyle = '#eeeeec';
    g.fillRect(0, 0, k.width, k.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(links, (n - links.width) / 2, (n - links.height) / 2);
    if (bau) g.drawImage(bau, n + 20, 0, n, n);
    return k;
  }
  async function bereite() {
    const { v } = U,
      { M } = H.S;
    U.M = M;
    const k = zweite() ? await daneben() : await foto(1536, 0, frei()),
      png = await IDBILD.blob(k, 'image/png'),
      jpg = finger() ? await IDBILD.blob(k, 'image/jpeg', 0.92) : null;
    if (U.v !== v || U.M !== M || !U.auf) return;
    Object.assign(U, { wo: k.wo, png, zeig: IDBILD.klein(k, 640).toDataURL('image/jpeg', 0.85), datei: jpg && new File([jpg], 'bild.jpg', { type: 'image/jpeg' }) }); // prettier-ignore
    H.neu();
  }

  // (what comes next is seen without looking for it: the window of a telephone is low. It is drawn in the next frame)
  const rueck = (s, block = 'nearest') => requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('#gpideen ' + s)?.scrollIntoView({ block }))); // prettier-ignore

  // ---------------- there ----------------
  const schreibe = async was => {
    const C = navigator.clipboard;
    try {
      if (was === 'text') await C.writeText(frage());
      else if (typeof was === 'object') await C.writeText(was.satz);
      // (one thing with two faces: a chat that takes both has both with one Ctrl + V)
      else await C.write([new ClipboardItem({ 'image/png': U.png, ...(was === 'beides' ? { 'text/plain': new Blob([frage()], { type: 'text/plain' }) } : {}) })]); // prettier-ignore
      return true;
    } catch (e) {
      console.warn('ideen/id_ki', e);
      return false;
    }
  };
  async function kopiere(was) {
    if (was !== 'text' && !U.png) return;
    const da = await schreibe(was);
    // (a browser that lets no picture into the clipboard: as a file, to be dragged into the chat)
    if (!da && was !== 'text') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(U.png);
      a.download = T('Bild für meine KI') + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      if (was === 'beides') await schreibe('text');
      toast(T('Das Bild liegt in deinen Downloads. Zieh es in den Chat, der Auftrag ist kopiert.'), 6000, true);
    } else if (!da) return void toast(T('Kopieren geht in diesem Browser nicht.'), 4000, true);
    else if (was !== 'beides') toast(T('Kopiert'), 1800);
    U.weg = U.weg || was;
    H.neu();
    rueck('.gp-id-ki li:last-child');
  }
  // (what is asked lies in the clipboard before the sheet „Teilen“ covers the page)
  async function teile() {
    await Promise.race([schreibe('text'), new Promise(r => setTimeout(r, 500))]);
    try {
      await navigator.share({ files: [U.datei] });
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      console.warn('ideen/id_ki', e);
    }
    U.weg = 'geteilt';
    H.neu();
    rueck('.gp-id-ki li:last-child');
  }

  // ---------------- and back ----------------
  const offen = () => U.auf && !!H && U.v === H.S.v,
    meint = t => typeof t === 'string' && (IDAUFTRAG.ist(t) || (offen() && (IDBAU.kennt(t) || /["“”„]parts/.test(t) || (t.trim().length > 40 && (/[{}]/.test(t) || !/https?:\/\//.test(t)))))); // prettier-ignore
  async function nimm(text) {
    const t = IDAUFTRAG.danach(String(text || ''));
    U.fehler = '';
    U.feld = false;
    if (!IDBAU.kennt(t)) {
      if (!offen()) return void toast(T('Das ist noch der Auftrag. Füge ihn in deinen Chat ein und kopiere dann die Antwort.'), 5200, true); // prettier-ignore
      U.fehler = text && !t.trim() ? 'frage' : /["“”„]parts/.test(t) ? 'halb' : t.trim() ? 'kein' : 'leer';
      H.neu();
      rueck('.gp-id-ki .f');
      return null;
    }
    const war = offen();
    U.geht = true;
    const K = await H.plan(t);
    U.geht = false;
    if (K) {
      Object.assign(U, { auf: false, weg: '', png: null, datei: null, zeig: '' });
      // (it broke off: what arrived of it stands there, and the chat is asked for the rest)
      if (war && !IDAUFTRAG.ganz(t)) ((U.auf = true), (U.fehler = 'halb'), bereite());
    }
    else if (war) U.fehler = 'halb';
    else toast(T('Diese Bauanleitung ist nicht vollständig. Kopiere die ganze Antwort und füge sie noch einmal ein.'), 5200, true); // prettier-ignore
    H.neu();
    rueck(U.fehler && offen() ? '.gp-id-ki .f' : '.gp-id-stueck');
    return K;
  }
  async function hole() {
    let t;
    try {
      t = await navigator.clipboard.readText();
    } catch {
      // (not allowed, or not known to this browser: a field one puts it into by hand)
      U.feld = true;
      H.neu();
      requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('#gpideen .gp-id-ki textarea')?.focus())); // prettier-ignore
      return;
    }
    await nimm(t);
  }
  // whoever has allowed it once only has to come back: an answer that lies in the clipboard is built at once. Nothing else that lies there is looked at any further
  async function zurueck() {
    if (!offen() || !U.weg || U.geht || document.hidden) return;
    try {
      const p = await navigator.permissions.query({ name: 'clipboard-read' });
      if (p.state !== 'granted' || !document.hasFocus()) return;
      const t = await navigator.clipboard.readText();
      if (!t || t === U.letzter || IDAUFTRAG.ist(t) || !IDBAU.kennt(t)) return;
      U.letzter = t;
      if (offen()) await nimm(t);
    } catch {}
  }
  addEventListener('focus', () => setTimeout(zurueck, 120));

  // ---------------- its part of the window ----------------
  const SAGT = {
    kein: 'Darin ist keine Bauanleitung. Schreib deiner KI:',
    halb: 'Die Bauanleitung bricht ab. Schreib deiner KI:',
    frage: 'Das ist noch der Auftrag. Füge ihn in deinen Chat ein und kopiere dann die Antwort.',
    leer: 'In der Zwischenablage ist noch keine Antwort. Kopiere sie im Chat und komm zurück.',
  };
  function feld({ el, knopf }) {
    const { S } = H,
      nach = zweite();
    if (U.v !== S.v) Object.assign(U, LEER, { v: S.v });
    // (the depth of the picture, worked out a few seconds after the tap, often cuts better: as long as nothing was sent, the picture follows)
    else if (U.auf && !U.weg && U.M && S.M && U.M !== S.M) bereite();
    const direkt = !U.auf && IDDIREKT.feld({ el, knopf, nach });
    if (direkt) return direkt;
    if (!U.auf)
      return nach
        ? knopf('kiauf', { class: 'gp-id-mehr' }, T('Noch genauer? Zeig deiner KI den Nachbau.'))
        : knopf('kiauf', { class: 'gp-id-kiauf' }, el('b', {}, T('Mit meiner KI nachbauen')), el('span', {}, T('Teil für Teil, auch die Rückseite'))); // prettier-ignore
    const handy = teilbar(),
      chats = CHATS.flatMap(([n, a], i) => [i ? ' ' : '', el('a', { href: a, target: '_blank', rel: 'noopener noreferrer' }, n + ' ↗')]), // prettier-ignore
      satz = U.fehler === 'kein' || U.fehler === 'halb' ? IDAUFTRAG.nochmal(U.fehler, sprache()) : '',
      schritt = (da, ...k) => el('li', { class: da ? 'da' : '' }, ...k);
    return el(
      'div',
      { class: 'gp-id-ki' + (U.weg ? ' wartet' : ''), role: 'group', 'aria-label': T('Mit meiner KI nachbauen') },
      el('b', {}, nach ? T('Noch genauer') : T('Mit meiner KI nachbauen')),
      knopf('kizu', { class: 'zu', 'aria-label': T('Schließen') }, '×'),
      // (the very picture the chat gets to see)
      el('div', { class: 'b' }, U.zeig && el('img', { src: U.zeig, alt: '' })),
      el('p', {}, nach ? T('Deine KI vergleicht das Foto mit dem Nachbau und verbessert die Bauanleitung.') : T('Deine KI sieht sich das Bild an und schreibt eine Bauanleitung. Danach baut der Planer.')), // prettier-ignore
      el(
        'ol',
        {},
        handy
          ? schritt(U.weg, knopf('kiteil', { class: 'gg-btn' + (U.weg ? '' : ' pri') }, nach ? T('Vergleich an meine KI schicken') : T('Bild an meine KI schicken')), !U.weg && !nach && el('small', {}, T('In der Liste deine KI wählen, etwa ChatGPT, Claude oder Gemini.'))) // prettier-ignore
          : schritt(U.weg, knopf('kikopie', { class: 'gg-btn' + (U.weg ? '' : ' pri'), 'aria-busy': String(!U.png) }, U.weg ? T('Kopiert') + ' ✓' : nach ? T('Vergleich kopieren') : T('Bild und Auftrag kopieren'))), // prettier-ignore
        handy
          ? schritt(false, T('Im Chat den Auftrag einfügen, er liegt schon in der Zwischenablage, und abschicken.'), U.weg && el('small', {}, knopf('kitext', {}, T('Auftrag noch einmal kopieren')))) // prettier-ignore
          : schritt(
              false,
              nach ? T('Im selben Chat einfügen ({t}) und abschicken.', { t: taste() }) : T('In deinem Chat einfügen ({t}) und abschicken:', { t: taste() }), // prettier-ignore
              !nach && el('div', { class: 'l' }, chats),
              U.weg && el('small', {}, T('Kommt dort nur eins von beiden an? Kopiere das andere einzeln:') + ' ', knopf('kibild', {}, T('Bild')), ' ', knopf('kitext', {}, T('Auftrag'))) // prettier-ignore
            ),
        schritt(
          false,
          T('Die ganze Antwort kopieren und hierher zurückkommen.') + ' ',
          U.feld
            ? el('textarea', { rows: '2', 'data-kitext': '', placeholder: T('Antwort hier einfügen'), 'aria-label': T('Antwort hier einfügen') }) // prettier-ignore
            : knopf('kihol', { class: 'gg-btn' + (U.weg ? ' pri' : '') }, T('Antwort einfügen'))
        )
      ),
      U.fehler && el('div', { class: 'f', role: 'status' }, T(SAGT[U.fehler]), satz && el('q', {}, satz), satz && knopf('kisatz', {}, T('Satz kopieren'))), // prettier-ignore
      el('p', { class: 'leise' }, nach ? '' : T('Das Bild sieht nur der Chat, in den du es einfügst.') + ' ' + T('Hast du schon ein 3D-Modell davon (GLB)? Zieh es hier herein.')), // prettier-ignore
      !nach && IDDIREKT.teilt() && el('p', { class: 'leise' }, IDDIREKT.teilt()),
      !nach && IDDIREKT.tuer({ el, knopf })
    );
  }
  function klick(w) {
    if (w === 'diauf') U.auf = false;
    if (IDDIREKT.klick(w)) return true;
    if (w === 'kiauf') {
      Object.assign(U, LEER, { v: H.S.v, auf: true });
      H.neu();
      bereite();
      // (taller than what a telephone shows of the window: from its beginning, so that the first step is in sight)
      rueck('.gp-id-ki', 'start');
    } else if (w === 'kizu') ((U.auf = false), H.neu());
    else if (w === 'kikopie') kopiere('beides');
    else if (w === 'kibild') kopiere('bild');
    else if (w === 'kitext') kopiere('text');
    else if (w === 'kiteil') teile();
    else if (w === 'kihol') hole();
    else if (w === 'kisatz')
      schreibe({ satz: IDAUFTRAG.nochmal(U.fehler, sprache()) }).then(da => toast(da ? T('Kopiert. Füge den Satz in deinen Chat ein.') : T('Kopieren geht in diesem Browser nicht.'), 3600)); // prettier-ignore
    else return false;
    return true;
  }
  // (put into the field by hand)
  addEventListener('input', e => {
    if (e.target && e.target.matches && e.target.matches('textarea[data-kitext]') && e.target.value.length > 20) nimm(e.target.value); // prettier-ignore
  });
  const stil = document.createElement('style');
  stil.id = 'gp-id-ki-stil';
  stil.textContent = `
.gp-id-kiauf{display:grid;gap:3px;padding:10px 13px 11px;border:1.5px solid var(--larch);border-radius:12px;background:color-mix(in srgb,var(--larch) 9%,var(--paper));color:var(--ink);font:400 12.5px/1.4 var(--f-body);text-align:left;cursor:pointer}
.gp-id-kiauf b{font:600 14px/1.3 var(--f-body)}
.gp-id-kiauf:hover{background:color-mix(in srgb,var(--larch) 17%,var(--paper))}
.gp-id-ki{position:relative;scroll-margin-top:10px;padding:12px 14px 12px;border:1.5px solid var(--larch);border-radius:12px;background:var(--gg-feld);font:400 13px/1.5 var(--f-body)}
.gp-id-ki>b{font:600 14px/1.3 var(--f-body)}
#gpideen .gp-id-ki p{margin:8px 0 0}
.gp-id-ki .b{height:clamp(96px,20vh,170px);margin-top:9px;border-radius:9px;background:#eeeeec;overflow:hidden}
.gp-id-ki .b img{display:block;width:100%;height:100%;object-fit:contain}
.gp-id-ki .zu{position:absolute;top:6px;right:8px;width:30px;height:30px;padding:0;border:0;background:none;color:var(--muted);font:400 20px/1 var(--f-body);cursor:pointer}
.gp-id-ki ol{display:grid;gap:11px;margin:11px 0 0;padding:0;list-style:none;counter-reset:s}
.gp-id-ki li{position:relative;padding-left:30px;counter-increment:s}
.gp-id-ki li::before{content:counter(s);position:absolute;left:0;top:0;width:20px;height:20px;border-radius:50%;background:color-mix(in srgb,var(--larch) 24%,var(--paper));font:600 12px/20px var(--f-body);text-align:center}
.gp-id-ki li.da::before{content:"✓"}
.gp-id-ki li .gg-btn{height:34px;border-radius:9px;font-size:13px}
.gp-id-ki li:last-child .gg-btn{display:block;margin-top:6px}
.gp-id-ki .l{display:flex;flex-wrap:wrap;gap:2px 14px;margin-top:3px}
.gp-id-ki a{color:inherit;font-weight:500;text-underline-offset:3px}
.gp-id-ki small{display:block;margin-top:5px;color:var(--muted);font-size:12px}
.gp-id-ki :is(small,.f,.leise) button{padding:0;border:0;background:none;color:inherit;font:500 12px/1.5 var(--f-body);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.gp-id-ki textarea{display:block;box-sizing:border-box;width:100%;margin-top:6px;padding:7px 9px;border:1px solid var(--line);border-radius:9px;background:var(--paper);color:var(--ink);font:400 16px/1.35 var(--f-body);resize:none}
.gp-id-ki .f{margin-top:10px;padding:8px 10px 9px;border-radius:9px;background:color-mix(in srgb,#b4552f 14%,var(--paper))}
.gp-id-ki .f button{display:block;margin-top:4px;font-size:12.5px}
.gp-id-ki q{display:block;margin-top:3px;font-style:italic}
#gpideen .gp-id-ki .leise{margin-top:12px;font-size:12px}
.gp-id-ki .leise:empty{display:none}
@media (max-width:900px){.gp-id-ki li .gg-btn{height:42px}.gp-id-ki .b{height:104px}#gpideen .gp-id-ki.wartet :is(.b,p){display:none}}`;
  document.head.append(stil);
  const haenge = h => {
    H = h;
    IDDIREKT.haenge({
      ...h,
      foto,
      daneben,
      zweite,
      wartet: () => !!h.S.M && !h.S.laeuft && !h.S.leer && !h.S.B && !h.S.denkt && !h.S.genommen,
    });
  };
  return { S: U, haenge, feld, klick, meint, nimm, offen };
})();
