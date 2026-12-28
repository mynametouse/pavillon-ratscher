// ===================== planer: whole gardens for this plot, on the shelf „Gärten“ and in a window of their own (ENTEIN) =====================
// The design engine (viz3/src/entwurf/) draws them beside the page, in the worker that draws the ready-made ones (gbau/gb_entwurf.js; without one: here, in pieces). They are the
// first cards of the shelf, each with its plan as the picture; a click lays one into a draft as any other card does. The window „Vorschläge für dein Grundstück“ asks what the
// garden is to be, takes signs on the plan, says why everything lies where it lies; what was said there lies with the garden and goes into the cards.
//   ENTEIN.oeffne(zeig)     the window over the 3D garden; zeig: with this garden open (the id of its idea, or its design) → { zu(), S }
//   ENTEIN.karten() .kopf() .klick(target)      the shelf (gg/gg_ideen.js, by planer/naht_entwurf.py)       ENTEIN.vor()  true: all cards are drawn; else that begins
//   ENTEIN.zeige(id)        its garden is laid, as a click on the card does (one that is not drawn yet: as soon as it is) → promise
//   ENTEIN.stand            { plaetze: the ids of all places, karten: … of those that are drawn, preise: € or 0, fertig, laeuft, wird, gezeigt, ms, fehler } (tests)
// Every garden has its place on the shelf from the first moment, in the order of what suits the plot: nothing moves under the hand that points at one.
import { ENTFENSTER } from '../entwurf/entwurf_fenster.js';
import { SAVE } from '../core/save.js';
import { FORTSCHRITT } from '../core/haeppchen.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBENTWURF } from '../gbau/gb_entwurf.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGIDEEN } from '../gg/gg_ideen.js';
import { GPLAN } from '../gplan/gplan.js';
import { ENTWMOTOR } from './entwuerfe/entw_motor.js';
import { STANDORT } from './klima/standort.js';
export const ENTEIN = (() => {
  // what was answered and shown on the plan: lies with the garden (grund/ablage/raum.js)
  const WUNSCH = SAVE.key('pav-entwurf-wunsch-v1', {
      owner: 'planer',
      kind: 'json',
      def: null,
      check: w => !!w && w.v === 1 && !!w.antworten && !!w.info,
    }),
    // what the engine can ask and this page cannot do yet: today's ways stay in the picture, so nobody is asked whether they may go
    OHNE = ['bestand'],
    esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    zahl = v => v.toLocaleString('de-DE', { maximumFractionDigits: 1 }),
    eur = v => (Math.round(v / 100) * 100).toLocaleString('de-DE') + '\u00a0€',
    neu = () => window.GG && GG.neu && GG.neu();
  const S = {
    site: null, // the plot the cards are drawn for …
    key: '', // … with these wishes, this climate and this soil
    karten: new Map(), // id → card (grund/entwuerfe/entw_motor.js), with url: its plan as a picture
    vorab: null, // { site, key, ideen: [{ id, name }] the places on the shelf, url: the plot of today, the picture until the plan is there }
    reihe: null, // the ids of those that stay (the others have no room here, or are weak beside them); null: not all drawn yet
    soll: null, // a click on one that is not drawn yet …
    weg: null, // … and how far it is (GGIDEEN.unterwegs)
    F: null, // how far all of them are (core/haeppchen.js FORTSCHRITT) …
    offen: 0, // … so many are not drawn yet; 0: the weaker ones are drawn again
    laeuft: false,
    nr: 0,
    ms: 0,
    wird: null, // the one that is being laid
    gezeigt: null, // the one that lies in the draft …
    D: null, // … and its design, when it comes out of the window (with a corner more, say: the card's is another one)
    fehler: '',
  };
  const wunsch = () => {
    const w = SAVE.get(WUNSCH);
    if (!w) return { antworten: {}, info: {} };
    const antworten = { ...w.antworten };
    for (const id of OHNE) delete antworten[id];
    return { antworten, info: w.info };
  };
  const gesagt = w => [...Object.values(w.antworten), ...Object.values(w.info)].some(v => (Array.isArray(v) ? v.length : v)); // prettier-ignore

  // ---------------- the cards ----------------
  // (as a picture, not as a drawing in the page: a plan has some thousand leaves)
  function nimm(k) {
    const alt = S.karten.get(k.id);
    if (alt) URL.revokeObjectURL(alt.url);
    S.karten.set(k.id, { ...k, nr: S.nr, url: adresse(k.bild) });
  }
  const adresse = svg => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  function plaetze() {
    const site = GGIDEEN.site0(),
      w = wunsch(),
      key = JSON.stringify(w);
    if (S.vorab && S.vorab.site === site && S.vorab.key === key) return S.vorab;
    if (S.vorab) URL.revokeObjectURL(S.vorab.url);
    const { ideen, bild } = ENTWMOTOR.vorab(site, w);
    return (S.vorab = { site, key, ideen, url: adresse(bild) });
  }
  // those that do not stay leave the shelf when nobody points at it
  function raeume(nr) {
    if (nr !== S.nr || !S.reihe) return;
    if (document.querySelector('#ggbib .gg-liste:hover')) return void setTimeout(raeume, 500, nr);
    const bleibt = [...S.reihe, S.gezeigt, S.wird];
    leere(bleibt);
    S.vorab.ideen = S.vorab.ideen.filter(q => bleibt.includes(q.id));
    neu();
  }
  function leere(bleibt = []) {
    for (const [id, k] of [...S.karten])
      if (!bleibt.includes(id)) {
        URL.revokeObjectURL(k.url);
        S.karten.delete(id);
      }
  }
  // are they drawn for the plot and the wishes of now? if not it begins
  function vor() {
    if (!GPLAN.ready || (window.PHASE | 0) > 0) return false;
    const site = GGIDEEN.site0(),
      w = wunsch(),
      ort = { klima: STANDORT.klima(), boden: STANDORT.boden() },
      key = JSON.stringify([w, ort]);
    if (S.site === site && S.key === key) return !S.laeuft;
    if (S.site !== site) leere();
    if (S.F) S.F.ende(false);
    const n = plaetze().ideen.length;
    Object.assign(S, { site, key, reihe: null, laeuft: true, fehler: '', offen: n });
    S.F = FORTSCHRITT.neu('entwuerfe', { zeichnen: n * (0.4 + GBFORM.inhalt(site.boundary) / 7000) }, () => {
      const p = document.querySelector('.gg-entein[data-laeuft] .gg-fertig-hier');
      if (p && p.textContent !== stand()) p.textContent = stand();
    });
    zeichne(site, { ...w, ...ort }, ++S.nr);
    return false;
  }
  // all of them once, one after the other; then the weaker ones again, and their cards change once more
  function stand() {
    const von = plaetze().ideen.length;
    return S.offen
      ? `Gärten für dein Grundstück entstehen gerade: ${von - S.offen} von ${von}, ${S.F.p.satz}.`
      : 'Die Gärten für dein Grundstück sind da. Die schwächeren werden noch verbessert.';
  }
  async function zeichne(site, q, nr) {
    const t = performance.now(),
      fertig = () => {
        Object.assign(S, { laeuft: false, ms: S.ms || Math.round(performance.now() - t) });
        S.F.ende(false);
      },
      kommt = z => {
        if (nr !== S.nr) return;
        (z.karten || []).forEach(nimm);
        if (z.karten) {
          const L = plaetze().ideen,
            n = L.length - (S.offen = z.rest);
          S.F.ist('zeichnen', n / L.length);
          if (!S.offen) S.F.ende(true);
          if (S.soll) S.weg.ist('zeichnen', n / (1 + L.findIndex(q => q.id === S.soll)));
        }
        // (one that came out of the window in the meantime is another garden: it has its price from the draft)
        for (const [id, eur] of Object.entries(z.preise || {}))
          if (S.karten.has(id) && !S.karten.get(id).preis) S.karten.get(id).preis = eur;
        if (z.reihe) {
          S.reihe = z.reihe;
          fertig();
          if (S.soll && !S.karten.has(S.soll)) (S.weg.ende(false), (S.soll = null), (S.fehler = 'Für diesen Garten ist hier kein Platz.')); // prettier-ignore
          raeume(nr);
        }
        neu();
        if (S.soll && gilt(S.karten.get(S.soll))) zeige(S.soll);
      };
    S.ms = 0;
    try {
      let r = await GBENTWURF.vorschlaege(site, q, kommt);
      if (r === null && nr === S.nr)
        r = await ENTWMOTOR.lauf(site, { ...q, db: GPLAN.data.db }, kommt, async () => {
          await new Promise(f => setTimeout(f, 0));
          return nr === S.nr;
        });
    } catch (e) {
      console.warn('ENTEIN', e);
      S.fehler = String((e && e.message) || e);
    }
    if (nr !== S.nr) return;
    fertig();
    neu();
  }
  let bald = 0;
  // (what a garden costs and what it asks for, or how many lights it has: a line each, and room for both from the start, or the cards below would move once the
  // price is there. The plan is all there is to see of a drawn one, so it is larger than the pictures beside it)
  function stil() {
    if (document.getElementById('entein-stil')) return;
    const s = document.createElement('style');
    s.id = 'entein-stil';
    s.textContent =
      '.gg-card .gg-bild:has(>img.gg-ideen-skizze[data-entein-b]){aspect-ratio:4/3;max-height:none}' +
      '.gg-card .gg-bild:has(>.gg-ideen-skizze,>.gg-fertig-bild)~small{white-space:pre-line;min-height:calc(2lh + 8px)}';
    document.head.append(s);
  }
  // (drawn for the wishes of now)
  const gilt = k => !!k && k.nr === S.nr;
  function karten() {
    stil();
    // (the shelf is open from the start: the garden first, then its plans. Where the plants are not there yet, it is tried again when they bring a new shelf)
    if (!bald) bald = setTimeout(() => vor() || S.laeuft || (bald = 0), 1500);
    const V = plaetze();
    return V.ideen.map(({ id, name }) => {
      const k = S.karten.get(id),
        wird = S.wird === id || S.soll === id;
      return {
        id: 'entwurf-' + id,
        name: k ? k.name : name,
        bild: `<img class="gg-ideen-skizze" data-entein-b src="${(k || V).url}" alt="" decoding="async">`,
        zeile: wird
          ? GGIDEEN.weg.satz
          : !gilt(k)
            ? S.reihe
              ? 'hier ist kein Platz dafür'
              : 'wird gezeichnet …'
            : `${k.preis ? eur(k.preis) : 'Preis kommt gleich'}\n${zahl(k.stunden < 10 ? k.stunden : Math.round(k.stunden))}\u00a0h Pflege je Woche`,
        text: k ? [k.wunsch, k.warum, k.satz].filter(Boolean).join(' ') : '',
        wird: wird ? GGIDEEN.weg.anteil : undefined,
        gruppe: 'Für dein Grundstück gezeichnet',
        such: 'garten entwurf vorschlag grundstück ganz passend idee plan',
        an: () => !!k && liegt() === k,
        klick: () => zeige(id),
      };
    });
  }
  // laid into a draft behind the picture of the garden there is, which dissolves when all of it stands (as gg/gg_fertig.js does)
  async function lege(k, D = null) {
    const weg = S.weg;
    S.weg = null;
    if (S.wird) return (weg && weg.ende(false), { ok: false });
    S.wird = k.id;
    S.fehler = '';
    const frei = () => S.wird === k.id && ((S.wird = null), neu()); // (also when „Rückgängig“ stops it)
    neu();
    try {
      const r = await GGIDEEN.zeigeLangsam(k.idee, GGIDEEN.zeigeKarte, {
        ms: 1400,
        min: 0.7,
        max: 2.6,
        fertig: () => window.GGHINEIN && window.GGHINEIN.senken(),
        halt: frei,
        weg,
      });
      if (r && r.ok) {
        Object.assign(S, { gezeigt: k.id, D });
        // (it is built now: what the draft says at the top, the card says too)
        const q = S.karten.get(k.id);
        if (q) q.preis = GBAU.state.items.reduce((s, it) => s + GBLISTE.summe(GBAU.built(it)).alles, 0);
      }
      return r || { ok: false };
    } catch (e) {
      console.error('ENTEIN', e);
      S.fehler = 'Der Garten ist nicht gelungen – bitte noch einmal antippen.';
      return { ok: false };
    } finally {
      frei();
    }
  }
  async function zeige(id) {
    const k = S.karten.get(id);
    if (k && (gilt(k) || !S.laeuft)) return ((S.soll = null), lege(k));
    if (S.reihe || S.soll === id) return { ok: false };
    if (S.weg) S.weg.ende(false);
    S.soll = id;
    // (they are drawn in the order of the shelf: so many are before it)
    const L = plaetze().ideen;
    S.weg = GGIDEEN.unterwegs(Math.max(1, 1 + L.findIndex(q => q.id === id) - (L.length - S.offen)));
    neu();
    return { ok: false, spaeter: true };
  }

  // ---------------- the head of the shelf ----------------
  const liegt = () => {
    const k = S.gezeigt && S.karten.get(S.gezeigt);
    return k && GGIDEEN.regal.gezeigt === k.name ? k : null;
  };
  function kopf() {
    const k = liegt(),
      alle = gesagt(wunsch()) ? 'Wünsche ändern' : 'Wünsche angeben',
      knopf = (was, name, haupt) => `<button type="button" class="gg-btn${haupt ? ' pri' : ''} sm" data-entein="${was}">${name}</button>`, // prettier-ignore
      [satz, knoepfe] = S.fehler
        ? [esc(S.fehler), knopf('alle', alle)]
        : k
          ? [`<b>${esc(k.name)}</b> ${esc(k.satz)}`, knopf('eins', 'Warum so?', true) + knopf('alle', alle)]
          : [S.laeuft ? esc(stand()) : 'Mit deinen Wünschen passt es noch besser.', knopf('alle', alle, true)];
    return `<div class="gg-fertig gg-entein"${S.laeuft && !k && !S.fehler ? ' data-laeuft' : ''}><p class="gg-fertig-hier" role="status">${satz}</p><div class="gg-row">${knoepfe}</div></div>`;
  }
  function klick(t) {
    const b = t.closest('[data-entein]');
    if (!b) return false;
    oeffne(b.dataset.entein === 'eins' ? S.D || S.gezeigt : undefined);
    return true;
  }

  // ---------------- the window ----------------
  function oeffne(zeig) {
    const site = GGIDEEN.site0(),
      bild = document.getElementById('p-3d'),
      F = ENTFENSTER.oeffne({
        site,
        zeig,
        ...wunsch(),
        ...ENTWMOTOR.haken(site, GPLAN.data && GPLAN.data.db),
        ohne: OHNE,
        merke: w => SAVE.set(WUNSCH, { v: 1, ...w }),
        // (the window covers everything: the 3D picture rests behind it, the gardens are there five to ten times sooner)
        offen: an => bild && (bild.hidden = an),
        zu: neu,
        legen(D) {
          const k = ENTWMOTOR.karte(D, site);
          F.zu();
          nimm(k);
          if (S.reihe && !S.reihe.includes(k.id)) S.reihe.push(k.id);
          if (!plaetze().ideen.some(q => q.id === k.id)) S.vorab.ideen.push({ id: k.id, name: k.name });
          lege(k, D);
        },
      });
    return F;
  }
  return {
    oeffne,
    karten,
    kopf,
    klick,
    vor,
    zeige,
    get stand() {
      const { laeuft, wird, gezeigt, ms, fehler } = S,
        plaetze = S.vorab ? S.vorab.ideen.map(q => q.id) : [],
        karten = plaetze.filter(id => S.karten.has(id));
      return {
        plaetze,
        karten,
        preise: karten.map(id => S.karten.get(id).preis || 0),
        fertig: !!S.reihe,
        laeuft,
        wird,
        gezeigt,
        ms,
        fehler,
      };
    },
  };
})();
window.ENTEIN = ENTEIN;
