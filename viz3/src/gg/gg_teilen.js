// ===================== v25-praxis: showing a draft to somebody (GGTEILEN) =====================
// Until now a draft could be seen by the one who made it. „Link kopieren“ in the window of the drafts (gg/gg_rahmen.js, a click on the letter of the draft shown) writes the
// whole draft into the part of the address behind the # – a browser never sends that part, so nothing goes to any server. Who opens the link lands in the garden and gets the
// draft beside his own, as „Geteilt: …“; none of his is touched. Too long for a link (messengers cut off long addresses): the file, which was there before (gg/gg_datei.js).
// Packing, unpacking and the hard checks: gg/gg_teilen_rein.js.
//   GGTEILEN.html(leer)   the section for the window of the drafts       GGTEILEN.klick(button)   its button
//   GGTEILEN.link(k?) → Promise of the address | '' (too long, no way to pack it)       GGTEILEN.oeffne(hash) → Promise of the draft's letter | null
import { toast } from '../audio/audio.js';
import { KERN } from '../core/kern.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGDATEI } from './gg_datei.js';
import { GGTEILREIN as T } from './gg_teilen_rein.js';
export const GGTEILEN = (() => {
  const U = { text: '', link: '', lang: 0, auf: '', war: '', ohne: false }; // the draft last packed and its link (ohne: too long with the plans of what was built after pictures, so it has none); the link just opened
  // the page was opened with a link: its garden comes first (gg/gg_neu.js waits for another time)
  const gast = !!T.ausAdresse(location.hash);
  const web = () => /^https?:$/.test(location.protocol);
  // the draft as the text that is packed: the file's, without what changes with every call
  function text(k = GBAU.state.entw.cur, mit = true) {
    const p = GGDATEI.paket([k], mit);
    delete p.ts;
    for (const e of p.entwuerfe) delete e.k;
    return JSON.stringify(p);
  }
  async function link(k) {
    if (!web() || !T.geht()) return '';
    const t = text(k),
      o = text(k, false),
      packe = async q => T.adresse(location.origin + location.pathname + '?modus=garten', await T.klein(q));
    let l = await packe(t);
    U.ohne = l.length > T.MAXLINK && o !== t;
    if (U.ohne) l = await packe(o);
    U.lang = l.length;
    return l.length <= T.MAXLINK ? l : '';
  }
  // the link is made when the window opens: a browser lets one write into the clipboard only at the moment of the click
  function bereite() {
    const t = text();
    if (t === U.text) return;
    U.text = t;
    U.link = U.war = '';
    link().then(
      l => {
        if (t !== U.text) return;
        U.link = l;
        U.war = l ? 'da' : 'lang';
        const G = window.GG;
        if (!l && G && G.on && G.neu) G.neu();
      },
      () => (U.war = 'lang')
    );
  }
  function html(leer) {
    if (!web() || !T.geht()) return '';
    if (!leer) bereite();
    const lang = !leer && U.war === 'lang';
    return (
      '<h4>Teilen</h4><div class="gg-akt">' +
      `<button type="button" class="gg-btn pri" data-akt="teilen"${leer || lang ? ' disabled' : ''} title="Den ganzen Entwurf als Link in die Zwischenablage, zum Verschicken">Link kopieren</button></div>` +
      `<p class="gg-fein">${lang ? 'Für einen Link ist dieser Entwurf zu groß. Als Datei geht es: „Diesen Entwurf sichern“, dann die Datei verschicken.' : 'Der Entwurf steckt ganz im Link, nichts wird hochgeladen. Wer ihn öffnet, bekommt ihn als eigenen Entwurf dazu.'}${!leer && U.ohne ? ' Was nach Bildern gebaut ist, steht darin nur schlicht da. Ganz kommt es mit, wenn du die Datei verschickst: „Diesen Entwurf sichern“.' : ''}</p>`
    );
  }
  function klick(b) {
    const l = U.link,
      gut = () => {
        if (b && b.isConnected) {
          b.textContent = 'Kopiert';
          setTimeout(() => b.isConnected && (b.textContent = 'Link kopieren'), 2200);
        }
        toast('Der Link ist in der Zwischenablage. Einfügen und verschicken.', 3600);
      },
      // no clipboard: the link to mark and copy by hand
      hand = () => {
        if (!b || !b.isConnected || b.parentNode.querySelector('input')) return;
        const f = document.createElement('input');
        f.type = 'text';
        f.readOnly = true;
        f.value = l;
        f.className = 'gg-teil-link';
        f.setAttribute('aria-label', 'Link zum Entwurf');
        b.parentNode.appendChild(f);
        f.select();
      };
    if (!l) return void toast('Der Link wird noch gepackt. Gleich noch einmal versuchen.', 2200);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l).then(gut, hand);
    else hand();
  }
  // ---------------- a link that was opened ----------------
  // the draft is taken, the address is clean again: loading the page once more does not bring it a second time
  const raus = () => history.replaceState(history.state, '', location.pathname + location.search);
  // the same things and plants in the same places: he has it already
  function habe(e) {
    const nah = (a, b) => Math.abs(a - b) < 0.02,
      wie = (A, B, k) =>
        A.length === B.length && A.every((q, i) => q[k] === B[i][k] && nah(q.x, B[i].x) && nah(q.y, B[i].y));
    return GBAU.ALLE.find(k => {
      if (!GBAU.draftUsed(k)) return false;
      const d = GGDATEI.paket([k], false).entwuerfe[0];
      return (
        !!d &&
        d.items.length + d.pflanzen.length > 0 &&
        wie(e.items, d.items, 'typ') &&
        wie(e.pflanzen, d.pflanzen, 'id')
      );
    });
  }
  const anzahl = e =>
    [
      e.items.length ? `${e.items.length} ${e.items.length === 1 ? 'Ding' : 'Dinge'}` : '',
      e.pflanzen.length ? `${e.pflanzen.length} ${e.pflanzen.length === 1 ? 'Pflanze' : 'Pflanzen'}` : '',
    ]
      .filter(Boolean)
      .join(', ');
  async function oeffne(hash = location.hash) {
    const t = T.ausAdresse(hash),
      G = window.GG;
    if (!t || t === U.auf || !G || !G.on) return null;
    U.auf = t;
    let e = null;
    try {
      const q = T.lies(await T.gross(t)),
        // (through the file's own reader: older plans are turned to where the garden lies now)
        L = q && GGDATEI.lese(JSON.stringify(q.j)),
        db = GPLAN.data && GPLAN.data.db ? GPLAN.data.db.byId : null;
      if (L && L[0]) {
        e = T.fein(L[0], GBKAT, db);
        e.name = q.j.entwuerfe[0].name;
        e.weg += q.weg;
      }
    } catch (err) {
      e = null;
    }
    if (!e || !(e.items.length || e.pflanzen.length || Object.keys(e.best).length)) {
      raus();
      toast(
        'In diesem Link steckt kein lesbarer Entwurf. Vielleicht ist er beim Verschicken abgeschnitten worden, dann hilft die Datei.',
        7000
      );
      return null;
    }
    const da = habe(e);
    if (da) {
      raus();
      G.entwurf.zeige(da);
      toast(`Diesen Entwurf hast du schon: Er ist dein Entwurf ${da}.`, 5000);
      return da;
    }
    if (!GBAU.ALLE.some(k => !GBAU.draftUsed(k))) {
      // (the address stays: with one draft emptied, loading the page again brings it)
      toast('Alle acht Entwürfe sind belegt. Leere einen und lade die Seite neu, dann kommt der geteilte dazu.', 8000);
      return null;
    }
    const k = G.entwurf.neu(`Geteilt: ${e.name || 'Garten'}`.slice(0, 40), {
      items: e.items,
      pflanzen: e.pflanzen,
      best: e.best,
    });
    raus();
    if (!k) return null;
    if (G.ansicht) G.ansicht('vogel', { ganz: true });
    karte(e, k);
    return k;
  }
  // ---------------- the card that says what came ----------------
  // (it stays until one goes in or closes it: a line that vanishes is missed by somebody who sees all this for the first time)
  let K = null;
  function karte(e, k) {
    if (!K) {
      const G = window.GG,
        wo = (G && G.el && G.el.bib && G.el.bib.parentNode) || document.getElementById('p-3d');
      if (!wo) return;
      K = document.createElement('div');
      K.id = 'ggteil';
      K.className = 'gg-fenster';
      K.dataset.platz = 'oben';
      K.setAttribute('role', 'dialog');
      K.setAttribute('aria-label', 'Geteilter Garten');
      for (const q of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        K.addEventListener(q, ev => ev.stopPropagation(), { passive: true });
      K.addEventListener('click', ev => {
        const b = ev.target.closest('[data-teil]');
        if (!b) return;
        karteZu();
        if (b.dataset.teil === 'fuss' && window.GG && window.GG.ansicht) window.GG.ansicht('fuss');
      });
      wo.appendChild(K);
    }
    const n = anzahl(e);
    K.textContent = '';
    const T1 = document.createElement('b'),
      T2 = document.createElement('p'),
      R = document.createElement('div');
    // (as text, never as HTML: the name was written by somebody else)
    T1.textContent = e.name ? `Geteilter Garten: „${e.name}“` : 'Ein geteilter Garten';
    T2.textContent =
      `${n ? n + '. ' : ''}Er liegt als Entwurf ${k} neben deinen eigenen, die sind, wie sie waren.` +
      (e.weg ? ` ${e.weg === 1 ? 'Ein Ding daraus kennt' : e.weg + ' Dinge daraus kennt'} diese Fassung nicht.` : '');
    R.innerHTML =
      '<button type="button" class="gg-btn pri" data-teil="fuss">Hindurchgehen</button><button type="button" class="gg-btn" data-teil="zu">Schließen</button>';
    K.append(T1, T2, R);
    K.hidden = false;
  }
  function karteZu() {
    if (!K || K.hidden) return false;
    K.hidden = true;
    return true;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG.melde)
      GG.melde({
        id: 'ggteil',
        name: 'Geteilter Garten',
        platz: 'oben',
        fest: true, // (V60: whose garden this is stays in sight, on a phone too)
        el: () => K,
        offen: () => !!K && !K.hidden,
        zu: karteZu,
      });
    else if (GG.taste) GG.taste('escape', karteZu, { wenn: () => !!K && !K.hidden });
  });
  // when the garden stands: its plants have to be known first (some seconds at most)
  function warte(n = 0) {
    if (!T.ausAdresse(location.hash)) return;
    if (!GPLAN.ready && n < 40) return void setTimeout(() => warte(n + 1), 250);
    oeffne().catch(e => console.warn('gg_teilen', e));
  }
  KERN.on('gg:modus', d => {
    if (d && d.on) setTimeout(warte, 700);
    else karteZu();
  });
  // (another link into the page that is open)
  window.addEventListener('hashchange', () => warte());
  return { U, gast, html, klick, link, oeffne, text };
})();
window.GGTEILEN = GGTEILEN;
