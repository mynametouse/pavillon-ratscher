// ===================== natur-tagebuch: the building diary of the garden mode (GGTAGEBUCH) =====================
// Falko, 23.12.2026 (clicked): „Bautagebuch – Echte Fotos am selben Standpunkt neben dem Modell, nur in deinem Browser“. A notebook over the
// garden: a page a day with a photo, a few words, the weather, hours and costs, and which building it was about. A photo gets the place it was taken
// from (gg/gg_tagebuch_blick.js), stands there beside the model of today and beside „so soll es werden“, and beside the next photos from the same
// spot. Hours and costs add up per building next to what the plan estimates. Everything is kept in this browser (gg/gg_tagebuch_speicher.js), pictures
// at most 1600 px large and drawn anew, so without anything the camera wrote into them; nothing is sent anywhere; the place in a photo's notes is not
// read. The whole diary goes into one file and comes back from it (gg/gg_tagebuch_datei.js).
//   GGTAGEBUCH.oeffne({ seite?: 'blatt' | 'reihen' | 'summe', id?, neu? }) · .zu() · .neu({ bau?, sp? }) → id · .fotos(files, { id?, sp?, bau? }) → Promise
//   GGTAGEBUCH.standpunkte()  those in use with their photos, cameras in the garden as it is shown      .vergleiche(sp, i?) the stage for one
//   GGTAGEBUCH.fuerBau(sel)   the sums of a chosen building (the properties)       .an · .speicher · .U (tests)
import { $, QS, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GERAET } from '../boot/geraet.js';
import { LAGE } from '../core/gartenrahmen.js';
import { HUD } from '../game/hud.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBLATT } from '../gbau/gb_blatt.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GGAR } from './gg_ansicht_rein.js';
import { GGPROJEKTE } from './gg_projekte.js';
import { GGTBKAM } from './gg_tagebuch_kamera.js';
import { GGTBREIN as R } from './gg_tagebuch_rein.js';
import { GGTBDATEI } from './gg_tagebuch_datei.js';
import { GGTBSPEICHER } from './gg_tagebuch_speicher.js';
import { GGTBHEFT } from './gg_tagebuch_heft.js';
import { GGTBBLICK } from './gg_tagebuch_blick.js';
import { GGORD } from './gg_ordnung.js';
export const GGTAGEBUCH = (() => {
  const L = GGTBSPEICHER.mach();
  const MAX = 1600,
    KLEIN = 420;
  const U = {
    auf: false,
    el: null,
    q: {},
    seite: 'blatt',
    id: null, // the entry shown
    foto: 0, // which of its photos
    edit: null, // { id, neu, alt: the entry before, zeitHand }
    warn: '',
    sagt: null, // { text, knopf, tu, t }
    laedt: 0, // photos on their way in
    html: {},
    urls: new Map(),
    halbe: new Map(), // photos whose place was begun and broken off: the spots set so far
    gross: null, // the photo shown large
    bereit: null,
    sichT: 0,
    n: 0,
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_tagebuch', e);
      return d;
    }
  };
  const PRIVAT =
    'Alles bleibt in diesem Browser: Nichts wird hochgeladen, Ortsdaten aus den Fotos werden weder gelesen noch gespeichert.';

  // ---------------- small drawings ----------------
  const LINIE = {
    buch: '<path d="M3 2.8h8.4c.9 0 1.6.7 1.6 1.6v8.8H4.4A1.4 1.4 0 0 1 3 11.8z"/><path d="M3 11.8a1.4 1.4 0 0 1 1.4-1.4H13M6 5.5h4"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    plus: '<path d="M8 3v10M3 8h10"/>',
    links: '<path d="M9.8 3 4.8 8l5 5"/>',
    rechts: '<path d="M6.2 3l5 5-5 5"/>',
    kamera: '<path d="M2 5.6h2.6L5.7 4h4.6l1.1 1.6H14v7.2H2z"/><circle cx="8" cy="9" r="2.4"/>',
    stift: '<path d="M3 13l.7-3L10.9 2.8l2.3 2.3L6 12.3z"/><path d="M9.4 4.3l2.3 2.3"/>',
    korb: '<path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>',
    schloss: '<rect x="3.6" y="7" width="8.8" height="6.4" rx="1.2"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7"/>',
    schieber: '<rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="M8 2v12M5.8 8H4M10.2 8H12"/>',
    raus: '<path d="M8 9.5V2.5M5.3 5 8 2.4 10.7 5M3 9.5v3.6h10V9.5"/>',
    rein: '<path d="M8 2.5v7M5.3 7 8 9.6 10.7 7M3 9.5v3.6h10V9.5"/>',
    druck: '<path d="M4.5 6V2.5h7V6M4.5 11H2.8V6h10.4v5h-1.7"/><path d="M4.5 9.2h7v4.3h-7z"/>',
    // the weather
    sonne:
      '<circle cx="8" cy="8" r="2.8"/><path d="M8 1.6v1.5M8 12.9v1.5M1.6 8h1.5M12.9 8h1.5M3.5 3.5l1 1M11.5 11.5l1 1M3.5 12.5l1-1M11.5 4.5l1-1"/>',
    heiter:
      '<circle cx="6" cy="5.8" r="2.1"/><path d="M6 1.8v1M2 5.8h1M3.2 3l.7.7M8.8 3l-.7.7"/><path d="M5.2 13h6a2.3 2.3 0 0 0 .2-4.6 3.2 3.2 0 0 0-6.1.7A2 2 0 0 0 5.2 13z"/>',
    bedeckt: '<path d="M4.4 12.3h7.2a2.6 2.6 0 0 0 .2-5.2 3.8 3.8 0 0 0-7.3.9 2.2 2.2 0 0 0-.1 4.3z"/>',
    regen:
      '<path d="M4.4 9.6h7.2a2.5 2.5 0 0 0 .2-5 3.7 3.7 0 0 0-7.1.8 2.1 2.1 0 0 0-.3 4.2z"/><path d="M5.4 11.4l-.7 2M8.3 11.4l-.7 2M11.2 11.4l-.7 2"/>',
    gewitter:
      '<path d="M4.4 9.2h7.2a2.5 2.5 0 0 0 .2-5 3.7 3.7 0 0 0-7.1.8 2.1 2.1 0 0 0-.3 4.2z"/><path d="M8.6 9.4l-1.8 2.4h2.4L7.4 14.2"/>',
    wind: '<path d="M2 6h7.4a1.8 1.8 0 1 0-1.7-2.4M2 8.6h10a1.7 1.7 0 1 1-1.6 2.3M2 11.2h5"/>',
    nebel: '<path d="M2.5 4.6h11M3.8 7.2h8.4M2.5 9.8h11M4.6 12.4h6.8"/>',
    schnee: '<path d="M8 2v12M2.8 5l10.4 6M13.2 5 2.8 11M6.6 2.9 8 4.2l1.4-1.3M6.6 13.1 8 11.8l1.4 1.3"/>',
  };
  const ic = (n, s = 16) =>
    `<svg class="gg-ic" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINIE[n] || ''}</svg>`;

  // ---------------- the cameras: kept in the drawing's coordinates, used where the garden is shown ----------------
  const zurWelt = k => {
    const p = LAGE.nach(k.x, k.y);
    return { ...k, x: p[0], y: p[1], yaw: GGTBKAM.norm(k.yaw + GBLAGE.achse) };
  };
  const zurZeichnung = k => {
    const p = LAGE.zurueck(k.x, k.y);
    return { ...k, x: p[0], y: p[1], yaw: GGTBKAM.norm(k.yaw - GBLAGE.achse) };
  };

  // ---------------- what the plan has: for „welcher Bau“ and the estimate ----------------
  // (kept until the draft changes: every price in it is worked out for this, and the properties ask with each drawing)
  let planC = null;
  for (const k of ['gbau:geaendert', 'gbau:entwurf', 'gbau:modus']) KERN.on(k, () => (planC = null));
  const plan = () => planC || (planC = planNeu());
  function planNeu() {
    const D = safe(() => GGPROJEKTE.daten(), null);
    if (!D) return [];
    const Z = [];
    for (const F of [D.frueher, ...D.jahre, D.spaeter])
      for (const r of (F && F.dinge) || []) {
        const it = r.art === 'bau' ? GBAU.state.items.find(q => q.id === r.id) : null,
          p = it ? LAGE.zurueck(it.x, it.y) : null;
        Z.push({
          art: r.art === 'umbau' ? 'umbau' : 'bau',
          id: r.art === 'umbau' ? r.key + ':' + r.was : r.id,
          typ: r.typ || '',
          name: r.name,
          x: p ? p[0] : null,
          y: p ? p[1] : null,
          entw: r.art === 'umbau' ? '' : GBAU.state.entw.cur,
          std: r.std,
          alles: r.alles,
          eigen: GBPROJ.eigenes(r) ? r.eigen : r.alles,
          jahr: r.jahr,
        });
      }
    // two of the same name: a number tells them apart
    const n = {};
    for (const z of Z) if ((n[z.name] = (n[z.name] || 0) + 1) > 1) z.name += ' ' + n[z.name];
    return Z;
  }
  const heutige = () => safe(() => GBBEST.KEYS.map(k => ({ art: 'bestand', id: k, name: GBBEST.name(k) })), []);
  const istLeer = e => !e.titel && !e.text && !e.fotos.length && !e.stunden && !e.kosten && !e.wetter && !e.bau;
  // (a page begun and left empty – the browser closed meanwhile – is none)
  const alle = () => R.ordne(L.eintraege()).filter(e => !istLeer(e) || (U.edit && U.edit.id === e.id));
  const SP = () => {
    const E = alle();
    return R.reihen(E, L.standpunkte())
      .filter(q => q.R.length)
      .map(q => ({ id: q.s.id, name: q.s.name, kam: zurWelt(q.s.kam), tiefe: q.s.tiefe || null, R: q.R }));
  };

  // ---------------- the store ----------------
  function bereit() {
    if (!U.bereit)
      U.bereit = L.oeffne().then(r => {
        if (r.art === 'fluechtig') U.warn = 'weg';
        KERN.emit('ggtagebuch:geaendert', {});
        return r;
      });
    return U.bereit;
  }
  async function schreibe(W) {
    const r = await L.schreibe(W);
    const war = U.warn;
    U.warn = r.ok ? '' : r.grund;
    if (r.ok && W.bilder && !U.behalten) {
      U.behalten = true;
      L.behalte();
    }
    KERN.emit('ggtagebuch:geaendert', {});
    if (war !== U.warn) render();
    return r;
  }
  const url = async (id, klein) => {
    const k = id + (klein ? ':k' : '');
    if (U.urls.has(k)) return U.urls.get(k);
    const b = await L.bild(id, klein);
    if (!b) return '';
    if (U.urls.has(k)) return U.urls.get(k);
    const u = URL.createObjectURL(b);
    U.urls.set(k, u);
    // the large ones are let go of after a while (the small ones stay: there are few bytes in them)
    if (!klein) {
      const G = [...U.urls.keys()].filter(q => !q.endsWith(':k'));
      if (G.length > 40) {
        URL.revokeObjectURL(U.urls.get(G[0]));
        U.urls.delete(G[0]);
      }
    }
    return u;
  };
  window.addEventListener('beforeunload', e => {
    sichere(); // (the last letters typed)
    if (!L.offen()) return;
    e.preventDefault();
    e.returnValue = '';
  });
  // (a blink later: a page that is being left does not begin anything with the database any more – in Safari the next one would wait for it for ever, planer/laden.js)
  document.addEventListener('visibilitychange', () => document.hidden && setTimeout(sichere, 250));

  // ---------------- a photo comes in ----------------
  async function male(b, max, q) {
    const g = R.mass(b.width, b.height, max),
      c = document.createElement('canvas');
    c.width = g.w;
    c.height = g.h;
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.fillStyle = '#fff';
    x.fillRect(0, 0, g.w, g.h);
    x.drawImage(b.m || b, 0, 0, g.w, g.h);
    const blob = await new Promise(ja => c.toBlob(ja, 'image/jpeg', q));
    c.width = c.height = 0;
    return { blob, w: g.w, h: g.h };
  }
  async function lese(datei) {
    const kopf = new Uint8Array(await datei.slice(0, 393216).arrayBuffer()),
      D = R.bilddaten(kopf);
    let b = null;
    try {
      b = await createImageBitmap(datei);
    } catch (e) {
      b = await new Promise(ja => {
        const m = new Image(),
          u = URL.createObjectURL(datei);
        m.onload = () => ja({ width: m.naturalWidth, height: m.naturalHeight, m, close: () => URL.revokeObjectURL(u) });
        m.onerror = () => {
          URL.revokeObjectURL(u);
          ja(null);
        };
        m.src = u;
      });
    }
    if (!b || !b.width) return { fehler: D.art === 'heic' ? 'heic' : 'bild', name: datei.name };
    const gross = await male(b, MAX, 0.86),
      klein = await male(b, KLEIN, 0.8);
    // cut to another shape since: the lens says nothing any more
    const v = b.width / b.height,
      M = D.mass,
      heil = !M || Math.abs(M[0] / M[1] - v) < 0.02 * v || Math.abs(M[1] / M[0] - v) < 0.02 * v;
    if (b.close) b.close();
    if (!gross.blob) return { fehler: 'bild', name: datei.name };
    let tag = D.tag,
      zeit = D.zeit || '',
      von = D.von === 'aufnahme' ? 'foto' : 'datei';
    if (!tag) {
      const d = new Date(datei.lastModified || Date.now());
      tag = R.tagVon(d);
      zeit = R.zeitVon(d);
      von = 'datei';
    }
    return {
      f: { id: R.neueId('f'), w: gross.w, h: gross.h, b35: heil && D.b35 ? D.b35 : null, sp: null, kam: null, zeit },
      tag,
      zeit,
      von,
      bild: gross.blob,
      klein: klein.blob,
    };
  }
  const FEHLER = {
    heic: 'Das ist ein HEIC-Bild vom iPhone, das dieser Browser nicht öffnen kann. Am iPhone: Einstellungen, Kamera, Formate, „Maximale Kompatibilität“. Oder das Foto als JPEG schicken.',
    bild: 'lässt sich nicht als Bild öffnen.',
  };
  // files dropped or chosen: into the entry being written, else a page for each day the photos were taken on
  async function fotos(dateien, o = {}) {
    await bereit();
    const D = [...(dateien || [])].filter(Boolean).slice(0, 60);
    if (!D.length) return [];
    U.laedt += D.length;
    render();
    const B = [],
      boese = [];
    for (const d of D) {
      const r = await lese(d).catch(() => ({ fehler: 'bild', name: d.name }));
      if (r.fehler) boese.push(r);
      else B.push(r);
      U.laedt--;
      render();
    }
    if (boese.length)
      sage(
        boese[0].fehler === 'heic'
          ? FEHLER.heic
          : (boese.length > 1 ? boese.length + ' Dateien lassen' : '„' + (boese[0].name || 'Die Datei') + '“ lässt') +
              ' sich nicht als Bild öffnen.',
        null,
        null,
        9000
      );
    if (!B.length) return [];
    B.sort((a, b) => (a.tag + a.zeit < b.tag + b.zeit ? -1 : 1));
    await sichere(); // (what was typed meanwhile)
    const ziel = o.id ? L.eintrag(o.id) : U.edit ? L.eintrag(U.edit.id) : null,
      sp = o.sp || null,
      kam = sp && L.standpunkt(sp) ? L.standpunkt(sp).kam : null,
      ids = [];
    const dazu = (e, G) => {
      const frei = R.MAXFOTOS - e.fotos.length,
        N = G.slice(0, Math.max(0, frei));
      if (G.length > N.length) sage(`Auf eine Seite passen ${R.MAXFOTOS} Fotos.`);
      const n = {
        ...e,
        fotos: [...e.fotos, ...N.map(r => ({ ...r.f, sp, kam: kam ? { ...kam, fov: fovVon(r.f) || kam.fov } : null }))],
        geaendert: Date.now(),
      };
      return { n, bilder: N.map(r => ({ id: r.f.id, blob: r.bild, klein: r.klein })) };
    };
    if (ziel) {
      const q = dazu(ziel, B);
      // a page just begun takes the day of its first photo
      if (U.edit && U.edit.neu && !U.edit.zeitHand && !ziel.fotos.length) {
        q.n.tag = B[0].tag;
        q.n.zeit = B[0].zeit;
        U.edit.zeitVon = B[0].von;
      }
      U.foto = ziel.fotos.length;
      await schreibe({ eintraege: [R.eintrag(q.n)], bilder: q.bilder });
      ids.push(ziel.id);
    } else {
      const G = new Map();
      for (const r of B) G.set(r.tag, [...(G.get(r.tag) || []), r]);
      for (const [tag, F] of G) {
        const e = leer({ tag, zeit: F[0].zeit, bau: o.bau || null }),
          q = dazu(e, F);
        await schreibe({ eintraege: [R.eintrag(q.n)], bilder: q.bilder });
        ids.push(e.id);
      }
      U.seite = 'blatt';
      U.id = ids[0];
      U.foto = 0;
      if (ids.length === 1) schreibeAn(ids[0], true, B[0].von);
      else sage(`${ids.length} Seiten angelegt, für jeden Tag eine.`);
    }
    render();
    // „Foto von hier“: the camera of the standpoint is there already, two clicks set it right
    if (sp && kam && ids.length === 1 && B.length === 1)
      richte(
        ids[0],
        L.eintrag(ids[0]).fotos.findIndex(f => f.id === B[0].f.id)
      );
    return ids;
  }
  const fovVon = f => (f && f.b35 ? GGTBKAM.fov35(f.b35, f.w / f.h) : null);
  const leer = (o = {}) => {
    const t = Date.now();
    return {
      id: R.neueId('e'),
      tag: R.tagVon(),
      zeit: '',
      titel: '',
      text: '',
      wetter: '',
      grad: null,
      stunden: 0,
      kosten: 0,
      bau: null,
      fotos: [],
      angelegt: t,
      geaendert: t,
      ...o,
    };
  };
  function waehle(o = {}) {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*,.heic,.heif';
    i.multiple = !o.eins;
    i.hidden = true;
    i.dataset.ggTb = 'foto';
    i.addEventListener('change', () => {
      const F = [...(i.files || [])];
      i.remove();
      if (F.length) fotos(F, o);
    });
    document.body.appendChild(i);
    i.click();
  }

  // ---------------- writing on a page ----------------
  function schreibeAn(id, neu, zeitVon) {
    const e = L.eintrag(id);
    if (!e) return;
    U.edit = { id, neu: !!neu, alt: JSON.parse(JSON.stringify(e)), zeitVon: zeitVon || '', zeitHand: false, raus: [] };
    U.seite = 'blatt';
    U.id = id;
  }
  async function neu(o = {}) {
    await bereit();
    await fertig();
    const e = leer({ bau: R.bau(o.bau) || null });
    await schreibe({ eintraege: [R.eintrag(e)] });
    U.foto = 0;
    schreibeAn(e.id, true);
    U.edit.sp = o.sp || null;
    if (!U.auf) await oeffne({ seite: 'blatt', id: e.id });
    else render();
    const t = U.q.rechts && U.q.rechts.querySelector('[data-f="titel"]');
    if (t) t.focus({ preventScroll: true });
    return e.id;
  }
  // every change is kept at once (a moment after the last key): a page is never lost
  function aendere(id, w, sofort) {
    const e = jetzt(id);
    if (!e) return Promise.resolve();
    const n = R.eintrag({ ...e, ...w, geaendert: Date.now() });
    if (!n) return Promise.resolve();
    U.warte = { ...(U.warte || {}), [id]: n };
    clearTimeout(U.sichT);
    if (sofort) return sichere();
    U.sichT = setTimeout(sichere, 500);
    stand('…');
    return Promise.resolve();
  }
  async function sichere() {
    clearTimeout(U.sichT);
    const W = U.warte;
    U.warte = null;
    if (!W) return;
    const r = await schreibe({ eintraege: Object.values(W) });
    stand(r.ok ? 'gespeichert' : '');
  }
  const jetzt = id => (U.warte && U.warte[id]) || L.eintrag(id);
  function stand(t) {
    const s = U.q.rechts && U.q.rechts.querySelector('.gg-tb-stand');
    if (s) s.textContent = t;
  }
  // the page is written: it can be read
  async function fertig() {
    const E = U.edit;
    if (!E) return;
    await sichere();
    U.edit = null;
    if (E.raus.length) await schreibe({ ohne: E.raus });
    const e = L.eintrag(E.id);
    if (e && istLeer(e)) {
      await schreibe({ eintraege: [{ ...e, weg: Date.now(), geaendert: Date.now() }] });
      if (U.id === e.id) U.id = null;
    }
    render();
  }
  async function verwirf() {
    const E = U.edit;
    if (!E) return;
    clearTimeout(U.sichT);
    U.warte = null;
    U.edit = null;
    const e = L.eintrag(E.id);
    if (E.neu) {
      if (e && !istLeer(e)) await wirfWeg(E.id);
      else if (e) await schreibe({ eintraege: [{ ...e, weg: Date.now(), geaendert: Date.now() }] });
      U.id = null;
    } else {
      // photos added meanwhile go again
      const da = new Set(E.alt.fotos.map(f => f.id));
      await schreibe({
        eintraege: [{ ...E.alt, geaendert: Date.now() }],
        ohne: e ? e.fotos.filter(f => !da.has(f.id)).map(f => f.id) : [],
      });
    }
    render();
  }
  async function wirfWeg(id) {
    const e = L.eintrag(id);
    if (!e) return;
    const A = alle(),
      i = A.findIndex(q => q.id === id);
    if (U.edit && U.edit.id === id) U.edit = null;
    await schreibe({ eintraege: [{ ...e, weg: Date.now(), geaendert: Date.now() }] });
    const N = A.filter(q => q.id !== id);
    U.id = N.length ? N[Math.min(i, N.length - 1)].id : null;
    sage(`„${e.titel || R.datum(e.tag)}“ ist gelöscht.`, 'Zurückholen', async () => {
      const n = L.eintrag(id);
      if (!n) return;
      const z = { ...n, geaendert: Date.now() };
      delete z.weg;
      await schreibe({ eintraege: [z] });
      U.id = id;
      render();
    });
  }
  function sage(text, knopf, tu, ms) {
    U.sagt = { text, knopf: knopf || '', tu, t: performance.now() };
    clearTimeout(U.sagT);
    U.sagT = setTimeout(
      () => {
        U.sagt = null;
        render();
      },
      ms || (knopf ? 12000 : 5200)
    );
    if (!U.auf) toast(text, 5000);
    render();
  }

  // ---------------- the standpoint of a photo ----------------
  function richte(id, i) {
    const e = jetzt(id),
      f = e && e.fotos[i];
    if (!f) return;
    sichere();
    const S = SP(),
      alt = f.kam ? zurWelt(f.kam) : f.sp && S.find(s => s.id === f.sp) ? S.find(s => s.id === f.sp).kam : null,
      // the photo before it on the same day, or the building it is about, says where one stood
      nah = alt || naheBei(e),
      fov = fovVon(f),
      halb = U.halbe.get(f.id);
    // from the second photo of a place on: the one before it lies behind the new one (the nearest in time that has a camera of its own)
    const s0 = f.sp && S.find(q => q.id === f.sp),
      frueher = s0
        ? s0.R.filter(q => q.f.id !== f.id && q.f.kam).sort(
            (a, b) => Math.abs(R.tageZwischen(a.e.tag, e.tag)) - Math.abs(R.tageZwischen(b.e.tag, e.tag))
          )[0]
        : null;
    Promise.all([url(f.id), frueher ? url(frueher.f.id) : '']).then(([u, uF]) => {
      if (!u) return sage('Das Foto ist nicht mehr da.');
      verstecke(true);
      GGTBBLICK.finden({
        bild: u,
        w: f.w,
        h: f.h,
        tag: e.tag,
        zeit: f.zeit || e.zeit,
        fov: fov || 53,
        sicher: !!fov,
        start: halb ? halb.k : nah ? { ...nah, fov: alt && f.kam ? nah.fov : fov || nah.fov || 53 } : null,
        platz: !!(halb || alt),
        sp: f.sp,
        standpunkte: S,
        tiefe: s0 && s0.tiefe,
        entwurf: plan().some(p => p.art === 'bau'),
        frueher: uF
          ? { bild: uF, w: frueher.f.w, h: frueher.f.h, kam: zurWelt(frueher.f.kam), wort: R.kurz(frueher.e.tag) }
          : null,
        titel: e.titel || R.datum(e.tag),
        stand:
          halb ||
          (f.kam && f.paare ? { k: null, paare: f.paare.map(q => ({ ...q, p: punkt(LAGE.nach, q.p) })) } : null),
        ab: st => {
          // (broken off: the spots wait here until the page is closed)
          if (st) U.halbe.set(f.id, st);
          verstecke(false);
        },
        fertig: r => {
          U.halbe.delete(f.id);
          setzeStandpunkt(id, f.id, r).then(() => verstecke(false));
        },
      });
    });
  }
  const punkt = (dreh, p) => [...dreh(p[0], p[1]), p[2]];
  // eight metres before the building the page is about
  function naheBei(e) {
    const b = e.bau;
    let c = null,
      gr = 4;
    if (b && b.art === 'bestand') {
      const F = safe(() => GGTBBLICK.heute().filter(q => q.key === b.id), []);
      if (F.length) {
        const P = F.flatMap(q => q.foot);
        c = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
        gr = Math.max(...P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1])));
      }
    } else if (b && b.art === 'bau') {
      const p = R.finde(b, plan()),
        it = p && GBAU.state.items.find(q => q.id === p.id);
      if (it) c = [it.x, it.y];
    }
    if (!c) return null;
    const m = LAGE.nach(1, -8), // from the garden's middle
      w = Math.atan2(m[0] - c[0], m[1] - c[1]),
      d = gr + 7,
      x = c[0] + Math.sin(w) * d,
      y = c[1] + Math.cos(w) * d,
      z = KERN.ground ? KERN.ground(x, y) : 0;
    return {
      x,
      y,
      z: (Number.isFinite(z) ? z : 0) + 1.6,
      yaw: GGAR.yawTo(x, y, c[0], c[1]),
      pitch: -2,
      roll: 0,
      fov: 53,
    };
  }
  async function setzeStandpunkt(id, fid, r) {
    const e = jetzt(id);
    if (!e) return;
    const kam = R.kamera(zurZeichnung(r.kam)),
      W = { eintraege: [], standpunkte: [] },
      t = Date.now();
    let sp = r.sp && L.standpunkt(r.sp) && !L.standpunkt(r.sp).weg ? r.sp : null;
    if (!sp) {
      const s = R.standpunkt({ id: R.neueId('s'), name: r.name, kam, angelegt: t, geaendert: t });
      if (r.tiefe) s.tiefe = Math.round(r.tiefe * 10) / 10;
      sp = s.id;
      W.standpunkte.push(s);
    }
    W.eintraege.push(
      R.eintrag({
        ...e,
        fotos: e.fotos.map(f =>
          f.id === fid ? { ...f, sp, kam, paare: (r.paare || []).map(q => ({ ...q, p: punkt(LAGE.zurueck, q.p) })) } : f
        ),
        geaendert: t,
      })
    );
    U.warte = null;
    await schreibe(W);
    const n = R.reihe(alle(), sp).length;
    sage(
      n > 1
        ? `Das ist jetzt das ${n}. Foto von „${L.standpunkt(sp).name}“.`
        : `Standpunkt „${L.standpunkt(sp).name}“ gespeichert.`
    );
  }
  // the stage for all photos of a standpoint
  function vergleiche(sp, i) {
    const s = SP().find(q => q.id === sp);
    if (!s) return false;
    const war = U.auf;
    sichere();
    if (war) verstecke(true);
    document.body.dataset.ggtb = '1'; // (the keys are the diary's, the workplace is out of sight)
    const F = s.R.map(r => ({
      id: r.f.id,
      w: r.f.w,
      h: r.f.h,
      kam: r.f.kam ? zurWelt(r.f.kam) : s.kam,
      tag: r.e.tag,
      zeit: r.f.zeit || r.e.zeit,
      eid: r.e.id,
      i: r.i,
    }));
    return GGTBBLICK.vergleich({
      fotos: F,
      i: Number.isInteger(i) ? i : F.length - 1,
      hole: url,
      titel: s.name,
      tiefe: s.tiefe,
      zu: () => {
        if (war) return verstecke(false);
        delete document.body.dataset.ggtb;
      },
      neu: () => {
        if (!war) oeffne({ seite: 'blatt' });
        else verstecke(false);
        waehle({ sp });
      },
      hin: () => {
        zu();
        delete document.body.dataset.ggtb;
      },
      ausrichten: k => {
        if (!war) oeffne({ seite: 'blatt', id: F[k].eid });
        richte(F[k].eid, F[k].i);
      },
    });
  }

  // ---------------- on paper ----------------
  // a window on the click (a browser allows it only then); the pictures of the model for the standpoints are drawn now, one at a time
  async function drucke() {
    const w = window.open('', '_blank');
    if (!w) return sage('Der Browser hat das Fenster blockiert. Erlaube es für diese Seite, dann geht der Druck.');
    const schreib = h => {
      w.document.open();
      w.document.write(h);
      w.document.close();
    };
    safe(() =>
      schreib(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bautagebuch</title><p style="font:17px Georgia,serif;margin:20vh auto;text-align:center">Das Heft wird gesetzt …</p>'
      )
    );
    try {
      await sichere();
      const S = SP(),
        H = GGTBHEFT.plane({ eintraege: alle(), standpunkte: S, plan: plan() }),
        B = new Map(),
        soll = new Map();
      for (const id of H.bilder) {
        const b = await L.bild(id);
        if (b) B.set(id, URL.createObjectURL(b)); // (its own: the book lets go of its large pictures after a while)
      }
      for (const s of S.filter(q => q.R.length > 1)) {
        const f = s.R[0].f,
          u = safe(() => GGTBBLICK.modellbild(f.kam ? zurWelt(f.kam) : s.kam, f.w / f.h), '');
        if (u) soll.set(s.id, u);
        await new Promise(r => setTimeout(r, 30));
      }
      if (w.closed) return;
      const zoom = GBBLATT.zoom(GERAET.finger ? window.innerWidth : w.innerWidth);
      schreib(GGTBHEFT.html(H, id => B.get(id) || '', { soll, leiste: true, zoom }));
      GBBLATT.passend(w);
      w.document.addEventListener('click', ev => {
        const k = ev.target && ev.target.closest && ev.target.closest('[data-heft]');
        if (k) k.dataset.heft === 'weg' ? w.close() : w.print();
      });
      U.heft = {
        n: H.blaetter.length,
        bilder: B.size,
        soll: soll.size,
        html: w.document.documentElement.outerHTML.length,
      };
      w.addEventListener('pagehide', () => B.forEach(u => URL.revokeObjectURL(u)));
    } catch (e) {
      console.warn('gg_tagebuch', e);
      sage('Das Heft ist nicht fertig geworden. Bitte noch einmal versuchen.');
    }
  }

  // ---------------- the file ----------------
  async function dateiRaus() {
    await sichere();
    sage('Die Datei wird gepackt …', null, null, 60000);
    try {
      const P = await GGTBDATEI.packe({ eintraege: alle(), standpunkte: L.standpunkte(), plan: plan() }, id =>
          L.bild(id)
        ),
        a = document.createElement('a'),
        u = URL.createObjectURL(P.blob);
      a.href = u;
      a.download = P.name;
      a.dataset.ggTb = 'datei';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 60000);
      U.letzte = P;
      sage(
        `${P.name}: ${P.eintraege} ${P.eintraege === 1 ? 'Seite' : 'Seiten'}, ${P.bilder} ${P.bilder === 1 ? 'Foto' : 'Fotos'}, im Download-Ordner.`,
        null,
        null,
        8000
      );
      return P;
    } catch (e) {
      console.warn('gg_tagebuch', e);
      sage('Die Datei ist nicht fertig geworden. Bitte noch einmal versuchen.');
      return null;
    }
  }
  async function dateiRein(datei) {
    await bereit();
    await fertig();
    sage('Die Datei wird gelesen …', null, null, 60000);
    const T = await GGTBDATEI.lies(datei);
    if (!T.ok) {
      sage(T.grund, null, null, 8000);
      return T;
    }
    const V = R.vereine({ eintraege: L.eintraege(), standpunkte: L.standpunkte() }, T);
    let ok = await schreibe({ standpunkte: V.standpunkte });
    // page by page with its pictures: a store that gets full keeps what it has
    for (const e of V.eintraege) {
      const B = [];
      for (const f of e.fotos) {
        const b0 = await T.bild(f.id),
          b = b0 && (await sauber(b0));
        if (b) B.push({ id: f.id, blob: b, klein: await neuGemalt(b, KLEIN, 0.8) });
      }
      ok = await schreibe({ eintraege: [e], bilder: B });
    }
    U.seite = 'blatt';
    if (V.eintraege.length) U.id = R.ordne(V.eintraege)[0] ? R.ordne(V.eintraege)[0].id : U.id;
    sage(
      V.neu + V.erneuert
        ? `${V.neu + V.erneuert} ${V.neu + V.erneuert === 1 ? 'Seite' : 'Seiten'} geladen${V.gleich ? `, ${V.gleich} waren schon da` : ''}.`
        : 'Alles aus der Datei ist schon da.',
      null,
      null,
      7000
    );
    return { ...T, ...V, gespeichert: ok.ok };
  }
  // a picture drawn anew, at most max px on its long side: nothing but the picture is left of it
  async function neuGemalt(b, max, q) {
    try {
      const m = b instanceof Blob ? await createImageBitmap(b) : b,
        r = await male(m, max, q);
      if (m !== b && m.close) m.close();
      return r.blob;
    } catch (e) {
      return null;
    }
  }
  // (a file someone put other pictures into: with notes of a camera in them they are drawn anew like every photo chosen here)
  async function sauber(b) {
    const k = new Uint8Array(await b.slice(0, 131072).arrayBuffer());
    let t = '';
    for (let i = 0; i < k.length; i += 8192) t += String.fromCharCode(...k.subarray(i, i + 8192));
    return /Exif|http:\/\/ns\.adobe|Photoshop/.test(t) ? neuGemalt(b, MAX, 0.86) : b;
  }
  function dateiWahl() {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.zip,application/zip';
    i.hidden = true;
    i.dataset.ggTb = 'laden';
    i.addEventListener('change', () => {
      const f = i.files && i.files[0];
      i.remove();
      if (f) dateiRein(f);
    });
    document.body.appendChild(i);
    i.click();
  }

  // ================ the book ================
  function baue() {
    if (U.el) return U.el;
    const el = document.createElement('div');
    el.id = 'ggtb';
    el.className = 'gg-tb';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Bauen: Tagebuch');
    el.innerHTML =
      '<header class="gg-tb-kopf"></header><div class="gg-tb-note" hidden></div>' +
      `<div class="gg-tb-tisch"><button type="button" class="gg-tb-blaetter vor" data-tb="vor" aria-label="Seite davor" title="Seite davor (←)">${ic('links', 20)}</button>` +
      '<main class="gg-tb-buch"><i class="gg-tb-band"></i><article class="gg-tb-s links"></article><article class="gg-tb-s rechts"></article></main>' +
      `<button type="button" class="gg-tb-blaetter nach" data-tb="nach" aria-label="Seite danach" title="Seite danach (→)">${ic('rechts', 20)}</button></div>` +
      '<nav class="gg-tb-leiste" aria-label="Tage"></nav>' +
      `<footer class="gg-tb-fuss"><span>${ic('schloss', 13)}${PRIVAT}</span><span class="gg-tb-zahl"></span></footer><div class="gg-tb-sag" role="status" aria-live="polite" hidden></div><button type="button" class="gg-tb-gross" data-tb="klein" aria-label="Foto schließen" title="Schließen (Esc)" hidden></button>`;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    U.el = el;
    for (const [k, s] of Object.entries({
      kopf: '.gg-tb-kopf',
      note: '.gg-tb-note',
      buch: '.gg-tb-buch',
      links: '.links',
      rechts: '.rechts',
      leiste: '.gg-tb-leiste',
      zahl: '.gg-tb-zahl',
      sag: '.gg-tb-sag',
      gross: '.gg-tb-gross',
      vor: '.vor',
      nach: '.nach',
    }))
      U.q[k] = el.querySelector(s);
    for (const k of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('click', klick);
    el.addEventListener('input', eingabe);
    el.addEventListener('change', eingabe);
    // photos dropped anywhere on the book
    el.addEventListener('dragover', e => {
      if (![...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files')) return;
      e.preventDefault();
      el.classList.add('zieht');
    });
    el.addEventListener('dragleave', e => {
      if (!el.contains(e.relatedTarget)) el.classList.remove('zieht');
    });
    el.addEventListener('drop', e => {
      el.classList.remove('zieht');
      const F = [...((e.dataTransfer && e.dataTransfer.files) || [])];
      if (!F.length) return;
      e.preventDefault();
      if (F.length === 1 && /\.zip$/i.test(F[0].name)) dateiRein(F[0]);
      else fotos(F, U.edit && U.edit.sp ? { sp: U.edit.sp } : {});
    });
    return el;
  }
  // pictures into their places once they are there
  function bilder(el) {
    for (const m of el.querySelectorAll('img[data-bild]')) {
      const [id, k] = m.dataset.bild.split(':');
      if (m.dataset.da === m.dataset.bild) continue;
      m.dataset.da = m.dataset.bild;
      url(id, k === 'k').then(u => {
        if (u) m.src = u;
        else {
          const f = m.closest('figure') || m.closest('button');
          if (f) f.classList.add('fehlt');
        }
      });
    }
  }
  function fuell(k, h) {
    if (U.html[k] === h) return false;
    U.html[k] = h;
    U.q[k].innerHTML = h;
    bilder(U.q[k]);
    return true;
  }
  const eintragNun = () => {
    const A = alle();
    return (U.id && A.find(e => e.id === U.id)) || A[A.length - 1] || null;
  };
  let rT = 0;
  function render() {
    if (!U.auf || !U.el || rT) return;
    rT = requestAnimationFrame(() => {
      rT = 0;
      zeichne();
    });
  }
  function zeichne() {
    if (!U.auf || !U.el) return;
    U.n++;
    const A = alle(),
      e = eintragNun();
    U.el.dataset.seite = U.seite;
    U.el.dataset.edit = U.edit ? '1' : '';
    U.el.classList.toggle('leer', !A.length);
    fuell(
      'kopf',
      // v26-praxis: the tabs of „Bauen“ here too, the book itself keeps the whole screen
      GGORD.reiter('tagebuch') +
        '<span class="gg-tb-reiter" role="group" aria-label="Ansicht">' +
        [
          ['blatt', 'Blättern'],
          ['reihen', 'Standpunkte'],
          ['summe', 'Stunden und Kosten'],
        ]
          .map(
            ([k, n]) =>
              `<button type="button" data-tb-seite="${k}" aria-pressed="${U.seite === k}"${A.length || k === 'blatt' ? '' : ' disabled'}>${n}</button>`
          )
          .join('') +
        `</span><span class="gg-sp"></span><button type="button" class="gg-tb-l" data-tb="druck"${A.length ? '' : ' disabled'} title="Als Heft auf A4 drucken oder als PDF sichern">${ic('druck', 14)}Drucken</button><button type="button" class="gg-tb-l" data-tb="raus"${A.length ? '' : ' disabled'} title="Alles in einer Datei sichern: Fotos und Texte">${ic('raus', 14)}Sichern</button><button type="button" class="gg-tb-l" data-tb="rein" title="Eine gesicherte Datei laden">${ic('rein', 14)}Laden</button>` +
        `<button type="button" class="gg-tb-b" data-tb="neu">${ic('plus', 14)}Neue Seite</button><button type="button" class="gg-tb-x" data-tb="zu" aria-label="Schließen" title="Schließen (Esc)">${ic('x', 16)}</button>`
    );
    const W = warnung();
    U.q.note.hidden = !W;
    fuell('note', W);
    if (U.seite === 'reihen') reihenSeite();
    else if (U.seite === 'summe') summenSeite();
    else if (!e) leereSeite();
    else {
      U.id = e.id;
      if (U.edit && U.edit.id === e.id) schreibSeite(jetzt(e.id));
      else leseSeite(e, A);
    }
    const i = e ? A.findIndex(q => q.id === e.id) : -1,
      blatt = U.seite === 'blatt' && A.length > 0 && !U.edit;
    U.q.vor.disabled = !blatt || i <= 0;
    U.q.nach.disabled = !blatt || i < 0 || i >= A.length - 1;
    leiste(A, e);
    const nF = A.reduce((s, q) => s + q.fotos.length, 0);
    fuell(
      'zahl',
      A.length ? `${A.length} ${A.length === 1 ? 'Seite' : 'Seiten'}, ${nF} ${nF === 1 ? 'Foto' : 'Fotos'}` : ''
    );
    if (U.gross && !(e && e.fotos.some(f => f.id === U.gross))) U.gross = null;
    U.q.gross.hidden = !U.gross;
    fuell('gross', U.gross ? `<img data-bild="${U.gross}" alt="">` : '');
    const s = U.sagt;
    U.q.sag.hidden = !s;
    fuell(
      'sag',
      s
        ? `<span>${esc(s.text)}</span>${s.knopf ? `<button type="button" data-tb="sagt">${esc(s.knopf)}</button>` : ''}`
        : ''
    );
  }
  function warnung() {
    if (!U.warn) return '';
    const n = L.offen();
    const T = {
      weg: 'Dieser Browser hebt hier nichts auf, vielleicht ist es ein privates Fenster. Deine Seiten bleiben, bis du es schließt.',
      voll: `Der Speicher dieses Browsers ist voll. ${n === 1 ? 'Eine Seite ist' : n + ' Seiten sind'} noch nicht gespeichert, aber noch da.`,
      fehler: `${n === 1 ? 'Eine Seite ließ' : n + ' Seiten ließen'} sich nicht speichern. Noch ist alles da.`,
    };
    return `<span>${T[U.warn] || T.fehler} Als Datei ist alles sicher.</span><button type="button" data-tb="raus">Als Datei sichern</button>${U.warn === 'weg' ? '' : '<button type="button" data-tb="nochmal">Noch einmal versuchen</button>'}`;
  }

  // ---------------- a page to read ----------------
  const wetterZeile = e =>
    e.wetter || e.grad !== null
      ? `<span class="gg-tb-wetter">${e.wetter ? ic(e.wetter, 19) : ''}${[R.WETTER[e.wetter] || '', e.grad !== null ? e.grad + ' °C' : ''].filter(Boolean).join(', ')}</span>`
      : '';
  // the garden small, the place and the look of a photo in it
  function karte(kam, w = 92, h = 168) {
    const site = safe(() => GPLAN.site(), null);
    if (!site) return '';
    const M = GGAR.miniMass(GGAR.rahmen(site.boundary, LAGE), w, h, 4),
      q = kam ? GGAR.miniIch(M, kam.x, kam.y, kam.yaw, 26) : null;
    return (
      `<svg class="gg-tb-karte" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">` +
      GGAR.miniBild(M, { grenze: site.boundary, wege: [], haeuser: GGTBBLICK.heute().map(b => b.foot) }) +
      (q
        ? `<polygon class="kegel" points="${q.kegel}"/><circle class="ich" cx="${q.cx.toFixed(1)}" cy="${q.cy.toFixed(1)}" r="3.4"/>`
        : '') +
      '</svg>'
    );
  }
  function druckbild(e, i, extra = '') {
    const f = e.fotos[i];
    return `<figure class="gg-tb-foto${f.h > f.w ? ' hoch' : ''}" style="--v:${(f.w / f.h).toFixed(4)}"><span class="ecken"></span><button type="button" class="gg-tb-auf" data-tb-gross="${f.id}" aria-label="Foto groß zeigen" title="Groß zeigen"><img data-bild="${f.id}" alt="${esc(e.titel || 'Foto vom ' + R.datum(e.tag))}"></button>${extra}</figure>`;
  }
  const kleine = (e, n) =>
    e.fotos.length > 1
      ? `<div class="gg-tb-kleine">${e.fotos.map((f, i) => `<button type="button" data-tb-foto="${i}"${i === n ? ' class="an"' : ''} aria-label="Foto ${i + 1}"><img data-bild="${f.id}:k" alt=""></button>`).join('')}</div>`
      : '';
  function leseSeite(e, A) {
    const n = Math.min(U.foto, Math.max(0, e.fotos.length - 1)),
      f = e.fotos[n];
    let h = '';
    if (f) {
      h += druckbild(e, n) + kleine(e, n);
      const s = f.sp ? SP().find(q => q.id === f.sp) : null;
      if (s) {
        const W = R.reihenWorte(s.R),
          k = s.R.findIndex(q => q.f.id === f.id);
        h += `<div class="gg-tb-ort">${karte(f.kam ? zurWelt(f.kam) : s.kam)}<div><b>${esc(s.name)}</b>`;
        h +=
          s.R.length > 1
            ? `<div class="gg-tb-folge">${s.R.map((q, j) => `<button type="button" data-tb-sp="${s.id}:${j}"${j === k ? ' class="an"' : ''} title="${esc(R.lang(q.e.tag))}"><img data-bild="${q.f.id}:k" alt=""><small>${esc(W[j])}</small></button>`).join('')}</div>`
            : '<p>Mach das nächste Foto von derselben Stelle. Dann siehst du hier, wie es wächst.</p>';
        h += `<div class="gg-tb-tun"><button type="button" class="gg-tb-b" data-tb-sp="${s.id}:${k}">${ic('schieber', 15)}Neben das Modell</button><button type="button" class="gg-tb-l" data-tb="richte">Standpunkt ändern</button></div></div></div>`;
      } else
        h += `<div class="gg-tb-ort ohne">${karte(null)}<div><b>Von wo ist das Foto?</b><p>Zeig dem Garten die Stelle. Dann steht das Foto neben dem Modell, heute und so, wie es werden soll.</p><div class="gg-tb-tun"><button type="button" class="gg-tb-b" data-tb="richte">${ic('kamera', 15)}Standpunkt finden</button></div></div></div>`;
    } else
      h += `<div class="gg-tb-ohnefoto"><button type="button" class="gg-tb-ablage klein" data-tb="dazu">${ic('kamera', 22)}<span>Foto dazulegen</span></button></div>`;
    fuell('links', h);
    // the words
    const p = plan(),
      i = A.findIndex(q => q.id === e.id),
      // up to this day: paging through the book the building grows
      S = e.bau ? R.summen(A.slice(0, i + 1), p).je.find(q => q.key === R.schluessel(e.bau, p)) : null;
    let r = `<div class="gg-tb-tag">${esc(R.lang(e.tag))}${e.zeit ? `<span>${e.zeit} Uhr</span>` : ''}</div>`;
    r += `<h2>${esc(e.titel || 'Ohne Titel')}</h2>${wetterZeile(e)}`;
    r += `<div class="gg-tb-text">${
      e.text
        ? e.text
            .split(/\n/)
            .map(z => `<p>${esc(z) || '&nbsp;'}</p>`)
            .join('')
        : ''
    }</div>`;
    const Z = [];
    if (e.stunden) Z.push(['Stunden', R.de(e.stunden)]);
    if (e.kosten) Z.push(['Kosten', R.eur(e.kosten)]);
    if (e.bau) Z.push(['Bau', S ? S.name : e.bau.name]);
    if (Z.length)
      r += `<dl class="gg-tb-werte">${Z.map(([k, v]) => `<div class="${k === 'Bau' ? 'bau' : ''}"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
    if (S && (S.stunden || S.kosten || S.plan)) r += fortschritt(S, true);
    r += `<footer><button type="button" class="gg-tb-l" data-tb="stift">${ic('stift', 14)}Bearbeiten</button><button type="button" class="gg-tb-l" data-tb="weg">${ic('korb', 14)}Löschen</button><span class="gg-tb-nr">${i + 1}</span></footer>`;
    fuell('rechts', r);
  }
  // hours and costs so far beside the estimate
  function fortschritt(S, kurz) {
    if (!S.plan && !S.stunden && !S.kosten) return '';
    const P = S.plan,
      balken = (ist, soll, soll2) => {
        if (!(soll > 0)) return '';
        const m = Math.max(soll2 || soll, ist, 1);
        return `<i class="gg-tb-balken"><i style="width:${Math.min(100, (ist / m) * 100).toFixed(1)}%"${ist > (soll2 || soll) ? ' class="mehr"' : ''}></i>${soll2 && soll2 > soll ? `<u style="left:${((soll / m) * 100).toFixed(1)}%"></u>` : ''}</i>`;
      };
    const st = P
        ? `<span><b>${R.de(S.stunden)}</b> von etwa ${R.de(P.std)} Stunden</span>${balken(S.stunden, P.std)}`
        : `<span><b>${R.de(S.stunden)}</b> Stunden</span>`,
      ko = P
        ? `<span><b>${R.eur(S.kosten)}</b> von etwa ${R.eur(P.eigen)}${P.alles > P.eigen ? ` bis ${R.eur(P.alles)}` : ''}</span>${balken(S.kosten, P.eigen, P.alles)}`
        : `<span><b>${R.eur(S.kosten)}</b></span>`;
    return `<div class="gg-tb-bisher">${kurz ? '<small>Bis hierher an diesem Bau</small>' : ''}<div>${st}</div><div>${ko}</div></div>`;
  }

  // ---------------- a page to write ----------------
  function schreibSeite(e) {
    const E = U.edit,
      n = Math.min(U.foto, Math.max(0, e.fotos.length - 1));
    let h = '';
    if (e.fotos.length) {
      const f = e.fotos[n];
      h +=
        druckbild(
          e,
          n,
          `<button type="button" class="gg-tb-fx" data-tb-fweg="${f.id}" aria-label="Foto entfernen" title="Foto entfernen">${ic('x', 13)}</button>`
        ) +
        kleine(e, n) +
        `<div class="gg-tb-ort"><div><div class="gg-tb-tun"><button type="button" class="gg-tb-b" data-tb="richte">${ic('kamera', 15)}${f.sp ? 'Standpunkt ändern' : 'Standpunkt finden'}</button>${e.fotos.length < R.MAXFOTOS ? `<button type="button" class="gg-tb-l" data-tb="dazu">${ic('plus', 13)}Noch ein Foto</button>` : ''}</div></div></div>`;
    } else
      h += `<button type="button" class="gg-tb-ablage" data-tb="dazu">${ic('kamera', 30)}<b>${U.laedt ? 'Einen Augenblick …' : window.GGFINGER && window.GGFINGER.an() ? 'Ein Foto dazu' : 'Foto hierher ziehen'}</b><span>${window.GGFINGER && window.GGFINGER.an() ? 'antippen: aufnehmen oder auswählen' : 'oder klicken und auswählen'}</span></button>`;
    fuell('links', h);
    if (U.html.rechts === 'edit:' + E.id) return zeitZeile(e); // the fields keep what is being typed
    const p = plan(),
      H = heutige(),
      wert = b => (b ? (b.art === 'frei' ? 'frei' : b.art + ':' + b.id) : ''),
      da = e.bau && e.bau.art !== 'frei' ? R.finde(e.bau, p) : null,
      nun = da ? da.art + ':' + da.id : wert(e.bau),
      opt = (v, t) => `<option value="${esc(v)}"${v === nun ? ' selected' : ''}>${esc(t)}</option>`,
      bekannt = new Set(['', 'frei', ...p.map(q => q.art + ':' + q.id), ...H.map(q => q.art + ':' + q.id)]);
    let r = `<div class="gg-tb-feld tag"><input type="date" data-f="tag" value="${e.tag}" aria-label="Tag"><input type="time" data-f="zeit" value="${e.zeit}" aria-label="Uhrzeit"><small class="gg-tb-zeitvon"></small></div>`;
    r += `<input type="text" class="gg-tb-titel" data-f="titel" maxlength="90" value="${esc(e.titel)}" placeholder="Was war heute?" aria-label="Titel">`;
    r += `<div class="gg-tb-wl" role="group" aria-label="Wetter">${Object.entries(R.WETTER)
      .map(
        ([k, t]) =>
          `<button type="button" data-wetter="${k}" aria-pressed="${e.wetter === k}" title="${esc(t)}" aria-label="${esc(t)}">${ic(k, 20)}</button>`
      )
      .join(
        ''
      )}<label><input type="text" inputmode="numeric" data-f="grad" value="${e.grad ?? ''}" maxlength="3" aria-label="Temperatur"> °C</label></div>`;
    r += `<textarea class="gg-tb-text" data-f="text" maxlength="6000" placeholder="Ein paar Worte …" aria-label="Ein paar Worte">${esc(e.text)}</textarea>`;
    r += `<div class="gg-tb-zeile"><label>Stunden<input type="text" inputmode="decimal" data-f="stunden" value="${e.stunden ? R.de(e.stunden) : ''}" placeholder="6,5" title="Alle zusammengerechnet: zu zweit drei Stunden sind sechs"></label><label>Kosten<span><input type="text" inputmode="decimal" data-f="kosten" value="${e.kosten ? R.de(e.kosten) : ''}" placeholder="0"> €</span></label>`;
    r += `<label class="bau">Welcher Bau?<select data-f="bau">${opt('', 'Garten allgemein')}`;
    if (p.length)
      r += `<optgroup label="Im Entwurf ${esc(GBAU.state.entw.cur)}">${p.map(q => opt(q.art + ':' + q.id, q.name)).join('')}</optgroup>`;
    if (H.length)
      r += `<optgroup label="Was schon steht">${H.map(q => opt(q.art + ':' + q.id, q.name)).join('')}</optgroup>`;
    if (nun && !bekannt.has(nun)) r += `<optgroup label="Nicht mehr im Entwurf">${opt(nun, e.bau.name)}</optgroup>`;
    r += `${opt('frei', 'etwas anderes …')}</select></label></div>`;
    r += `<input type="text" class="gg-tb-frei" data-f="frei" maxlength="80" placeholder="Was ist es?" aria-label="Eigener Name" value="${e.bau && e.bau.art === 'frei' ? esc(e.bau.name) : ''}"${nun === 'frei' ? '' : ' hidden'}>`;
    r += `<footer><button type="button" class="gg-tb-b" data-tb="fertig">Fertig</button><button type="button" class="gg-tb-l" data-tb="verwirf">${E.neu ? 'Doch nicht' : 'Änderungen verwerfen'}</button><span class="gg-tb-stand" role="status"></span></footer>`;
    U.html.rechts = 'edit:' + E.id;
    U.q.rechts.innerHTML = r;
    zeitZeile(e);
  }
  function zeitZeile(e) {
    const q = k => U.q.rechts.querySelector(k),
      z = q('.gg-tb-zeitvon');
    for (const k of ['tag', 'zeit']) {
      const i = q(`[data-f="${k}"]`);
      if (i && document.activeElement !== i && i.value !== e[k]) i.value = e[k];
    }
    if (z)
      z.textContent = !U.edit.zeitHand
        ? U.edit.zeitVon === 'foto'
          ? 'aus dem Foto'
          : U.edit.zeitVon === 'datei'
            ? 'nach dem Datum der Datei, stimmt das?'
            : ''
        : '';
  }

  // ---------------- nothing in it yet ----------------
  function leereSeite() {
    fuell(
      'links',
      `<button type="button" class="gg-tb-ablage gross" data-tb="dazu">${ic('kamera', 34)}<b>${U.laedt ? 'Einen Augenblick …' : 'Das erste Foto'}</b><span>${window.GGFINGER && window.GGFINGER.an() ? 'antippen: aufnehmen oder auswählen' : 'hierher ziehen oder klicken und auswählen'}</span></button>`
    );
    fuell(
      'rechts',
      `<div class="gg-tb-anfang"><h2>Ein Tag, eine Seite</h2><ol><li><b>Foto und ein paar Worte.</b> Den Tag liest das Buch aus dem Foto.</li><li><b>Zeig, wo du gestanden hast.</b> Zwei Stellen im Foto, dieselben zwei im Modell, und beide liegen übereinander.</li><li><b>Komm wieder.</b> Vom selben Fleck im Juli, im Oktober: So siehst du es wachsen, neben dem, was es werden soll.</li></ol><p>Stunden und Kosten zählt das Buch je Bau zusammen, neben der Schätzung aus deinem Plan.</p><button type="button" class="gg-tb-l" data-tb="neu">${ic('stift', 14)}Ohne Foto anfangen</button></div>`
    );
  }

  // ---------------- the standpoints ----------------
  // left every place with its photos, right the garden with all of them
  function reihenSeite() {
    const S = SP();
    if (!S.length) {
      fuell(
        'links',
        '<div class="gg-tb-anfang"><h2>Noch kein Standpunkt</h2><p>Öffne eine Seite mit Foto und drück „Standpunkt finden“. Danach steht hier jede Stelle mit allen Fotos, die von dort gemacht sind.</p></div>'
      );
      fuell('rechts', '');
      return;
    }
    fuell(
      'links',
      S.map((s, n) => {
        const W = R.reihenWorte(s.R),
          k = s.R.length;
        return (
          `<section class="gg-tb-reihe"><header><i>${n + 1}</i><div><h3>${esc(s.name)}</h3><small>${k} ${k === 1 ? 'Foto' : 'Fotos'}${k > 1 ? ', ' + esc(zeitraum(s.R[0].e.tag, s.R[k - 1].e.tag)) : ''}</small></div>` +
          `<div class="gg-tb-tun"><button type="button" class="gg-tb-l" data-tb-sp="${s.id}:${k - 1}">${ic('schieber', 14)}Neben das Modell</button><button type="button" class="gg-tb-l" data-tb-hier="${s.id}">${ic('plus', 13)}Foto von hier</button></div></header>` +
          `<div class="gg-tb-folge gross">${s.R.map((q, i) => `<button type="button" data-tb-sp="${s.id}:${i}" title="${esc(R.lang(q.e.tag))}"><img data-bild="${q.f.id}:k" alt=""><small>${esc(W[i])}</small></button>`).join('')}</div></section>`
        );
      }).join('')
    );
    fuell('rechts', gartenplan(S));
  }
  // the garden on a page: every standpoint with its number, its name and the way one looked
  function gartenplan(S) {
    const B = U.q.rechts,
      w = Math.max(300, B.clientWidth - 88),
      h = Math.max(280, B.clientHeight - 62),
      K = safe(() => GGTBBLICK.karte(w, h), null);
    if (!K) return '';
    const P = S.map((s, n) => ({ s, n: n + 1, q: GGAR.miniIch(K.M, s.kam.x, s.kam.y, s.kam.yaw, 46) })),
      xs = safe(() => GPLAN.site().boundary, []).map(p => K.M.zu(p[0], p[1])[0]),
      l = Math.min(...xs),
      r = Math.max(...xs);
    // the names stand beside the garden, on the side the place is nearer to, one below the other
    for (const re of [false, true]) {
      const L = P.filter(p => p.q.cx > (l + r) / 2 === re).sort((a, b) => a.q.cy - b.q.cy);
      let y = 14;
      for (const p of L) {
        p.re = re;
        p.y = y = Math.max(y, p.q.cy);
        y += 21;
      }
      let u = h - 8;
      for (const p of L.reverse()) {
        p.y = u = Math.min(u, p.y);
        u -= 21;
      }
    }
    let k = '',
      t = '';
    for (const p of P) {
      const x = p.re ? Math.max(r, p.q.cx) + 26 : Math.min(l, p.q.cx) - 26,
        X = p.q.cx.toFixed(1),
        Y = p.q.cy.toFixed(1);
      k += `<polygon class="kegel" points="${p.q.kegel}"/>`;
      t +=
        `<g class="gg-tb-kp" data-tb-sp="${p.s.id}:${p.s.R.length - 1}" role="button" tabindex="0" aria-label="${esc(p.s.name)}: Foto neben das Modell"><title>Foto neben das Modell</title>` +
        `<path d="M${X} ${Y}L${(x + (p.re ? -5 : 5)).toFixed(1)} ${p.y.toFixed(1)}"/><circle cx="${X}" cy="${Y}" r="10.5"/><text x="${X}" y="${Y}" dy=".35em" class="n">${p.n}</text>` +
        `<text x="${x.toFixed(1)}" y="${p.y.toFixed(1)}" dy=".34em"${p.re ? '' : ' text-anchor="end"'}>${esc(p.s.name)}</text></g>`;
    }
    // (the brook goes on beyond the garden: it fades out before the paper ends)
    const a = Math.max(0, l - 84),
      b = Math.min(w, r + 84),
      f = (50 / Math.max(1, b - a)).toFixed(3),
      S0 = (o, d) => `<stop offset="${o}" stop-color="#fff" stop-opacity="${d}"/>`;
    return (
      `<svg class="gg-tb-plan" viewBox="0 0 ${w} ${h}" role="group" aria-label="Der Garten mit allen Standpunkten">` +
      `<defs><linearGradient id="ggtb-aus">${S0(0, 0)}${S0(f, 1)}${S0((1 - f).toFixed(3), 1)}${S0(1, 0)}</linearGradient><mask id="ggtb-rand" maskUnits="userSpaceOnUse" x="${a.toFixed(1)}" y="-20" width="${(b - a).toFixed(1)}" height="${h + 40}"><rect x="${a.toFixed(1)}" y="-20" width="${(b - a).toFixed(1)}" height="${h + 40}" fill="url(#ggtb-aus)"/></mask></defs>` +
      `<g mask="url(#ggtb-rand)">${K.h}</g>${k}${t}</svg>`
    );
  }
  function zeitraum(a, b) {
    const n = R.tageZwischen(a, b);
    if (n < 14) return n + (n === 1 ? ' Tag' : ' Tage');
    if (n < 60) return Math.round(n / 7) + ' Wochen';
    if (n < 700) return Math.round(n / 30.4) + ' Monate';
    return Math.round(n / 365.25) + ' Jahre';
  }

  // ---------------- hours and costs ----------------
  function summenSeite() {
    const A = alle(),
      p = plan(),
      S = R.summen(A, p),
      G = S.ges;
    let h = '<h2>Stunden und Kosten</h2><div class="gg-tb-summen">';
    for (const q of S.je)
      h += `<section><h3>${esc(q.name)}<small>${q.n} ${q.n === 1 ? 'Seite' : 'Seiten'}${q.n > 1 ? ', ' + esc(R.kurz(q.von)) + ' bis ' + esc(R.kurz(q.bis)) : ', ' + esc(R.kurz(q.bis))}</small></h3>${fortschritt(q)}</section>`;
    h += '</div>';
    fuell('links', h);
    const offen = p.filter(q => !S.je.some(s => s.plan === q)).slice(0, 6);
    let r = `<div class="gg-tb-gesamt"><div><b>${R.de(G.stunden)}</b><span>${G.stunden === 1 ? 'Stunde' : 'Stunden'}</span></div><div><b>${R.eur(G.kosten).replace(' €', '')}</b><span>Euro</span></div><div><b>${G.tage}</b><span>${G.tage === 1 ? 'Tag' : 'Tage'} am Bau</span></div></div>`;
    r += monatsbild(R.monate(A));
    if (offen.length)
      r += `<h3>Im Plan, noch nicht angefangen</h3><ul class="gg-tb-offen">${offen.map(q => `<li><span>${esc(q.name)}</span><small>etwa ${R.de(q.std)} Std. · ${R.eur(q.eigen)}${q.alles > q.eigen ? ' bis ' + R.eur(q.alles) : ''}</small></li>`).join('')}</ul>`;
    r += p.some(q => q.alles > q.eigen)
      ? '<p class="gg-tb-fein">Die Schätzung kommt aus dem Plan: Material von „mit eigenem Holz“ bis „alles gekauft“, Arbeitsstunden als Faustwert für den Selbstbau.</p>'
      : '<p class="gg-tb-fein">Die Schätzung kommt aus dem Plan: Material gekauft, Arbeitsstunden als Faustwert für den Selbstbau.</p>';
    fuell('rechts', r);
  }

  // when the work was done: a bar for every month, the last twelve of them
  function monatsbild(L) {
    if (L.length < 2) return '';
    const Z = L.slice(-12),
      max = Math.max(...Z.map(q => q.stunden), 1),
      jahre = new Set(Z.map(q => q.m.slice(0, 4))).size > 1;
    return `<h3>Stunden je Monat</h3><div class="gg-tb-monate" role="list" style="--n:${Z.length}">${Z.map((q, i) => {
      const lang = `${R.monat(q.m + '-01')} ${q.m.slice(0, 4)}`,
        jahr = jahre && (!i || q.m.endsWith('-01')) ? `<u>${q.m.slice(0, 4)}</u>` : '';
      return `<span role="listitem" title="${lang}: ${q.stunden ? esc(R.std(q.stunden)) : 'keine Stunden'}"><b>${q.stunden ? R.de(q.stunden, 1) : ''}</b><i style="--h:${(q.stunden / max).toFixed(3)}"></i><small>${R.monat(q.m + '-01').slice(0, 3)}${jahr}</small></span>`;
    }).join('')}</div>`;
  }

  // ---------------- the strip of days ----------------
  function leiste(A, e) {
    let h = '',
      m = '';
    for (const q of A) {
      const k = q.tag.slice(0, 7);
      if (k !== m) {
        m = k;
        h += `<b>${R.monat(q.tag)} <i>${q.tag.slice(0, 4)}</i></b>`;
      }
      const f = q.fotos[0];
      h += `<button type="button" data-tb-id="${q.id}"${e && q.id === e.id && U.seite === 'blatt' ? ' class="an" aria-current="page"' : ''} title="${esc(R.lang(q.tag) + (q.titel ? ': ' + q.titel : ''))}">${f ? `<img data-bild="${f.id}:k" alt="">` : `<span>${esc((q.titel || '–').slice(0, 26))}</span>`}<small>${+q.tag.slice(8)}.</small></button>`;
    }
    if (fuell('leiste', h) || U.leisteId !== (e && e.id)) {
      U.leisteId = e && e.id;
      const an = U.q.leiste.querySelector('.an');
      if (an) U.q.leiste.scrollLeft = an.offsetLeft - U.q.leiste.clientWidth / 2 + an.offsetWidth / 2;
    }
  }

  // ---------------- hand and keys ----------------
  async function klick(ev) {
    const b = ev.target.closest('button,[data-tb-sp]');
    if (!b || b.disabled) return;
    if (ev.detail > 0 && document.activeElement === b) b.blur();
    const D = b.dataset;
    if (D.tbSeite) {
      await fertig();
      U.seite = D.tbSeite;
      return render();
    }
    if (D.tbId) {
      await fertig();
      U.seite = 'blatt';
      return zeig(D.tbId);
    }
    if (D.tbGross) {
      U.gross = D.tbGross;
      return render();
    }
    if (D.tbFoto !== undefined) {
      U.foto = +D.tbFoto;
      return render();
    }
    if (D.tbSp) {
      const [sp, i] = D.tbSp.split(':');
      return void vergleiche(sp, +i);
    }
    if (D.tbHier) return waehle({ sp: D.tbHier });
    if (D.tbFweg) {
      const e = jetzt(U.id);
      if (!e) return;
      U.warte = null;
      if (U.edit) U.edit.raus.push(D.tbFweg); // (its picture goes when the page is finished: „verwerfen“ brings it back)
      await schreibe({
        eintraege: [R.eintrag({ ...e, fotos: e.fotos.filter(f => f.id !== D.tbFweg), geaendert: Date.now() })],
      });
      U.foto = 0;
      return render();
    }
    if (D.wetter) {
      const e = jetzt(U.id),
        w = e && e.wetter === D.wetter ? '' : D.wetter;
      aendere(U.id, { wetter: w });
      for (const q of U.q.rechts.querySelectorAll('[data-wetter]'))
        q.setAttribute('aria-pressed', String(q.dataset.wetter === w));
      return;
    }
    const a = D.tb;
    if (a === 'zu') zu();
    else if (a === 'klein') {
      U.gross = null;
      render();
    } else if (a === 'neu') neu();
    else if (a === 'vor' || a === 'nach') blaettere(a === 'nach' ? 1 : -1);
    else if (a === 'dazu') {
      const e = eintragNun();
      waehle(U.edit && U.edit.sp ? { sp: U.edit.sp } : e && U.seite === 'blatt' ? { id: e.id } : {});
    } else if (a === 'stift') {
      schreibeAn(U.id, false);
      render();
    } else if (a === 'weg') wirfWeg(U.id);
    else if (a === 'fertig') fertig();
    else if (a === 'verwirf') verwirf();
    else if (a === 'richte') richte(U.id, U.foto);
    else if (a === 'druck') drucke();
    else if (a === 'raus') dateiRaus();
    else if (a === 'rein') dateiWahl();
    else if (a === 'nochmal') {
      const r = await L.nachholen();
      U.warn = r.ok ? '' : r.grund;
      sage(r.ok ? 'Jetzt ist alles gespeichert.' : 'Es geht noch nicht. Als Datei ist alles sicher.');
    } else if (a === 'sagt' && U.sagt) {
      const f = U.sagt.tu;
      U.sagt = null;
      render();
      if (f) f();
    }
  }
  function eingabe(ev) {
    const t = ev.target,
      k = t.dataset && t.dataset.f;
    if (!k || !U.edit) return;
    const id = U.edit.id;
    if (k === 'titel' || k === 'text') return void aendere(id, { [k]: t.value });
    if (k === 'tag' || k === 'zeit') {
      if (k === 'tag' && !R.okTag(t.value)) return;
      U.edit.zeitHand = true;
      aendere(id, { [k]: t.value });
      return zeitZeile(jetzt(id));
    }
    if (k === 'grad') {
      const v = R.lies(t.value);
      return void aendere(id, { grad: v });
    }
    if (k === 'stunden' || k === 'kosten') {
      const v = k === 'stunden' ? R.liesStunden(t.value) : R.lies(t.value),
        gut = v !== null || !t.value.trim();
      t.classList.toggle('falsch', !gut);
      if (gut) aendere(id, { [k]: v || 0 });
      return;
    }
    if (k === 'bau') {
      const frei = U.q.rechts.querySelector('[data-f="frei"]');
      frei.hidden = t.value !== 'frei';
      if (t.value === 'frei') {
        frei.focus();
        return;
      }
      const e = jetzt(id),
        [art, ...rest] = t.value.split(':'),
        w = rest.join(':'),
        q = [...plan(), ...heutige()].find(z => z.art === art && String(z.id) === w);
      if (q || !t.value) aendere(id, { bau: q ? R.bau(q) : null });
      else if (e && !e.bau) aendere(id, { bau: null });
      return;
    }
    if (k === 'frei') aendere(id, { bau: t.value.trim() ? { art: 'frei', name: t.value } : null });
  }
  function zeig(id) {
    U.id = id;
    U.foto = 0;
    U.q.buch.classList.remove('blaettert');
    void U.q.buch.offsetWidth;
    U.q.buch.classList.add('blaettert');
    U.q.buch.scrollTop = 0; // (a phone: both pages one below the other)
    render();
  }
  function blaettere(d) {
    const A = alle(),
      e = eintragNun(),
      i = A.findIndex(q => e && q.id === e.id) + d;
    if (U.edit || U.seite !== 'blatt' || i < 0 || i >= A.length) return false;
    zeig(A[i].id);
    return true;
  }
  // before the frame's own keys (gg/gg_rahmen.js asks body.dataset.ggtb): while the diary is open the keys are the diary's
  function taste(ev) {
    if (!document.body.dataset.ggtb) return;
    const runter = ev.type === 'keydown';
    let ok = false;
    if (GGTBBLICK.an) ok = GGTBBLICK.taste(ev, runter);
    else if (runter) {
      const k = String(ev.key || '').toLowerCase(),
        a = document.activeElement,
        feld = a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName);
      if (k === 'escape') {
        if (U.gross) {
          U.gross = null;
          render();
        } else if (feld && U.el && U.el.contains(a)) a.blur();
        else if (U.edit) fertig();
        else zu();
        ok = true;
      } else if (!feld && !ev.ctrlKey && !ev.metaKey && !ev.altKey && (k === 'arrowleft' || k === 'arrowright'))
        ok = blaettere(k === 'arrowleft' ? -1 : 1) || true;
      else if ((k === 'enter' || k === ' ') && a && a.classList.contains('gg-tb-kp')) {
        const [sp, i] = a.dataset.tbSp.split(':');
        vergleiche(sp, +i);
        ok = true;
      } else if (k === 'tab' && U.el) {
        // the focus stays in the book
        const F = [...U.el.querySelectorAll('button:not(:disabled),input:not([hidden]),textarea,select')].filter(
            q => q.offsetParent
          ),
          i = F.indexOf(a);
        if (F.length && (i < 0 || (ev.shiftKey ? i === 0 : i === F.length - 1))) {
          F[ev.shiftKey ? F.length - 1 : 0].focus();
          ok = true;
        }
      }
    }
    if (ok) ev.preventDefault();
    ev.stopImmediatePropagation();
  }
  window.addEventListener('keydown', taste, true);
  window.addEventListener('keyup', taste, true);

  // photos dropped on the garden while the book is closed (the browser would leave the page and show the file): the book opens with them
  const vomGarten = e =>
    !U.auf &&
    !GGTBBLICK.an &&
    !!(window.GG && window.GG.on) &&
    [...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files');
  window.addEventListener('dragover', e => vomGarten(e) && e.preventDefault());
  window.addEventListener('drop', e => {
    if (!vomGarten(e) || e.defaultPrevented) return;
    e.preventDefault();
    const F = [...e.dataTransfer.files].filter(
      f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|hei[cf])$/i.test(f.name)
    );
    if (F.length) oeffne().then(() => fotos(F));
  });

  // ---------------- open and close ----------------
  function verstecke(v) {
    if (!U.el) return;
    U.el.hidden = v;
    if (!v) {
      U.html = {};
      render();
    }
  }
  async function oeffne(o = {}) {
    baue();
    if (HUD.unlock) HUD.unlock();
    // the frame's small windows close
    safe(() => window.GGPROJEKTE && window.GGPROJEKTE.zu());
    safe(() => window.GGJAHRE && window.GGJAHRE.an && window.GGJAHRE.zeige(false)); // (it moves the day of the year)
    safe(() => window.GG && window.GG.fenster && window.GG.zeigeFenster(null));
    U.auf = true;
    document.body.dataset.ggtb = '1';
    U.el.hidden = false;
    U.html = {};
    if (o.seite) U.seite = o.seite;
    if (o.id) {
      U.id = o.id;
      U.foto = 0;
    }
    zeichne();
    await bereit();
    await L.frisch();
    render();
    if (o.neu) await neu(typeof o.neu === 'object' ? o.neu : {});
    return true;
  }
  async function zu() {
    if (!U.auf) return false;
    if (GGTBBLICK.an) GGTBBLICK.zu();
    U.auf = false;
    U.el.hidden = true;
    delete document.body.dataset.ggtb;
    U.sagt = null;
    U.html = {};
    if (U.edit) await fertig();
    const G = window.GG;
    if (G && G.on && G.neu) G.neu();
    return true;
  }
  KERN.on('gbau:modus', d => {
    if (!d || d.on) return;
    zu();
    delete document.body.dataset.ggtb;
  });

  // ---------------- the workplace: a button in the bar, a section of the properties ----------------
  function bauVon(sel) {
    if (!sel) return null;
    if (sel.art === 'bau') return plan().find(p => p.art === 'bau' && p.id === sel.id) || null;
    if (sel.art === 'bestand') return heutige().find(p => p.id === sel.id) || null;
    return null;
  }
  function fuerBau(sel) {
    const b = bauVon(sel);
    if (!b) return null;
    const p = plan(),
      A = alle(),
      k = R.schluessel(R.bau(b), p),
      E = A.filter(e => e.bau && R.schluessel(e.bau, p) === k);
    return { bau: b, S: R.summen(A, p).je.find(q => q.key === k) || null, E };
  }
  // the diary's line in the properties of a building: a new page, what stands in it already
  const teil = {
    html(s) {
      const B = L.art ? safe(() => fuerBau(s), null) : null;
      if (!B) return '';
      const n = B.E.length;
      return `<div class="gg-tb-teil"><button type="button" class="gg-btn sm" data-tb-teil="neu">${ic('buch', 14)}Ins Tagebuch</button>${n ? `<button type="button" class="gg-tb-teil-l" data-tb-teil="zeig">${n} ${n === 1 ? 'Seite' : 'Seiten'} · ${R.de(B.S.stunden)} Std. · ${R.eur(B.S.kosten)}</button>` : ''}</div>`;
    },
    klick(t, s) {
      const b = t.closest('[data-tb-teil]'),
        B = b && fuerBau(s);
      if (!B) return false;
      if (b.dataset.tbTeil === 'neu') oeffne({ neu: { bau: R.bau(B.bau) } });
      else oeffne({ seite: 'blatt', id: B.E[B.E.length - 1].id });
      return true;
    },
  };
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'tagebuch',
        order: 35,
        html: () => ic('buch', 15) + '<span class="gg-tb-wort">Tagebuch</span>',
        klick: () => oeffne(),
        an: () => U.auf,
      });
    // (a planned thing has it in its section „Wann“, gg/gg_projekte.js: when, how far, what was noted)
    if (GG.eigenschaften && GG.eigenschaften.teil)
      GG.eigenschaften.teil({
        id: 'tagebuch',
        order: 27,
        fuer: s => !!s && (s.art === 'bestand' || (s.art === 'bau' && !window.GGPROJEKTE)) && !!L.art,
        html: teil.html,
        klick: teil.klick,
      });
  });
  // the store is opened a moment after the mode has started: the camera points in the garden and the sums need it
  KERN.on('gg:modus', d => {
    if (!d || !d.on) return;
    setTimeout(() => {
      bereit().then(() => {
        const G = window.GG;
        if (G && G.on && G.neu) G.neu();
        if (QS.has('tagebuch') && !U.auto) {
          U.auto = true;
          oeffne();
        }
      });
    }, 900);
  });
  return {
    oeffne,
    zu,
    neu,
    fotos,
    aendere,
    sichere,
    fertig,
    richte,
    vergleiche,
    standpunkte: SP,
    alle,
    plan,
    fuerBau,
    teil,
    drucke,
    dateiRaus,
    dateiRein,
    zurWelt,
    zurZeichnung,
    zeichne,
    bereit,
    get an() {
      return U.auf;
    },
    get U() {
      return U;
    },
    speicher: L,
  };
})();
window.GGTAGEBUCH = GGTAGEBUCH;
