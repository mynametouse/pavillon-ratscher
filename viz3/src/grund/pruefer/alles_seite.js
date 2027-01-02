// ===================== planer: „Was alles geht“, the page (ALLESSEITE; …/planer/alles.html) =====================
// All there is to try, on one page: what it is, where it stands, what is not there yet (alles_liste.js). A click opens a garden to try things in at the right place (alles_3d.js).
// That garden is the example on the slope, put on the shelf the first time and taken again after that: what somebody has tried in it is still there.
//   ALLESSEITE.baue(el, { beispiel })      beispiel: where its packet lies
// It looks as „Meine Gärten“ does (ablage/gaerten_stil.js); only what a list needs is said here.
import { ABLAGE } from '../ablage/ablage.js';
import { GPFENSTER } from '../ablage/gaerten_fenster.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { ALLES } from './alles_liste.js';
export const ALLESSEITE = (() => {
  // the sign of each, as it stands in the garden on the shelf, the tool or the button that is meant (gg/gg_bibliothek.js, gg_ordnung.js)
  const HAUS = '<path d="M2 7.6 8 3l6 4.6M3.7 6.6v6.9h8.6V6.6M6.7 13.5V9.7h2.6v3.8"/>',
    BILD = {
      finden: '<circle cx="7" cy="7" r="4.4"/><path d="M10.3 10.3 14 14"/>',
      neubau: '<path stroke-dasharray="2 1.5" d="M2.4 7.5 8 3.1l5.6 4.4v6.1H2.4z"/><path d="M8 7.6v4M6 9.6h4"/>',
      kleingarten:
        '<path d="M1.5 8.1 4.9 5.2l3.4 2.9v5.4H1.5zM4 13.5V10.9h1.8v2.6"/><path d="M12 13.5V8.6M12 10.9c-1.6 0-2.4-.9-2.4-2.5 1.6 0 2.4.9 2.4 2.5zM12 9.4c0-1.6.9-2.5 2.5-2.5 0 1.6-.9 2.5-2.5 2.5z"/>',
      aendern: '<path stroke-dasharray="2 1.5" d="M8.8 3.2H2.6v10.2h10.2V8"/><path d="M6.4 9.6l.5-2.3 5.2-5.2 1.8 1.8-5.2 5.2z"/>', // prettier-ignore
      karten:
        '<path d="M4.7 9.4a2.8 2.8 0 0 1 .2-5.6 3.7 3.7 0 0 1 7 1 2.4 2.4 0 0 1-.4 4.6z"/><path d="M5.4 11.6l-.8 2M8.4 11.6l-.8 2M11.4 11.6l-.8 2"/>',
      bplan: '<path d="M3 2.4h7l3 3v8.2H3zM10 2.4v3h3"/><path d="M5.3 8h5.4v3.2H5.3z" stroke-dasharray="1.5 1.1"/>',
      gemessen: '<path d="M8 13.8V8.6M4.9 8.9a2.9 2.9 0 0 1-.5-5 3.7 3.7 0 0 1 7.2 0 2.9 2.9 0 0 1-.5 5zM2 13.8h12M13.8 3v7.4M12.8 3h2M12.8 10.4h2"/>', // prettier-ignore
      ratscher: HAUS,
      haus: '<path d="M2 7.6 8 3l6 4.6M3.7 6.6v6.9h8.6V6.6"/><path d="M6 10.8h4M6 8.6h4"/>',
      heute: '<path d="M8 14s-4.3-4-4.3-7.4a4.3 4.3 0 0 1 8.6 0C12.3 10 8 14 8 14z"/><circle cx="8" cy="6.6" r="1.5"/>',
      gaerten: '<path d="M2 13.5h12M5 8.9v4.6M9.3 13.5c0-2.2 1-3.4 2.4-3.4s2.3 1.2 2.3 3.4"/><circle cx="5" cy="6.2" r="2.7"/><circle cx="11.6" cy="4" r="1.3"/>', // prettier-ignore
      wuensche: '<path d="m2.4 4.3 1.3 1.3 2.3-2.7M8.6 4.5h5M2.4 10.8l1.3 1.3L6 9.4M8.6 11h5"/>',
      ideen: '<path d="M13.6 8.2v3.6a1.6 1.6 0 0 1-1.6 1.6H3.9a1.6 1.6 0 0 1-1.6-1.6V4.6A1.6 1.6 0 0 1 3.9 3h3.9M2.6 11.6l3-3.2 2.6 2.7 1.8-1.7 3.2 3M12.2 1.6v4.6M9.9 3.9h4.6"/>', // prettier-ignore
      bildsuche: '<path d="M8.4 12.6H3.6A1.5 1.5 0 0 1 2.1 11.1V4a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5v2.4M2.4 9.8l2.5-2.6 2 2"/><circle cx="10.6" cy="10.4" r="2.5"/><path d="M12.5 12.3l1.9 1.9"/>', // prettier-ignore
      nachbauen: '<path d="M8 4.6l3.5 2v4L8 12.7l-3.5-2.1v-4zM4.5 6.6L8 8.7l3.5-2.1M8 8.7v4M1.7 6.4A6.5 6.5 0 0 1 12.9 3.5M13.1 1.2v2.5h-2.5"/>', // prettier-ignore
      ecken:
        '<path d="M8 13.8c-2.4 0-3.8-1.4-3.8-3.3 0-2.7 3-3.6 2.8-7.3 2.7 1.3 4.8 4 4.8 7.1 0 2.1-1.4 3.5-3.8 3.5z"/>',
      wege: '<path d="M5.6 14c0-3 4.6-3 4.6-6 0-2.6-3.6-2.6-3.6-5M9.8 14c0-3 3.7-3.2 3.7-6.2 0-2.7-3.7-2.5-3.7-4.8"/>',
      stufen: '<path d="M1.8 13.4h3.1v-3H8v-3h3.1v-3h3.1M3.4 7.2 9 1.8M3.4 7.2v3.2M9 1.8V5"/>',
      boden: '<path d="M1.5 13H5.5V9.5h4V6h5M1.5 9.5c2-.3 3.5-1.5 5-3.5s3.5-3.5 8-3.5"/>',
      hangbach: '<path d="M1.8 6.2h3.5v3.3h3.5v3.3h5.4"/><path d="M1.8 3.4c1.3-.8 2.5-.7 3.5.2 1.4 1.2 1.3 2.8 3.1 3.3 2.1.6 1.7 2.9 3.2 3.2.9.2 1.7 0 2.6-.5"/>', // prettier-ignore
      bauten: HAUS,
      pflanzen:
        '<path d="M8 14V7.6M8 8.6C4.6 8.6 3 6.6 3 3.4c3.3 0 5 1.9 5 5.2zM8 10.6c2.9 0 4.6-1.5 4.8-4.4-3-.1-4.8 1.4-4.8 4.4z"/>',
      moebel: '<path d="M4 2.6v11M4 8.4h7.6v5.2M4 5.4h1.2M11.8 2.4v1.4M9.7 4.8h4.2l-.8 1.9h-2.6z"/>',
      familie: '<path d="M2.4 13.6 4.6 3h6.8l2.2 10.6M6.2 3v6.8M9.8 3v6.8M5.5 9.8h5"/>',
      kindersicher:
        '<path d="M8 2.2 13 4v4.1c0 3-2.1 4.9-5 5.8-2.9-.9-5-2.8-5-5.8V4z"/><path d="M5.7 8.1 7.4 9.8l3-3.3"/>',
      suchen: '<rect x="1.8" y="4.4" width="12.4" height="7.2" rx="1.7"/><path d="M4.6 6.6v2.8M6.9 8h4.5"/>',
      abend: '<path d="M13.2 9.7A5.5 5.5 0 1 1 6.3 2.8a4.4 4.4 0 0 0 6.9 6.9z"/>',
      geniessen: '<path d="M2 4v9M14 4v9M2 6c2 5 10 5 12 0"/>',
      umstellen: '<path d="M2.4 3.2v10.2M2.4 8.6h5.4v4.8M9.4 5.6h4.8M12.2 3.5l2.1 2.1-2.1 2.1"/>',
      gaeste:
        '<circle cx="5.7" cy="5" r="2.1"/><path d="M1.9 13.3c0-2.7 1.5-4.3 3.8-4.3s3.8 1.6 3.8 4.3M9.8 3.2a2 2 0 1 1 .5 3.8M11.2 9.2c1.8.3 2.9 1.8 2.9 4.1"/>',
      zeitraffer:
        '<path d="M8 14V6.4M8 9.4C5.4 9.4 4 8 4 5.4c2.6 0 4 1.4 4 4zM8 7.6c2.2 0 3.6-1.2 3.6-3.6C9.2 4 8 5.4 8 7.6zM3 14h10"/>',
      vergleichen:
        '<rect x="2" y="3" width="12" height="10" rx="1.4"/><path d="M8 3v10M4.4 10l1.4-2 1.2 1.4M10 10l2.2-3"/>',
      foto: '<rect x="1.8" y="4.4" width="12.4" height="8.8" rx="1.6"/><circle cx="8" cy="8.8" r="2.4"/><path d="m5.5 4.4 1-1.7h3l1 1.7"/>',
      messen: '<path d="M2 10.6 10.6 2 14 5.4 5.4 14zM4.6 8 6 9.4M6.8 5.8l1.4 1.4M9 3.6 10.4 5"/>',
      hoehenlinien: '<path d="M1.5 12.5c3-1 3.5-4.5 6.5-4.5s3 2.5 6.5 1.5M1.5 9c2.5-1 3-5.5 6.5-5.5s3 3 6.5 2"/>',
      sonne: '<circle cx="8" cy="8" r="2.8"/><path d="M8 1.6v1.7M8 12.7v1.7M1.6 8h1.7M12.7 8h1.7M3.5 3.5l1.2 1.2M11.3 11.3l1.2 1.2M3.5 12.5l1.2-1.2M11.3 4.7l1.2-1.2"/>', // prettier-ignore
      hinweise: '<path d="M8 2.6 14.2 13H1.8zM8 6.6v3M8 11.3v.1"/>',
      kosten: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.1M2.5 8h.1M2.5 12h.1"/>',
      drucken: '<path d="M3.5 1.8h6l3 3v9.4h-9zM9.5 1.8v3h3M5.7 8.2h4.6M5.7 10.9h4.6"/>',
      grundblatt: '<path d="M3 1.8h10v12.4H3zM5.2 8.3l.9-3.7 4.7.8-.6 3.5zM5.2 11.5h5.6"/>',
      abstecken:
        '<path d="M1.8 14.2v-3h6.8v3M2.2 11.2 11.4 4.5M8.2 11.2l3.5-6.5"/><circle cx="12.4" cy="3.3" r="1.5"/>',
      gartenjahr: '<circle cx="8" cy="8" r="1.7"/><path d="M8 6.3c-1.5-1.3-1.5-3.4 0-4.2 1.5.8 1.5 2.9 0 4.2zM8 9.7c1.5 1.3 1.5 3.4 0 4.2-1.5-.8-1.5-2.9 0-4.2zM6.3 8c-1.3 1.5-3.4 1.5-4.2 0 .8-1.5 2.9-1.5 4.2 0zM9.7 8c1.3-1.5 3.4-1.5 4.2 0-.8 1.5-2.9 1.5-4.2 0z"/>', // prettier-ignore
      bauen: '<path d="M2.6 13.6 8.4 7.8M6.8 5l2.8-2.8L14 6.6l-1.7 1.7-1.5-1.5-1.3 1.3z"/>',
      entwuerfe: '<rect x="2.4" y="4.8" width="7.8" height="8.8" rx="1.2"/><path d="M5.8 4.8V2.4h7.8v8.8h-3.4"/>',
      teilen:
        '<circle cx="4" cy="8" r="1.9"/><circle cx="12" cy="3.8" r="1.9"/><circle cx="12" cy="12.2" r="1.9"/><path d="m5.7 7.1 4.6-2.4M5.7 8.9l4.6 2.4"/>',
      tempo: '<path d="M2.4 12.2a6.2 6.2 0 1 1 11.2 0M8 9.6 10.8 6.2"/>',
      einfach:
        '<rect x="1.8" y="2.8" width="12.4" height="8.4" rx="1.3"/><path d="M5.6 13.6h4.8M4.4 8.6 6.8 6l1.8 1.8L9.8 6.6l1.8 2"/>',
    };
  const STIL = `
.gp-gaerten{--ga-h:#80552b;--ga-g:#4d7a35}
@media (prefers-color-scheme:dark){.gp-gaerten{--ga-h:#e0ab72;--ga-g:#93c270}}
.ga-kopf{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 28px;align-items:end;margin:6px 0 20px}
.ga-kopf h1{margin:0;font:700 30px/1.12 var(--f-display,"Zen Kaku Gothic New",system-ui,"Segoe UI",sans-serif);letter-spacing:-.015em}
.ga-kopf p{grid-column:1;max-width:60ch;font-size:15px;color:var(--l);text-wrap:pretty}
.ga-los{grid-column:2;grid-row:1/span 2;display:flex;align-items:center;gap:16px}
.ga-los .gp-knopf{height:42px;padding:0 18px;font-size:15px}
.ga-los span{color:var(--l);font-variant-numeric:tabular-nums;white-space:nowrap}
.ga-liste{columns:3 300px;column-gap:34px}
.ga-gruppe{break-inside:avoid-column;margin:0 0 22px}
.ga-gruppe h2{margin:0;padding:0 0 7px;border-bottom:1.5px solid var(--t);font:600 15px/1.3 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
.ga-gruppe ul{margin:0;padding:0;list-style:none}
.ga-gruppe li{border-bottom:1px solid var(--r)}
.ga-gruppe a{display:grid;grid-template-columns:34px minmax(0,1fr) 18px;gap:1px 12px;margin:0 -10px;padding:11px 10px 12px;border-radius:9px;color:inherit;text-decoration:none}
.ga-gruppe a>*{grid-column:2/-1}
.ga-gruppe .ga-bild{grid-column:1;grid-row:1/span 4;align-self:start;display:grid;place-items:center;height:34px;border-radius:9px;background:var(--f);color:var(--t)}
.ga-bild svg{fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.ga-gruppe a:hover .ga-bild{background:var(--t);color:var(--p)}
.ga-gruppe a:hover{background:var(--f)}
.ga-gruppe a:focus-visible{outline-offset:-2px}
.ga-gruppe b{grid-column:2;font-weight:600;font-size:14.5px;line-height:1.35}
.ga-gruppe a:hover b{text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--a)}
.ga-gruppe a>span{text-wrap:pretty}
.ga-gruppe :is(.ga-wo,.ga-fehlt){margin-top:2px;color:var(--l);font-size:13px}
.ga-fehlt i{font-style:normal;font-weight:500;color:var(--ga-h)}
.ga-gruppe .ga-da{grid-column:3;align-self:center;fill:none;stroke:var(--ga-g);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
@media (max-width:700px){.ga-kopf{grid-template-columns:minmax(0,1fr)}.ga-los{grid-column:1;grid-row:auto;margin-top:12px}.ga-kopf h1{font-size:26px}}`;

  function baue(el, { beispiel }) {
    const { E, zeichen, knopf } = GPFENSTER,
      wurzel = E('main', { class: 'gp-gaerten' }),
      F = GPFENSTER.auf(wurzel);
    document.head.append(E('style', {}, STIL));
    el.append(wurzel);
    // the garden to try things in: the one of last time, else the example as it was put on the shelf by the first page, else a fresh one
    async function garten() {
      const alt = ALLES.lies().garten;
      if (alt && (await ABLAGE.lies(alt))) return alt;
      const r = await fetch(beispiel);
      if (!r.ok) throw Error('HTTP ' + r.status);
      const p = GRUND.lies(await r.text()).paket;
      let id = await ABLAGE.habe(p, true);
      if (!id) {
        const w = await ABLAGE.schreib({ ...p, id: ABLAGE.neueId() });
        if (!w.ok) throw Error(w.text);
        id = w.id;
      }
      ALLES.gartenIst(id);
      return id;
    }
    const nach = (g, e) => `garten.html?g=${encodeURIComponent(g)}&zeig=${e.id}`;
    let laeuft = false;
    async function auf(e) {
      if (e.seite) return (ALLES.merke(e.id), (location.href = e.seite));
      if (laeuft) return;
      laeuft = true;
      try {
        location.href = nach(await garten(), e);
      } catch (f) {
        F.melde(f.message && !/^HTTP|fetch/i.test(f.message) ? f.message : T('Der Garten zum Ausprobieren ließ sich nicht laden. Versuch es noch einmal.')); // prettier-ignore
      }
      laeuft = false;
    }
    const zeile = (e, da) => {
      const a = E(
        'a',
        {
          href: e.seite || '#' + e.id,
          'data-id': e.id,
          onclick: k => {
            if (k.ctrlKey || k.metaKey || k.shiftKey || k.button) return;
            k.preventDefault();
            auf(e);
          },
        },
        E('span', { class: 'ga-bild' }, zeichen(BILD[e.id], 18)),
        E('b', {}, e.name),
        da && Object.assign(zeichen('<path d="M3 8.6l3.3 3.2L13 4.6"/>', 17)),
        E('span', {}, e.satz),
        E('span', { class: 'ga-wo' }, e.weg),
        e.fehlt && E('span', { class: 'ga-fehlt' }, E('i', {}, T('Der Haken:')), ' ', e.fehlt)
      );
      const h = a.querySelector('b + svg');
      if (h) {
        h.setAttribute('class', 'ga-da');
        h.removeAttribute('aria-hidden');
        h.setAttribute('role', 'img');
        h.setAttribute('aria-label', T('schon angesehen'));
      }
      return E('li', {}, a);
    };
    function zeichne() {
      const gruppen = ALLES.sicht(),
        alle = gruppen.flatMap(g => g.L),
        gesehen = ALLES.lies().gesehen.filter(id => alle.some(e => e.id === id)),
        n = gesehen.length,
        weiter = ALLES.L.find(e => e.auf && !gesehen.includes(e.id)) || ALLES.nach('');
      wurzel.replaceChildren(
        E(
          'header',
          { class: 'gp-kopf' },
          E('div', { class: 'gp-marke' }, E('a', { href: './', style: 'color:inherit;text-decoration:none' }, window.PLANER_NAME || T('Gartenplaner'))), // prettier-ignore
          knopf(T('Meine Gärten'), { tu: 'gaerten', onclick: () => (location.href = './') })
        ),
        E(
          'div',
          { class: 'ga-kopf' },
          E('h1', {}, T('Was alles geht')),
          E('p', {}, T('Klick auf etwas, das dich neugierig macht: Ein Garten zum Ausprobieren geht auf, gleich an der richtigen Stelle. Kaputtgehen kann nichts.')), // prettier-ignore
          E(
            'div',
            { class: 'ga-los' },
            n > 0 && E('span', {}, T('{n} von {alle} angesehen', { n, alle: alle.length })),
            knopf(n ? T('Weiter ansehen') : T('Der Reihe nach ansehen'), { tu: 'los', pri: true, onclick: () => auf(weiter) }) // prettier-ignore
          )
        ),
        E(
          'div',
          { class: 'ga-liste' },
          ...gruppen.map(
            g =>
            E('section', { class: 'ga-gruppe' }, E('h2', {}, g.name), E('ul', {}, ...g.L.map(e => zeile(e, gesehen.includes(e.id))))) // prettier-ignore
          )
        )
      );
    }
    zeichne();
    addEventListener('pageshow', e => e.persisted && zeichne()); // („back“ shows the page as it was)
    return { zeichne };
  }
  return { baue };
})();
