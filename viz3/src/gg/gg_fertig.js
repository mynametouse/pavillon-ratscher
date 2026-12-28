// ===================== natur-ideen 7: ready-made gardens to feel at home in, by day and in the evening (GGFERTIG) =====================
// Falko, 23.12.2026: „ich finde noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht, also auch Beleuchtung … alles was sozusagen gemütlich
// macht“. Ten whole gardens (gbau/gb_ideen_gaerten.js): a card with a photo of the garden by day and one in the evening; a click lays it out on the plot as it
// is today – the generator draws it anew each time (always the same one, about a second), so it fits wherever the buildings stand – and puts it into a free
// draft. They stand first on the shelf „Ideen“ (gg/gg_ideen.js asks for karten(), kopf(), klick()).
//   GGFERTIG.liste           the gardens                    GGFERTIG.idee(id)   → the garden drawn for the plot of now (a promise)
//   GGFERTIG.zeige(id)       draws it, lays it into a draft and shows it → { ok, … } (a promise)
//   GGFERTIG.abend(v)        evening (half an hour after sunset, the lights on) or back to the clock as it was
//   GGFERTIG.hin(n)          to the most beautiful place, on foot, looking at it     n: 0 the garden's own, 1 the second one
//   GGFERTIG.streiche(v)     all houses of today in the garden's one colour, or as they were      GGFERTIG.ton() → { farbe, name, eur, an }
//   GGFERTIG.ruhe()          … and lies down in the hammock, sits down by the fire or at the table (a promise)      GGFERTIG.sitz() which one
// The photos: gaerten/<id>-tag.jpg and -abend.jpg beside the page (viz3/extra/natur-ideen/dist/gaerten/, taken by viz3/test/natur_gaerten.py, put there by
// tools/garten/gaerten_karten.mjs --fotos).
// Nothing runs before the shelf is opened; nothing per frame.
import { LAGE } from '../core/gartenrahmen.js';
import { KERN } from '../core/kern.js';
import { BASE } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { PLAY } from '../game/play.js';
import { P } from '../game/walkable.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBIDEEN } from '../gbau/gb_ideen.js';
import { GBIDBLICK } from '../gbau/gb_ideen_blick.js';
import { GBENTWURF } from '../gbau/gb_entwurf.js'; // v26-fluss
import { GGIDEEN } from './gg_ideen.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { BUILD } from '../core/geo.js'; // v25-stimmig: one coat for the houses of today
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBUMBAU } from '../gbau/gb_umbau.js';
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
export const GGFERTIG = (() => {
  GBIDEEN.dinge = GGDATEN; // (the generator's loose things: lanterns, chairs, the hammock)
  const LISTE = GBIDEEN.D.GAERTEN || [],
    DA = new Map(), // id → { site, idee } the gardens drawn, each for the site it was drawn for (idee.blicke: the places to stand)
    R = { abend: false, gezeigt: null, vorher: null, laeuft: null, fehler: '', feuer: new Set() };
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const DIR = BASE + 'gaerten/'; // (beside the page, for the artifact on the website)
  const neu = () => {
    if (window.GG && window.GG.neu) window.GG.neu();
  };
  const finde = id => LISTE.find(g => g.id === id) || null,
    pause = () => new Promise(r => setTimeout(r, 0)),
    // (nobody waits: where the page draws it itself, only while nothing else is to do)
    leerlauf = () =>
      new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 500 }) : setTimeout(r, 40)));
  const auftrag = g => ({
    gestalt: g.id,
    seed: g.beste[0],
    zeig: [
      { zeig: g.zeig[0], sicht: g.sicht || '' },
      { zeig: g.zeig[1], sicht: '' },
    ],
  });
  // v26-fluss: the pointer rests on a card for a moment: the worker gets ready and draws this garden ahead – the click finds it done, or half done
  let ueber = '',
    gleich = 0;
  if (typeof document !== 'undefined')
    document.addEventListener(
      'pointerover',
      e => {
        const k = e.target && e.target.closest && e.target.closest('.gg-card, .gg-art'),
          b = k && k.querySelector('[data-garten]'),
          id = b ? b.dataset.garten : '';
        if (id === ueber) return;
        ueber = id;
        clearTimeout(gleich);
        const g = finde(id);
        if (!g || DA.has(id)) return;
        gleich = setTimeout(() => GBENTWURF.ahne(auftrag(g)), 120);
      },
      { passive: true }
    );
  // the garden on the plot as it is now: drawn in slices, kept until the plot changes
  // nebenbei: only for the picture on its card; sagt(0 … 1): how far it is. Asked for twice – its card is being drawn already, and somebody clicks on it – it is drawn once, and
  // the click makes it go first
  const KOMMT = new Map(); // id → { site, hoert: [sagt …], p: the garden to come }
  async function idee(id, { nebenbei = false, sagt } = {}) {
    const g = finde(id);
    if (!g) return null;
    try {
      await GPLAN.loadData();
    } catch (e) {}
    const site = GGIDEEN.site0(),
      da = DA.get(id);
    if (da && da.site === site) return da.idee;
    let k = KOMMT.get(id);
    if (!k || k.site !== site) {
      k = { site, hoert: [] };
      const weg = () => KOMMT.get(id) === k && KOMMT.delete(id);
      k.p = zeichne(g, site, nebenbei, p => k.hoert.forEach(f => f(p))).finally(weg);
      KOMMT.set(id, k);
    } else if (!nebenbei) GBENTWURF.eilig(auftrag(g));
    if (sagt) k.hoert.push(sagt);
    return k.p;
  }
  async function zeichne(g, site, nebenbei, sagt) {
    // (v26-fluss: beside the page, with its places to stand – gbau/gb_entwurf.js)
    const i = await GBIDEEN.erzeugeLangsam({ ...auftrag(g), nebenbei, sagt }, nebenbei ? leerlauf : pause);
    if (!i) return null;
    i.fertig = g.id;
    i.text = [g.idee, g.hier, i.text].filter(Boolean).join(' '); // (v25-stimmig: first what it is about, then why here, then what is there)
    // (v25-stimmig: the two places to stand – one picture by day and in the evening; what lies about in them gives way, gg/gg_ideen.js)
    if (!i.blicke)
      i.blicke = auftrag(g).zeig.map(z => GBIDBLICK.platz(i, Object.assign({ site, db: GPLAN.data.db }, z)));
    DA.set(g.id, { site, idee: i });
    return i;
  }

  // ---------------- day and evening ----------------
  const jetzt = () => ((CLOCK.t % 1440) + 1440) % 1440;
  function stelle(minuten) {
    CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + Math.round(minuten);
    try {
      if (CLOCK.ui) CLOCK.ui();
      DN.update(true);
    } catch (e) {}
    markDirty(true);
    KERN.emit('ggfertig:zeit', { abend: R.abend });
  }
  // half an hour after sunset: the sky still glows, the lamps are on
  function abendZeit() {
    try {
      const d = new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5),
        L = GPSONNE.lauf({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() });
      if (L.set) return Math.min(23.4, L.set + 0.45) * 60;
    } catch (e) {}
    return 21.5 * 60;
  }
  // the camp fire of a garden burns in the evening (gg/gg_feuer.js knows a fire once its thing is there: asked again a little later)
  const LAGERFEUER = new Set(['lagerfeuer', 'feuerkorb', 'schwedenfeuer', 'feuerschale', 'kesselfeuer']); // (v25-stimmig: the kettle)
  function feuerAn() {
    const FE = window.GGFEUER,
      G = window.GBAU;
    if (!R.abend || !FE || !G || !G.state) return 0;
    let n = 0;
    for (const q of FE.Q.values()) {
      const it = !q.brennt && G.state.items.find(e => e.id === q.id);
      if (!it || it.typ !== 'ding' || !it.o.moebel || !LAGERFEUER.has(it.o.moebel[0].d)) continue;
      if (!q.holz) FE.einlegen(q.key);
      if (!FE.anzuenden(q.key)) continue;
      R.feuer.add(q.key);
      n++;
    }
    return n;
  }
  // … and goes out with the evening: by day, and in the next garden, nothing burns that nobody lit (its last ember is due with the next beat)
  function feuerAus() {
    const FE = window.GGFEUER;
    if (FE) for (const k of R.feuer) if (FE.Q.get(k)?.brennt) FE.Q.get(k).rest = 0;
    R.feuer.clear();
  }
  const feuerBald = () => {
    feuerAn();
    for (const ms of [600, 1800, 4000]) setTimeout(feuerAn, ms);
  };
  function abend(v) {
    v = !!v;
    if (v === R.abend) return R.abend;
    R.abend = v;
    if (v) {
      R.vorher = jetzt();
      stelle(abendZeit());
      feuerBald();
    } else {
      feuerAus();
      const t = R.vorher;
      stelle(Number.isFinite(t) && t > 7 * 60 && t < 19 * 60 ? t : 15.5 * 60);
      R.vorher = null;
    }
    return R.abend;
  }

  // ---------------- showing one ----------------
  async function zeige(id) {
    if (R.laeuft) return { ok: false, warum: 'Es wird gerade schon ein Garten angelegt.' };
    R.laeuft = id;
    R.fehler = '';
    // v26-haerte: stopped with „Rückgängig“ while it is still being drawn, the next card can be clicked at once
    const ich = (R.nr = (R.nr || 0) + 1),
      F = GGIDEEN.unterwegs(DA.has(id) && DA.get(id).site === GGIDEEN.site0() ? 0 : 1),
      frei = () => (F.ende(false), R.nr === ich && ((R.laeuft = null), neu())),
      K = GGIDEEN.kommt((finde(id) || {}).name || 'Garten', frei);
    neu();
    try {
      const i = await idee(id, { sagt: p => F.ist('zeichnen', p) });
      for (const k of i && !R.gezeigt ? Object.keys(BUILD) : []) {
        await pause(); // (v26-fluss: what a coat of paint costs reads every house of today once – one a picture, not all of them with the shelf's head)
        try {
          GBUMBAU.fakten(k);
        } catch (e) {}
      }
      // v25-fluss: made ahead in small bites, then put up a few things a picture – in one go it held the page up for two seconds
      // v25-erleben: … behind the picture of the garden there is, which dissolves when all of it stands: it comes up out of it instead of jumping in piece by piece
      const r =
        i && !K.halt
          ? await GGIDEEN.zeigeLangsam(i, GGIDEEN.zeigeKarte, {
              ms: 1400,
              min: 0.7,
              max: 2.6,
              fertig: () => window.GGHINEIN && window.GGHINEIN.senken(),
              halt: frei, // v26-haerte
              weg: F,
            })
          : { ok: false };
      if (r && r.ok) {
        R.gezeigt = id;
        if (R.abend) feuerBald();
      }
      return r || { ok: false };
    } catch (e) {
      console.error('GGFERTIG', e);
      R.fehler = 'Der Garten ist nicht gelungen – bitte noch einmal antippen.';
      return { ok: false, warum: R.fehler };
    } finally {
      K.ende();
      frei();
    }
  }
  // the place to stand, in the garden as it lies: n 0 before the piece that carries it, 1 before the second one
  function platz(n = 0) {
    const g = finde(R.gezeigt),
      da = g && DA.get(g.id);
    if (!da) return null;
    const [a, b] = da.idee.blicke,
      p = n ? b : a || b;
    if (!p) return null;
    const [x, y] = LAGE.nach(p.x, p.y);
    return { x, y, yaw: LAGE.az(p.yaw) };
  }
  function hin(n = 0) {
    const p = platz(n),
      GG = window.GG;
    if (!p) return false;
    if (PLAY.seat) PLAY.stand(true); // (who sits somewhere gets up first)
    if (GG && GG.ansicht) GG.ansicht('fuss', p);
    feuerBald();
    return true;
  }

  // ---------------- resting there: in the hammock, by the fire, at the table ----------------
  // the seat of the garden's own piece (else of the second one), one to lie on before one to sit on → { id: the planned thing, text } or null
  const RUHE = {
      haengematte: 'In die Hängematte legen',
      haengesessel: 'In den Hängesessel setzen',
      sonnenliege: 'Auf die Liege legen',
      liegestuhl: 'In den Liegestuhl legen',
      tafel: 'An die Tafel setzen',
    },
    ruheText = (d, st) =>
      RUHE[d] ||
      (st === 'feuerrund' ? 'Ans Feuer setzen' : /bank/.test(d) ? 'Auf die Bank setzen' : 'An den Tisch setzen');
  function sitz() {
    const g = finde(R.gezeigt),
      da = g && DA.get(g.id),
      ST = window.GBAU && window.GBAU.state;
    if (!da || !ST) return null;
    const kann = d => {
      const N = (GGDATEN.byId.get(d) || {}).nutzen || [];
      return N.some(n => n.art === 'liegen') ? 2 : N.some(n => n.art === 'sitzen') ? 1 : 0;
    };
    let best = null;
    for (const [i, st] of g.zeig.entries())
      for (const it of da.idee.items) {
        const bank = it.typ === 'gartenbank'; // (a bench of the catalogue has its seats built in: gbau/gb_innen.js)
        if (it.st !== st || !(bank || (it.typ === 'ding' && it.o.moebel))) continue;
        const d = bank ? 'bank' : it.o.moebel[0].d,
          k = bank ? 1 : kann(d),
          w = k - 3 * i;
        if (!k || (best && best.w >= w)) continue;
        const [x, y] = LAGE.nach(it.x, it.y),
          e = ST.items.find(q => q.typ === it.typ && Math.hypot(q.x - x, q.y - y) < 0.12); // (moved since: not that one)
        if (e) best = { w, id: e.id, text: ruheText(d, st) };
      }
    return best;
  }
  // go there and sit or lie down: the thing's own action (gg/gg_nutzen.js has it once the thing is loaded)
  async function ruhe() {
    const s = sitz();
    if (!s || !hin(0)) return false;
    const vor = 'gginnen:' + s.id + ':',
      akt = () =>
        KERN.acts().find(a => typeof a.id === 'string' && a.id.startsWith(vor) && /^\d+$/.test(a.id.slice(vor.length)));
    for (let i = 0; i < 60 && !akt(); i++) await new Promise(r => setTimeout(r, 150));
    const a = akt();
    if (!a) return false;
    a.run();
    return true;
  }

  // ---------------- one colour for the houses of today ----------------
  // (v25-stimmig) Six houses in five colours are the loudest thing in every picture of this garden. A garden that lies there offers one coat of paint for all of
  // them, in the colour that goes with its idea (gb_ideen_gaerten.js haus.farbe) – a change of the draft like any other (gb_umbau.js): priced, in the list of
  // jobs, one step of „Rückgängig“.
  function ton() {
    const g = finde(R.gezeigt),
      farbe = g && g.haus && g.haus.farbe,
      G = window.GBAU;
    if (!farbe || !G || !G.state) return null;
    try {
      const S = GBUMBAUREIN.stil(
          { farbe },
          (k, a) => a === 'farbe',
          k => (!BUILD[k] || GBBEST.fehlt(k) ? null : GBUMBAU.fakten(k))
        ),
        U = (G.state.best || {}).umbau || {},
        K = Object.keys(S.umbau || {});
      if (K.length < 2) return null;
      return {
        farbe,
        name: S.worte[0] ? S.worte[0].replace(/^.* in /, '') : farbe,
        umbau: S.umbau,
        eur: S.eur,
        an: K.every(k => (U[k] || {}).farbe === farbe),
      };
    } catch (e) {
      console.warn('GGFERTIG: Ton', e);
      return null;
    }
  }
  function streiche(v) {
    const T = ton();
    if (!T || T.an === !!v) return false;
    const U = Object.assign({}, (window.GBAU.state.best || {}).umbau || {});
    for (const [k, c] of Object.entries(T.umbau)) {
      const q = Object.assign({}, U[k]);
      if (v) q.farbe = c.farbe;
      else delete q.farbe;
      if (q.farbe || q.dach) U[k] = q;
      else delete U[k];
    }
    return window.GBAU.bestand('umbau', Object.keys(U).length ? U : null);
  }

  // ---------------- on the shelf „Ideen“ ----------------
  const bild = g => {
    // (no photos yet: the plan – as drawn on the plot of now, before that the one of tools/garten/gaerten_karten.mjs)
    if (!g.bild) {
      const da = DA.get(g.id);
      return da
        ? da.karte || (da.karte = da.idee.karte || GBIDEEN.skizze(da.idee, da.site, { b: 300, quer: true }))
        : `<img class="gg-ideen-skizze" src="${DIR}${esc(g.id)}.svg" alt="" loading="lazy" decoding="async">`;
    }
    const b = (z, k) =>
      `<img class="gg-fertig-${k}" src="${DIR}${esc(g.id)}-${z}.jpg" alt="" loading="lazy" decoding="async">`;
    return `<span class="gg-fertig-bild${R.abend ? ' abend' : ''}" data-garten="${esc(g.id)}">${b('tag', 't')}${b('abend', 'a')}</span>`;
  };
  const eur = v => (Math.round(v / 100) * 100).toLocaleString('de-DE') + ' €';
  // what it costs and how many lights: as drawn, before that as on the plot of today (g.etwa)
  const zahlen = g => {
    const da = DA.get(g.id),
      [preis, licht] = da ? [da.idee.kosten.alles, GBIDBLICK.lichter(da.idee)] : g.etwa;
    return `${eur(preis)} · ${licht} Lichter`;
  };
  const karten = () =>
    LISTE.map(g => ({
      id: 'fertig-' + g.id,
      name: g.name,
      bild: bild(g),
      zeile: R.laeuft === g.id ? GGIDEEN.weg.satz : zahlen(g),
      wird: R.laeuft === g.id ? GGIDEEN.weg.anteil : undefined,
      text: `${g.idee || g.kurz + '.'} ${g.hier} ${g.text}`,
      gruppe: 'Zum Wohlfühlen',
      such:
        'garten fertig gemütlich abend nacht licht beleuchtung laterne kerze lichterkette lagerfeuer ruhe ' +
        g.name +
        ' ' +
        g.kurz +
        ' ' +
        g.charakter +
        ' ' +
        (g.such || ''),
      an: () => R.gezeigt === g.id && GGIDEEN.regal.gezeigt === g.name,
      klick: () => zeige(g.id),
    }));
  function kopf() {
    if (!LISTE.length) return '';
    const g = finde(R.gezeigt),
      da = g && GGIDEEN.regal.gezeigt === g.name,
      s = da && sitz(),
      T = da && ton(); // (v25-stimmig)
    const chip = (v, t) =>
      `<button type="button" class="gg-chip sm${R.abend === v ? ' on' : ''}" data-fertig="${v ? 'abend' : 'tag'}" aria-pressed="${R.abend === v}">${t}</button>`;
    const wird = R.laeuft && finde(R.laeuft);
    return (
      '<div class="gg-fertig">' +
      `<div class="gg-row gg-fertig-zeit" role="group" aria-label="Gärten bei Tag oder am Abend">${chip(false, 'Bei Tag')}${chip(true, 'Am Abend')}</div>` +
      (wird || R.fehler
        ? `<p class="gg-fertig-hier" role="status">${wird ? `„${esc(wird.name)}“ wird angelegt …` : esc(R.fehler)}</p>`
        : da
          ? // (v25-stimmig: its idea in one sentence; why it suits this plot says the card's own text)
            `<p class="gg-fertig-hier" title="${esc(g.hier)}"><b>${esc(g.name)}</b> ${esc(g.idee || g.hier)}</p>` +
            // v25-erleben: the garden shows itself; then one's own way into it (v26-stimmig: the walk leads to its second place too – one button less)
            '<div class="gg-row"><button type="button" class="gg-btn pri sm" data-fertig="rundgang" title="Ein ganzer Tag in einer Minute: vom Tor bis in die Nacht">Rundgang</button>' +
            '<button type="button" class="gg-btn sm" data-fertig="hin">Hineingehen</button>' +
            (s ? `<button type="button" class="gg-btn sm" data-fertig="ruhe">${esc(s.text)}</button>` : '') +
            (T
              ? `<button type="button" class="gg-chip sm${T.an ? ' on' : ''}" data-fertig="ton" aria-pressed="${T.an}" title="Bungalow, Holzhaus, Waschhaus, Werkstatt, Garage und Carport tragen heute fünf Farben. Ein gemeinsamer Anstrich bringt am meisten Ruhe in den Garten: rund ${eur(T.eur)} Farbe.">Alle Häuser in ${esc(T.name)}</button>`
              : '') +
            '</div>'
          : '') +
      '</div>'
    );
  }
  function klick(t) {
    const b = t.closest('[data-fertig]');
    if (!b) return false;
    const a = b.dataset.fertig;
    if (a === 'tag' || a === 'abend') {
      // v25-erleben: the evening dissolves in
      if (window.BLENDE && (a === 'abend') !== R.abend && P.mode !== 'top') window.BLENDE.ueber(null, { ms: 1100 });
      abend(a === 'abend');
    } else if (a === 'ruhe') ruhe();
    else if (a === 'ton') streiche(!(ton() || {}).an);
    else if (a === 'rundgang') return (window.GGRUNDGANG && window.GGRUNDGANG.start(), true);
    else hin(0);
    neu();
    return true;
  }
  return {
    liste: LISTE,
    idee,
    zeige,
    abend,
    feuerAn,
    hin,
    platz,
    sitz,
    ruhe,
    ton,
    streiche,
    karten,
    kopf,
    klick,
    get stand() {
      return { abend: R.abend, gezeigt: R.gezeigt, laeuft: R.laeuft, fehler: R.fehler, n: LISTE.length };
    },
  };
})();
window.GGFERTIG = GGFERTIG;
