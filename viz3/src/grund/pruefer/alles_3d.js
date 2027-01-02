// ===================== planer: „Was alles geht“ in the garden itself (ALLES3D) =====================
// garten.html?g=<id>&zeig=<entry> (from the page alles.html, alles_seite.js): the right shelf, tool or window opens, and a strip at the lower edge says what to click there. „Weiter“
// goes on to the next entry without loading anything again, „Liste“ back to all of them, × puts the strip away. The entries: alles_liste.js. The strip has a place of its own, the
// garden with all its windows gets a little lower above it: every other place in the picture belongs to some window already.
//   ALLES3D.zeig(id)     goes to an entry → a promise, true when it is open           ALLES3D.zu()      puts the strip away
//   ALLES3D.stand        { id, offen: it is open, voll: the draft holds a planned garden } (tests)
// What an entry needs is seen to first: an empty draft to set things in, or a planned garden to look at – the one of the picture on the first page is laid where nothing is planned.
// Nothing of what somebody has planned is touched: it stays in its draft.
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { ALLES } from './alles_liste.js';
import { GGFINGER } from '../../gg/gg_finger.js';
export const ALLES3D = (() => {
  const VIELE = 15, // from so many things on a draft holds a garden, not a few things to try
    GARTEN = 'abendgarten'; // gg/gg_fertig.js
  const S = { id: '', offen: false, lauf: 0, el: null, ring: null, fenster: null },
    $ = id => document.getElementById(id),
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        return d;
      }
    };
  const warte = (ok, ms = 30000) =>
    new Promise(fertig => {
      const t0 = performance.now();
      (function schau() {
        const da = safe(ok, false);
        if (da || performance.now() - t0 > ms) return fertig(!!da);
        setTimeout(schau, 120);
      })();
    });
  const bereit = () =>
    window.GG && GG.on && GBAU.on && !document.body.dataset.ggFlug && !document.body.dataset.gggenuss;
  const zahl = k =>
    (k === GBAU.state.entw.cur ? GBAU.state.items : (GBAU.state.entw.rest[k] || { items: [] }).items).length;

  // ---------------- what an entry opens ----------------
  const TU = {
    nichts() {}, // (the ring round the button says it)
    wuensche: () => (S.fenster = ENTEIN.oeffne()),
    ideen: () => IDEEN.zeige(true),
    // the largest building of the property, seen from its front door
    haus() {
      const gross = d => Math.abs(GRUND.inhalt(d.grundriss)),
        [d] = GRUNDSTUECK.bestand.filter(q => HAEUSER.dinge.has(q.id) && q.typ === 'haus').sort((a, b) => gross(b) - gross(a)); // prettier-ignore
      if (!d) return;
      GG.waehle('heute', d.id);
      ['tuer', 'terrasse', 'tor'].some(art => HAUSWAHL.sieh(d.id, art));
    },
    zufuss: () => GG.ansicht('fuss'), // V65: … and there one looks at a thing and clicks (gg/gg_zufuss.js)
    zeit: () => GG.tue('jahreszeit'),
    teilen: () => PLANER_TEILEN(),
    tempo() {
      HUD.setMenu(true);
      HUD.menuPage('hilfe');
      $('perfbtn').scrollIntoView({ block: 'center' }); // (the last button of a long page)
    },
    einfach() {
      HUD.setMenu(true);
      HUD.menuPage('einstellungen');
      $('einfachbtn').scrollIntoView({ block: 'center' });
    },
  };
  const AUF = {
    regal: (fach, gruppe) => GG.bibliothek.zeige(fach, gruppe),
    suche: wort => GG.bibliothek.suche(T(wort)),
    werk: id => GG.tue(id),
    fenster: id => GG.zeigeFenster(id),
    tu: id => TU[id](),
  };
  // what the entry before has opened goes: one thing at a time
  function raeum() {
    if (S.fenster) safe(() => S.fenster.zu());
    S.fenster = null;
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    if (HUD.open) HUD.setMenu(false);
    GG.zuFenster();
    for (const w of GG.gemeldet) if (safe(() => w.offen(), false)) safe(() => w.zu());
    for (const { auf } of ALLES.L) if (auf && auf[0] === 'werk' && GG.werkzeugAn(auf[1])) GG.tue(auf[1]);
  }
  async function sorge(e) {
    const cur = GBAU.state.entw.cur;
    if (e.braucht === 'platz' && zahl(cur) >= VIELE) {
      const leer = GBAU.ALLE.find(k => k !== cur && GBAU.draftUsed(k) && zahl(k) < VIELE);
      return leer ? GG.entwurf.zeige(leer) : GG.entwurf.neu(T('Zum Ausprobieren'));
    }
    if (e.braucht === 'garten' && zahl(cur) < VIELE) {
      const voll = GBAU.ALLE.find(k => zahl(k) >= VIELE);
      if (voll) return GG.entwurf.zeige(voll);
      zeichne(e, T('Einen Moment, erst kommt ein fertiger Garten hinein.'));
      await GGFERTIG.zeige(GARTEN);
      if (S.id === e.id) zeichne(e);
    }
  }

  // ---------------- the strip ----------------
  function E(was, o, ...kinder) {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o))
      k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
    e.append(...kinder);
    return e;
  }
  const STIL = `
#gpalles{flex:none;position:relative;z-index:3;display:flex;align-items:center;gap:8px 26px;padding:9px 14px 10px 20px;background:#23241f;color:#f1f2ec;font:400 14px/1.4 var(--f-body,"IBM Plex Sans",system-ui,sans-serif)}
#gpalles p{flex:1;min-width:0;margin:0;color:#d9dbd1;text-wrap:pretty}
#gpalles b{display:block;color:#f1f2ec;font-weight:600;font-size:14.5px}
#gpalles div{flex:none;display:flex;align-items:center;gap:4px}
#gpalles small{margin-right:10px;color:#b4b7aa;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}
#gpalles :is(button,a){font:inherit;color:inherit;height:36px;padding:0 13px;border:0;border-radius:9px;background:none;display:inline-flex;align-items:center;text-decoration:none;cursor:pointer;white-space:nowrap}
#gpalles .ga-weiter{padding:0 18px;background:#f4c542;color:#23241f;font-weight:600}
#gpalles .ga-weiter:hover{background:#ffd565}
#gpalles :is(a:not(.ga-weiter),.ga-zu):hover{background:#3b3d35}
#gpalles .ga-zu{width:36px;padding:0;justify-content:center;font-size:18px}
#gpalles :focus-visible{outline:2px solid #f4c542;outline-offset:2px}
body:has(>#gpalles) .entw{bottom:var(--ga-h,60px)}
@media (max-width:700px){#gpalles{flex-wrap:wrap;padding:9px 12px 10px 14px}#gpalles p{flex:1 0 100%;font-size:13.5px}#gpalles div{width:100%}#gpalles .ga-weiter{margin-left:auto}}
.ga-ring{position:fixed;box-sizing:border-box;z-index:60;pointer-events:none;border:3px solid #f4c542;border-radius:13px;box-shadow:0 0 0 2px rgb(35 36 31/.55)}
@media (prefers-reduced-motion:no-preference){.ga-ring{animation:ga-ring .9s ease-in-out infinite alternate}@keyframes ga-ring{from{opacity:.45}to{opacity:1}}}
@media print{#gpalles,.ga-ring{display:none}}`;
  function zu() {
    S.lauf++;
    S.id = '';
    ring(null);
    if (S.el) S.el.remove();
    S.el = null;
    platz();
    adresse('');
  }
  // the address says where one is: „neu laden“ comes back here
  const adresse = id =>
    safe(() => {
      const u = new URL(location.href);
      if (id) u.searchParams.set('zeig', id);
      else u.searchParams.delete('zeig');
      history.replaceState(history.state, '', u);
    });
  // (built once and filled again: who goes on with the keyboard keeps his place, a screen reader hears what is new)
  function zeichne(e, text) {
    if (!S.el) {
      if (!$('ga-stil')) document.head.append(E('style', { id: 'ga-stil' }, STIL));
      S.el = E(
        'section',
        { id: 'gpalles', 'aria-label': T('Was alles geht') },
        E('p', { 'aria-live': 'polite' }),
        E(
          'div',
          {},
          E('small', {}),
          E('a', { href: 'alles.html', title: T('Alles zeigen, was hier geht') }, T('Liste')),
          E('button', { type: 'button', class: 'ga-weiter', onclick: weiter }),
          E('button', { type: 'button', class: 'ga-zu', 'aria-label': T('Schließen'), onclick: zu }, '×')
        )
      );
      document.body.append(S.el);
    }
    const L = ALLES.L.filter(q => q.auf),
      n = ALLES.nach(e.id),
      w = S.el.querySelector('.ga-weiter');
    S.el.dataset.id = e.id;
    S.el.querySelector('p').replaceChildren(E('b', {}, e.name), text || (GGFINGER.an() && e.finger) || e.tu);
    S.el.querySelector('small').textContent = T('{n} von {alle}', { n: L.indexOf(e) + 1, alle: L.length });
    w.textContent = n ? T('Weiter') : T('Fertig');
    w.title = n ? n.name : T('Alles zeigen, was hier geht');
    platz();
  }
  function weiter() {
    const n = ALLES.nach(S.el.dataset.id);
    n ? zeig(n.id) : location.assign('alles.html');
  }
  // the garden fills what the strip leaves
  let hoch = 0;
  function platz() {
    const h = S.el ? S.el.offsetHeight : 0;
    if (h === hoch) return;
    hoch = h;
    document.body.style.setProperty('--ga-h', h + 'px');
    window.dispatchEvent(new Event('resize'));
  }
  // a ring round what is to be clicked next, until it is clicked or some seconds have passed
  function ring(wo) {
    if (S.ring) S.ring.remove();
    S.ring = null;
    if (!wo) return;
    const r = (S.ring = E('i', { class: 'ga-ring', 'aria-hidden': 'true' })),
      t0 = performance.now(),
      weg = () => S.ring === r && ring(null);
    document.body.append(r);
    (function folge() {
      if (S.ring !== r) return;
      const z = document.querySelector(wo),
        q = z && z.getBoundingClientRect();
      r.hidden = !q || !q.width;
      if (!r.hidden) Object.assign(r.style, { left: q.left - 5 + 'px', top: q.top - 5 + 'px', width: q.width + 10 + 'px', height: q.height + 10 + 'px' }); // prettier-ignore
      if (performance.now() - t0 > 9000) return weg();
      requestAnimationFrame(folge);
    })();
    addEventListener('pointerdown', weg, { once: true, capture: true });
  }

  async function zeig(id) {
    const e = ALLES.von(id);
    if (!e || !e.auf) return false;
    const ich = ++S.lauf,
      noch = () => ich === S.lauf;
    Object.assign(S, { id, offen: false });
    ring(null);
    adresse(id);
    ALLES.merke(id);
    zeichne(e);
    if (!(await warte(bereit)) || !noch()) return false;
    raeum();
    await sorge(e);
    if (!(await warte(bereit)) || !noch()) return false;
    AUF[e.auf[0]](...e.auf.slice(1));
    // (a phone has under „Mehr“ what stands in the bar of a laptop)
    const mehr = e.da && e.da.startsWith('#ggtop ') && window.GGDAUMEN && window.GGDAUMEN.an();
    ring(mehr ? '#gghebel [data-gd="mehr"]' : e.da || (/^(regal|suche)$/.test(e.auf[0]) ? '#ggbib' : null));
    return (S.offen = true);
  }

  async function los() {
    const id = safe(() => new URLSearchParams(location.search).get('zeig'), '');
    if (!ALLES.von(id)) return;
    // (a window too small for the workplace the entries speak of: a phone lying on its side – as soon as it is turned, the entry opens)
    const klein = () => window.PAV_LOADED && window.GG && !GG.on && !GG.kommt();
    if (!(await warte(() => bereit() || klein(), 60000))) return;
    if (!bereit()) zeichne(ALLES.von(id), T('Hier ist es dafür zu eng. Dreh das Handy hochkant oder mach das Fenster größer.')); // prettier-ignore
    if (await warte(bereit, 600000)) return zeig(id);
  }
  if (typeof window !== 'undefined' && window.location) los();
  return {
    zeig,
    zu,
    get stand() {
      return { id: S.id, offen: S.offen, voll: safe(() => zahl(GBAU.state.entw.cur) >= VIELE, false) };
    },
  };
})();
if (typeof window !== 'undefined') window.ALLES3D = ALLES3D;
