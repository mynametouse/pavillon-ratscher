// ===================== planer: the garden on paper – what it is made of, and its pictures (GGPAPIER) =====================
// „Gartenplan drucken“ gave 21 pages for a garden of a thousand square metres: a first one with four numbers, a drawing cut in two by the edge of the page, sixty-nine
// lines „Schattenbeet 1,3 × 4,5 m“, ten pages of material, thing by thing. Here the garden goes on paper the way an office for gardens hands it over: a title with
// the garden as it will look, the plan in colour and true to scale with a number on every kind of thing, a drawing to build and plant by, the plants with the months
// they bloom in, the material of the whole garden added up by where one buys it, views, and what has to be known.
//   GGPAPIER.lies()            the garden as plain data (what the pure parts need: gg_papier_rein.js the sums, gg_papier_plan.js the drawings, gg_papier_blatt.js the sheets)
//   GGPAPIER.oben(kasten, px)  a picture straight from above of the ground [x0, y0, x1, y1] in metres, px wide – so far away that nothing leans outwards → JPEG address
//   GGPAPIER.blick(k, w, h)    a picture from k = { p: [x, y, z], b: [x, y, z] what it looks at, fov }
//   GGPAPIER.bilder(D, E, sag) every picture of the document E (gg_papier_blatt.js entwurf), in the light of a summer day; the day there was comes back
//   GGPAPIER.drucke()          a new window with all of it (the click opens it, then it fills)
//   GGPAPIER.html()            the document without pictures
//   GGPAPIER.mit               what only the page around it knows: { heute() → { flaechen: [{ art, P }], wege: [{ L, b }], linien: [{ typ, L, b }] } paving, ways, hedges and fences of today, hoehen() → [{ z, haupt, zu, P }] contour lines,
//                              hoehenWas: metres above what, quellen() → [{ was: [], von, lizenz, stand, link }] where maps and pictures come from,
//                              grund() → what the sheet „Das Grundstück“ shows (gg_papier_grund.js), asked only when somebody prints }
// Every picture is taken in one go and everything put back in the same task: neither the view nor anything that moves ever sees the borrowed camera. Larger than the
// window it is made of tiles.
import * as THREE from 'three';
import { GERAET } from '../boot/geraet.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { SAVE } from '../core/save.js';
import { LAGE } from '../core/gartenrahmen.js';
import { sunDir, sunFollow } from '../garden/env.js';
import { GRADE } from '../render/render.js';
import { P } from '../game/walkable.js';
import { CAMSET, GGCAM } from '../game/camera.js';
import { DN } from '../time/daynight.js';
import { CLOCK } from '../time/clock.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPBLDATEN } from '../gplan/gp_bluete_daten.js';
import { BWARTEN } from '../bewuchs/bw_arten.js';
import { GBARTEN } from '../gbau/gb_gruen_arten.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBEINKAUF } from '../gbau/gb_einkauf.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGPROJEKTE } from './gg_projekte.js';
import { GGINNEN } from './gg_innen.js';
import { GGSONNE } from './gg_sonne.js';
import { GGSTIMMUNG } from './gg_stimmung.js';
import { GGRUNDREIN } from './gg_rundgang_rein.js';
import { GGRUNDGANG } from './gg_rundgang.js';
import { GGPAPIERREIN as REIN } from './gg_papier_rein.js';
import { GGABSTECKREIN as ABSTECK } from './gg_papier_absteck_rein.js';
import { GGABSTECK } from './gg_papier_absteck.js';
import { GGABSTECKLISTE } from './gg_papier_absteck_liste.js';
import { FUNKTIONEN } from '../grund/funktionen.js';
import { GGPAPIERBAU as BAU } from './gg_papier_bau.js';
import { GGPAPIERBLATT as BLATT } from './gg_papier_blatt.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GGTEILE } from './gg_teile.js';
import { GGGARTENPLAN } from './gg_gartenplan.js';
export const GGPAPIER = (() => {
  const M = { heute: null, hoehen: null, hoehenWas: '', quellen: null, grund: null };
  const S = { n: 0, fertig: 0, ms: 0, bilder: 0 },
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        console.warn('gg_papier', e);
        return d;
      }
    },
    r2 = v => Math.round(v * 100) / 100,
    rund = Q => Q.map(p => [r2(p[0]), r2(p[1])]),
    boden = (x, y) => {
      const z = KERN.ground ? KERN.ground(x, y) : 0;
      return Number.isFinite(z) ? z : 0;
    };
  // ---------------- what the garden is made of ----------------
  const { OHNE, LATEIN } = REIN;
  // (blossoms the lists have no colour for)
  const BUNT = { dahlie: '#c8475c', erdbeere: '#f7f5ee' };
  const beet = k => (BWARTEN.beet || {})[k] || null,
    pflanze = k => safe(() => GPLAN.data.db.byId.get(k) || GPLAN.data.db.byId.get(k.replace(/_/g, '-')), null) || null;
  const artName = k => (OHNE[k] || (beet(k) && beet(k).name) || (GPBLDATEN.BEETE[k] || [])[0] || (pflanze(k) || {}).name || '').replace(/ \((an der Hauswand|Ziergras|Osterglocke|Porree)\)$/, ''); // prettier-ignore
  function artLatein(k) {
    const w = k.replace(/_weiss$/, ''),
      l = LATEIN[w] || (beet(w) && beet(w).latein) || (pflanze(w) || {}).art || '';
    return l.replace(/ \(.*\)$/, '');
  }
  function lies() {
    const T = GPLAN.site(),
      R = GGPROJEKTE.daten(),
      ort = window.SITE || {},
      name = ort.titel || 'Garten bei Ratscher',
      k = GBAU.state.entw.cur,
      kosten = new Map(),
      arten = {},
      jahre = [];
    for (const F of GBPROJ.belegt(R)) {
      for (const d of F.dinge)
        kosten.set(d.id, { eur: d.alles, eigen: d.eigen, std: d.std, jahr: d.jahr, stand: d.stand });
      jahre.push({ jahr: F.jahr, titel: GBPROJ.fachName(R, F), umbau: F.dinge.filter(d => d.art === 'umbau' && d.stand !== 'gebaut').map(d => ({ name: d.name, eur: d.alles, std: d.std })) }); // prettier-ignore
    }
    const dinge = [],
      offen = [],
      nach = {}; // … by the step of the work they belong to (gg_papier_bau.js)
    for (const it of GBAU.state.items) {
      const B = safe(() => GBAU.built(it), null);
      if (!B) continue;
      const f = B.facts,
        ding = it.typ === 'ding' ? safe(() => GGDATEN.byId.get(it.o.moebel[0].d), null) : null,
        k = kosten.get(it.id) || {},
        fertig = k.stand === 'gebaut',
        A = (B.extra && B.extra.arten) || (B.info && B.info.arten) || null,
        q = {
          id: it.id,
          typ: it.typ,
          name: f.name,
          gruppe: GGTEILE.titel({
            art: 'bau',
            typ: it.typ,
            name: f.name,
            ding,
            gruppe: (GBKAT.typ(it.typ) || {}).gruppe,
          }),
          kind: f.kind,
          P: rund(GBREGELN.grundriss(it, B)),
          m2: r2(f.grund || B.o.w * B.o.d),
          w: B.o.w,
          d: B.o.d,
          h: f.first || 0,
          jahr: k.jahr || R.heute,
          // (what is built already costs nothing any more, and nothing has to be bought for it)
          fertig,
          eur: fertig ? 0 : k.eur || 0,
          eigen: fertig ? 0 : (k.eigen ?? (k.eur || 0)),
          std: fertig ? 0 : k.std || 0,
        };
      if (f.flaeche) q.flaeche = true;
      if (f.linie) q.linie = true;
      if (f.lang) q.lang = r2(f.lang);
      // (ground that is shaped: what is dug and filled, and the walls that hold it)
      const e = it.o.erd;
      if (e) q.erde = { ab: e.ab || 0, auf: e.auf || 0, hoch: Math.max(0, ...(e.mauer || []).map(m => m.hoch || 0)), lang: r2((e.mauer || []).reduce((s, m) => s + (m.lang || 0), 0)) }; // prettier-ignore
      if (f.breit) q.breit = r2(f.breit);
      // (drawn freely: its middle line, which is what one stakes out; the third number says that it has a corner there)
      if (it.o.f && !it.o.f.zu && it.o.f.b)
        q.achse = GBFORM.welt(it, it.o.f.p).map(p => [r2(p[0]), r2(p[1]), p[2] ? 1 : 0]);
      if (A && !Array.isArray(A) && !fertig) {
        q.arten = { ...A };
        for (const a of Object.keys(A)) if (!arten[a]) arten[a] = art(a);
        // (the strawberries under trees are those of the woods: the program draws both alike)
        if (/waldboden/i.test(f.name) && A.erdbeere) {
          q.arten.walderdbeere = A.erdbeere;
          delete q.arten.erdbeere;
          arten.walderdbeere = { ...arten.erdbeere, name: 'Walderdbeere', latein: LATEIN.walderdbeere };
        }
      }
      dinge.push(q);
      if (!fertig) (offen.push(B), (nach[BAU.schritt(q)] || (nach[BAU.schritt(q)] = [])).push(B));
    }
    const pfl = new Map();
    for (const F of GBPROJ.belegt(R))
      for (const q of F.pflanzen) pfl.set(q.i, { eur: q.fest ? 0 : q.eur, jahr: q.jahr, fest: !!q.fest });
    const gehoelze = (GPLAN.ready ? GPLAN.entries() : []).map(e => {
      const g = GPLAN.M.sizeAt(e.p, 999, e.seed),
        k = pfl.get(e.i) || {};
      return {
        key: e.p.id + (e.p.sorte ? ':' + e.p.sorte : ''),
        name: GPLAN.M.fullName(e.p),
        latein: e.p.art || '',
        wuchs: /kraut|boden|wurzel/.test(e.p.schicht || '') ? 'kraut' : /baum/.test(e.p.schicht || '') && e.p.form !== 'strauch' ? 'baum' : 'strauch', // prettier-ignore
        x: r2(e.x),
        y: r2(e.y),
        h: r2(g.H),
        w: r2(g.W),
        bl: e.p.bluete || null,
        ernte: (e.p.ernte && e.p.ernte.monate) || null,
        pflanz: e.p.pflanzzeit || null,
        immer: e.p.laub === 'immergruen',
        eur: k.eur || 0,
        jahr: k.jahr || R.heute,
        fest: !!k.fest,
      };
    });
    const s = R.gesamt,
      gruen = gehoelze.reduce((n, g) => n + g.eur, 0),
      gefaellt = safe(() => (GBBEST.baeume || []).map(i => GBBEST.baum(i)).filter(Boolean), []);
    const D = {
      name,
      entwurf: k,
      titel: safe(() => GBAU.draftName(k), '') || '',
      tag: new Date().toISOString().slice(0, 10),
      grenze: rund(T.boundary || []),
      haus: (T.buildings || []).map(b => ({
        name: b.name || '',
        nachbar: !!b.nachbar,
        // (the draft takes it away)
        weg: !!safe(() => b.key && GBBEST.weg(b.key), false),
        h: r2(b.h || 3),
        P: rund(b.foot),
      })),
      alt: safe(() => (M.heute ? M.heute() : null), null) || {
        flaechen: [],
        wege: (T.paths || []).map(L => ({ L: rund(L), b: T.pathW || 0.6 })),
      },
      baeume: (T.trees || []).map(t => [
        ...t.slice(0, 5),
        gefaellt.some(q => Math.hypot(q.x - t[0], q.y - t[1]) < 0.3),
      ]),
      dinge,
      gehoelze,
      arten,
      // everything there is to buy but trees and shrubs, by the shop that has it
      einkauf: safe(() => GBEINKAUF.zusammen(offen, { mehr: jahre.flatMap(F => F.umbau) }), { eur: 0, fracht: '', gruppen: [] }), // prettier-ignore
      // … and what of it each step needs, the dearest first
      bestellen: Object.fromEntries(Object.entries(nach).map(([s, L]) => [s, safe(() => GBEINKAUF.zusammen(L).gruppen.filter(g => !/^(erd|klein|umbau)$/.test(g.id)).flatMap(g => g.zeilen).filter(z => z.eur >= 20).sort((a, b) => b.eur - a.eur).map(z => ({ was: z.was, menge: z.menge, einheit: z.einheit })), [])])), // prettier-ignore
      // the template it began with: its idea in words, and why everything lies where it lies (grund/entwurf_ein.js)
      idee: safe(() => window.ENTEIN && ENTEIN.worte(GBAU.draftName(k) || ''), null) || null,
      jahre: jahre.map(F => ({ jahr: F.jahr, titel: F.titel })),
      // what is changed on the buildings of today
      umbau: jahre.flatMap(F => F.umbau.map(u => ({ ...u, jahr: F.jahr }))),
      heute: R.heute,
      // (as many hands as somebody said there are: gg/gg_schau_trupp.js)
      leute: safe(() => (SAVE.get('pav-trupp-v1') || {}).n, 0) || 2,
      summe: {
        eur: s.offen.alles + s.ideen.alles + gruen,
        eigen: s.offen.eigen + s.ideen.eigen + gruen,
        std: s.offen.std + s.ideen.std,
      },
      hinweise: safe(() => GGGARTENPLAN.hinweise(), []).map(g => ({ lv: g.lv, kopf: g.kopf, grund: g.grund || '', wo: g.L.length > 1 ? g.L.map(q => q.kurz) : [] })), // prettier-ignore
      hoehen: safe(() => (M.hoehen ? M.hoehen() : []), []),
      hoehenWas: M.hoehenWas,
      quellen: safe(() => (M.quellen ? M.quellen().map(REIN.quelle) : []), []),
      amt: ort.bauamt || 'das Bauamt des Landkreises Hildburghausen',
    };
    // the heights a tape measure lies over: the ground of today and as it is shaped
    D.boden = safe(() => ABSTECK.boden(D, window.FORMEN ? window.FORMEN.grund : null, boden), null);
    return D;
  }
  function art(k) {
    const a = GBARTEN[k] || {},
      q = beet(k),
      farbe =
        BUNT[k] ||
        a.fb ||
        (a.farben && a.farben[0]) ||
        (GPBLDATEN.BEETE[k] || [])[6] ||
        (q && (q.farbe_bluete || (q.gruppe !== 'gemuese' && q.farbe))) ||
        '';
    return {
      name: artName(k),
      latein: q && q.gruppe === 'gemuese' && !LATEIN[k] ? '' : artLatein(k),
      h: a.h || 0,
      bl: (a.zeit && a.zeit.bl) || [],
      farbe,
    };
  }
  // ---------------- pictures ----------------
  const UEBER = 40;
  // the camera of the picture being taken, null: the program's own
  let KAM = null;
  const _v = new THREE.Vector3();
  function kamera() {
    if (!KAM) return false;
    const c = GAME.cam,
      k = KAM;
    c.up.set(...(k.oben || [0, 1, 0]));
    c.position.set(k.p[0], k.p[2], -k.p[1]);
    c.lookAt(_v.set(k.b[0], k.b[2], -k.b[1]));
    c.fov = k.fov;
    c.near = k.near;
    c.far = k.far;
    c.aspect = k.W / k.H;
    // (updates the projection too)
    c.setViewOffset(k.W, k.H, k.x, k.y, k.w, k.h);
    return true;
  }
  // how bright a picture is on the whole, 0 … 1
  function hell(bild) {
    const c = document.createElement('canvas'),
      x = c.getContext('2d');
    c.width = c.height = 24;
    x.drawImage(bild, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    return s / (576 * 255);
  }
  // k: the camera; W × H: the picture in pixels, made of tiles as large as the window's own picture → JPEG address, '' when nothing came
  function nimm(k, W, H, o = {}) {
    const c = GAME.cam,
      cv = GAME.R.domElement,
      keep = { P: { ...P, tgt: P.tgt ? P.tgt.slice() : null }, up: c.up.toArray(), fov: c.fov, near: c.near, far: c.far, aspect: c.aspect, view: c.view ? { ...c.view } : null, fn: CAMSET.fn, gg: GGCAM.fn, vig: GRADE.vig.value }, // prettier-ignore
      bild = document.createElement('canvas'),
      ctx = bild.getContext('2d');
    bild.width = W;
    bild.height = H;
    try {
      GGCAM.fn = null;
      CAMSET.fn = kamera;
      if (o.art) P.mode = o.art;
      if (o.flach) GRADE.vig.value = 0;
      if (o.vor) o.vor();
      if (window.GGZONEN) window.GGZONEN.zeige(null); // (not with the place finder's red and yellow on the ground)
      // (each tile reaches over its neighbours: what is worked out from the picture itself – the shade in corners, smooth edges – needs what is around it)
      const eins = W <= cv.width && H <= cv.height,
        R = eins ? 0 : UEBER,
        tw = cv.width - 2 * R,
        th = cv.height - 2 * R;
      for (let y = 0; y < H; y += th)
        for (let x = 0; x < W; x += tw) {
          KAM = Object.assign({}, k, { W, H, x: x - R, y: y - R, w: cv.width, h: cv.height });
          GAME.shot();
          ctx.drawImage(cv, R, R, tw, th, x, y, tw, th);
        }
      // (paper is darker than a screen, and shade on it a black patch: a little brighter, the darkest most; a view out of the shade or in the evening some more)
      const v = (o.hell ?? 0.06) + Math.min(0.12, Math.max(0, 0.44 - hell(bild)) * 0.8);
      for (const [wie, q] of [
        ['color-dodge', v],
        ['screen', v * 0.55],
      ]) {
        ctx.globalCompositeOperation = wie;
        ctx.fillStyle = `rgb(${Array(3)
          .fill(Math.round(q * 255))
          .join(',')})`;
        ctx.fillRect(0, 0, W, H);
      }
      const url = bild.toDataURL('image/jpeg', o.guete || 0.86);
      return url.length > 4000 ? url : '';
    } finally {
      KAM = null;
      CAMSET.fn = keep.fn;
      GGCAM.fn = keep.gg;
      GRADE.vig.value = keep.vig;
      Object.assign(P, keep.P);
      c.up.fromArray(keep.up);
      Object.assign(c, { fov: keep.fov, near: keep.near, far: keep.far, aspect: keep.aspect });
      if (keep.view && keep.view.enabled)
        c.setViewOffset(keep.view.fullWidth, keep.view.fullHeight, keep.view.offsetX, keep.view.offsetY, keep.view.width, keep.view.height); // prettier-ignore
      else c.clearViewOffset();
      c.updateProjectionMatrix();
      if (DN.active) DN.update(true);
      markDirty(true);
    }
  }
  function oben([x0, y0, x1, y1], px, o = {}) {
    const cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      w = x1 - x0,
      h = y1 - y0,
      z = boden(cx, cy),
      // (two degrees: from more than a kilometre up nothing leans outwards, a roof lies on its walls)
      fov = o.fov || 2,
      weit = h / 2 / Math.tan((fov * Math.PI) / 360);
    return nimm(
      { p: [cx, cy, z + weit], b: [cx, cy, z], oben: [0, 0, -1], fov, near: Math.max(0.5, weit - 60), far: weit + 60 },
      Math.round(px),
      Math.round((px * h) / w),
      {
        art: 'top',
        flach: true,
        hell: 0.09,
        vor() {
          Object.assign(P, { tx: cx, ty: cy, th: h });
          if (DN.active) DN.update(true);
          sunFollow(cx, cy, Math.min(90, Math.max(16, Math.max(w, h) * 0.6)));
          markDirty(true);
        },
      }
    );
  }
  function blick(k, w, h, o = {}) {
    return nimm({ near: 0.1, far: GAME.cam.far, fov: 45, ...k }, Math.round(w), Math.round(h), {
      art: k.art || 'orbit',
      ...o,
      vor() {
        if (k.art !== 'walk')
          Object.assign(P, { tgt: k.b.slice(), r: Math.hypot(k.p[0] - k.b[0], k.p[1] - k.b[1], k.p[2] - k.b[2]) });
        if (DN.active) DN.update(true);
        sunFollow(k.b[0], k.b[1], k.schatten || 30);
        markDirty(true);
      },
    });
  }
  // ---------------- the light of the pictures ----------------
  // a breath: everything that follows the day or stands there a moment later gets its frames. (The window with the plan lies before this one: no animation frames
  // here then, and timers once a second – messages still come at once)
  const atem = () =>
    new Promise(r => {
      const c = new MessageChannel();
      c.port1.onmessage = () => r();
      c.port2.postMessage(0);
    });
  const warte = ms => new Promise(r => setTimeout(r, ms)),
    gruen = () => (window.GBSTAUDE ? GBSTAUDE.fertig().then(() => true) : Promise.resolve(true));
  const steht = () =>
    GBAU.state.items.every(it => {
      if (!GB3D.LIVE.get(it.id)) return false;
      const I = it.typ === 'ding' ? safe(() => GGINNEN.info(it.id), null) : null;
      return !I || !I.wait;
    });
  async function ruhe(ms = 6000) {
    const t0 = performance.now();
    for (let n = 0; performance.now() - t0 < ms; n++) {
      GAME.step(0.05);
      await atem();
      // (the plants' pictures of that week of the year come from a worker: until they are there a raised bed is empty)
      // (planer: and whatever stands there for the first time still wears the mean colour of its photo)
      if (n >= 5 && steht() && !window.BILDER?.offen() && (await Promise.race([gruen(), warte(60)]))) return true;
    }
    return false;
  }
  // the light set by hand stays as it is; the day, the hour and the weather there were come back with zurueck()
  function licht() {
    const v = { mood: GGSTIMMUNG.cur, zeit: GGSONNE.zeit(), e0: DN.e0, t: CLOCK.t },
      ohneWort = f => {
        // (in the plan a mood says that one does not see it there)
        const m = P.mode;
        P.mode = 'orbit';
        try {
          f();
        } finally {
          P.mode = m;
        }
      };
    return {
      setze: k => GGSTIMMUNG.cur !== k && ohneWort(() => GGSTIMMUNG.waehle(k)),
      uhr(m) {
        CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + m;
        DN.update(true);
      },
      zurueck: () =>
        ohneWort(() => {
          if (v.mood) GGSTIMMUNG.cur !== v.mood && GGSTIMMUNG.waehle(v.mood);
          else {
            GGSTIMMUNG.zurueck();
            const h = v.zeit.heute;
            if (h && v.zeit.zeit) GGSONNE.jahreszeit(v.zeit.zeit);
            if (h && v.zeit.stunde) GGSONNE.tageszeit(v.zeit.stunde);
            if (h && !v.zeit.zeit && !v.zeit.stunde) GGSONNE.stelle(v.e0 + Math.floor(v.t / 1440), (v.t % 1440) / 60);
          }
          DN.e0 = v.e0;
          CLOCK.t = v.t;
          CLOCK.ui();
          if (DN.active) DN.update(true);
          markDirty(true);
        }),
    };
  }
  // the minute of the shown day at which the sun stands best for someone who looks from the compass direction az
  function stunde(az, von = 8, bis = 19) {
    const n0 = Math.floor(CLOCK.t / 1440) * 1440,
      nord = safe(() => (Math.atan2(sunDir.x, -sunDir.z) * 180) / Math.PI - DN.state.sunAz, 0) || 0,
      L = [];
    for (let m = von * 60; m <= bis * 60; m += 20) {
      const q = safe(() => DN.sky(DN.jdOf(n0 + m)), null);
      if (q && q.sunEl > 4) L.push({ m, el: q.sunEl, az: (q.sunAz + nord + 720) % 360 });
    }
    return GGRUNDREIN.schoenste(L, az) ?? 13 * 60;
  }
  // the whole garden from the air: from its far end towards the house, so that the house stands behind the garden and not before it
  function flug(D, o = {}) {
    const G = D.grenze.length > 2 ? D.grenze : [[-10, -10], [10, -10], [10, 10], [-10, 10]], // prettier-ignore
      m = GBFORM.mitte(G),
      H = D.haus.filter(h => !h.nachbar).map(h => ({ c: GBFORM.mitte(h.P), a: REIN.flaeche(h.P) })).sort((a, b) => b.a - a.a)[0], // prettier-ignore
      weit = H ? Math.hypot(m[0] - H.c[0], m[1] - H.c[1]) : 0,
      az = o.az ?? (weit > 2 ? (Math.atan2(m[0] - H.c[0], m[1] - H.c[1]) * 180) / Math.PI + 14 : LAGE.az(205)),
      Q = G.map(p => [p[0], p[1], boden(p[0], p[1])]);
    for (const h of D.haus)
      if (!h.nachbar && GBFORM.drin(G, ...GBFORM.mitte(h.P)))
        for (const p of h.P) Q.push([p[0], p[1], boden(p[0], p[1]) + h.h]);
    const fov = o.fov || 28,
      k = REIN.flug(Q, { az, el: o.el || 42, fov, seite: o.seite || 1.25, rand: o.rand ?? 0.01 });
    return {
      p: k.p,
      b: k.b,
      fov,
      near: Math.max(0.5, k.d * 0.1),
      az: (az + 360) % 360,
      schatten: Math.min(90, Math.max(20, k.d * 0.5)),
    };
  }
  // where one stands to see it best: the finest place at noon, the finest bed in the morning, another place in the afternoon, one more in the low sun. The walk
  // through the garden (gg/gg_rundgang_rein.js) says where; a view of a wall rather than of the garden, or of what is in a picture already, makes way for the next best
  const WANN = { platz: 'mittags', blume: 'am Vormittag', ort: 'am Nachmittag', gold: 'am Abend', oben: 'am Nachmittag', tor: 'am Morgen' }; // prettier-ignore
  // „Auf der Liege, mittags“; a name that is a time already, or there already, is left out: „Am Abend im Garten“
  const titel = (name, art, L) => (/^(|Mittag|Feierabend|Die Lichter gehen an)$/.test(name || '') || L.some(q => q.name === name) ? WANN[art][0].toUpperCase() + WANN[art].slice(1) + ' im Garten' : `${name}, ${WANN[art]}`); // prettier-ignore
  // the mist over the ground is gone when the sun stands seventeen degrees high (render/stimmung_rein.js): on paper it would be a grey veil
  function ohneNebel(min) {
    const n0 = Math.floor(CLOCK.t / 1440) * 1440;
    for (let m = min; m < min + 150; m += 10) if (safe(() => DN.sky(DN.jdOf(n0 + m)).sunEl, 90) > 17) return m;
    return min + 150;
  }
  function orte(D) {
    const GR = GGRUNDREIN,
      W = GGRUNDGANG.lies(),
      rs = DN.riseSet(CLOCK.t, 'sun') || {},
      H = GR.stunden(rs.up, rs.down),
      M = (W.sonne = GGRUNDGANG.sonnen(H)),
      F = GR.film(W, { auf: rs.up, unter: rs.down }),
      neu = W.dinge.filter(d => !d.heute),
      G = GR.gruppen(neu.length ? neu : W.dinge, false, 8),
      beete = neu.filter(d => d.art === 'beet' && d.r > 1.2).sort((a, b) => b.r - a.r).slice(0, 8), // prettier-ignore
      film = art => F.filter(q => q.art === art && q.kam).map(q => ({ name: q.name, k: () => q.kam(0.5) })),
      steh = (Z, o, b) => ((P) => P && GR.bogen(P, Z, W, b)(0.5))(GR.stand(Z, W, o)), // prettier-ignore
      platz = (sonne, o, b) => G.map(g => ({ name: GR.ortName(g), k: () => steh(g, { sonne, ...o }, b) })),
      beet = b => ({ name: 'Im Beet', k: () => ((r) => steh({ x: b.x, y: b.y, r: Math.min(1.4, b.r), h: 0.7, dinge: [b] }, { r: [r, r + 0.6, r + 1.2], z: 0.95, pad: 0.3, sonne: M.morgen }, { z: 0.92, z1: 1.02, blick: 0.35, lang: 1.7, nah: 0.97, pad: 0.3, fov: 44 }))(Math.min(3.4, b.r + 1.1)) }), // prettier-ignore
      // the same corner once more, or the same way from two steps further on
      weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
      wohin = k => Math.atan2(k.b[1] - k.p[1], k.b[0] - k.p[0]),
      schon = (a, b) => weit(a.b, b.b) < 4 || (weit(a.p, b.p) < 6 && Math.cos(wohin(a) - wohin(b)) > 0.8),
      L = [];
    let rest = null;
    for (const [art, min, K] of [
      ['platz', H.platz, [...film('platz'), ...platz(M.mittag, {}, { lang: 2.8 })]],
      // (the low sun chooses before the afternoon does)
      ['gold', H.gold, [...film('gold'), ...platz(M.abend, { tief: true }, { lang: 2, nah: 0.9, dreh: -1 })]],
      ['blume', H.blume, [...film('blume'), ...beete.map(beet)]],
      ['ort', H.oben, platz(M.nachmittag, {}, { lang: 2.8 })],
      ['tor', ohneNebel(H.tor), film('tor')],
    ])
      for (const c of L.length < 4 ? K : []) {
        const k = safe(c.k, null);
        if (!k) continue;
        const e = REIN.eigen({ ...k, seite: 1.8 }, D, boden(k.b[0], k.b[1])),
          q = { name: c.name, titel: titel(c.name, art, L), min, k, art, e };
        if (e.wand > 0.4 || e.garten < 0.28 || L.some(q => schon(q.k, k))) {
          if (!rest || e.garten - e.wand > rest.e.garten - rest.e.wand) rest = q;
          continue;
        }
        L.push(q);
        break;
      }
    // (a bare garden: over it, or whatever shows most of it)
    if (!L.length) L.push(...film('oben').slice(0, 1).map(c => ({ name: '', titel: titel('', 'oben', L), min: H.oben, k: c.k(), art: 'oben' }))); // prettier-ignore
    const F0 = ['platz', 'blume', 'ort', 'tor', 'gold', 'oben'];
    return L.length ? L.sort((a, b) => F0.indexOf(a.art) - F0.indexOf(b.art)) : rest ? [rest] : [];
  }
  // all pictures of a document, one a breath; sag(done, of): how far it is → { titel, plan, blicke }, null when it was given up
  async function bilder(D, E, sag = () => true) {
    const L = licht(),
      t0 = performance.now(),
      B = {};
    try {
      if (!(window.GGJAHRE && window.GGJAHRE.an)) L.setze('mittag');
      await ruhe(12000);
      const O = D.dinge.length || D.gehoelze.length ? safe(() => orte(D), []) : [],
        BL = E.blicke(O.length),
        n = E.bilder.length + BL.length;
      let i = 0;
      for (const z of E.bilder) {
        if (sag(i++, n) === false) return null;
        await atem();
        B[z.id] = safe(() => {
          if (z.art === 'oben') return oben(z.kasten, z.px[0]);
          const k = flug(D, { seite: z.px[0] / z.px[1] });
          L.uhr(stunde(k.az));
          return blick(k, ...z.px);
        }, '');
      }
      B.blicke = [];
      for (const [j, z] of BL.entries()) {
        if (sag(i++, n) === false) return null;
        const q = O[j];
        L.uhr(q.min);
        await ruhe(3000);
        B.blicke.push({ titel: q.titel, breit: z.breit, url: safe(() => blick({ p: q.k.p, b: q.k.b, fov: q.k.fov * z.nah, near: 0.07, art: 'walk', schatten: 18 }, ...z.px), '') }); // prettier-ignore
      }
      sag(n, n);
      S.bilder = n;
      return B;
    } finally {
      L.zurueck();
      S.ms = Math.round(performance.now() - t0);
    }
  }
  // ---------------- staking out on the phone (gg_papier_absteck_liste.js) ----------------
  // the same pegs as on the sheet, to tick off: a code to print and a link, for whoever has this function
  function handy(D, E) {
    if (!FUNKTIONEN.hat('abstecken')) return null;
    const A = GGABSTECK.plan(D, E),
      url = new URL(/\/planer(\/|$)/.test(location.pathname) ? 'abstecken.html' : 'planer/abstecken.html', location.href.split(/[?#]/)[0]), // prettier-ignore
      S = window.SPRACHE;
    if (!A.n || A.ecken.length < 2) return null;
    if (!S || !S.an) return GGABSTECKLISTE.mappe(D, A, url.href);
    // (in English: the other phone need not have chosen it, and its page knows no names of plants and pavings)
    url.search = '?sprache=en';
    return GGABSTECKLISTE.mappe({ ...D, titel: S.u(D.titel) }, { ...A, teile: A.teile.map(t => ({ ...t, Z: t.Z.map(z => ({ ...z, name: S.u(z.name) })) })) }, url.href); // prettier-ignore
  }
  // … and without the folder: the list itself, in a page of its own
  function abstecken() {
    const D = lies(),
      h = handy(D, { Z: REIN.sorten(D) });
    if (!h) return (toast('In diesem Entwurf gibt es noch nichts abzustecken.', 2600), false);
    window.open(h.link, '_blank');
    return true;
  }
  // the button: the window first (a browser opens one only on the click), with a word on how far it is, then the document in it. While one is being made a second click
  // shows that one; after its window was closed the next one begins when the pictures of the first have put the day back
  let offen = null,
    lauf = Promise.resolve();
  function drucke() {
    if (offen && !offen.closed) {
      offen.focus();
      return true;
    }
    const w = window.open('', '_blank');
    if (!w) {
      toast('Das Fenster wurde vom Browser blockiert.', 2600);
      return false;
    }
    S.n++;
    const schrift =
      safe(() => [...document.styleSheets].map(s => s.href).find(h => /schrift\.css/.test(h || '')), '') || '';
    const schreibe = h => {
      w.document.open();
      w.document.write(h);
      w.document.close();
    };
    safe(() => schreibe(BLATT.warten({ schrift })));
    offen = w;
    lauf = lauf
      .then(() => fuelle(w, schreibe, schrift))
      .catch(e => {
        console.warn('gg_papier', e);
        if (!w.closed)
          safe(
            () =>
              (w.document.querySelector('.gp-weit').textContent =
                'Das hat nicht geklappt. Schließ dieses Fenster und versuch es noch einmal.')
          );
      })
      .then(() => {
        if (offen === w) offen = null;
      });
    return true;
  }
  async function fuelle(w, schreibe, schrift) {
    await atem();
    const D = lies(),
      E = BLATT.entwurf(D),
      B = await bilder(D, E, (i, n) => {
        if (w.closed) return false;
        safe(() => {
          w.document.querySelector('.gp-weit').textContent =
            i < n ? `Bild ${i + 1} von ${n}` : 'Die Blätter werden gesetzt';
          w.document.querySelector('.gp-balken i').style.width = Math.round((100 * i) / n) + '%';
        });
      });
    if (!B || w.closed) return;
    await atem();
    D.grund = grund();
    // (a phone's new window says its width only once the page stands in it: that of the garden is the same)
    const zoom = BLATT.zoom(GERAET.finger ? window.innerWidth : w.innerWidth);
    schreibe(BLATT.heft(D, E, B, { schrift, zoom, handy: safe(() => handy(D, E), null) }));
    // (the height of a line is only right once its typeface is there)
    await Promise.race([safe(() => w.document.fonts.ready, null), new Promise(r => setTimeout(r, 4000))]);
    BLATT.umbruch(w.document);
    BLATT.drucker(w);
    S.fertig++;
  }
  // the property as it is today: the hours of sun all over it take a moment. In English it goes with what puts its words into it (gg_papier_grund.js)
  const grund = () =>
    safe(() => {
      const G = M.grund ? M.grund() : null,
        S = window.SPRACHE;
      return G && S && S.an ? { ...G, u: t => S.u(t) } : G;
    }, null);
  // its words and drawings without a picture, at once (the tests read them)
  function html() {
    const D = lies(),
      E = BLATT.entwurf(D);
    D.grund = grund();
    return BLATT.heft(D, E, {}, { handy: safe(() => handy(D, E), null) });
  }
  return { S, html, lies, oben, blick, flug, licht, stunde, ruhe, orte, bilder, drucke, abstecken, artName, mit: M };
})();
window.GGPAPIER = GGPAPIER;
