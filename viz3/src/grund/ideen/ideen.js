// ===================== planer: „Ideen“ – from Pinterest, Instagram or a photo into the garden (IDEEN) =====================
// The person, 28.12.2026: „ideen und inspirationen möglichst einfach oder direkt aus pinterrest sowie instagram in den gartneplaner“, and as real 3D things. One movement: a picture is
// searched for right here, copied elsewhere and put in with Ctrl + V (a link, a screenshot, a file), dragged over, or uploaded → it stands there large, and one taps the thing one wants
// (id_ding.js): that is cut out, and the window shows the ways into the garden, each of which begins with a click. Nothing is looked at, cut out or built before somebody says so, and never
// all that is on a page (Falko, 1.1.2027, 19:20): many pictures at once – the screenshot of a board, cut into its pictures (id_schnitt.js), several files, a public board – are tiles, and one
// is chosen. What goes further has a button of its own: „Ganze Idee übernehmen“ says what is in a picture, each find a chip and a point in it, and makes a corner of real things and plants
// that looks like it; „Aus allen Bildern etwas machen“ takes a thing out of each of them (id_sammlung.js) and says what they have in common. Pinterest lets its pictures only be shown: where
// our own service may not fetch them, the window says how one brings them in. A 3D model somebody has as a file (GLB) comes by the same door (id_modell.js).
//   the steps in between: id_werk.js        what a drag or the clipboard holds: id_quelle.js        boards: id_pinterest.js        kept: id_lager.js
//   IDEEN.nimm({ dateien, html, uri, text })   takes whatever was brought          IDEEN.zeige(on)          IDEEN.nimmt(e): a drag that is this window's (grund/fotos/fotos.js asks)
// Which ways the two services allow, and which not: docs/planer/ideen.md.
import { $, stage } from '../../core/head.js';
import { KERN } from '../../core/kern.js';
import { SAVE } from '../../core/save.js';
import { toast } from '../../audio/audio.js';
import { GGORD } from '../../gg/gg_ordnung.js';
import { GGSZENEN } from '../../gg/gg_szenen.js';
import { GBSZENEN } from '../../gbau/gb_szenen.js';
import { T } from '../grund_text.js';
import { IDWORTE } from './id_worte.js';
import { IDQUELLE } from './id_quelle.js';
import { IDQUELLEN } from './id_quellen.js';
import { IDSUCHE } from './id_suche.js';
import { IDBILD } from './id_bild.js';
import { IDAUGE } from './id_auge.js';
import { IDPIN } from './id_pinterest.js';
import { IDSICHT } from './id_sicht.js';
import { IDFARBE } from './id_farbe.js';
import { IDTEXT } from './id_text.js';
import { IDLAGER } from './id_lager.js';
import { IDWERK } from './id_werk.js';
import { IDSTIL } from './id_stil.js';
import { IDBAU } from './id_bau.js';
import { IDBLATT } from './id_blatt.js';
import { IDDING } from './id_ding.js';
import { IDEIGEN } from './id_eigen.js';
import { IDDIREKT } from './id_direkt.js';
import { IDKI } from './id_ki.js';
import { IDMODELL } from './id_modell.js';
import { IDORT } from './id_ort.js';
import { IDSAMMLUNG } from './id_sammlung.js';
export const IDEEN = (() => {
  const U = {
    an: false,
    el: null,
    seite: 'liste', // 'liste' | 'idee' | 'brett' | 'insta' | 'ding' (one that was made before, or came as a file)
    I: null, // the idea that is open
    L: [], // all of them, the newest first
    // the board that is open: { name, wort (its name, when it says something), url, pins: [{ …, b, P, bild }], n: how many were looked at, eigen: a screenshot, nurWorte: only shown }
    // alle: somebody asked for something out of all of them      aus: 'pinterest', opened out of one's own boards
    brett: null,
    her: '', // the idea that was opened out of it
    aus: null, // the page a picture was chosen on, and which it was: ['suche' | 'pinterest', I.id]
    ganz: false, // the open idea as a whole: what is in it, its colours, a corner of it
    fort: false, // its picture is not there any more
    kopie: null, // the picture somebody clicked with the right button in here: { I } or { p } – the browser's own menu copies it, and what is put in next is that one
    insta: '', // the post the next picture comes from
    mehr: false, // all chips
    weg: '', // asked for twice
    warte: '', // what is being done to the open idea
    teil: 0,
    zeigt: '', // the find the pointer is on
    bilder: new Map(),
  };
  const VIELE = 30; // so many files at once
  const garten = () => document.body.dataset.gg === '1' && !!window.PAV_LOADED;
  const el = (art, attr = {}, ...kinder) => {
    const e = document.createElement(art);
    for (const [k, v] of Object.entries(attr)) if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    e.append(...kinder.flat().filter(k => k || k === 0));
    return e;
  };
  const knopf = (was, attr, ...k) => el('button', { type: 'button', 'data-id': was, ...attr }, ...k);
  const html = s => {
    const h = document.createElement('template');
    h.innerHTML = s;
    return h.content;
  };
  const zeichen = (p, n = 18) =>
    html(`<svg width="${n}" height="${n}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`); // prettier-ignore
  const Z = {
    idee: '<rect x="1.8" y="3" width="9.4" height="10" rx="1.6"/><path d="m2.2 11 2.6-2.8 2 1.9 1.5-1.4 2.6 2.6M13.4 2.4v4M11.4 4.4h4"/>',
    pin: '<path d="M8.3 5.6 6.4 14.2M7.2 10.7c.4.5 1 .8 1.7.8 2 0 3.7-1.9 3.7-4.6A4.6 4.6 0 0 0 8 2.2a4.7 4.7 0 0 0-4.7 4.6c0 1.2.4 2.2 1.1 2.9"/>',
    insta:
      '<rect x="2.2" y="2.2" width="11.6" height="11.6" rx="3.2"/><circle cx="8" cy="8" r="2.7"/><path d="M11.3 4.7h.01"/>',
    bild: '<rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.6"/><circle cx="5.5" cy="6.2" r="1.1"/><path d="m2.2 11.8 3.4-3 2.4 2 2.2-2 3.6 3"/>',
  };
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || ''),
    finger = () => document.body.dataset.finger === '1' || matchMedia('(pointer:coarse)').matches;
  const taste = () => (mac ? ['⌘', 'V'] : [T('Strg'), 'V']);
  // „… {a} … {c} … {t} …“: the keys that cut a piece out of the screen, those that copy, those that put it in, drawn as keys
  const mitTaste = s =>
    T(s)
      .split(/(\{[act]\})/)
      .map(q => {
        const K =
          q === '{t}' ? taste() : q === '{c}' ? [taste()[0], 'C'] : q === '{a}' ? (mac ? ['⌘', 'Ctrl', '⇧', '4'] : ['Win', T('Umschalt'), 'S']) : null; // prettier-ignore
        return K
          ? el(
              'span',
              { class: 't' },
              K.flatMap((k, i) => [i ? ' + ' : '', el('kbd', {}, k)])
            )
          : q;
      });

  // ---------------- something comes in ----------------
  async function nimm(d) {
    const q = IDQUELLE.bringt(d),
      modelle = [...(d.dateien || [])].filter(IDMODELL.kennt);
    U.kurz = '';
    U.heic = false;
    zeige(true);
    if (modelle.length) return modell(modelle[0]);
    if (IDBLATT.meint(d.text)) return IDBLATT.nimm(d.text);
    const viele = !IDKI.offen() && IDBLATT.ohne(d.text);
    if (viele)
      return durch({ name: T('Von deiner KI gebaut'), wort: '', eigen: true, pins: viele }).then(IDBLATT.fuelle);
    if (IDKI.meint(d.text)) return IDKI.nimm(d.text);
    if (IDBAU.kennt(d.text)) return bauplan(d.text);
    if (!q) {
      const w = (d.text || '').trim();
      if (w && w.length < 400 && IDTEXT.finde(w).size) return worte(w);
      toast(T('Darin steckt kein Bild und kein Link.'), 3200);
      return null;
    }
    const L = q.link;
    if (!q.dateien.length && !q.bild) {
      if (L.art === 'brett') return brett(L);
      if (L.art === 'pin') return einPin(L);
      if (L.art === 'insta') return insta(L);
      if (L.art === 'kurz') return kurz(L);
      // (F20: the picture a page names for itself, a shop's garden house for example: our own service looks for it)
      if (L.art === 'seite' && IDBILD.tuer()) {
        const I = IDWERK.neu('netz', { url: L.url, adr: L.url });
        if (await eine(I, null, '', '', true)) return I;
      }
      // (a page about something, a search: its address says what it is about)
      const w = L.art === 'seite' ? IDQUELLE.worte(L.url) : '';
      if (w && IDTEXT.finde(w).size) return worte(w, L.url);
      // (F20: somebody's boards)
      if (L.art === 'profil') return IDQUELLEN.person(L.nutzer);
      toast(T('Von dieser Seite kommt das Bild nicht von selbst. Zieh das Bild selbst hierher, oder kopiere es.'), 5200, true); // prettier-ignore
      return null;
    }
    // where a picture of an Instagram post was asked for a moment ago, this is it
    const von = L && L.art !== 'bild' ? L.url : U.insta,
      K = U.kopie;
    U.insta = '';
    U.kopie = null;
    let I = null;
    const F = q.dateien.slice(0, VIELE);
    if (F.length === 1 && !q.bild) {
      if (K && (await dasselbe(F[0], K.mass))) return nachgereicht(K, F[0]);
      const S = await IDBILD.stuecke(F[0]);
      if (S.length) return sammlung(S, von);
    }
    if (F.length > 1) return mehrere(F, von);
    // (a file that came along with an address is that picture: it is looked at, only the address is kept)
    I = q.bild ? IDWERK.neu('netz', { url: von || '', adr: q.bild }) : IDWERK.neu('eigen', { url: von || '' });
    return eine(I, F[0], q.alt);
  }
  // several photos at once are a collection like the screenshot of a board (and a screenshot among them is cut into its pictures)
  async function mehrere(F, von) {
    U.warte = T('Die Bilder kommen …');
    male();
    const S = [];
    for (const f of F) {
      const L = await IDBILD.stuecke(f),
        b = L.length ? null : await IDBILD.datei(f);
      S.push(...L, ...(b ? [b] : []));
    }
    U.warte = '';
    if (S.length > 1) return sammlung(S.slice(0, 60), von, T('Deine Bilder'));
    if (S.length) return eine(IDWERK.neu('eigen', { url: von }), F[0], '');
    await nichtOffen(F[0], T('Diese Bilder ließen sich nicht öffnen.'));
    return null;
  }
  // (a photo straight from an iPhone: what to do stands on the first page until the next picture comes, a line that goes away after five seconds is no help there)
  async function nichtOffen(datei, sonst) {
    U.heic = await IDBILD.heic(datei).catch(() => false);
    if (U.heic) oeffne(null);
    else (male(), toast(sonst, 5200, true));
  }
  // is this file the picture that was clicked with the right button in here?
  async function dasselbe(f, mass) {
    const b = await IDBILD.datei(f);
    return !!b && Math.abs(b.b / b.h / mass - 1) < 0.015;
  }
  // a picture that could only be shown, copied by hand: now it can be looked at, and it is still that pin
  async function nachgereicht({ I, p, B }, f) {
    if (I) {
      Object.assign(I, { art: 'eigen', adr: '' });
      return eine(I, f, IDWERK.lauf(I).text || '');
    }
    const N = IDWERK.neu('eigen', { url: p.url });
    U.her = N.id;
    await eine(N, f, p.text, B.wort);
    Object.assign(p, { bild: IDWERK.lauf(N).bild, k: null, I: N });
    return N;
  }
  async function eine(I, datei, text, brettName = '', still = false) {
    IDDING.weg(); // (the post it was cut out of, the thing one was at)
    if (!U.L.includes(I)) U.L.unshift(I);
    U.I = I;
    U.seite = 'idee';
    U.mehr = U.ganz = U.fort = false;
    U.warte = T('Das Bild kommt …');
    male();
    const ok = await IDWERK.lade(I, datei);
    const R = IDWERK.lauf(I);
    if (!ok && !text) {
      U.L = U.L.filter(e => e !== I);
      if (U.I === I) oeffne(null);
      if (still) return null;
      await nichtOffen(datei, T('Das Bild ließ sich nicht öffnen. Kopiere es und füge es hier ein.'));
      return null;
    }
    R.text = text;
    R.brett = brettName;
    I.blind = ok && !R.bild.lesbar;
    I.nurWorte = false;
    [I.b, I.stil] = [{}, ''];
    // (nothing of the picture is looked at here. Of one that may not be read, only the few words beside it are)
    if (!ok || I.blind) await IDWERK.schau(I, { text, brett: brettName });
    if (U.I === I) Object.assign(U, { warte: '', ganz: !ok });
    await merke(I);
    if (U.an && U.I === I && U.seite === 'idee' && !IDDING.S.I) gross(I);
    male();
    return I;
  }
  // the picture large over the garden: which thing in it?
  const gross = I => !U.ganz && IDWERK.lauf(I).bild && IDWERK.lauf(I).bild.lesbar && IDDING.auf(I);
  // „Ganze Idee übernehmen“: now it is looked at – what is in it, where, in which colours and which style
  async function ganzeIdee() {
    const { I } = U,
      R = IDWERK.lauf(I),
      nun = da => da && U.I === I && male();
    IDDING.weg();
    U.ganz = true;
    male();
    // (known from an earlier visit)
    if (Object.keys(I.b).length) return void IDWERK.wieder(I).then(nun);
    U.warte = T('Schaut sich das Bild an …');
    male();
    await IDWERK.schau(I, { text: R.text || '', brett: R.brett || '' });
    if (U.I === I) U.warte = '';
    male();
    await merke(I);
    male();
    // (where everything is comes a little later: the points, the colours of each thing)
    if (R.wo) R.wo.then(da => da && (merke(I), nun(true)));
  }
  // let in from another window: the picture that could only be shown is fetched now
  IDDIREKT.beiTuer(async () => {
    const I = U.I,
      R = I && IDWERK.lauf(I);
    if (U.seite !== 'idee' || !I || !blind(I) || !R.bild) return;
    const b = await IDBILD.netz(I.adr || R.bild.url);
    if (!b || !b.lesbar || U.I !== I) return;
    R.bild = b;
    await eine(I, null, R.text || '');
  });
  async function modell(datei) {
    oeffne(null);
    U.warte = T('Das Modell kommt …');
    male();
    const R = await IDMODELL.neu(datei).catch(e => {
      const g = e.grund;
      toast(g === 'gross' ? T('Die Datei ist zu groß. Bis 150 MB geht es.') : g === 'leer' ? T('In der Datei ist kein 3D-Modell.') : T('Die Datei ließ sich nicht lesen. Am besten geht GLB.'), 5200, true); // prettier-ignore
      if (!g) console.warn('ideen/modell', e);
      return null;
    });
    U.warte = '';
    male();
    if (R) stueck(R);
    return R;
  }
  // what a thing is made of, in the words bau_plan.js knows: from a chat that has seen the picture, or from a service
  async function bauplan(text) {
    if (!IDDING.S.I || !IDDING.S.M) {
      U.I = null;
      U.seite = 'ding';
    }
    const K = await IDDING.plan(text);
    if (!K) toast(T('Diese Bauanleitung ist nicht vollständig. Kopiere die ganze Antwort und füge sie noch einmal ein.'), 5200, true); // prettier-ignore
    return K;
  }
  // one of one's own things: its size, its name, into the garden
  function stueck(R) {
    if (!R) return;
    U.I = null;
    U.seite = 'ding';
    IDDING.zeig(R);
  }
  async function merke(I) {
    const R = IDWERK.lauf(I),
      blob = I.art === 'eigen' && R.bild && !R.fest ? await IDBILD.blob(R.bild.c) : null;
    if (blob) R.fest = true;
    // (taken as a whole it is called what is in it; else what the page called the picture, as far as that fits)
    I.titel = Object.keys(I.b).length
      ? IDWERK.name(I)
      : (R.text || I.titel || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return IDLAGER.merke(I, blob);
  }
  async function worte(w, url = '') {
    const I = IDWERK.neu('worte', { wort: w, url });
    IDDING.weg();
    U.L.unshift(I);
    Object.assign(U, { I, seite: 'idee', ganz: true });
    await IDWERK.schau(I, { text: w });
    await merke(I);
    male();
    return I;
  }
  async function einPin(L) {
    U.seite = 'liste';
    U.warte = T('Fragt Pinterest …');
    male();
    const r = await IDPIN.pins([L.pin]);
    U.warte = '';
    if (r.grund) return void (male(), keiner(r.grund));
    const p = r.pins[0];
    return eine(IDWERK.neu('netz', { url: p.url, adr: p.adr }), null, p.text);
  }
  const keiner = g =>
    toast(
      g === 'geheim' || g === 'leer'
        ? T('Pinterest zeigt das niemandem ohne Konto. Füge einen Bildausschnitt davon hier ein, das geht immer.')
        : T('Pinterest antwortet gerade nicht. Füge einen Bildausschnitt davon hier ein, das geht immer.'),
      6000,
      true
    );
  function kurz(L) {
    U.L = U.L.slice();
    U.kurz = L.url;
    U.seite = 'liste';
    male();
    return null;
  }
  function insta(L) {
    U.insta = L.url;
    U.seite = 'insta';
    IDDING.weg();
    // (Instagram is asked for the post only once somebody wants to see it: „Beitrag zeigen“)
    male();
    return null;
  }

  // ---------------- a whole board ----------------
  async function brett(L) {
    IDDING.weg();
    U.seite = 'liste';
    U.warte = T('Fragt Pinterest …');
    male();
    const r = await IDPIN.brett(L);
    U.warte = '';
    if (r.grund) return void (male(), keiner(r.grund));
    const name = r.name || L.brett.replace(/-/g, ' ');
    return kacheln({ ...r, name, wort: name, aus: L.aus });
  }
  // many pictures at once: tiles, and somebody chooses one. Nothing is looked at
  function kacheln(B) {
    IDDING.weg();
    Object.assign(U, {
      brett: Object.assign(B, { n: 0, laeuft: false, nurWorte: false, alle: false }),
      seite: 'brett',
    });
    male();
    return B;
  }
  // a screenshot with many pictures on it: that board, when one is open that could only be shown; more of it, when its first screenshot is open (a long board does not fit on one screen)
  function sammlung(S, von, name = T('Dein Bildausschnitt')) {
    const A = U.seite === 'brett' ? U.brett : null,
      neu = S.map(bild => ({ bild, text: '', k: IDBILD.klein(bild.c, 240) }));
    if (A && A.eigen) {
      // (what was on the last one as well is there already)
      const kern = p => p.kern || (p.kern = IDBILD.px(IDBILD.klein(p.k, 12))),
        gleich = (p, q) => kern(p).length === kern(q).length && kern(p).reduce((s, v, i) => s + Math.abs(v - kern(q)[i]), 0) < 5 * kern(p).length; // prettier-ignore
      A.pins.push(...neu.filter(p => !A.pins.some(q => gleich(p, q))));
      if (!A.alle) return (male(), A);
      if (!A.laeuft) return durch(A);
      // (more came while the first ones are still looked at: they get their tiles and their turn now. Without that the whole queue stood still, 1.1.2027)
      if (IDSAMMLUNG.geht(A)) IDSAMMLUNG.los(A);
      male();
      return A;
    }
    return kacheln({ name: A ? A.name : name, wort: A ? A.wort : '', url: A ? A.url : von || '', eigen: true, pins: neu }); // prettier-ignore
  }
  // „Aus allen Bildern etwas machen“: one after the other, the pictures one sees first
  async function durch(B) {
    IDDING.weg();
    Object.assign(B, { n: 0, laeuft: true, nurWorte: false, alle: true });
    U.brett = B;
    U.seite = 'brett';
    if (IDSAMMLUNG.geht(B)) IDSAMMLUNG.los(B);
    male();
    for (const p of B.pins) {
      if (p.b && ++B.n) continue;
      // (at the end of 2026 Pinterest shows its pictures to everybody and lets nobody read them: the first one tells)
      const bild = p.bild || (B.nurWorte ? null : await IDBILD.netz(p.adr, { eng: true }));
      let blick = null;
      if (bild && bild.lesbar) {
        p.bild = bild;
        const k = IDBILD.klein(bild.c, 96);
        p.P = IDFARBE.palette(IDBILD.px(k), k.width, k.height, { n: 6 });
        blick = await IDAUGE.schau(bild.c, { eng: true });
      } else if (bild) B.nurWorte = true;
      if (U.brett !== B) return null;
      p.b = IDSICHT.zusammen({ worte: IDTEXT.finde(p.text), brett: IDTEXT.finde(B.wort), blick: blick && blick.w }).b;
      B.n++;
      // (the tiles of a collection follow by themselves)
      if (IDSAMMLUNG.geht(B)) IDSAMMLUNG.S.B === B || (IDSAMMLUNG.los(B), male());
      else if (U.seite === 'brett' && !B.nurWorte) male();
    }
    B.laeuft = false;
    male();
    return B;
  }
  // what the pictures of a board have in common, as an idea of its own: its picture is the one that shows most of it
  async function ausBrett(B) {
    const { b, stil } = IDSICHT.gemeinsam(B.pins.filter(p => !p.aus).map(p => p.b));
    const bestes = B.pins
      .filter(p => p.b && !p.aus)
      .map(p => [Object.entries(p.b).reduce((s, [k, w]) => s + (b[k] || 0) * w, 0), p])
      .sort((x, y) => y[0] - x[0])[0];
    if (!bestes || !Object.keys(b).length) return void toast(T('Auf diesen Bildern ist nichts, was im Garten stehen könnte.'), 4200); // prettier-ignore
    const p = bestes[1],
      I = IDWERK.neu(p.adr ? 'netz' : 'eigen', { url: B.url, adr: p.adr || '', brett: B.wort || '-', b, stil });
    // (this one picture does not show all of it: points only on what is there)
    I.hier = Object.keys(p.b).filter(k => p.b[k] >= 0.3);
    I.farben = (p.P || []).map(({ hex, teil, art, name }) => ({ hex, teil, art, name }));
    IDWERK.lauf(I).bild = p.bild || null;
    U.L.unshift(I);
    await merke(I);
    oeffne(I);
    return I;
  }

  // ---------------- into the garden ----------------
  function inDenGarten() {
    const I = U.I;
    if (!I) return;
    if (IDWERK.inHand() === I.id) return void GGSZENEN.setze();
    if (!IDSICHT.marken(I.b, I.wille).some(m => m.an)) return void toast(T('Tippe an, was in den Garten soll.'), 3200);
    if (!IDWERK.hin(I))
      toast(T('Dafür ist gerade kein Platz frei. Klick im Garten auf die Stelle, wo es hin soll.'), 4600);
    male();
  }
  function schalte(id) {
    const I = U.I,
      m = IDWERK.marken(I).find(q => q.id === id);
    if (IDWORTE.von(id).g === 'stil') I.stil = I.stil === id ? '' : id;
    else I.wille = { ...I.wille, [id]: !(m && m.an) };
    aendere(I);
  }
  function aendere(I) {
    if (Object.keys(IDWERK.wahl(I)).length) IDWERK.neuGelegt(I);
    merke(I);
    male();
  }
  // a find in the picture: that thing, cut out; where the picture may only be shown, what the library has of its kind
  function einzeln(id) {
    const G = window.GG,
      c = IDWORTE.von(id),
      R = IDWERK.lauf(U.I),
      o = R.blick && R.blick.orte && R.blick.orte[id];
    if (o && R.bild && R.bild.lesbar) IDDING.tippe(U.I, o[0], o[1], id);
    else if (G && G.bibliothek && G.bibliothek.suche) G.bibliothek.suche(c.suche ? T(c.suche) : T(c.name));
  }
  // anywhere else in it: what lies under the pointer
  function insBild(ev, f) {
    const R = IDWERK.lauf(U.I);
    if (!R.bild || !R.bild.lesbar) return;
    const r = f.querySelector('canvas.b').getBoundingClientRect(),
      m = Math.max(r.width / R.bild.b, r.height / R.bild.h);
    IDDING.tippe(U.I, (ev.clientX - r.left + (R.bild.b * m - r.width) / 2) / (R.bild.b * m), (ev.clientY - r.top + (R.bild.h * m - r.height) / 2) / (R.bild.h * m)); // prettier-ignore
  }
  async function loesche(id) {
    if (U.weg !== id) {
      U.weg = id;
      return male();
    }
    U.weg = '';
    U.L = U.L.filter(e => e.id !== id);
    male();
    await IDLAGER.weg(id);
  }
  function oeffne(I) {
    IDDING.weg();
    U.I = I;
    U.seite = I ? 'idee' : 'liste';
    U.mehr = false;
    U.weg = '';
    U.zeigt = '';
    // (without a picture of its own – from words, out of a whole board – there is nothing in it to tap)
    U.ganz = !!I && (I.art === 'worte' || !!I.brett || !!I.nurWorte);
    U.fort = false;
    male();
    if (!I) return;
    // (an idea of an earlier visit: its picture, and where it is taken as a whole the points in it)
    const nun = da => da && U.I === I && male();
    IDWERK.lade(I).then(ok => {
      if (U.I === I) U.fort = !ok;
      if (ok && U.an && U.I === I && U.seite === 'idee' && !IDDING.S.I) gross(I);
      nun(true);
      if (ok && U.ganz) IDWERK.wieder(I).then(nun);
    });
  }
  // ---- the things made out of pictures: once more into the hand, or gone ----
  const stueckbild = R => {
    const p = el('span', { class: 'leer' }, '…');
    IDEIGEN.bild(R, 200).then(c => c && p.replaceWith(c));
    return p;
  };
  async function loescheStueck(nr) {
    if (U.weg !== nr) {
      U.weg = nr;
      if (IDEIGEN.steht(nr)) toast(T('Es steht in diesem Garten. Ohne sein Bild bleibt davon nur die schlichte Form.'), 5200, true); // prettier-ignore
      return male();
    }
    U.weg = '';
    await IDEIGEN.weg(nr);
    male();
  }
  function waehle() {
    const i = el('input', { type: 'file', accept: 'image/*,.heic,.heif,.glb,.gltf', multiple: true });
    i.onchange = () => i.files.length && nimm({ dateien: [...i.files] });
    i.click();
  }

  // ---------------- the window ----------------
  function mache() {
    const e = el('section', { id: 'gpideen', class: 'gg-fenster', 'data-platz': 'rechts', hidden: '', 'aria-label': T('Ideen') }); // prettier-ignore
    (($('npcpanel') && $('npcpanel').parentNode) || stage).append(e);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    e.addEventListener('click', klick);
    e.addEventListener('pointerdown', haelt, { capture: true, passive: true });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, laesstLos, { capture: true, passive: true });
    e.addEventListener('submit', ev => {
      ev.preventDefault();
      const f = ev.target.dataset.form;
      if (f) IDQUELLEN.los(f, ev.target.querySelector('input').value);
    });
    e.addEventListener('input', ev => {
      if (ev.target.form && ev.target.form.dataset.form)
        IDQUELLEN.S.tipp[ev.target.form.dataset.form] = ev.target.value; // prettier-ignore
      else if (ev.target.matches('[data-dname]')) IDDING.nenne(ev.target.value);
      else if (ev.target.matches('[data-dhoehe]')) IDDING.regle(ev.target, false);
    });
    e.addEventListener('change', ev => ev.target.matches('[data-dhoehe]') && IDDING.regle(ev.target, true));
    // the pointer on a find: the picture shows where it is
    const ueber = ev => zeigeFund((ev.target.closest && ev.target.closest('[data-fund]')) || null);
    e.addEventListener('pointerover', ueber);
    e.addEventListener('focusin', ueber);
    e.addEventListener('pointerleave', () => zeigeFund(null));
    // „Bild kopieren“ on a picture that can only be shown: the next one that is put in is this one
    e.addEventListener('contextmenu', ev => {
      const m = ev.target.closest && ev.target.closest('img'),
        k = m && m.closest('[data-id="pin"]'),
        mass = m && m.naturalHeight ? m.naturalWidth / m.naturalHeight : 0;
      U.kopie = !mass ? null : k ? { p: U.brett.pins[+k.dataset.w], B: U.brett, mass } : m.closest('.gp-id-bild') ? { I: U.I, mass } : null; // prettier-ignore
    });
    // (on the way to „Hier hinstellen“ the corner must not stay where the pointer left the garden)
    e.addEventListener('pointerenter', () => GGSZENEN.zurueck());
    return (U.el = e);
  }
  function zeigeFund(b) {
    const id = b ? b.dataset.fund : '';
    if (U.zeigt === id || !U.I) return;
    U.zeigt = id;
    const f = U.el.querySelector('.gp-id-bild'),
      k = f && f.querySelector('canvas.k');
    if (!k) return;
    const R = IDWERK.lauf(U.I),
      K = id && R.blick && R.blick.karten && R.blick.karten[id];
    f.classList.toggle('zeigt', !!K);
    for (const p of f.querySelectorAll('.gp-id-punkt')) p.classList.toggle('zeigt', p.dataset.fund === id);
    if (K) karte(k, K);
  }
  // everything but the find steps back
  function karte(c, K) {
    const n = Math.round(Math.sqrt(K.length)),
      a = IDBILD.flaeche(n, n),
      g = a.getContext('2d'),
      d = g.createImageData(n, n);
    for (let i = 0; i < K.length; i++) d.data.set([20, 18, 14, 190 - K[i] * 0.745], i * 4);
    g.putImageData(d, 0, 0);
    const r = c.getBoundingClientRect(),
      b = IDWERK.lauf(U.I).bild,
      // (as object-fit: cover shows the picture)
      f = Math.max(r.width / b.b, r.height / b.h);
    c.width = r.width;
    c.height = r.height;
    const q = c.getContext('2d');
    q.imageSmoothingQuality = 'high';
    q.drawImage(a, (r.width - b.b * f) / 2, (r.height - b.h * f) / 2, b.b * f, b.h * f);
  }
  const bildVon = (I, n) => {
    // (a small picture of an idea of an earlier visit is fetched when its tile is drawn)
    const R = IDWERK.lauf(I);
    if (R.bild) {
      const c = IDBILD.klein(R.bild.c, n);
      return c;
    }
    if (I.art === 'worte') return el('span', { class: 'leer' }, '„' + (I.wort || '') + '“');
    const platz = el('span', { class: 'leer' }, '…');
    if (!R.holt)
      R.holt = IDWERK.lade(I).then(ok => {
        if (ok) {
          if (platz.isConnected) platz.replaceWith(IDBILD.klein(R.bild.c, n));
        } else platz.textContent = T('Bild nicht mehr da');
        R.holt = null;
      });
    return platz;
  };

  const SEITEN = {
    // one field, one place for what one brings, one's own boards; below that what one has gathered
    liste() {
      return [
        IDQUELLEN.feld(),
        knopf(
          'waehle',
          { class: 'gp-id-ein' },
          el('b', {}, U.warte || (finger() ? T('Bild hochladen') : T('Bild hochladen oder hierher ziehen'))),
          el('span', {}, ...(finger() ? [T('Woanders etwas gefunden? Dort speichern oder ein Bildschirmfoto machen, dann hier hochladen.')] : mitTaste('Woanders etwas gefunden? Dort kopieren mit Rechtsklick oder {c}, hier einfügen mit {t}.'))) // prettier-ignore
        ),
        U.heic &&
          el(
            'p',
            { class: 'leise', role: 'status' },
            T('Dieses Foto vom iPhone (HEIC) kann der Browser nicht öffnen.') + ' ',
            ...(finger() ? [T('Mach ein Bildschirmfoto davon und wähle das aus.')] : mitTaste('Zeig es auf dem Bildschirm an, dann {a}, einrahmen und hier {t}.')) // prettier-ignore
          ),
        U.kurz &&
          el(
            'p',
            { class: 'leise' },
            T('Dieser kurze Link verrät noch nichts.') + ' ',
            el('a', { href: U.kurz, target: '_blank', rel: 'noopener noreferrer' }, T('Öffne ihn')),
            ' ' + T('und zieh das Bild hierher.')
          ),
        IDQUELLEN.tuer(),
        U.L.length > 0 && el('h4', {}, T('Deine Bilder')),
        U.L.length > 0 &&
          el(
            'ul',
            { class: 'gp-id-l' },
            U.L.map(I =>
              el(
                'li',
                {},
                knopf('auf', { 'data-w': I.id, title: I.titel || T('Diese Idee ansehen') }, bildVon(I, 240)),
                el('b', {}, I.titel || (Object.keys(I.b).length ? IDWERK.name(I) : '')),
                el('small', {}, I.brett ? ausBild(I) : quelle(I)),
                knopf('weg', { class: 'gp-id-weg' + (U.weg === I.id ? ' ja' : ''), 'data-w': I.id, title: T('Idee löschen'), 'aria-label': T('Idee löschen') }, U.weg === I.id ? T('Löschen?') : '×') // prettier-ignore
              )
            )
          ),
        IDEIGEN.L.length > 0 && el('h4', {}, T('Deine 3D-Dinge')),
        IDEIGEN.L.length > 0 &&
          el(
            'ul',
            { class: 'gp-id-l gp-id-stuecke' },
            IDEIGEN.L.map(R =>
              el(
                'li',
                {},
                knopf('stueck', { 'data-w': R.nr, title: T('Ansehen und in den Garten stellen') }, stueckbild(R)),
                el('b', {}, R.name || T('Ding aus einem Bild')),
                knopf('stueckweg', { class: 'gp-id-weg' + (U.weg === R.nr ? ' ja' : ''), 'data-w': R.nr, title: T('Ding löschen'), 'aria-label': T('Ding löschen') }, U.weg === R.nr ? T('Löschen?') : '×') // prettier-ignore
              )
            )
          ),
        el('p', { class: 'leise' }, T('Bilder bleiben in diesem Browser und werden auf deinem Gerät erkannt. Sie reisen nie in geteilten Gärten mit.') + ' ' + (IDBILD.tuer() ? T('Ein Bild von einer anderen Seite holt unser Dienst für dich ab; er behält es nicht.') : T('Nur nach einem Link von Pinterest fragt der Planer dort nach.'))), // prettier-ignore
        IDDIREKT.fuss({ el, knopf }),
        el(
          'details',
          { class: 'leise gp-id-womit' },
          el('summary', {}, T('Womit erkannt wird')),
          T('Mit einem kleinen Bildmodell, gelernt an 21.792 freien Gartenfotos aus Open Images (CC BY). Grundlage und Lehrer sind Vision Transformer und SigLIP 2, ausgeschnitten wird mit MediaPipe, alle von Google, und mit TinySAM (Apache 2.0). Dazu ONNX Runtime von Microsoft, three.js und meshoptimizer (MIT).') + ' ', // prettier-ignore
          el('a', { href: IDORT.zu('blick/LIZENZEN.txt'), target: '_blank', rel: 'noopener' }, T('Alle Lizenzen'))
        ),
      ];
    },
    idee() {
      const I = U.I,
        R = IDWERK.lauf(I),
        M = IDWERK.marken(I),
        an = M.filter(m => m.an),
        // what is on, and a few that might be in it
        zeig = U.mehr ? M : [...an, ...M.filter(m => !m.an).slice(0, Math.max(2, 7 - an.length))],
        hand = IDWERK.inHand() === I.id,
        steht = IDWERK.steht() === I.id,
        stil = I.stil || Object.keys(I.b).filter(c => IDWORTE.von(c).g === 'stil' && c !== 'klein').sort((p, q) => I.b[q] - I.b[p]).find(c => I.b[c] >= 0.3); // prettier-ignore
      if (IDDING.S.I === I) return IDDING.feld({ el, knopf, platz });
      if (R.bild && blind(I) && !U.warte) return ohneBlick(I, R, M);
      if (!U.ganz) return welches(I, R);
      const chip = (id, name, da) =>
        knopf('marke', { class: 'gg-chip' + (da ? ' on' : ''), 'data-fund': id, 'aria-pressed': String(!!da) }, name);
      return [
        R.bild && bildfeld(I, R, M),
        !R.bild && I.art === 'worte' && el('p', { class: 'leise' }, '„' + I.wort + '“'),
        el(
          'div',
          { class: 'gp-id-name' },
          el('h3', {}, Object.keys(I.b).length ? IDWERK.name(I) : U.warte ? '…' : T('Hier erkenne ich nichts für den Garten')), // prettier-ignore
          herkunft(I)
        ),
        ((R.bild && !R.bild.lesbar && !U.warte) || (I.art === 'worte' && I.url)) &&
          el('p', { class: 'gp-id-hin' }, T('Nur nach den Worten dazu, nicht nach dem Bild.') + ' ', ...(finger() ? [T('Ein Bildschirmfoto davon schaut sich der Planer richtig an.')] : I.brett ? [] : mitTaste('Rechtsklick auf das Bild, „Bild kopieren“, dann {t}: So schaut der Planer richtig hin.'))), // prettier-ignore
        R.kein && el('p', { class: 'leise' }, T('Das sieht nicht nach einem Garten aus. Tippe an, was du trotzdem haben möchtest.')), // prettier-ignore
        (M.length || stil) &&
          el(
            'div',
            { class: 'gp-id-marken', role: 'group', 'aria-label': T('Was davon in den Garten soll') },
            zeig.map(m => chip(m.id, T(m.name), m.an)),
            stil && chip(stil, T('Stil: {s}', { s: T(IDWORTE.von(stil).name) }), I.stil === stil),
            !U.mehr && M.length > zeig.length && knopf('mehr', { class: 'gg-chip mehr' }, T('{n} mehr', { n: M.length - zeig.length })) // prettier-ignore
          ),
        I.farben.length > 1 &&
          knopf(
            'ton',
            { class: 'gp-id-farben', 'aria-pressed': String(!!I.ton) },
            el('span', { class: 'f' }, I.farben.slice(0, 5).map(f => el('i', { style: `background:${f.hex}`, title: T(f.name) }))), // prettier-ignore
            T('Farben aus dem Bild'),
            el('span', { class: 's' })
          ),
        (hand || steht) && platz(hand),
        !hand && !U.warte && ganze([{ ...Object.fromEntries(M.filter(m => m.an).map(m => [m.id, Math.max(m.w, 0.5)])), ...(I.b.abend >= 0.5 ? { abend: I.b.abend } : {}), ...(stil ? { [stil]: Math.max(I.stil === stil ? 0.9 : 0, I.b[stil] || 0) } : {}) }]), // prettier-ignore
        M.length > 0 &&
          el(
            'div',
            { class: 'gp-id-tu' },
            steht
              ? knopf('fertig', { class: 'gg-btn' }, T('Weitere Idee'))
              : knopf('garten', { class: 'gg-btn pri', disabled: !an.length && !stil }, hand ? T('Hier hinstellen') : T('In meinen Garten')), // prettier-ignore
            hand && knopf('leg', { class: 'gg-btn' }, T('Weglegen'))
          ),
      ];
    },
    brett() {
      const B = U.brett,
        n = B.pins.length,
        zahl = B.eigen ? T('{n} Bilder', { n }) : T('{n} Bilder von Pinterest', { n }),
        kopf = el('div', { class: 'gp-id-name' }, el('h3', {}, B.name), el('span', { class: 'leise' }, B.url ? el('a', { href: B.url, target: '_blank', rel: 'noopener noreferrer' }, zahl + ' ↗') : zahl)), // prettier-ignore
        tafel = () =>
          el(
            'ul',
            { class: 'gp-id-brett' },
            B.pins.map((p, i) => {
              if (p.bild && !p.k) p.k = IDBILD.klein(p.bild.c, 240);
              return el('li', {}, knopf('pin', { 'data-w': String(i), class: B.alle && p.bild && !p.b ? 'offen' : '', title: p.text.slice(0, 90) || T('Diese Idee ansehen') }, p.k || el('img', { src: p.klein, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }))); // prettier-ignore
            })
          );
      if (!B.alle)
        return [
          kopf,
          el('p', {}, T('Tippe ein Bild an, dann auf das Ding darin, das du haben möchtest.')),
          tafel(),
          B.eigen && el('p', { class: 'leise' }, ...(finger() ? [T('Noch mehr Bilder? Sie kommen dazu:') + ' ', knopf('waehle', { class: 'gg-btn sm' }, T('Bild auswählen'))] : mitTaste('Noch mehr Bilder? Sie kommen mit {t} dazu.'))), // prettier-ignore
          n > 1 && knopf('ausallen', { class: 'gp-id-kiauf leiser' }, el('b', {}, T('Aus allen Bildern etwas machen')), el('span', {}, T('Der Planer schneidet aus jedem ein Ding aus und schlägt einen Garten dazu vor. Das dauert ein paar Minuten.'))), // prettier-ignore
        ];
      const V = IDSICHT.viele(B.pins.filter(p => !p.aus).map(p => p.b));
      if (IDSAMMLUNG.geht(B)) return gesammelt(B, V);
      return [
        kopf,
        B.laeuft && !B.nurWorte && el('div', { class: 'gp-id-balken', role: 'progressbar', 'aria-valuenow': String(B.n), 'aria-valuemax': String(n) }, el('i', { style: `width:${(100 * B.n) / n}%` })), // prettier-ignore
        // (only shown, not read: that is said, and what somebody can do about it in one movement)
        // (F20: one picture of it our own service can fetch – somebody chooses it, then the thing in it)
        B.nurWorte && IDBILD.tuer() && el('p', { class: 'leise' }, T('Tippe ein Bild an, dann auf das Ding darin, das du haben möchtest.')), // prettier-ignore
        B.nurWorte &&
          !IDBILD.tuer() &&
          el(
            'p',
            { class: 'gp-id-hin' },
            (V.length ? T('Pinterest zeigt diese Bilder nur. Erkannt ist, was in Worten dabeisteht.') : T('Pinterest zeigt diese Bilder nur, und Worte stehen kaum dabei.')) + ' ', // prettier-ignore
            ...(finger()
              ? [T('Mach ein Bildschirmfoto der Pinnwand und wähle es unter „Alle Ideen“ aus: Dann schaut sich der Planer jedes Bild an.')] // prettier-ignore
              : [el('a', { href: B.url, target: '_blank', rel: 'noopener noreferrer' }, T('Öffne die Pinnwand')), ...mitTaste(', rahme sie mit {a} ein und drück hier {t}: Dann schaut sich der Planer jedes Bild an.')]) // prettier-ignore
          ),
        V.length > 0 &&
          el('div', { class: 'gp-id-marken' }, V.slice(0, 9).map(v => el('span', { class: 'gg-chip on' }, `${v.n} × ${T(v.name)}`))), // prettier-ignore
        !B.laeuft && V.length > 0 && el('div', { class: 'gp-id-tu' }, knopf('ausbrett', { class: 'gg-btn pri' }, T('Ecke daraus bauen'))), // prettier-ignore
        !B.laeuft && B.eigen && el('p', { class: 'leise' }, ...(finger() ? [T('Passt nicht alles auf ein Bildschirmfoto? Das nächste kommt dazu:') + ' ', knopf('waehle', { class: 'gg-btn sm' }, T('Bild auswählen'))] : mitTaste('Passt nicht alles auf den Bildschirm? Der nächste Ausschnitt kommt mit {t} dazu.'))), // prettier-ignore
        !B.laeuft && ganze(B.pins.filter(p => !p.aus).map(p => p.b)),
        tafel(),
      ];
    },
    ding: () => IDDING.feld({ el, knopf, platz }),
    insta() {
      return [
        finger()
          ? el('p', {}, T('Nur noch zwei Griffe: Bildschirmfoto machen, dann hier auswählen.'))
          : el('p', {}, ...mitTaste('Nur noch zwei Griffe: {a} und das Bild einrahmen, dann hier {t}.')),
        finger() && knopf('waehle', { class: 'gg-btn pri' }, T('Bild auswählen')),
        el('div', { class: 'gp-id-tu' }, knopf('igauf', { class: 'gg-btn' }, T('Beitrag zeigen')), el('a', { class: 'gg-btn', href: U.insta, target: '_blank', rel: 'noopener noreferrer' }, T('Bei Instagram öffnen') + ' ↗')), // prettier-ignore
        el('p', { class: 'leise' }, T('Instagram gibt Bilder an andere Programme nicht heraus, deshalb der Bildausschnitt. Er bleibt in diesem Browser. „Beitrag zeigen“ lädt den Beitrag von Instagram.')), // prettier-ignore
      ];
    },
  };
  // a picture, and nothing else yet: which thing in it? It stands large over the garden; whoever has closed that taps it here
  function welches(I, R) {
    return [
      !R.bild ? el('div', { class: 'gp-id-bild leer' }, el('div', { class: 'gp-id-warte' + (U.fort ? '' : ' laeuft'), role: 'status' }, U.fort ? T('Bild nicht mehr da') : T('Das Bild kommt …'))) : !IDDING.offen() && bildfeld(I, R, []), // prettier-ignore
      el(
        'div',
        { class: 'gp-id-name' },
        el('h3', {}, T('Was davon möchtest du?')),
        el('p', {}, T('Tippe im Bild auf das Ding. Dann wählst du, wie es in deinen Garten kommt.')),
        herkunft(I)
      ),
      R.bild && knopf('ganzeidee', { class: 'gp-id-kiauf leiser' }, el('b', {}, T('Ganze Idee übernehmen')), el('span', {}, T('Der Planer sieht nach, was auf dem Bild ist, und baut eine Ecke in diesem Stil.'))), // prettier-ignore
    ];
  }
  const herkunft = I => I.url && el('span', { class: 'leise' }, I.von && T('Foto: {n}', { n: I.von }) + ' · ', el('a', { href: I.url, target: '_blank', rel: 'noopener noreferrer' }, (I.brett ? ausBild(I) : quelle(I)) + ' ↗')); // prettier-ignore
  // pictures that can be read: out of each its thing, in three dimensions (id_sammlung.js); what they have in common comes below that
  function gesammelt(B, V) {
    const F = IDSAMMLUNG.feld(B, { el, knopf, male }),
      fertig = !B.laeuft;
    if (IDSAMMLUNG.S.klein) return [F.klein];
    return [
      el('div', { class: 'gp-id-name' }, el('h3', {}, B.name), F.sagt),
      F.balken,
      F.darf,
      IDBLATT.feld(B, { el, knopf }),
      F.ul,
      fertig && B.eigen && el('p', { class: 'leise' }, ...(finger() ? [T('Noch mehr Bilder? Sie kommen dazu:') + ' ', knopf('waehle', { class: 'gg-btn sm' }, T('Bild auswählen'))] : mitTaste('Passt nicht alles auf den Bildschirm? Der nächste Ausschnitt kommt mit {t} dazu.'))), // prettier-ignore
      fertig && V.length > 0 && el('h4', {}, T('Was auf den Bildern ist')),
      fertig && V.length > 0 && el('div', { class: 'gp-id-marken' }, V.slice(0, 9).map(v => el('span', { class: 'gg-chip on' }, `${v.n} × ${T(v.name)}`))), // prettier-ignore
      fertig && V.length > 0 && el('div', {}, knopf('ausbrett', { class: 'gg-btn' }, T('Ecke daraus bauen'))),
      fertig && ganze(B.pins.filter(p => !p.aus).map(p => p.b)),
      F.fuss,
    ];
  }
  // whole gardens of the same spirit, out of the one library of templates (grund/entwurf_ein.js): what each is about, its own search words say. A click lays it as one on the shelf does
  const WORTE = new Map();
  let wartet = 0;
  function ganze(L) {
    const E = window.ENTEIN;
    let K = [];
    try {
      K = (E && E.karten && E.karten()) || [];
    } catch (er) {
      return null;
    }
    const worte = k => {
        const t = k.name + ' ' + (k.such || '');
        if (!WORTE.has(t)) WORTE.set(t, IDTEXT.finde(t));
        return WORTE.get(t);
      },
      G = IDSICHT.gaerten(L, K.map(k => ({ id: k.id, worte: worte(k) }))).filter(g => g.wert >= 0.28).slice(0, 2); // prettier-ignore
    if (!G.length) return null;
    folge(G.map(g => g.id));
    return el(
      'div',
      { class: 'gp-id-ganze' },
      el('h4', {}, T('Ganzer Garten dazu')),
      el(
        'div',
        {},
        G.map(g => {
          const k = K.find(q => q.id === g.id);
          return knopf('ganzer', { class: 'gg-card' + (k.an && k.an() ? ' on' : ''), 'data-w': k.id, title: k.text || k.name }, html(`<span class="gg-bild">${k.bild || ''}</span>`), el('b', {}, k.name), el('small', {}, k.zeile || '')); // prettier-ignore
        })
      )
    );
  }
  // (they are drawn for this plot beside the page, and laid piece by piece: the cards say how far that is)
  function folge(ids) {
    const lies = () => window.ENTEIN.karten().filter(k => ids.includes(k.id)).map(k => k.zeile + k.bild + !!(k.an && k.an())).join(), // prettier-ignore
      alt = lies();
    let n = 0;
    clearInterval(wartet);
    wartet = setInterval(() => {
      if (!U.an || ++n > 180 || !U.el.querySelector('.gp-id-ganze')) clearInterval(wartet);
      else if (lies() !== alt) male();
    }, 500);
  }
  function lege(id) {
    const k = window.ENTEIN.karten().find(q => q.id === id);
    if (k) k.klick();
    male();
  }
  // the corner that is in the hand or stands: how large, what it costs, another place, another mixture (gg/gg_szenen.js answers the buttons data-sz)
  function platz(hand) {
    const G = GGSZENEN.S,
      Q = hand ? G : G.letzte,
      allein = (GBSZENEN.finde(Q.id) || {}).allein,
      c = GGSZENEN.kosten(Q.id, Q.g, Q.k),
      n = hand ? GGSZENEN.orte(Q.id).length : 0,
      sz = (was, name, q = {}) => el('button', { type: 'button', class: 'gg-btn sm', 'data-sz': was, ...q }, name);
    return el(
      'div',
      { class: 'gp-id-platz' },
      // (what somebody's own thing costs, nobody here knows)
      (c.eur > 0 || !allein) && el('p', {}, el('b', {}, GBSZENEN.preisWort(c.eur)), c.std > 0 && ' · ' + T('Arbeit: {a}', { a: GBSZENEN.aufwand(c.std) })), // prettier-ignore
      !allein &&
        el(
          'div',
          { class: 'gp-id-reihe' },
          el(
            'span',
            { class: 'gp-id-gr', role: 'group', 'aria-label': T('Größe') },
            GBSZENEN.GROESSEN.map((g, i) => sz('g', T(g), { class: Q.g === i ? 'on' : '', 'data-v': String(i), 'aria-pressed': String(Q.g === i) })) // prettier-ignore
          ),
          sz('misch', T('Andere Mischung'), { title: T('Andere Pflanzen, andere Kleinigkeiten (X)') })
        ),
      el(
        'div',
        { class: 'gp-id-reihe' },
        hand && n > 1 && sz('dort', T('Anderer Platz')),
        hand && knopf('dreh', { class: 'gg-btn sm' }, T('Drehen')),
        !hand && sz('hin', T('Hingehen')),
        !hand && sz('abend', G.nacht ? T('Zurück zum Tag') : T('Am Abend ansehen'))
      )
    );
  }
  const ausBild = I => (I.brett === '-' ? T('Dein Bildausschnitt') : T('Pinnwand „{n}“', { n: I.brett }));
  const quelle = I => (I.art === 'worte' && !I.url ? T('beschrieben') : I.url ? IDQUELLE.name(IDQUELLE.link(I.url) || { url: I.url }) : I.adr ? IDQUELLE.name({ url: I.adr }) : T('eigenes Bild')); // prettier-ignore
  // Pinterest shows its picture to everybody and lets nobody read it. A guess out of the few words beside it looked like an answer and was a wrong one (a greenhouse of old windows
  // became one with a wheelbarrow): so what stands here first is how the planner gets to see it, in two movements; the words alone only when somebody asks for them
  const blind = I => !!I.blind && !I.brett && !I.nurWorte;
  function ohneBlick(I, R, M) {
    // (Falko, 1.1.2027, 17:54: he stood here with a picture of Pinterest, in a browser that was not let in. Let in, the planner fetches it by itself)
    const auf = IDDIREKT.frei({ el, knopf }, T('Bild selbst holen lassen'));
    return [
      bildfeld(I, R, []),
      el(
        'div',
        { class: 'gp-id-name' },
        el('h3', {}, auf ? T('Dieses Bild darf der Planer nur zeigen') : finger() ? T('Zeig dem Planer das Bild') : T('Noch zwei Handgriffe')), // prettier-ignore
        herkunft(I)
      ),
      auf,
      auf && el('p', { class: 'leise' }, finger() ? T('Oder zeig es ihm selbst:') : T('Oder in zwei Handgriffen:')),
      finger()
        ? el('p', {}, T('Mach ein Bildschirmfoto davon und wähle es hier aus.'))
        : el(
            'ol',
            { class: 'gp-id-griffe' },
            el('li', {}, T('Rechtsklick auf das Bild, dann „Bild kopieren“')),
            el('li', {}, ...mitTaste('Hier {t} drücken'))
          ),
      finger() && el('div', {}, knopf('waehle', { class: 'gg-btn pri' }, T('Bild auswählen'))),
      el('p', { class: 'leise' }, T('Pinterest zeigt sein Bild hier, lesen darf es der Planer nicht. Kopierst du es selbst, schaut er richtig hin, auf deinem Gerät.')), // prettier-ignore
      M.length > 0 && knopf('nurworte', { class: 'gp-id-mehr' }, T('Ohne Bild weiter, nur nach den Worten dazu')),
    ];
  }
  function bildfeld(I, R, M) {
    // (what can only be shown is an <img>: on that the browser offers „Bild kopieren“)
    const c = R.bild.lesbar ? IDBILD.klein(R.bild.c, 720) : el('img', { src: R.bild.url, alt: '', referrerpolicy: 'no-referrer' }); // prettier-ignore
    c.classList.add('b');
    const O = (R.blick && R.blick.orte) || {},
      hoch = Math.min(262, (340 * R.bild.h) / R.bild.b),
      f = Math.max(340 / R.bild.b, hoch / R.bild.h),
      // (as object-fit: cover crops it)
      an = ([x, y]) => [(x * R.bild.b * f - (R.bild.b * f - 340) / 2) / 340, (y * R.bild.h * f - (R.bild.h * f - hoch) / 2) / hoch]; // prettier-ignore
    const P = M.filter(m => O[m.id] && (m.an || m.w >= 0.45))
      .slice(0, 8)
      .map(m => [m, an(O[m.id])])
      .filter(([, [x, y]]) => x > 0.03 && x < 0.97 && y > 0.05 && y < 0.95);
    return el(
      'div',
      { class: 'gp-id-bild' },
      c,
      el('canvas', { class: 'k' }),
      P.map(([m, [x, y]]) =>
        knopf(
          'einzeln',
          { class: 'gp-id-punkt' + (m.an ? '' : ' aus') + (y < 0.22 ? ' unten' : '') + (x < 0.25 ? ' links' : x > 0.75 ? ' rechts' : ''), 'data-fund': m.id, style: `left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(1)}%`, 'aria-label': T('{n}: passende Dinge zeigen', { n: T(m.name) }) }, // prettier-ignore
          el('i'),
          el('span', {}, T(m.name))
        )
      ),
      U.warte
        ? el('div', { class: 'gp-id-warte laeuft', role: 'status' }, U.teil > 0 && U.teil < 1 ? T('Lernt einmal sehen … {p} %', { p: Math.round(U.teil * 100) }) : U.warte) // prettier-ignore
        : R.bild.lesbar && el('div', { class: 'gp-id-warte' }, T('Tippe an, was du genau so haben möchtest')) // prettier-ignore
    );
  }
  // the idea that is open came out of the board that is open
  const vomBrett = () => U.seite === 'idee' && U.brett && U.I && (U.I.brett || U.I.id === U.her);
  function zumBrett() {
    IDSAMMLUNG.uebernimm(U.brett, U.I);
    IDDING.weg();
    U.seite = 'brett';
    male();
  }
  // the one way back there is, and only where one came from: [key, what it says] or null
  function zurueck() {
    const aus = { suche: T('Zu den Treffern'), pinterest: T('Zu den Pinnwänden') };
    if (U.seite === 'idee' && U.ganz && IDDING.S.I === U.I) return ['ganz', T('Ganze Idee')];
    if (vomBrett()) return ['zumbrett', T('Alle Bilder')];
    if (U.seite === 'idee' && U.aus && U.I && U.aus[1] === U.I.id) return ['zurueck', aus[U.aus[0]]];
    return U.seite === 'brett' && U.brett.aus ? ['zurueck', aus[U.brett.aus]] : null;
  }
  // Nothing is drawn anew under a finger: what is exchanged between down and up hears no click. One taps a thing while the planner is still looking at the picture, and whenever a find
  // arrived in that tenth of a second nothing happened (1.1.2027). So what there is to draw waits for the click, or until it is clear that none comes
  let druck = 0, // 1: held down, 2: and there is something to draw
    warten = 0;
  const danach = ms => (clearTimeout(warten), (warten = setTimeout(frei, ms)));
  function haelt() {
    druck = druck || 1;
    danach(8000); // (should „up“ never be heard)
  }
  // (a phone says „click“ a while after „up“)
  const laesstLos = ev => druck && danach(ev.pointerType === 'mouse' ? 60 : 400);
  function frei() {
    clearTimeout(warten);
    const d = druck;
    druck = 0;
    if (d > 1) male();
  }
  let bild = 0;
  function male() {
    if (!U.an || !U.el || bild) return;
    if (druck) return void (druck = 2);
    bild = requestAnimationFrame(() => {
      bild = 0;
      if (!U.an) return;
      if (druck) return void (druck = 2);
      const alt = U.el.querySelector('.gg-inhalt'),
        oben = alt && U.el.dataset.seite === U.seite ? alt.scrollTop : 0,
        // (whoever is writing goes on writing)
        feld =
          document.activeElement &&
          document.activeElement.closest &&
          document.activeElement.closest('#gpideen input[type="text"]'),
        schreibt = feld && ['[data-dname]', '[data-dkey]', '[data-fpin]', '[data-fsuche]'].find(s => feld.matches(s)),
        stelle = feld && feld.selectionStart;
      const taste = (was, name) => `<button type="button" class="gg-btn sm" data-id="${was}">${name}</button>`,
        heim = zurueck(),
        // (F20, 1.1.2027: „Also ich kann nirgendwo dann mehr anklicken, ein weiteres 3D-Objekt hinzufügen“: the next picture is one click away, from every page)
        zur = U.seite === 'liste' ? '' : taste('neubild', T('Neues Bild')) + (heim ? taste(...heim) : '');
      U.el.dataset.seite = U.seite;
      U.el.toggleAttribute('data-hand', GGSZENEN.faengt());
      U.el.toggleAttribute('data-klein', U.seite === 'brett' && IDSAMMLUNG.S.klein);
      U.el.replaceChildren(
        html(GGORD.kopf('ideen', 'data-id="zu"', zur)),
        el('div', { class: 'gg-inhalt' }, ...SEITEN[U.seite]())
      );
      U.zeigt = '';
      U.el.querySelector('.gg-inhalt').scrollTop = oben;
      const f = schreibt && U.el.querySelector(schreibt);
      if (f) {
        f.focus();
        f.setSelectionRange(stelle, stelle);
      }
    });
  }
  function klick(ev) {
    frei();
    if (GGSZENEN.klick(ev.target)) return void setTimeout(male, 30);
    const b = ev.target.closest('[data-id]'),
      f = ev.target.closest('.gp-id-bild');
    if (!b) return void (f && insBild(ev, f));
    const w = b.dataset.id,
      v = b.dataset.w;
    if (IDQUELLEN.klick(w, v) || IDSAMMLUNG.klick(w, v) || IDBLATT.klick(w) || IDDING.klick(w, b)) return;
    if (w !== 'weg') U.weg = '';
    if (w === 'zu') zeige(false);
    else if (w === 'neubild') neuesBild();
    else if (w === 'zumbrett') zumBrett();
    else if (w === 'zurueck') {
      const wohin = U.seite === 'brett' ? U.brett.aus : U.aus[0];
      IDDING.weg();
      [U.seite, U.I] = [wohin, null];
      male();
    } else if (w === 'ganzeidee') ganzeIdee();
    else if (w === 'ausallen') durch(U.brett);
    else if (w === 'waehle') waehle();
    else if (w === 'auf') oeffne(U.L.find(e => e.id === v));
    else if (w === 'weg') loesche(v);
    else if (w === 'marke') schalte(b.dataset.fund);
    else if (w === 'mehr') ((U.mehr = true), male());
    else if (w === 'ton') ((U.I.ton = !U.I.ton), aendere(U.I));
    else if (w === 'nurworte') ((U.I.nurWorte = U.ganz = true), merke(U.I), male());
    else if (w === 'einzeln') einzeln(b.dataset.fund);
    else if (w === 'garten') inDenGarten();
    else if (w === 'leg') (GGSZENEN.ende(), male());
    else if (w === 'dreh') GGSZENEN.drehe(1, 45);
    else if (w === 'fertig') oeffne(null);
    else if (w === 'ausbrett') ausBrett(U.brett);
    else if (w === 'ganzer') lege(v);
    // the post as large as the garden is: what somebody cuts out of the screen is as sharp as it can be
    else if (w === 'igauf') IDDING.seite(U.insta + 'embed/', 'Instagram');
    else if (w === 'stueck') stueck(IDEIGEN.von(v));
    else if (w === 'stueckweg') loescheStueck(v);
    else if (w === 'pin') {
      const B = U.brett,
        p = B.pins[+v];
      // (built after a plan that came without its picture: the thing itself)
      if (!p.bild && p.d && p.d.R) return stueck(p.d.R);
      if (p.I && U.L.includes(p.I)) oeffne(p.I);
      else {
        p.I = IDWERK.neu(p.adr ? 'netz' : 'eigen', { url: p.url || B.url, adr: p.adr || '' });
        // (a piece of a screenshot is here already)
        if (!p.adr) IDWERK.lauf(p.I).bild = p.bild;
        eine(p.I, null, p.text, B.wort);
      }
      U.her = p.I.id;
      male();
    }
  }
  // the first page, where a picture comes in (what was made so far stands below it)
  function neuesBild() {
    if (GGSZENEN.faengt()) GGSZENEN.ende();
    IDQUELLEN.leer();
    U.aus = null;
    oeffne(null);
    const e = U.el && U.el.querySelector('.gg-inhalt');
    if (e) e.scrollTop = 0;
  }
  // somebody opens the window anew: what stands in the garden already is done, the next picture is what he comes for
  const fertigda = () => !GGSZENEN.faengt() && (U.seite === 'ding' || (U.seite === 'idee' && IDDING.S.I === U.I)) && IDDING.steht(); // prettier-ignore
  function zeige(v) {
    v = !!v;
    if (v) {
      // (on foot the menus are away, and the mouse may belong to the walk: a picture pasted there was large on the screen, and its window nowhere to be seen – whoever asks for it gets both back)
      if (window.GGNUR && window.GGNUR.an) window.GGNUR.setze(false);
      if (document.pointerLockElement) document.exitPointerLock();
    }
    if (v === U.an) return U.an;
    U.an = v;
    if (!U.el) mache();
    U.el.hidden = !v;
    U.weg = '';
    // (opened anew it begins with an empty field, not with what was looked for the last time; the way back from a picture to the others found with it stays)
    if (v && U.seite === 'suche') (IDQUELLEN.leer(), (U.seite = 'liste'));
    if (!v) IDDING.zu();
    if (v) {
      IDDIREKT.frag();
      male();
      IDEIGEN.lade().then(male);
      IDLAGER.alle().then(L => {
        const da = new Set(U.L.map(e => e.id));
        U.L = [...U.L, ...L.filter(e => !da.has(e.id))].sort((p, q) => q.zeit - p.zeit);
        male();
      });
    }
    const G = window.GG;
    if (G && G.neu) G.neu();
    return U.an;
  }
  IDDING.hoer(male);
  IDBLATT.haenge({ hier: () => U.an && U.seite === 'brett', hin: () => (vomBrett() ? zumBrett() : ((U.brett = IDSAMMLUNG.S.B), (U.seite = 'brett'), male())) }); // prettier-ignore
  // (the ways to a picture without leaving the garden: id_quellen.js)
  Object.assign(SEITEN, IDQUELLEN.SEITEN);
  IDQUELLEN.SUCHE.von = IDSUCHE.suche;
  // (behind the door a foreign picture is fetched through, words go to Pixabay and Pexels: erprobung/dienst/bildsuche.js)
  IDSUCHE.EIGEN.von = () => IDBILD.TUER.von().replace('/api/holebild?', '/api/bildsuche?');
  IDQUELLEN.SUCHE.haus = IDSUCHE.EIGEN.haus;
  IDQUELLEN.haenge({
    el,
    knopf,
    zeichen,
    Z,
    male,
    nimm,
    brett: L => brett({ ...L, aus: 'pinterest' }),
    zu: seite => {
      IDDING.weg();
      [U.seite, U.I] = [seite, null];
      male();
    },
    bild: p => {
      const I = IDWERK.neu('netz', { url: p.url, adr: p.adr, von: p.von || '' });
      U.aus = [U.seite, I.id];
      return eine(I, null, p.text);
    },
  });
  // (the file that sees how far away things are is waited for where the thing is: id_ding.js)
  IDAUGE.hoer((t, was) => {
    if (was === 'tiefe') return;
    U.teil = t;
    male();
  });
  for (const k of ['gg:arm', 'gg:gesetzt', 'gbau:geaendert']) KERN.on(k, () => U.an && (U.seite === 'brett' ? IDSAMMLUNG.frisch() : (U.seite === 'idee' || U.seite === 'ding') && male())); // prettier-ignore

  // ---------------- dragged over from another window, put in from the clipboard ----------------
  // (a drag that began in this page – a card of the library – is none of ours)
  let innen = false;
  addEventListener('dragstart', () => (innen = true), true);
  addEventListener('dragend', () => (innen = false), true);
  const arten = e => [...((e.dataTransfer && e.dataTransfer.types) || [])],
    // out of a page comes an idea; a bare file may be a photo of one's own garden as well (grund/fotos)
    ausSeite = e => arten(e).some(t => t === 'text/uri-list' || t === 'text/html'),
    nurDatei = e => arten(e).includes('Files') && !ausSeite(e),
    nimmt = e => garten() && !innen && !(window.FOTOS && window.FOTOS.belegt) && (ausSeite(e) || nurDatei(e));
  let ziel = null;
  function zeigeZiel(e) {
    if (!ziel) {
      if (!e) return;
      ziel = el('div', { id: 'gpideenziel' });
      ($('p-3d') || stage).append(ziel);
    }
    ziel.hidden = !e;
    if (!e) return;
    const zwei = nurDatei(e) && !U.an;
    if (ziel.dataset.zwei !== String(zwei)) {
      ziel.dataset.zwei = zwei;
      ziel.classList.toggle('zwei', zwei);
      ziel.replaceChildren(
        ...(zwei ? [el('div', {}, el('b', {}, T('Foto von deinem Garten')))] : []),
        el('div', {}, el('b', {}, T('Als Idee übernehmen')))
      );
    }
    const i = zwei && links(e) ? 0 : ziel.children.length - 1;
    [...ziel.children].forEach((k, j) => k.classList.toggle('auf', j === i));
  }
  const links = e => {
    const r = ($('p-3d') || stage).getBoundingClientRect();
    return e.clientX < r.left + r.width / 2;
  };
  addEventListener('dragover', e => {
    if (!nimmt(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    zeigeZiel(e);
  });
  addEventListener('dragleave', e => !e.relatedTarget && zeigeZiel(null));
  addEventListener(
    'drop',
    e => {
      zeigeZiel(null);
      if (!nimmt(e)) return;
      const d = e.dataTransfer,
        dateien = [...d.files],
        foto = nurDatei(e) && !U.an && links(e);
      // (a photo of one's own garden: where grund/fotos is not, in Falko's garden, the notebook takes it – gg/gg_tagebuch.js)
      if (foto && !window.FOTOS) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (foto) return void window.FOTOS.nimm(dateien);
      nimm({ dateien, html: d.getData('text/html'), uri: d.getData('text/uri-list'), text: d.getData('text/plain') });
    },
    true
  );
  addEventListener(
    'paste',
    e => {
      const d = e.clipboardData;
      if (!garten() || !d) return;
      const t = e.target,
        feld = t && t.closest && t.closest('input,textarea,[contenteditable]'),
        dateien = [...d.files].filter(f => /^image\//.test(f.type) || IDMODELL.kennt(f)),
        text = d.getData('text/plain'),
        q = IDQUELLE.bringt({ dateien, html: d.getData('text/html'), text });
      // (words belong to the field one writes in; a picture or a link of the two services is meant for here wherever the pointer stands)
      if (feld && !dateien.length) return;
      // (a 3D file copied in the Explorer, a building plan copied out of a chat)
      if (dateien.some(IDMODELL.kennt) || IDBAU.kennt(text)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return void nimm({ dateien, text });
      }
      if (!q) {
        // (words, while the window is open and nobody is writing)
        if (U.an && !feld && text.trim()) (e.preventDefault(), nimm({ text }));
        return;
      }
      if (!dateien.length && !q.bild && q.link && q.link.art === 'seite' && !U.an && !/^(Pinterest|Instagram)$/.test(IDQUELLE.name(q.link))) return; // prettier-ignore
      e.preventDefault();
      e.stopImmediatePropagation();
      nimm({ dateien, html: d.getData('text/html'), text });
    },
    true
  );

  // ---------------- where one finds it: a line under the library's search, the window „Werkzeuge“ ----------------
  // (in Falko's window nine names are nine: there it has the key beside the search, and the search knows all its words)
  GGORD.WERKZEUG.ideen = {
    s: 'machen',
    r: 5,
    still: !SAVE.raum,
    name: T('Ideen'),
    satz: T('Aus Pinterest, Instagram oder einem Foto'),
    such: 'pinterest instagram insta pin pinnwand bild foto inspiration idee ideen moodboard link screenshot vorbild nachbauen',
    bild: Z.idee,
  };
  function tuer() {
    const bib = $('ggbib'),
      kopf = bib && bib.querySelector('.gg-bh');
    if (!kopf || bib.querySelector('.gp-id-tuer')) return;
    // (Falko's library begins with the photos of whole gardens, two rows of them in sight at once: there it is a short key beside the search, not a line of its own)
    const kurz = !SAVE.raum,
      name = T('Idee aus Pinterest, Instagram, Foto'),
      wie = T('Bild herüberziehen oder mit Strg + V einfügen'),
      b = el('button', { type: 'button', class: 'gp-id-tuer' + (kurz ? ' kurz' : ''), title: kurz ? `${name}: ${wie}` : wie, 'aria-label': kurz && name }, zeichen(Z.idee, 20), el('span', {}, kurz ? 'Bild' : name)); // prettier-ignore
    b.addEventListener('click', () => {
      if (!U.an && fertigda()) neuesBild();
      zeige(!U.an);
    });
    if (kurz) kopf.insertBefore(b, kopf.lastElementChild);
    else kopf.after(b);
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.werkzeug) GG.werkzeug({ id: 'ideen', name: T('Ideen'), order: 35, an: () => U.an, schalte: v => (v && !U.an && fertigda() && neuesBild(), zeige(v)) }); // prettier-ignore
    if (GG.melde) GG.melde({ id: 'gpideen', name: T('Ideen'), platz: 'rechts', el: () => U.el, offen: () => U.an, zu: () => zeige(false) }); // prettier-ignore
    KERN.on('gg:modus', d => d && d.on && tuer());
    if (GG.on) tuer();
  });
  // who has brought an idea on the first page (id_eingang.js) comes with it: garten.html?…&zeig=idee. As soon as the garden is there and stands still the window opens, with what was brought
  if (/[?&]zeig=idee\b/.test(location.search)) {
    const t = setInterval(async () => {
      const D = document.body.dataset;
      if (!garten() || D.ggFlug || D.ankommen || D.gggenuss) return;
      clearInterval(t);
      const u = new URL(location.href);
      u.searchParams.delete('zeig');
      history.replaceState(history.state, '', u); // (loading the page anew does not open it again)
      const d = await IDLAGER.eingang();
      if (d) nimm(d);
      else zeige(true);
    }, 300);
  }
  return {
    U,
    nimm,
    nimmt,
    zeige,
    oeffne,
    brett,
    ausBrett,
    inDenGarten,
    schalte,
    auge: IDAUGE, // (for the tests)
    werk: IDWERK,
    ding: IDDING,
    sammlung: IDSAMMLUNG,
    blatt: IDBLATT,
    quellen: IDQUELLEN,
    bau: IDBAU,
    eigen: IDEIGEN,
    STIL: IDSTIL,
    get an() {
      return U.an;
    },
  };
})();
window.IDEEN = IDEEN;
