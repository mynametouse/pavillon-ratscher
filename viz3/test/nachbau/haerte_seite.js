// v25-haerte: an impatient person in „Garten planen“, as a script inside the page (window.HAERTE) – run by the browser test (v25_haerte.py) and, a hundred
// times faster and therefore everywhere, on the model without a browser (haerte.mjs). Everything goes through the page's own events: a card is clicked, the
// picture is clicked, a thing is dragged with the pointer, a key is pressed. After every step: did the console say something, is every number a number,
// is what is saved what one sees, does „Rückgängig“ give back exactly what was there and „Wiederholen“ what came after?
// Every find carries the last steps before it (weg), so that it can be done again.
window.HAERTE = (() => {
  const H = {
      log: [],
      funde: [],
      n: 0,
      karten: [],
      extern: () => [],
      teuer: [],
      gesagt: () => [(document.getElementById('toast') || {}).textContent || ''],
    },
    q = (s, w = document) => w.querySelector(s),
    qa = (s, w = document) => [...w.querySelectorAll(s)],
    warte = ms => new Promise(r => setTimeout(r, ms)),
    leinwand = () => q('#stage canvas'),
    P = () => GAME.P;
  // ---------------------------------------------------------------- finds ----------------------------------------------------------------
  const gemeldet = new Map();
  function fund(art, was, mehr = '') {
    const k =
      art +
      ' | ' +
      String(was)
        .replace(/-?\d+([.,]\d+)?/g, '#')
        .slice(0, 220);
    const e = gemeldet.get(k);
    if (e) return void e.n++;
    const f = { art, was: String(was).slice(0, 700), mehr: String(mehr).slice(0, 700), n: 1, weg: H.log.slice(-14) };
    gemeldet.set(k, f);
    H.funde.push(f);
  }
  const tu = was => {
    H.n++;
    H.log.push(was);
    if (H.log.length > 600) H.log.shift();
  };
  // the console, from here on; what the page asks of the server and does not get is the test machine's
  const KONS = [];
  for (const k of ['error', 'warn']) {
    const alt = console[k].bind(console);
    console[k] = (...a) => {
      KONS.push(
        k +
          ': ' +
          a
            .map(x =>
              x && x.stack
                ? x.stack.split('\n').slice(0, 5).join(' < ')
                : typeof x === 'object'
                  ? JSON.stringify(x)
                  : String(x)
            )
            .join(' ')
            .slice(0, 900)
      );
      alt(...a);
    };
  }
  window.addEventListener('error', e => KONS.push('Seitenfehler: ' + ((e.error && e.error.stack) || e.message)));
  window.addEventListener('unhandledrejection', e =>
    KONS.push('Versprechen: ' + ((e.reason && e.reason.stack) || e.reason))
  );
  const EGAL =
    /Datei fehlt|village materials missing|Failed to load resource|Figur|fetch for|pointer lock|Pointer Lock|play\(\) request|AudioContext|GPU stall|kein Ton/i;
  // ---------------------------------------------------------------- the state ----------------------------------------------------------------
  // (by what is in it: the same options written down in another order are the same thing)
  const sortiert = (k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1)))
      : v;
  const stand = () =>
    JSON.stringify(
      [
        GBAU.state.items,
        GBAU.state.best || {},
        (GPLAN.plannedGet ? GPLAN.plannedGet() : []).map(e => [e.id, +e.x.toFixed(3), +e.y.toFixed(3), e.jahr]),
        // the garden of today put right (a tree added, felled, a shed moved): saved by itself, on the same „Rückgängig“
        SITEPLAN.siteState(),
      ],
      sortiert
    );
  const erst = (a, b) => {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return '…' + a.slice(Math.max(0, i - 60), i + 90) + ' ≠ …' + b.slice(Math.max(0, i - 60), i + 90);
  };
  const item = id => GBAU.state.items.find(e => e.id === id) || null;
  const SCHLECHT = /\bNaN\b|undefined|\[object |Infinity/;
  const FELDER = ['#ggtop', '#ggbib', '#ggeig', '#ggpop', '#gghin', '#ggwerk', '#gggriff'];
  function pruefe(wo) {
    for (const t of [...KONS.splice(0), ...H.extern()]) if (!EGAL.test(t)) fund('Konsole', t, wo);
    for (const it of GBAU.state.items) {
      if (![it.x, it.y, it.az].every(Number.isFinite))
        fund('Ort ist keine Zahl', it.typ + ' ' + JSON.stringify([it.x, it.y, it.az]), wo);
      let B = null;
      try {
        B = GBAU.built(it);
      } catch (e) {
        fund('lässt sich nicht bauen', it.typ + ' ' + e, JSON.stringify(it.o));
      }
      if (B && ![B.o.w, B.o.d, B.o.h].every(Number.isFinite)) fund('Maß ist keine Zahl', it.typ, JSON.stringify(it.o));
    }
    for (const s of FELDER) {
      const e = q(s);
      if (!e || e.hidden) continue;
      const m = SCHLECHT.exec(e.innerHTML);
      if (m)
        fund(
          'Unsinn im Text',
          s + ' … ' + e.innerHTML.slice(Math.max(0, m.index - 90), m.index + 60).replace(/\s+/g, ' '),
          wo
        );
    }
    // what stands in the store is what one sees
    // (while one looks at a proposal, gg/gg_vor.js, another set of things stands in the draft's place: the draft that waits is what is kept)
    const v = SAVE.get('pav-gbau-v1');
    if (v && JSON.stringify(v.items) !== JSON.stringify((GBAU.geprobt || GBAU.state).items))
      fund('gespeichert ist etwas anderes', wo, erst(JSON.stringify(v.items), JSON.stringify(GBAU.state.items)));
  }
  // „Rückgängig“ and „Wiederholen“ once round: back exactly to `vor`, forward exactly to what is now
  // the same plan? What the program works out by itself with every change may differ by a hair: a lean-to measures the wall it leans on (o.wirt,
  // gbau/gb_passung.js – the edge above it every ten centimetres, its doors to the millimetre), the power centre takes a cabinet of its own where no wall is
  // behind it (vs/vs_strom_platz.js). Everything a person has chosen has to be exactly what it was
  function gleich(a, b) {
    if (a === b) return true;
    const P = t => {
        const p = JSON.parse(t);
        for (const { typ, o } of p[0]) {
          if (typ === 'vs-zentrale') delete o.schrank;
          if (o.wirt) delete o.wirt.uk;
        }
        return p;
      },
      g = (x, y, mass) => {
        if (typeof x === 'number' && typeof y === 'number') return x === y || (!!mass && Math.abs(x - y) <= 0.02);
        if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return x === y;
        const K = Object.keys(x);
        return K.length === Object.keys(y).length && K.every(q => q in y && g(x[q], y[q], mass || q === 'wirt'));
      };
    return g(P(a), P(b), false);
  }
  async function rund(vor, was, lass = false) {
    const nach = stand();
    if (nach === vor) return false;
    GG.verlauf.zurueck();
    await ruhe(1);
    const z = stand();
    if (!gleich(z, vor)) fund('Rückgängig gibt etwas anderes zurück', was, erst(vor, z));
    if (lass) return true;
    GG.verlauf.vor();
    await ruhe(1);
    const w = stand();
    if (!gleich(w, nach)) fund('Wiederholen gibt etwas anderes', was, erst(nach, w));
    return true;
  }
  // ---------------------------------------------------------------- hands ----------------------------------------------------------------
  const schritt = (n = 1, dt = 0.05) => {
    for (let i = 0; i < n; i++) GAME.step(dt);
  };
  // (a real browser writes its panels anew with the next picture: that is waited for, too)
  const bildDa = () =>
    window.NACHBAU
      ? warte(6)
      : Promise.race([new Promise(r => requestAnimationFrame(() => setTimeout(r, 4))), warte(500)]);
  async function ruhe(n = 2) {
    for (let i = 0; i < n; i++) {
      schritt(1);
      await bildDa();
    }
  }
  // until no flight of the camera is under way
  async function lande() {
    await ruhe(2);
    for (let i = 0; i < 80; i++) {
      if (!(window.GGANSICHT && GGANSICHT.fliegt) && !document.body.dataset.ggFlug) return;
      schritt(3);
      await warte(6);
    }
    fund('Kamera fliegt ohne Ende', GG.ansichtNow());
  }
  // a point of the garden in the picture (the camera as it stands now, without drawing)
  function pix(x, y, z) {
    if (z == null) z = KERN.ground(x, y) || 0;
    if (P().mode === 'orbit') GAME.orbit(P().az, P().el, P().r, P().tgt);
    const c = GAME.cam;
    c.updateMatrixWorld();
    const v = new THREE.Vector3(x, z, -y).project(c),
      r = leinwand().getBoundingClientRect();
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height, v.z];
  }
  const zeiger = (art, p, o = {}) =>
    (o.an || leinwand()).dispatchEvent(
      new PointerEvent(art, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        clientX: p[0],
        clientY: p[1],
        button: art === 'pointermove' ? -1 : 0,
        buttons: 0,
        ...o,
      })
    );
  function klickBild(p, o = {}) {
    zeiger('pointermove', p);
    zeiger('pointerdown', p, { buttons: 1, ...o });
    zeiger('pointerup', p, { buttons: 0, ...o });
  }
  async function zieh(a, b, n = 6) {
    zeiger('pointermove', a);
    schritt(1);
    zeiger('pointerdown', a, { buttons: 1 });
    for (let i = 1; i <= n; i++) {
      zeiger('pointermove', [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], { buttons: 1 });
      if (i % 2) schritt(1);
    }
    zeiger('pointerup', b, { buttons: 0 });
    await ruhe(1);
  }
  function taste(key, o = {}) {
    const an = document.activeElement || document.body;
    for (const t of ['keydown', 'keyup'])
      an.dispatchEvent(
        new KeyboardEvent(t, {
          key,
          code: key.length === 1 ? 'Key' + key.toUpperCase() : key,
          bubbles: true,
          cancelable: true,
          composed: true,
          ...o,
        })
      );
  }
  // Esc as a person presses it: with nothing in the hand and nothing chosen it opens the game's menu, and Esc closes that again
  async function escTaste() {
    taste('Escape');
    await ruhe(1);
    if (!HUD.open) return;
    taste('Escape');
    await ruhe(1);
    if (HUD.open) {
      fund('Menü geht mit Esc nicht zu', 'nach Esc');
      HUD.setMenu(false);
    }
  }
  const klick = e => {
    if (typeof e === 'string') e = q(e);
    if (e) e.click();
    return !!e;
  };
  const name = e =>
    e.localName +
    (e.id ? '#' + e.id : '') +
    Object.entries(e.dataset || {})
      .map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}=${String(v).slice(0, 40)}]`)
      .join('') +
    ' „' +
    (e.textContent || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 40) +
    '“';
  // ---------------------------------------------------------------- windows ----------------------------------------------------------------
  // every larger part of the page that is to be seen (what is open), by its name
  const sichtbar = e =>
    !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  function offen() {
    const L = new Set();
    const kopf = GG.el.top ? GG.el.top.parentNode : document.body;
    for (const w of new Set([kopf, document.body]))
      for (const e of w.children) {
        if (!e.id && !e.className) continue;
        if (/^(script|style|canvas|link|template)$/.test(e.localName) || !sichtbar(e)) continue;
        L.add(e.id || e.localName + '.' + String(e.className).split(' ')[0]);
      }
    return L;
  }
  let RUHIG = null;
  // what belongs to a view (the small map on foot, the plan's scale) and hints that go by themselves: no windows
  const NEBENHER =
    /toast|hint|npcsub|winote|ggeig|gghin|ggwerk|gggriff|qtrack|ortinfo|gg-ansicht-mini|topsvg|topscale|sitebar|widaten|geoattr|stancetag|ggleben|ggschild|gggwink|gggzeile/i;
  // back to the plain workplace: nothing in the hand, nothing chosen, no window – with Esc alone, as a person would do it
  async function esc(wo, max = 7) {
    const fertig = () =>
      GG.on &&
      !GG.fenster &&
      !GG.armiert &&
      !GG.sel &&
      !HUD.open &&
      ![...offen()].some(k => RUHIG && !RUHIG.has(k) && !NEBENHER.test(k));
    for (let i = 0; i < max; i++) {
      if (fertig()) return true;
      // (on foot Esc is the game's menu, as in games; what is chosen stays – so back up into the air first)
      // („Genießen“ has an Esc of its own, back to where one came from)
      if (GG.on && GG.sel && !GG.fenster && GG.ansichtNow() === 'fuss' && !(window.GGGENUSS && GGGENUSS.an)) {
        GG.ansicht('vogel');
        await lande();
      }
      taste('Escape');
      await ruhe(1);
      await lande();
      // (who builds along oneself goes back first, a second long: gg/gg_selbst.js heim – Esc waits for that)
      for (let n = 0; n < 60 && window.GGSELBST && GGSELBST.an; n++) {
        schritt(2);
        await warte(6);
      }
      if (HUD.open) {
        // the game's own menu: Esc closes it again
        taste('Escape');
        await ruhe(1);
        if (HUD.open) HUD.setMenu(false);
      }
    }
    if (fertig()) return true;
    const steht = [...offen()].filter(k => RUHIG && !RUHIG.has(k) && !NEBENHER.test(k)),
      noch = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }), // (who takes it?)
      akt = document.activeElement;
    (akt && akt !== document.body ? akt : document.body).dispatchEvent(noch);
    fund(
      'bleibt nach Esc offen: ' +
        (steht.join(' ') || (GG.sel ? 'Auswahl' : GG.armiert ? 'in der Hand' : GG.fenster || '?')),
      wo,
      JSON.stringify({
        gg: GG.on,
        fenster: GG.fenster,
        armiert: GG.armiert,
        sel: GG.sel,
        menue: HUD.open,
        genommen: noch.defaultPrevented,
        spielfenster: !!(HUD.panelOpen && HUD.panelOpen()),
        feld: akt ? akt.localName + '#' + akt.id + '.' + String(akt.className).slice(0, 40) : '',
        koerper: Object.keys(document.body.dataset).join(' '),
        ansicht: GG.ansichtNow(),
        buehne: window.GGSCHAU
          ? [GGSCHAU.S.an, GGSCHAU.S.art, !!(window.GGSELBST && GGSELBST.an), document.body.dataset.ggFlug || '']
          : 0,
        da: [...offen()].filter(k => RUHIG && !RUHIG.has(k)),
      })
    );
    // (its cross, if it has one; else it counts as standing there from now on)
    for (const k of steht) {
      const e = document.getElementById(k),
        x = e && q('.x, [aria-label="Schließen"], [data-akt=zu]', e);
      if (x) x.click();
      await ruhe(1);
      if (sichtbar(e)) RUHIG.add(k);
    }
    return false;
  }
  // … and by force, so that the next one starts from the same place
  async function neuAnfang(ort) {
    if (!GG.on) {
      KERN.scenario('gartenbau').run();
      await ruhe(4);
    }
    if (GG.fenster) GG.zeigeFenster(null);
    GG.arm(null);
    GG.waehle(null);
    if (HUD.open) HUD.setMenu(false);
    for (const k of GBAU.ALLE) if (k !== 'A') GBAU.draftClear(k);
    if (GBAU.state.entw.cur !== 'A') {
      GG.entwurf.zeige('A');
      for (const k of GBAU.ALLE) if (k !== 'A') GBAU.draftClear(k);
    }
    if (GPLAN.plannedClear) GPLAN.plannedClear();
    GBAU.clear();
    if (HEUTE && JSON.stringify(SITEPLAN.siteState()) !== HEUTE) SITEPLAN.applySite(JSON.parse(HEUTE));
    GBAU.ui.undo.length = GBAU.ui.redo.length = 0;
    await ruhe(1);
    if (ort) await schau(ort);
  }
  async function schau(ort, r = 24) {
    if (GG.ansichtNow() !== 'vogel') {
      GG.ansicht('vogel');
      await lande();
    }
    P().tgt = [ort[0], ort[1], (KERN.ground(ort[0], ort[1]) || 0) + 0.5];
    P().r = r;
    P().el = 42;
    GAME.orbit(P().az, P().el, P().r, P().tgt);
    schritt(1);
  }
  // free places of today's garden: a summer house fits without a warning, room all round; the first is the widest
  function plaetze(n = 6, typ = 'laube-veranda') {
    const s = GPLAN.site(),
      B = GBBAU.build(typ, {}),
      bd = s.boundary,
      xs = bd.map(p => p[0]),
      ys = bd.map(p => p[1]),
      L = [];
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 1)
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) {
        if (!GBREGELN.inP([x, y], bd)) continue;
        let d = GBREGELN.polyDist(
          [
            [x, y],
            [x + 0.01, y],
            [x, y + 0.01],
          ],
          bd
        );
        for (const b of s.buildings)
          d = Math.min(
            d,
            GBREGELN.inP([x, y], b.foot)
              ? 0
              : GBREGELN.polyDist(
                  [
                    [x, y],
                    [x + 0.01, y],
                    [x, y + 0.01],
                  ],
                  b.foot
                )
          );
        if (d < 3.2) continue;
        const w = GBREGELN.check([{ id: 1, typ, x, y, az: GBLAGE.lies(270), B }], s, { plants: [] }).filter(
          e => e.lvl === 'warn'
        ).length;
        if (!w) L.push([x, y, d]);
      }
    L.sort((a, b) => b[2] - a[2]);
    const O = [];
    for (const p of L) if (O.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > 5)) O.push(p);
    return O.slice(0, n);
  }
  // ---------------------------------------------------------------- the shelves ----------------------------------------------------------------
  // every card of every shelf: { fach, ort, gruppe, i, name, auch, art }
  // (v26: one card stands for a kind of thing – „8 Arten“ on it opens the strip with all of them; here every one of them is listed for itself)
  async function regale(nur) {
    const L = [];
    for (const F of GGORD.FACH.filter(f => !nur || nur === f.id))
      for (const ort of F.id === 'dinge' ? ['draussen', 'drinnen'] : ['']) {
        await regal(F.id, ort);
        const lang = q('#ggbib .gg-liste').classList.contains('kacheln'),
          G = qa('#ggbib .gg-liste h5[data-gruppe]').map(h => h.dataset.gruppe);
        for (const g of G.length ? G : ['']) {
          await gruppe(F.id, ort, g, lang);
          for (let i = 0; i < karten(g).length; i++) {
            const n = q('.gg-arten-n', karten(g)[i]),
              name = (q('b', karten(g)[i]) || { textContent: '?' }).textContent;
            if (!n) continue;
            for (const a of await streifen(g, i))
              L.push({ fach: F.id, ort, gruppe: g, lang, i, art: a.dataset.key, name: name + ' · ' + a.textContent });
          }
          if (q('#ggbib .gg-arten')) {
            GG.bibliothek.arten && klick(q('#ggbib .gg-arten-n.on'));
            await ruhe(1);
          }
          karten(g).forEach((c, i) => {
            const b = q('b', c);
            L.push({ fach: F.id, ort, gruppe: g, lang, i, name: b ? b.textContent : '?' });
            if (q('.gg-auch', c))
              L.push({
                fach: F.id,
                ort,
                gruppe: g,
                lang,
                i,
                auch: true,
                name: (b ? b.textContent : '?') + ' (' + q('.gg-auch', c).textContent + ')',
              });
          });
        }
      }
    return L;
  }
  async function regal(fach, ort) {
    const k = q(`#ggbib .gg-regale [data-fach="${fach}"]`),
      // (a slow browser writes the shelf a few pictures later: nothing is read before it stands there)
      steht = async f => {
        for (let i = 0; i < 60 && !f(); i++) await bildDa();
      };
    if (!k) return fund('Regal fehlt', fach);
    // (while the garden is enjoyed the shelves are put away: they too show again what they should when that ends)
    if (window.GGGENUSS && GGGENUSS.an) {
      GGGENUSS.ende();
      await steht(() => !GGGENUSS.an);
      await ruhe(2);
    }
    // (folded – on foot, in a narrow window, beside two others – the library keeps what it showed last: V64)
    if (q('#ggbib.zu')) {
      klick(q('#ggbib [data-bib=auf]'));
      await ruhe(1);
    }
    klick(k);
    await ruhe(1);
    await steht(() => q('#ggbib').dataset.fach === fach);
    await ruhe(1);
    if (ort && GG.bibliothek.fachId === 'dinge') {
      klick(`#ggbib .gg-ort [data-ort="${ort}"]`);
      await steht(() => !!q(`#ggbib .gg-ort [data-ort="${ort}"].on`));
      await ruhe(1);
    }
    if (GG.bibliothek.gruppe) {
      klick(`#ggbib .gg-regale [data-fach="${fach}"]`);
      await ruhe(1);
    }
  }
  const karten = g => {
    if (!g) return qa('#ggbib .gg-liste .gg-card');
    const h = qa('#ggbib .gg-liste h5[data-gruppe]').find(e => e.dataset.gruppe === g);
    return h && h.nextElementSibling ? qa('.gg-card', h.nextElementSibling) : [];
  };
  async function gruppe(fach, ort, g) {
    if (!g) return;
    const h = () => qa('#ggbib .gg-liste h5[data-gruppe]').find(e => e.dataset.gruppe === g);
    // (while a building is chosen the shelf for indoors shows what fits into it: no beds in a tool shed. Let go, all of it is there again)
    if (!h() && GG.sel) {
      GG.waehle(null);
      await ruhe(3);
    }
    if (!h()) await regal(fach, ort);
    for (let i = 0; i < 60 && !h(); i++) await bildDa();
    if (!h())
      return fund(
        'Gruppe fehlt',
        fach + ' / ' + g,
        JSON.stringify([
          ort,
          GG.bibliothek.fachId,
          (q('#ggbib .gg-ort .on') || {}).textContent,
          (q('#ggbib input') || {}).value,
          qa('#ggbib .gg-liste h5[data-gruppe]').map(e => e.dataset.gruppe),
        ])
      );
    if (h().classList.contains('zu')) {
      klick(h());
      await ruhe(1);
    }
  }
  // the variants of a card, opened under it
  async function streifen(g, i) {
    const c = () => karten(g)[i],
      da = () => c() && q(`#ggbib .gg-arten[data-fam="${c().dataset.fam}"]`);
    if (!da()) {
      klick(q('.gg-arten-n', c()));
      await ruhe(1);
      for (let k = 0; k < 60 && !da(); k++) await bildDa();
    }
    return da() ? qa('.gg-art', da()) : [];
  }
  async function karteVon(e) {
    if (GG.bibliothek.fachId !== e.fach || (e.ort && !q(`#ggbib .gg-ort [data-ort="${e.ort}"].on`)))
      await regal(e.fach, e.ort);
    await gruppe(e.fach, e.ort, e.gruppe);
    for (let i = 0; i < 60 && !karten(e.gruppe)[e.i]; i++) await bildDa();
    const c = karten(e.gruppe)[e.i];
    if (c && e.art) {
      const art = async () => (await streifen(e.gruppe, e.i)).find(a => a.dataset.key === e.art);
      let a = await art();
      // (a long strip shows one part of it – Laub, Nadel, Obst, Strauch –, the one used last)
      for (let k = 0; !a && k < qa('#ggbib .gg-arten-t [data-teil]').length; k++) {
        klick(qa('#ggbib .gg-arten-t [data-teil]')[k]);
        await ruhe(1);
        a = await art();
      }
      return a;
    }
    return c && e.auch ? q('.gg-auch', c) : c;
  }
  // ---------------------------------------------------------------- one card, everything once ----------------------------------------------------------------
  const neuIds = v => GBAU.state.items.map(e => e.id).filter(id => !v.has(id));
  async function setzeHin(ort, wo) {
    const a = GG.armiert;
    if (!a) return 'nicht in der Hand';
    const v = new Set(GBAU.state.items.map(e => e.id)),
      p0 = GPLAN.state.items.length,
      T = a.art === 'bau' ? GBKAT.typ(a.id) : null,
      // (v27-zusammen: a tree of today is no thing of the draft – not seen as set, it was set a second time beside it, and one „Rückgängig“ took back one of two)
      heute = () => ((SITEPLAN.siteState().heute || {}).baum || []).length,
      h0 = heute(),
      da = () => neuIds(v).length || GPLAN.state.items.length > p0 || heute() > h0;
    klickBild(pix(ort[0], ort[1]));
    await ruhe(1);
    if (da()) return neuIds(v);
    // staked out (a second corner) or drawn by hand (a line, closed with a click on Enter)
    if (T && T.frei && window.GGZEICHNEN) {
      const F = T.frei === 'flaeche',
        W = F
          ? [
              [0, 0],
              [3, 0.4],
              [3.4, 2.6],
              [0.6, 3],
            ]
          : [
              [0, 0],
              [1.6, 0.8],
              [3.2, 0.6],
              [4.6, 1.8],
            ];
      for (const [dx, dy] of W.slice(1)) {
        klickBild(pix(ort[0] + dx, ort[1] + dy));
        await ruhe(1);
      }
      taste('Enter');
      await ruhe(1);
      if (da()) return neuIds(v);
    }
    klickBild(pix(ort[0] + 2.4, ort[1] + 1.8));
    await ruhe(1);
    if (!da()) {
      taste('Enter');
      await ruhe(1);
    }
    return da() ? neuIds(v) : null;
  }
  const schalterVon = w =>
    qa('button, summary, input, select, [role=button]', w).filter(
      e => !e.disabled && !e.closest('[hidden]') && e.type !== 'file'
    );
  // which buttons of a panel lead somewhere else or end the thing: they are pressed last, each with a way back
  const WEG = /data-gb=del|data-eig=zu|data-gb=desel/,
    JE = new Map(); // how many things a button was pressed on
  async function knoepfe(ort, wo, opt = {}) {
    const sel = GG.sel && { ...GG.sel };
    if (!sel) return 0;
    let n = 0;
    const getan = new Set();
    // (the panel is written anew after every change: the next button is looked up by its name)
    for (let runde = 0; runde < (opt.max || 90); runde++) {
      if (!GG.sel || GG.sel.art !== sel.art || GG.sel.id !== sel.id) {
        GG.waehle(sel.art, sel.id);
        await ruhe(1);
      }
      const box = q('#ggeig');
      if (!box || box.hidden) break;
      // (a button that did its work on `je` other things already – the sixth house painted red – is passed over)
      const e = schalterVon(box).find(x => {
        const k = schluessel(x);
        return !getan.has(k) && !WEG.test(k) && (JE.get(k) || 0) < (opt.je || 4);
      });
      if (!e) break;
      const k = schluessel(e);
      getan.add(k);
      JE.set(k, (JE.get(k) || 0) + 1);
      const vor = stand(),
        an0 = GG.ansichtNow(),
        u0 = GBAU.ui.undo.length;
      tu(`${wo}: ${name(e)}`);
      n++;
      const t0 = performance.now();
      if (e.localName === 'input' && /number|range/.test(e.type)) {
        const lo = parseFloat(e.getAttribute('min')),
          hi = parseFloat(e.getAttribute('max')),
          V = [hi, lo, hi + 5, '', 'abc', (lo + hi) / 2];
        for (const w of opt.kurz ? V.slice(0, 2) : V) {
          const f = finde(q('#ggeig'), k),
            v0 = stand();
          if (!f) break;
          f.value = w;
          f.dispatchEvent(new Event('input', { bubbles: true }));
          f.dispatchEvent(new Event('change', { bubbles: true }));
          await ruhe(1);
          pruefe(wo + ' ' + name(e) + ' = ' + w);
          // (what was not a number is written over two pictures later: gg/gg_rahmen.js)
          const gilt = v => v >= lo - 1e-6 && v <= hi + 1e-6;
          for (let i = 0; i < 12 && !gilt(parseFloat((finde(q('#ggeig'), k) || {}).value)); i++) await bildDa();
          const g = finde(q('#ggeig'), k);
          // (the field shows a number inside its limits again; one with a word in it, „eigene Summe“, may be empty)
          if (g && Number.isFinite(lo) && Number.isFinite(hi) && !(g.value === '' && g.placeholder)) {
            const z = parseFloat(g.value);
            if (!(z >= lo - 1e-6 && z <= hi + 1e-6))
              fund(
                'Feld zeigt keine gültige Zahl',
                wo + ' ' + name(e) + ' ← ' + w,
                'zeigt ' + g.value + ', erlaubt ' + lo + ' … ' + hi
              );
          }
          if (stand() !== v0) await rund(v0, wo + ' ' + name(e) + ' = ' + w, true);
        }
      } else if (e.localName === 'select') {
        for (const o of qa('option', e).slice(0, 4)) {
          const f = finde(q('#ggeig'), k),
            v0 = stand();
          if (!f) break;
          f.value = o.value;
          f.dispatchEvent(new Event('change', { bubbles: true }));
          await ruhe(1);
          pruefe(wo + ' ' + name(e) + ' = ' + o.value);
          if (stand() !== v0) await rund(v0, wo + ' ' + name(e) + ' = ' + o.value, true); // (each choice is a step)
        }
      } else e.click();
      // (worked out for a moment, then every machine stands elsewhere: a person sees that and waits)
      if (e.dataset.gw === 'gut')
        for (
          let i = 0;
          i < 150 && stand() === vor && !H.gesagt().some(t => /Reihenfolge der Arbeit|schon gut/.test(t));
          i++
        )
          await warte(100);
      await ruhe(1);
      const ms = performance.now() - t0;
      if (ms > 1500) H.teuer.push([Math.round(ms), wo + ' ' + name(e)]);
      pruefe(wo + ' ' + name(e));
      // it led somewhere: a window, a stage, another view, another draft → back with Esc
      if (
        GG.ansichtNow() !== an0 ||
        !GG.on ||
        HUD.open ||
        GG.armiert ||
        [...offen()].some(x => !RUHIG.has(x) && !NEBENHER.test(x) && x !== 'ggpop')
      ) {
        await lande();
        pruefe(wo + ' ' + name(e) + ' (offen)');
        await esc(wo + ' ' + name(e));
        if (!GG.on || GG.ansichtNow() !== an0) await schau(ort);
      }
      const nach = stand();
      // (nothing changed, and yet a step: „Rückgängig“ would do nothing)
      if (nach === vor && e.localName === 'button' && GBAU.ui.undo.length > u0)
        fund('leerer Schritt in Rückgängig', wo + ' ' + name(e));
      if (nach !== vor) {
        await rund(vor, wo + ' ' + name(e), true);
        // whatever it was: the next button starts from the thing as it was set
        if (stand() !== vor)
          while (stand() !== vor && GG.verlauf && GBAU.ui.undo.length && n < 400) if (!GBAU.undo()) break;
      }
      if (sel.art === 'bau' && !item(sel.id)) {
        fund('Das Gewählte ist nach Rückgängig weg', wo + ' ' + name(e));
        break;
      }
    }
    return n;
  }
  const schluessel = e =>
    e.localName +
    Object.entries(e.dataset || {})
      .map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}=${v}]`)
      .join('') +
    (Object.keys(e.dataset || {}).length
      ? ''
      : (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40)) +
    // (equal buttons in different sections are different ones)
    '@' +
    ((e.closest('[data-teil]') || { dataset: {} }).dataset.teil || '');
  const finde = (box, k) => (box ? schalterVon(box).find(x => schluessel(x) === k) : null);

  // a ready garden is worked out in slices and comes a moment later, whatever one does meanwhile
  async function gartenDa(vor) {
    for (let i = 0; i < 600 && stand() === vor && !GG.sel && !GG.fenster; i++) await warte(100);
    await lande();
  }
  const sagNichts = () => {
    const t = q('#toast');
    if (t) t.textContent = '';
    H.gesagt().length = 0;
  };
  // a thing for indoors in the hand: a hut is put there first, the thing set into it, pushed, turned, everything in its properties once, taken out again
  async function imHaus(ort, wo, opt, K) {
    const d = GG.armiert.id,
      id = GBAU.add('laube', ort[0], ort[1], { o: { w: 4.6, d: 4 } }),
      liste = () => (item(id) && GBAU.built(item(id)).innen ? GBAU.built(item(id)).innen.liste : []);
    await ruhe(3);
    await schau(ort);
    if (!GG.armiert || GG.armiert.id !== d) GG.arm('moebel', d);
    await ruhe(1);
    const n0 = liste().length,
      v0 = stand(),
      z = GB3D.LIVE.get(id).group.position.y + GBAU.built(item(id)).innen.raum.zf;
    tu('ins Haus setzen');
    klickBild(pix(ort[0] + 0.7, ort[1] + 0.4, z));
    await ruhe(2);
    pruefe(wo + ' im Haus');
    if (liste().length !== n0 + 1)
      return void fund('lässt sich auch im Haus nicht setzen', wo, n0 + ' → ' + liste().length);
    K.haus = 1;
    await rund(v0, 'ins Haus setzen: ' + wo);
    await escTaste();
    const i = liste().findIndex((e, j) => j === liste().length - 1 && e.d === d);
    if (i < 0) return void fund('steht nicht als Letztes in der Liste', wo);
    const wahl = async () => {
      GG.waehle('moebel', id + ':' + i);
      await ruhe(1);
    };
    for (const t of ['r', 'ArrowLeft', 'ArrowUp']) {
      await wahl();
      const v = stand();
      tu('im Haus: Taste ' + t);
      taste(t);
      await ruhe(1);
      pruefe(wo + ' im Haus, Taste ' + t);
      if (liste().length !== n0 + 1) fund('verschwindet im Haus', wo + ', Taste ' + t);
      await rund(v, 'im Haus, Taste ' + t + ': ' + wo);
    }
    await wahl();
    if (GG.sel && GG.sel.art === 'moebel') K.n += await knoepfe(ort, wo + ' (im Haus)', { ...opt, max: 16 });
    if (liste().length > n0) {
      await wahl();
      const v = stand();
      tu('im Haus: Entf');
      taste('Delete');
      await ruhe(1);
      if (liste().length !== n0) fund('Entf nimmt es nicht aus dem Haus', wo, n0 + ' ≠ ' + liste().length);
      await rund(v, 'aus dem Haus nehmen: ' + wo);
    }
  }
  async function karte(e, ort, opt = {}) {
    const wo = [e.fach, e.ort, e.gruppe, e.name].filter(Boolean).join(' / ');
    const K = { ...e, n: 0 };
    H.karten.push(K);
    const c = await karteVon(e);
    if (!c) return fund('Karte fehlt', wo);
    const leer = stand(),
      entw0 = GBAU.state.entw.cur;
    tu('Karte ' + wo);
    klick(c);
    await ruhe(2);
    if (e.fach === 'gaerten') await gartenDa(leer);
    pruefe(wo);
    K.art = GG.armiert
      ? GG.armiert.art + ':' + GG.armiert.id
      : GG.sel
        ? 'gewählt ' + GG.sel.art + ':' + GG.sel.id
        : GBAU.state.entw.cur !== entw0
          ? 'Entwurf'
          : '–';
    let ids = null;
    if (GG.armiert) {
      await schau(ort);
      tu('setzen bei ' + ort.slice(0, 2).join(' / '));
      sagNichts();
      ids = await setzeHin(ort, wo);
      await lande();
      pruefe(wo + ' gesetzt');
      K.gesetzt = Array.isArray(ids) ? ids.length : ids;
      if (stand() !== leer) await rund(leer, 'setzen: ' + wo);
      else {
        // (what belongs on a wall, a ceiling, into a room says so)
        K.gesagt = H.gesagt()
          .filter(t => t)
          .slice(-1)[0];
        if (!K.gesagt) fund('lässt sich nicht setzen, und niemand sagt warum', wo, K.art);
        if (GG.armiert && GG.armiert.art === 'moebel') await imHaus(ort, wo, opt, K);
      }
      await escTaste();
      if (GG.armiert) await escTaste();
      if (GG.armiert) fund('bleibt nach zweimal Esc in der Hand', wo);
    } else if (stand() !== leer) {
      await lande();
      pruefe(wo + ' fertig');
      await rund(leer, wo);
    } else if (!GG.sel) {
      // a window, a panel of its own, a corner held at the pointer
      await lande();
      pruefe(wo + ' (offen)');
    }
    if (opt.bild) {
      GAME.shot();
      pruefe(wo + ' gezeichnet');
    }
    // the thing itself: dragged, turned, everything in its properties once
    const it = Array.isArray(ids) && ids.length === 1 ? item(ids[0]) : null;
    if (it) {
      if (!GG.sel || GG.sel.id !== it.id) {
        GG.waehle('bau', it.id);
        await ruhe(1);
      }
      const T = GBKAT.typ(it.typ),
        v1 = stand(),
        p0 = [item(it.id).x, item(it.id).y];
      tu(`ziehen ${it.typ} um 2 / 1 m`);
      const z = (KERN.ground(p0[0], p0[1]) || 0) + 0.05;
      await zieh(pix(p0[0], p0[1], z), pix(p0[0] + 2, p0[1] + 1, z));
      pruefe(wo + ' gezogen');
      const j = item(it.id);
      if (!j) fund('beim Ziehen verschwunden', wo);
      else if (j.x === p0[0] && j.y === p0[1] && !(T && (T.ufer || T.anbau))) K.zug = 'steht';
      else await rund(v1, 'ziehen: ' + wo);
      if (item(it.id)) {
        GG.waehle('bau', it.id);
        await ruhe(1);
        const v2 = stand(),
          az0 = item(it.id).az;
        tu('Taste R');
        taste('r');
        await ruhe(1);
        pruefe(wo + ' gedreht');
        if (item(it.id) && item(it.id).az === az0 && !(T && (T.ufer || T.anbau || T.anWand))) K.dreh = 'steht';
        await rund(v2, 'drehen: ' + wo);
      }
      if (item(it.id)) {
        GG.waehle('bau', it.id);
        await ruhe(1);
        K.n += await knoepfe(ort, wo, opt);
        if (opt.bild) {
          GAME.shot();
          pruefe(wo + ' nach den Knöpfen gezeichnet');
        }
      }
      if (item(it.id)) {
        GG.waehle('bau', it.id);
        await ruhe(1);
        const v3 = stand();
        tu('Entf');
        taste('Delete');
        await ruhe(1);
        pruefe(wo + ' gelöscht');
        // (a corner of the line was chosen: that goes first, the line with the next)
        let mal = 1;
        for (; mal < 4 && item(it.id) && stand() !== v3; mal++) {
          GG.waehle(null);
          GG.waehle('bau', it.id);
          taste('Delete');
          await ruhe(1);
        }
        if (item(it.id)) fund('Entf löscht nicht', wo, JSON.stringify([GG.sel, GG.ansichtNow(), item(it.id)]));
        else if (mal === 1) await rund(v3, 'löschen: ' + wo);
      }
    } else if (GG.sel && opt.auswahl !== false) K.n += await knoepfe(ort, wo, opt);
    else if (GPLAN.state.items.length && GPLAN.ui.sel >= 0) K.n += await knoepfe(ort, wo, opt);
    await esc(wo);
    await neuAnfang();
    pruefe(wo + ' aufgeräumt');
    return K;
  }
  // ---------------------------------------------------------------- a window: opened, every button in it once, closed with Esc ----------------------------------------------------------------
  // what a button may not do here: print, download, choose a file, leave the mode
  const LASS = /drucken|herunterladen|als datei|sichern|datei|beenden|hauptmen|vollbild/i;
  const fensterDa = () =>
    [...offen()]
      .filter(k => !RUHIG.has(k) && (k === 'ggeig' || !NEBENHER.test(k)))
      .map(k => (k.includes('.') ? null : document.getElementById(k)))
      .filter(Boolean);
  async function fenster(auf, wo, opt = {}) {
    const an0 = GG.ansichtNow(),
      wurzeln = () => {
        const L = fensterDa();
        if (GG.fenster) L.push(q('#ggpop'));
        return L;
      },
      vor = stand();
    tu('öffnen: ' + wo);
    auf();
    await ruhe(2);
    await lande();
    pruefe(wo + ' offen');
    const war = wurzeln().map(e => e.id);
    let n = 0;
    const getan = new Set();
    for (let i = 0; i < (opt.max || 60); i++) {
      let e = null;
      for (const w of wurzeln())
        if ((e = schalterVon(w).find(x => !getan.has(w.id + schluessel(x)) && sichtbar(x)))) break;
      if (!e) {
        // the last button closed it: open again, there may be more
        if (!wurzeln().length && n && n !== opt._n) {
          opt._n = n;
          auf();
          await ruhe(2);
          await lande();
          if (wurzeln().length) continue;
        }
        break;
      }
      const w = wurzeln().find(x => x.contains(e));
      getan.add(w.id + schluessel(e));
      if (LASS.test((e.textContent || '') + ' ' + (e.title || ''))) continue;
      tu(`${wo}: ${name(e)}`);
      n++;
      const t0 = performance.now();
      if (e.localName === 'input' && /number|range/.test(e.type)) {
        for (const v of [e.getAttribute('max'), e.getAttribute('min')]) {
          if (v == null) continue;
          e.value = v;
          for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true }));
          await ruhe(1);
        }
      } else if (e.localName === 'input' && !/checkbox|radio|button/.test(e.type)) {
        e.value = 'Probe';
        for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true }));
      } else if (e.localName === 'select') {
        const o = qa('option', e).slice(-1)[0];
        if (o) e.value = o.value;
        e.dispatchEvent(new Event('change', { bubbles: true }));
      } else e.click();
      await ruhe(2);
      await lande();
      const ms = performance.now() - t0;
      if (ms > 1500) H.teuer.push([Math.round(ms), wo + ' ' + name(e)]);
      pruefe(wo + ' ' + name(e));
      if (!GG.on) {
        KERN.scenario('gartenbau').run();
        await ruhe(4);
        break;
      }
    }
    await esc(wo);
    if (GG.ansichtNow() !== an0) {
      GG.ansicht(an0);
      await lande();
    }
    return { wo, war, n, geaendert: stand() !== vor };
  }
  // what is alive: scene objects, geometries, textures, programs, listeners
  // … and where it hangs: the things of the scene by the first two names above them (what has grown tells who keeps it)
  function wovon() {
    const M = {};
    for (const a of GAME.scene.children)
      for (const b of a.children.length > 3 ? a.children : [a]) {
        let n = 0;
        b.traverse(() => n++);
        const k = ((a.name || a.type) + ' / ' + (b === a ? '' : b.name || b.type)).replace(/\d+/g, '#');
        M[k] = (M[k] || 0) + n;
      }
    return M;
  }
  function zaehl() {
    let n = 0,
      netze = 0;
    // (the six of the building crew and the animals of the hour are kept once they were there: who comes is chance, not something left behind)
    const geh = o => {
      if (/^(bautrupp|tier|tierchen)\b/.test(o.name)) return;
      n++;
      if (o.isMesh) netze++;
      o.children.forEach(geh);
    };
    geh(GAME.scene);
    const I = GAME.R.info;
    return {
      objekte: n,
      netze,
      geometrien: I.memory.geometries,
      texturen: I.memory.textures,
      programme: (I.programs || []).length,
      elemente: qa('*').length,
    };
  }
  // the garden of today as it was when the test began
  let HEUTE = '';
  // lass: the plan that was loaded stays
  async function start(lass = false) {
    if (!GG.on) KERN.scenario('gartenbau').run();
    for (let i = 0; i < 40 && !(GG.on && GPLAN.ready); i++) await ruhe(3);
    await lande();
    // „Was ist neu?“ comes by itself a moment later and takes the first Esc: seen and closed
    if (window.GGNEU) {
      if (!GGNEU.offen) GGNEU.zeige();
      taste('Escape');
      if (GGNEU.offen) fund('„Was ist neu?“ geht mit Esc nicht zu', 'beim Start');
      GGNEU.zu();
    }
    HEUTE = lass ? '' : JSON.stringify(SITEPLAN.siteState());
    if (!lass) await neuAnfang();
    await ruhe(3);
    RUHIG = offen();
    KONS.length = 0;
    H.extern();
    return { an: GG.on, fertig: GPLAN.ready, da: [...RUHIG] };
  }
  Object.assign(H, {
    start,
    fenster,
    fensterDa,
    stand,
    pruefe,
    rund,
    ruhe,
    lande,
    schritt,
    pix,
    zeiger,
    klickBild,
    zieh,
    taste,
    klick,
    esc,
    neuAnfang,
    schau,
    plaetze,
    regale,
    regal,
    gruppe,
    karteVon,
    gleich,
    karte,
    knoepfe,
    imHaus,
    gartenDa,
    erst,
    offen,
    zaehl,
    wovon,
    fund,
    tu,
    item,
    setzeHin,
    name,
    qa,
    q,
    warte,
    KONS,
    schalterVon,
    sichtbar,
  });
  Object.defineProperty(H, 'ruhig', { get: () => RUHIG });
  // what stands open and is a window
  H.rest = () => [...offen()].filter(k => !(RUHIG && RUHIG.has(k)) && !NEBENHER.test(k));
  return H;
})();
