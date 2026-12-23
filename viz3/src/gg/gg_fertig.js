// ===================== natur-ideen 7: ready-made gardens to feel at home in, by day and in the evening (GGFERTIG) =====================
// Falko, 23.12.2026: „ich finde noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht, also auch Beleuchtung … alles was sozusagen gemütlich
// macht“. Ten whole gardens on this plot, drawn beforehand (tools/garten/fertige.mjs → gaerten/gaerten.json): a card with a photo of the garden by day and one in
// the evening; a click lays it into a new draft. They stand first on the shelf „Ideen“ (gg/gg_ideen.js asks for karten(), kopf(), klick()).
//   GGFERTIG.lade()          the data, fetched when the shelf is first opened → the list
//   GGFERTIG.idee(id)        such a garden as GGIDEEN.zeige() takes it – only with things the library has today (another branch's things: as soon as they are there)
//   GGFERTIG.zeige(id)       lays it into a draft and shows it
//   GGFERTIG.abend(v)        evening (half an hour after sunset, the lights on) or back to the clock as it was
//   GGFERTIG.hin(n)          to the most beautiful place, on foot, looking at it     n: 0 the garden's own, 1 the second one
// Nothing runs before the shelf is opened; nothing per frame.
import { LAGE } from '../core/gartenrahmen.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBIDEEN } from '../gbau/gb_ideen.js';
import { GGIDEEN } from './gg_ideen.js';
import { GGDATEN } from './gg_dinge_daten.js';
export const GGFERTIG = (() => {
  GBIDEEN.dinge = GGDATEN; // (the generator's loose things: lanterns, chairs, the hammock)
  const D = { liste: null, laeuft: null, fehler: '' },
    R = { abend: false, gezeigt: null, vorher: null };
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const BASE = 'gaerten/';
  const neu = () => {
    if (window.GG && window.GG.neu) window.GG.neu();
  };
  function lade() {
    if (D.liste) return Promise.resolve(D.liste);
    if (D.laeuft) return D.laeuft;
    D.laeuft = fetch(BASE + 'gaerten.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(j => {
        D.liste = Array.isArray(j.gaerten) ? j.gaerten : [];
        return D.liste;
      })
      .catch(e => {
        D.fehler = String((e && e.message) || e);
        D.liste = [];
        console.warn('GGFERTIG', D.fehler);
        return D.liste;
      })
      .finally(() => {
        D.laeuft = null;
        neu();
      });
    return D.laeuft;
  }
  const finde = id => (D.liste || []).find(g => g.id === id) || null;
  // is this thing in the library today? A loose thing keeps what of it is there
  function gibtEs([typ, x, y, az, o, st]) {
    if (typ !== 'ding') return GBKAT.typ(typ) ? { typ, x, y, az, o, st } : null;
    const m = (o.moebel || []).filter(e => GGDATEN.byId.get(e.d));
    return m.length && m[0].d === o.moebel[0].d ? { typ, x, y, az, o: Object.assign({}, o, { moebel: m }), st } : null;
  }
  const FERTIG = new Map();
  function idee(id) {
    const g = finde(id);
    if (!g) return null;
    if (!FERTIG.has(id))
      FERTIG.set(id, {
        v: 1,
        fertig: g.id,
        name: g.name,
        text: g.hier + ' ' + g.text,
        items: g.items.map(gibtEs).filter(Boolean),
        pflanzen: (g.pflanzen || []).map(p => ({ id: p[0], x: p[1], y: p[2] })),
        kosten: g.kosten,
      });
    return FERTIG.get(id);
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
  function zeige(id) {
    const i = idee(id);
    if (!i) return { ok: false };
    const r = GGIDEEN.zeigeKarte(i);
    R.gezeigt = r && r.ok ? id : R.gezeigt;
    if (r && r.ok && R.abend) feuerBald();
    return r;
  }
  // the place to stand: [x, y, yaw] of the drawing → the garden as it lies
  function platz(n = 0) {
    const g = finde(R.gezeigt),
      b = g && g.blick && (n ? g.blick.zwei : R.abend ? g.blick.abend : g.blick.tag);
    if (!b) return null;
    const [x, y] = LAGE.nach(b[0], b[1]);
    return { x, y, yaw: LAGE.az(b[2]) };
  }
  function hin(n = 0) {
    const p = platz(n),
      GG = window.GG;
    if (!p) return false;
    if (GG && GG.ansicht) GG.ansicht('fuss', p);
    feuerBald();
    return true;
  }

  // ---------------- on the shelf „Ideen“ ----------------
  const bild = g => {
    if (!g.bilder) {
      const i = idee(g.id);
      return GBIDEEN.skizze(i, null, { b: 300, quer: true });
    }
    const b = (z, k) =>
      `<img class="gg-fertig-${k}" src="${BASE}${esc(g.id)}-${z}.jpg" alt="" loading="lazy" decoding="async">`;
    return `<span class="gg-fertig-bild${R.abend ? ' abend' : ''}">${b('tag', 't')}${b('abend', 'a')}</span>`;
  };
  const eur = v => (Math.round(v / 100) * 100).toLocaleString('de-DE') + ' €';
  function karten() {
    if (!D.liste) {
      lade();
      return [];
    }
    return D.liste.map(g => ({
      id: 'fertig-' + g.id,
      name: g.name,
      bild: bild(g),
      zeile: `${g.charakter} · ${eur(g.kosten.alles)}${g.lichter ? ' · ' + g.lichter + ' Lichter' : ''}`,
      text: `${g.kurz}. ${g.hier} ${g.text}`,
      gruppe: 'Zum Wohlfühlen – bei Tag und am Abend',
      such:
        'garten fertig gemütlich abend nacht licht beleuchtung laterne kerze lichterkette lagerfeuer ruhe ' +
        g.name +
        ' ' +
        g.kurz +
        ' ' +
        g.charakter,
      an: () => R.gezeigt === g.id && GGIDEEN.regal.gezeigt === g.name,
      klick: () => {
        zeige(g.id);
        neu();
      },
    }));
  }
  function kopf() {
    if (!D.liste || !D.liste.length) return '';
    const g = finde(R.gezeigt),
      da = g && GGIDEEN.regal.gezeigt === g.name;
    const chip = (v, t) =>
      `<button type="button" class="gg-chip sm${R.abend === v ? ' on' : ''}" data-fertig="${v ? 'abend' : 'tag'}" aria-pressed="${R.abend === v}">${t}</button>`;
    return (
      '<div class="gg-fertig">' +
      `<div class="gg-row gg-fertig-zeit" role="group" aria-label="Gärten bei Tag oder am Abend">${chip(false, 'Bei Tag')}${chip(true, 'Am Abend')}</div>` +
      (da
        ? `<p class="gg-fertig-hier"><b>${esc(g.name)}</b> ${esc(g.hier)}</p>` +
          '<div class="gg-row"><button type="button" class="gg-btn pri sm" data-fertig="hin">Hineingehen</button>' +
          (g.blick && g.blick.zwei
            ? '<button type="button" class="gg-btn sm" data-fertig="hin2">Zum zweiten Platz</button>'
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
    if (a === 'tag' || a === 'abend') abend(a === 'abend');
    else hin(a === 'hin2' ? 1 : 0);
    neu();
    return true;
  }
  return {
    lade,
    idee,
    zeige,
    abend,
    feuerAn,
    hin,
    platz,
    karten,
    kopf,
    klick,
    get liste() {
      return D.liste;
    },
    get stand() {
      return { abend: R.abend, gezeigt: R.gezeigt, fehler: D.fehler, n: D.liste ? D.liste.length : -1 };
    },
  };
})();
window.GGFERTIG = GGFERTIG;
