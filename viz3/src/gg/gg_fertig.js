// ===================== natur-ideen 7: ready-made gardens to feel at home in, by day and in the evening (GGFERTIG) =====================
// Falko, 23.12.2026: „ich finde noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht, also auch Beleuchtung … alles was sozusagen gemütlich
// macht“. Ten whole gardens (gbau/gb_ideen_gaerten.js): a card with a photo of the garden by day and one in the evening; a click lays it out on the plot as it
// is today – the generator draws it anew each time (always the same one, about a second), so it fits wherever the buildings stand – and puts it into a free
// draft. They stand first on the shelf „Ideen“ (gg/gg_ideen.js asks for karten(), kopf(), klick()).
//   GGFERTIG.liste           the gardens                    GGFERTIG.idee(id)   → the garden drawn for the plot of now (a promise)
//   GGFERTIG.zeige(id)       draws it, lays it into a draft and shows it → { ok, … } (a promise)
//   GGFERTIG.abend(v)        evening (half an hour after sunset, the lights on) or back to the clock as it was
//   GGFERTIG.hin(n)          to the most beautiful place, on foot, looking at it     n: 0 the garden's own, 1 the second one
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
import { GGIDEEN } from './gg_ideen.js';
import { GGDATEN } from './gg_dinge_daten.js';
export const GGFERTIG = (() => {
  GBIDEEN.dinge = GGDATEN; // (the generator's loose things: lanterns, chairs, the hammock)
  const LISTE = GBIDEEN.D.GAERTEN || [],
    DA = new Map(), // id → { site, idee, blick } the gardens drawn, each for the site it was drawn for
    R = { abend: false, gezeigt: null, vorher: null, laeuft: null, fehler: '' };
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
    pause = () => new Promise(r => setTimeout(r, 0));
  // the garden on the plot as it is now: drawn in slices, kept until the plot changes
  async function idee(id) {
    const g = finde(id);
    if (!g) return null;
    try {
      await GPLAN.loadData();
    } catch (e) {}
    const site = GGIDEEN.site0(),
      da = DA.get(id);
    if (da && da.site === site) return da.idee;
    const i = await GBIDEEN.erzeugeLangsam({ gestalt: id, seed: g.beste[0] }, pause);
    if (!i) return null;
    i.fertig = id;
    i.text = g.hier + ' ' + i.text;
    DA.set(id, { site, idee: i, blick: {} });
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
  const LAGERFEUER = new Set(['lagerfeuer', 'feuerkorb', 'schwedenfeuer', 'feuerschale']);
  function feuerAn() {
    const FE = window.GGFEUER,
      G = window.GBAU;
    if (!R.abend || !FE || !G || !G.state) return 0;
    let n = 0;
    for (const q of FE.Q.values()) {
      const it = !q.brennt && G.state.items.find(e => e.id === q.id);
      if (!it || it.typ !== 'ding' || !it.o.moebel || !LAGERFEUER.has(it.o.moebel[0].d)) continue;
      if (!q.holz) FE.einlegen(q.key);
      if (FE.anzuenden(q.key)) n++;
    }
    return n;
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
    neu();
    try {
      const i = await idee(id),
        lege = () => GGIDEEN.zeigeKarte(i),
        // v25-erleben: it comes up out of the garden there is, instead of jumping in piece by piece (render/blende.js)
        r = !i
          ? { ok: false }
          : window.BLENDE
            ? window.BLENDE.ueber(lege, {
                ms: 1400,
                min: 0.7,
                max: 2.6,
                fertig: () => window.GGHINEIN && window.GGHINEIN.senken(),
              })
            : lege();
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
      R.laeuft = null;
      neu();
    }
  }
  // the place to stand, in the garden as it lies: n 0 before the piece that carries it (by day or in the evening), 1 before the second one
  function platz(n = 0) {
    const g = finde(R.gezeigt),
      da = g && DA.get(g.id);
    if (!da) return null;
    const k = n ? 'zwei' : R.abend ? 'abend' : 'tag';
    if (da.blick[k] === undefined) {
      const o = { site: da.site, db: GPLAN.data.db, abend: !!n || R.abend },
        [a, b] = g.zeig,
        auf = zeig => GBIDBLICK.platz(da.idee, Object.assign({ zeig, sicht: zeig === a ? g.sicht : '' }, o));
      da.blick[k] = n ? auf(b) : auf(a) || auf(b);
    }
    const p = da.blick[k];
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

  // ---------------- on the shelf „Ideen“ ----------------
  const bild = g => {
    // (no photos yet: the plan – as drawn on the plot of now, before that the one of tools/garten/gaerten_karten.mjs)
    if (!g.bild) {
      const da = DA.get(g.id);
      return da
        ? GBIDEEN.skizze(da.idee, da.site, { b: 300, quer: true })
        : `<img class="gg-ideen-skizze" src="${DIR}${esc(g.id)}.svg" alt="" loading="lazy" decoding="async">`;
    }
    const b = (z, k) =>
      `<img class="gg-fertig-${k}" src="${DIR}${esc(g.id)}-${z}.jpg" alt="" loading="lazy" decoding="async">`;
    return `<span class="gg-fertig-bild${R.abend ? ' abend' : ''}">${b('tag', 't')}${b('abend', 'a')}</span>`;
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
      zeile: R.laeuft === g.id ? 'wird angelegt …' : `${zahlen(g)} · ${g.charakter}`, // (a narrow card cuts the end off)
      text: `${g.kurz}. ${g.hier} ${g.text}`,
      gruppe: 'Zum Wohlfühlen',
      such:
        'garten fertig gemütlich abend nacht licht beleuchtung laterne kerze lichterkette lagerfeuer ruhe ' +
        g.name +
        ' ' +
        g.kurz +
        ' ' +
        g.charakter,
      an: () => R.gezeigt === g.id && GGIDEEN.regal.gezeigt === g.name,
      klick: () => zeige(g.id),
    }));
  function kopf() {
    if (!LISTE.length) return '';
    const g = finde(R.gezeigt),
      da = g && GGIDEEN.regal.gezeigt === g.name,
      s = da && sitz();
    const chip = (v, t) =>
      `<button type="button" class="gg-chip sm${R.abend === v ? ' on' : ''}" data-fertig="${v ? 'abend' : 'tag'}" aria-pressed="${R.abend === v}">${t}</button>`;
    const wird = R.laeuft && finde(R.laeuft);
    return (
      '<div class="gg-fertig">' +
      `<div class="gg-row gg-fertig-zeit" role="group" aria-label="Gärten bei Tag oder am Abend">${chip(false, 'Bei Tag')}${chip(true, 'Am Abend')}</div>` +
      (wird || R.fehler
        ? `<p class="gg-fertig-hier" role="status">${wird ? `„${esc(wird.name)}“ wird angelegt …` : esc(R.fehler)}</p>`
        : da
          ? `<p class="gg-fertig-hier"><b>${esc(g.name)}</b> ${esc(g.hier)}</p>` +
            // v25-erleben: the garden shows itself – with its second place, so that button went
            '<div class="gg-row"><button type="button" class="gg-btn pri sm" data-fertig="rundgang" title="Ein ganzer Tag in einer Minute: vom Tor bis in die Nacht">Rundgang</button>' +
            '<button type="button" class="gg-btn sm" data-fertig="hin">Hineingehen</button>' +
            (s ? `<button type="button" class="gg-btn sm" data-fertig="ruhe">${esc(s.text)}</button>` : '') +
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
    else if (a === 'rundgang') return (window.GGRUNDGANG && window.GGRUNDGANG.start(), true);
    else hin(a === 'hin2' ? 1 : 0);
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
    karten,
    kopf,
    klick,
    get stand() {
      return { abend: R.abend, gezeigt: R.gezeigt, laeuft: R.laeuft, fehler: R.fehler, n: LISTE.length };
    },
  };
})();
window.GGFERTIG = GGFERTIG;
