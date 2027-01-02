// ===================== planer: what the plants' shelf says about the place (STANDORTREGAL) =====================
// The words and buttons for STANDORT: a head over the shelf (climate, soil, only what suits), the three questions about the soil, a sign on every card, a line on the card of a
// chosen plant. Hung into gg/gg_bibliothek.js and gplan/gplan.js by planer/naht_klima.py. What was answered stays with the garden (SAVE, pav-boden-v1 → gp-<id>-boden-v1).
// A garden in Germany whose soil nobody knows yet: the soil map is asked, once each time it is open (BODEN.vorschlag). Its word is no answer: it is not kept, one's own goes before it.
//   STANDORTREGAL.kopf(neu, group) → HTML      neu(): draws the shelf again, when an answer of the net came late; a group is open: one line      .klick(button)
//   STANDORTREGAL.liste(plants) → those to show, what suits first      .zeichen(p) → HTML      .satz(p) → text      .karte(p, warnings) → HTML
import { BODEN } from './boden.js';
import { KLIMA } from './klima.js';
import { STANDORT } from './standort.js';
import { SAVE } from '../../core/save.js';
import { T } from '../grund_text.js';
export const STANDORTREGAL = (() => {
  const K = SAVE.key('pav-boden-v1', {
      owner: 'planer',
      kind: 'json',
      def: null,
      check: b => !!b && b.art in BODEN.ART,
    }),
    KK = SAVE.key('pav-klima-v1', {
      owner: 'planer',
      kind: 'json',
      def: null,
      check: k => !!k && Array.isArray(k.regen) && !!k.zone,
    });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    hier = () => globalThis.GRUNDSTUECK || null;
  // (without a room of its own nothing is read or kept: the names would be the other garden's)
  if (hier() && SAVE.raum) STANDORT.setze({ boden: SAVE.get(K), klima: hier().klima ? null : SAVE.get(KK) });
  let nurJa = false,
    antworten = null, // the questions are open: { kneten: 'haelt', … }
    fund = null, // the soil they led to
    gefragt = false,
    karteGefragt = false;

  // ---------------- signs and lines ----------------
  const WORT = { ja: T('passt'), knapp: T('knapp'), nein: T('passt nicht') };
  function zeichen(p) {
    const u = STANDORT.urteil(p);
    return u ? `<i class="gp-pa ${u.passt}">${WORT[u.passt]}</i>` : '';
  }
  const LANG = { ja: T('Passt hierher'), knapp: T('Passt hier nur knapp'), nein: T('Passt nicht hierher') };
  const satz = p => {
    const u = STANDORT.urteil(p);
    return u ? `${LANG[u.passt]}: ${u.warum}` : '';
  };
  // (what the adviser says below is not said twice)
  function karte(p, W) {
    stil();
    const u = p && STANDORT.urteil(p);
    if (!u) return '';
    const rest = u.passt === 'ja' ? [u.warum] : u.gruende.filter(g => g.passt !== 'ja' && g.text && !W.some(w => w.text.includes(g.text))).map(g => g.text); // prettier-ignore
    return `<p class="gp-pa-s ${u.passt}"><b>${LANG[u.passt]}</b>${rest.length ? ': ' + esc(rest.join(' ')) : '.'}</p>`;
  }
  const liste = L => STANDORT.reihe(L, nurJa);

  // ---------------- the head ----------------
  const knopf = (was, text, an) =>
    `<button type="button" class="gg-btn sm${an ? ' pri' : ''}" data-so="${esc(was)}"${an === undefined ? '' : ` aria-pressed="${an}"`}>${esc(text)}</button>`;
  function frage() {
    const i = BODEN.FRAGEN.findIndex(f => !antworten[f.id]),
      f = BODEN.FRAGEN[i];
    return (
      `<p><b>${T('Dein Boden, Frage {n} von {von}', { n: i + 1, von: BODEN.FRAGEN.length })}</b></p><p>${esc(f.tun)}</p><p>${esc(f.frage)}</p>` +
      `<div class="gp-so-a">${f.antworten.map(a => knopf('a:' + a.id, a.text)).join('')}</div><div>${knopf('zu', T('Später'))}</div>`
    );
  }
  function kopf(neu, gruppe) {
    stil();
    const P = hier();
    if (!P || !P.ort) return '';
    // abroad the built-in map knows nothing: the service is asked once
    if (!STANDORT.klima() && !gefragt) {
      gefragt = true;
      KLIMA.hole(P.ort)
        .then(k => {
          if (!k) return;
          STANDORT.setze({ klima: k });
          if (SAVE.raum) SAVE.set(KK, k);
          neu && neu();
        })
        .catch(() => {});
    }
    if (!STANDORT.boden() && !karteGefragt && (P.ort.land || 'DE') === 'DE') {
      karteGefragt = true;
      BODEN.vorschlag(P.ort)
        .then(b => {
          if (!b || STANDORT.boden()) return;
          const { boden, quellen } = BODEN.trageEin(P, b);
          STANDORT.setze({ boden });
          P.quellen = quellen;
          neu && neu();
          if (window.GPLAN && window.GPLAN.recheck) window.GPLAN.recheck();
        })
        .catch(() => {});
    }
    if (antworten) return `<div class="gp-so">${frage()}</div>`;
    const [klima, boden] = STANDORT.kopf(),
      Z = STANDORT.zahlen(window.GPLAN && window.GPLAN.data && window.GPLAN.data.db ? window.GPLAN.data.db.list : []);
    const zeile =
      Z.ja + Z.knapp + Z.nein
        ? `<div class="gp-so-z">${knopf('ja', T('Nur was passt'), nurJa)}<small>${T('{ja} passen, {knapp} knapp, {nein} nicht', Z)}</small></div>`
        : '';
    if (gruppe) return zeile; // (a group is open: its cards need the room)
    // (a phone: the box was as high as four cards, and below it one saw the first two kinds of plants; there it says what one can do something about, the soil – 2.1.2027)
    const wurzel = document.documentElement,
      handy = !!wurzel && 'handy' in wurzel.dataset,
      wo = `<b>${T('Was wächst hier?')}</b>`;
    let h = handy && !fund ? '' : `<p>${wo}${klima ? ' ' + esc(klima) : ''}</p>`;
    h += fund
      ? `<p><b>${esc(fund.name)}.</b> ${esc(fund.text)} ${esc(fund.tun)} ${knopf('boden', T('Noch einmal prüfen'))}</p>`
      : `<p>${handy ? wo + ' ' : ''}${boden ? esc(boden) : T('Drei kurze Fragen, dann weiß ich, was auf deinem Boden wächst.')} ${knopf('boden', boden ? T('Boden prüfen') : T('Boden bestimmen'))}</p>`;
    return `<div class="gp-so">${h}${zeile}</div>`;
  }
  function klick(t) {
    const b = t.closest('[data-so]'),
      was = b ? b.dataset.so : '';
    if (was === 'ja') nurJa = !nurJa;
    else if (was === 'boden') ((antworten = {}), (fund = null));
    else if (was === 'zu') antworten = null;
    else if (was.startsWith('a:') && antworten) {
      antworten[BODEN.FRAGEN.find(f => !antworten[f.id]).id] = was.slice(2);
      const neu = BODEN.ausAntworten(antworten);
      if (!neu) return;
      antworten = null;
      fund = neu;
      const b2 = BODEN.trageEin(hier(), neu).boden;
      STANDORT.setze({ boden: b2 });
      if (SAVE.raum) SAVE.set(K, b2);
      if (window.GPLAN && window.GPLAN.recheck) window.GPLAN.recheck();
    }
  }
  function stil() {
    if (document.getElementById('gp-standort')) return;
    const s = document.createElement('style');
    s.id = 'gp-standort';
    s.textContent = `.gp-so{display:grid;gap:8px;padding:11px 12px;border-radius:11px;background:var(--plate);font-size:12.5px;line-height:1.4}
.gp-so p{margin:0}
.gp-so-a{display:grid;gap:6px}
.gp-so-a .gg-btn{justify-content:flex-start;height:auto;min-height:30px;padding:5px 10px;text-align:left;white-space:normal}
.gp-so-z{display:flex;align-items:center;gap:9px}
.gp-so-z small{font-size:11px;color:color-mix(in srgb,var(--ink) 78%,transparent)}
.gg-bild{position:relative}
.gp-pa{position:absolute;left:5px;bottom:5px;padding:1px 7px;border-radius:99px;font:600 11.5px/1.5 var(--f-body);background:#2f6b3a;color:#fff}
.gp-pa.knapp{background:#80560a}
.gp-pa.nein{background:#8c2f2a}
.gp-pa-s{margin:8px 0;padding:2px 0 2px 9px;font-size:12.5px;line-height:1.4;border-left:3px solid #4d9a5a}
.gp-pa-s.knapp{border-left-color:#ffd24a}
.gp-pa-s.nein{border-left-color:#d9534f}`;
    document.head.append(s);
  }
  return { kopf, klick, liste, zeichen, satz, karte };
})();
