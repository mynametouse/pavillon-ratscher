// ===================== feat/bewuchs: what grows where – the area maps for the template (BWKARTE) =====================
// The helper `bewuchs-daten` makes one small map per 400 m cell of the model grid (the cells of gebaeude/z/): an 8-bit PNG, north up,
// value = class (bits 0–4: lawn, public green, verge, hay meadow, pasture … – BWPHAENO.CLASSES) + 32 × vigour (bits 5–7), and a finer one
// over Falko's garden (0.25 m) – in dist/bewuchs/z/ and dist/bewuchs/garten.png (docs/plans/auftraege/bewuchs-daten.md). Here they are
// fetched near the observer and dropped far (decoded once to bytes), read by the blades through two textures:
//   the guide: 512² texels of 0.5 m (256 m) around the camera, moved when the camera is 32 m from its middle (a full refill, few ms);
//   the site: 368 × 400 texels of 0.25 m over the modelled site (x −50…42, y −52…48) – the garden map with what the runtime knows
//   better: no grass in the pavilion's square, the brook's ditch, on the bridge and the terrace, in the buildings' footprints (also when
//   moved in the plan view: garden/grass.js footRects), on worn patches (GRASS.bare) and – from construction phase 1 on – on the gravel paths.
// Until the helper's maps are there (or without them): a stand-in by rules – the garden lawn, a meadow in the rest of the site, public
// green elsewhere (the blades thin themselves out where the orthophoto is not green; bw_halm.js).
//   BWKARTE.codeAt(x, y)       the code (class | vigour << 5) at model point (x, y) – 0 where nothing grows or nothing is known
//   BWKARTE.want(x, y)         fetch the cells near (x, y), drop the far ones; recentre the guide (call it each frame, cheap)
//   BWKARTE.U                  uniforms of the textures: tBwG/uBwG (guide), tBwS/uBwS (site)
//   BWKARTE.siteDirty()        something came, moved or went: its place in the next picture · .basisNeu() the ground under it again
//   BWKARTE.dingAt(x, y)       what a thing leaves there: 0 all, 1 no flowers, 2 short lawn, 3 nothing (bw_frei.js)
//   BWKARTE.state()            { index, cells, loaded, fallback, guide: [x0, y0], site }
import * as THREE from 'three';
import { BASE } from '../core/head.js';
import { LOAD, markDirty } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { NOPATH } from '../garden/env.js';
import { gravelMask, GRASS, inPoly } from '../garden/grass.js';
import { BODENREIN } from '../garden/boden_rein.js'; // natur-boden
import { STREAM } from '../garden/stream_geo.js';
import { HOF } from '../garden/hof_hubert.js';
import { worldOf } from '../garden/site_base.js';
import { COL, WALK } from '../core/geo.js'; // natur-stauden
import { varOk } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { HAEPPCHEN } from '../core/haeppchen.js'; // v26-fluss
import { CG, WG } from '../game/walkable.js';
import { BWFREI } from './bw_frei.js';
export const BWKARTE = (() => {
  const S = {
    index: null,
    phase: 'idle',
    cells: new Map(),
    fallback: true,
    loaded: 0,
    dropped: 0,
    err: '',
    garden: null,
    guide: null,
    site: null,
  };
  const CELL = 400,
    NEAR = 520,
    FAR = 900;
  // ---------- the stand-in by rules (until the maps are there) ----------
  const SITE = { x0: -50, x1: 42, y0: -52, y1: 48 };
  function ruleAt(x, y) {
    if (x > SITE.x0 && x < SITE.x1 && y > SITE.y0 && y < SITE.y1) {
      if (inPoly(x, y, STREAM.GARTEN) || Math.hypot(x - LAGE.C[0], y - LAGE.C[1]) < 9) return 1 | (6 << 5);
      return 4 | (5 << 5);
    }
    const r = window.ROADS && ROADS.at ? ROADS.at(x, y) : null;
    if (r) return 0;
    return 2 | (5 << 5);
  }
  // ---------- ?lage=echt: track, brook and field where they really lie ----------
  // The maps were made with the axis as it was modelled first (STREAM.AX0): their strips of track, bank and field edge lie turned against
  // the real ones. Near either axis (within the near ground, ±119 m) the class follows from the place beside the real track and brook; what
  // the old strips covered becomes the field that lies there (beyond the track; west of Hubert's yard on both sides) or meadow (between
  // track and gardens). Everything else stays as mapped.
  const ECHT = LAGE.an,
    [Q1, Q2] = STREAM.AX0,
    QL = Math.hypot(Q2[0] - Q1[0], Q2[1] - Q1[1]),
    QN = [(Q2[1] - Q1[1]) / QL, (Q1[0] - Q2[0]) / QL]; // into the gardens, as STREAM.N
  // the strips themselves: 0 on the track and in the channel, the verge, the top of the bank; −1 beside them
  function streifen(t, o, q) {
    if (Math.abs(q) < 1.8) return 0;
    if (q > 0 && STREAM.quer(t, 0.5) && o < STREAM.cOff(t) + STREAM.WT + 1.2) return 0; // a drive over the brook
    if (Math.abs(q) < 2.6) return 3 | (4 << 5);
    if (q > 0 && t <= STREAM.TE) {
      const a = Math.abs(o - STREAM.cOff(t));
      if (a < STREAM.WT + 0.2) return 0;
      if (a < STREAM.WT + 0.9) return 8 | (5 << 5);
    }
    return -1;
  }
  const echtStreifen = (x, y) => {
    const [t, o] = STREAM.loc(x, y);
    return streifen(t, o, o - STREAM.pathOff(t));
  };
  // the fields' own class (their crop) at a place well inside each: north of the track, west of Hubert's yard
  const feld = (x, y) => {
    const c = S.cells.get(Math.floor(x / CELL) + '_' + Math.floor(y / CELL));
    if (!c || c.state !== 'ok') return 9 | (5 << 5);
    const v = c.n - 1 - Math.floor((y - c.j * CELL) / c.res);
    return c.px[v * c.n + Math.floor((x - c.i * CELL) / c.res)] || 9 | (5 << 5);
  };
  const westfeld = (x, y) => x < -35 + (y - 41) * 0.36; // beyond the west edge of Hubert's yard, drawn on to the brook
  function echtCode(x, y, c) {
    if (Math.abs(x) > 119 || Math.abs(y) > 119) return c;
    if (HOF.kahl(x, y)) return 0; // the neighbours' yard, his entrance and the second crossing: gravel and concrete
    const [t, o] = STREAM.loc(x, y),
      q = o - STREAM.pathOff(t), // from the track's middle towards the gardens
      alt = (x - Q1[0]) * QN[0] + (y - Q1[1]) * QN[1];
    if (t > STREAM.TE + 6 || q < -45 || q > 60) return c;
    const s = streifen(t, o, q);
    if (s >= 0) return s;
    const k = c & 31,
      acker = k === 9 || k === 10;
    if (q < 0) return q > -3.8 ? 10 | (4 << 5) : acker || (alt > -4 && alt < 10) ? feld(40, 70) : c;
    // the old strips: track, brook and their edges, and the field beyond them
    if (alt > 10 || !(acker || k === 8 || k === 3 || (alt > -4 && (k === 0 || k === 7)))) return c;
    return westfeld(x, y) ? feld(-80, 50) : 4 | (5 << 5);
  }
  // ---------- the cells ----------
  // new data: the guide starts its refill again (a refill under way would keep rows read before)
  const stale = () => {
    if (S.guide) {
      S.guide.c = null;
      S.guide.job = null;
    }
  };
  const key = (i, j) => i + '_' + j;
  // natur-start: are maps still on their way? While the page loads, the windows that are filled from them (the guide, the garden's own map, the far bloom: bewuchs.js) wait until all are
  // there – they used to begin anew with each of a dozen. offen: something is still to be done (boot/boot.js waits for it before it opens the page)
  const laedt = () =>
    S.phase === 'idle' ||
    S.phase === 'index' ||
    (!!(S.index && S.index.garten) && !S.garden && !S.gartenFehlt) ||
    [...S.cells.values()].some(c => c.state === 'load');
  const wartet = () => !LOAD.ready && laedt();
  const offen = () => laedt() || !!(S.guide && S.guide.job);
  function loadIndex() {
    if (S.phase !== 'idle') return;
    S.phase = 'index';
    fetch(BASE + 'bewuchs/z/index.json')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('index.json ' + r.status))))
      .then(j => {
        S.index = j;
        S.fallback = false;
        S.phase = 'ok';
        if (j.garten) loadGarden(j.garten);
        stale(); // refill with the real data
      })
      .catch(e => {
        S.err = String((e && e.message) || e);
        S.phase = 'none'; // no maps: the rules
        stale();
        basisNeu();
      });
  }
  // a PNG → its red channel (bytes); size from the picture
  function decode(url) {
    return fetch(url)
      .then(r => (r.ok ? r.blob() : Promise.reject(new Error(url + ' ' + r.status))))
      .then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then(bm => {
        const w = bm.width,
          h = bm.height,
          cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const cx = /** @type {any} */ (cv).getContext('2d', { willReadFrequently: true });
        cx.drawImage(bm, 0, 0);
        const d = cx.getImageData(0, 0, w, h).data,
          px = new Uint8Array(w * h);
        for (let i = 0; i < px.length; i++) px[i] = d[i * 4];
        bm.close && bm.close();
        return { w, h, px };
      });
  }
  function loadGarden(g) {
    decode(BASE + 'bewuchs/garten.png')
      .then(r => {
        S.garden = Object.assign({ x0: g.x0, y0: g.y0, res: g.res || 0.25 }, r);
        basisNeu();
      })
      .catch(e => {
        S.gartenFehlt = true;
        S.err = String((e && e.message) || e);
      });
  }
  function want(x, y) {
    if (S.phase === 'idle') loadIndex();
    if (S.index && S.index.cells) {
      const i0 = Math.floor((x - NEAR) / CELL),
        i1 = Math.floor((x + NEAR) / CELL),
        j0 = Math.floor((y - NEAR) / CELL),
        j1 = Math.floor((y + NEAR) / CELL);
      let busy = 0;
      for (const c of S.cells.values()) if (c.state === 'load') busy++;
      for (let i = i0; i <= i1 && busy < 2; i++)
        for (let j = j0; j <= j1 && busy < 2; j++) {
          const k = key(i, j),
            meta = S.index.cells[k];
          if (!meta || S.cells.has(k)) continue;
          const c = { k, i, j, res: meta.res || 1, state: 'load', px: null, n: 0 };
          S.cells.set(k, c);
          busy++;
          decode(BASE + 'bewuchs/z/' + k + '.png')
            .then(r => {
              c.px = r.px;
              c.n = r.w;
              c.res = CELL / r.w;
              c.state = 'ok';
              S.loaded++;
              stale();
              // a cell under the modelled site: the site texture reads it where the garden map has nothing
              if (
                (c.i + 1) * CELL > SITE.x0 &&
                c.i * CELL < SITE.x1 &&
                (c.j + 1) * CELL > SITE.y0 &&
                c.j * CELL < SITE.y1
              )
                basisNeu();
            })
            .catch(e => {
              c.state = 'err';
              S.err = String((e && e.message) || e);
            });
        }
      // far ones out of memory
      for (const [k, c] of S.cells) {
        const cx = (c.i + 0.5) * CELL,
          cy = (c.j + 0.5) * CELL;
        if (Math.max(Math.abs(cx - x), Math.abs(cy - y)) > FAR + CELL / 2 && c.state !== 'load') {
          S.cells.delete(k);
          S.dropped++;
          stale();
        }
      }
    }
    if (!wartet()) guideAt(x, y);
  }
  // the code at (x, y): the site's (garden and runtime), a cell's, or the rules
  function codeAt(x, y) {
    const st = S.site;
    if (st && st.px && x > SITE.x0 && x < SITE.x1 && y > SITE.y0 && y < SITE.y1) {
      const u = Math.floor((x - SITE.x0) / st.res),
        v = Math.floor((y - SITE.y0) / st.res);
      if (u >= 0 && v >= 0 && u < st.w && v < st.h) return st.px[v * st.w + u];
    }
    return dataAt(x, y);
  }
  function dataAt(x, y) {
    if (S.fallback) return S.phase === 'index' ? 0 : ruleAt(x, y);
    const i = Math.floor(x / CELL),
      j = Math.floor(y / CELL),
      c = S.cells.get(key(i, j));
    if (!c) return S.index && S.index.cells[key(i, j)] ? 0 : ruleOutside(x, y);
    if (c.state !== 'ok') return 0;
    const u = Math.floor((x - i * CELL) / c.res),
      v = c.n - 1 - Math.floor((y - j * CELL) / c.res); // north up
    if (u < 0 || v < 0 || u >= c.n || v >= c.n) return 0;
    return ECHT ? echtCode(x, y, c.px[v * c.n + u]) : c.px[v * c.n + u];
  }
  // beyond the cells the helper has made so far: nothing (the world tiles get theirs in stage 5)
  const ruleOutside = () => 0;
  // ---------- the guide around the camera ----------
  const GN = 512,
    GR = 0.5;
  const gData = new Uint8Array(GN * GN),
    gTex = new THREE.DataTexture(gData, GN, GN, THREE.RedFormat, THREE.UnsignedByteType);
  gTex.magFilter = gTex.minFilter = THREE.NearestFilter;
  gTex.generateMipmaps = false;
  gTex.needsUpdate = true;
  const U = {
    tBwG: { value: gTex },
    uBwG: { value: new THREE.Vector4(0, 0, 1 / (GN * GR), 1 / (GN * GR)) },
    tBwS: { value: null },
    uBwS: { value: new THREE.Vector4(SITE.x0, SITE.y0, 1 / (SITE.x1 - SITE.x0), 1 / (SITE.y1 - SITE.y0)) },
  };
  S.guide = { x0: NaN, y0: NaN, c: null, job: null };
  // one row of texels from the cells: at most two cells cross a row of the window, each read in a tight loop
  function fillRow(buf, o, x0, y, n, res) {
    if (S.fallback) {
      buf.fill(S.phase === 'index' ? 0 : 2 | (5 << 5), o, o + n); // the site texture has the garden; the blades thin out off the green
      return;
    }
    const j = Math.floor(y / CELL);
    let i = 0;
    while (i < n) {
      const ci = Math.floor((x0 + (i + 0.5) * res) / CELL),
        iEnd = Math.min(n, Math.ceil(((ci + 1) * CELL - x0) / res - 0.5)),
        c = S.cells.get(key(ci, j));
      if (!c || c.state !== 'ok') buf.fill(0, o + i, o + iEnd);
      else {
        const v = c.n - 1 - Math.floor((y - j * CELL) / c.res);
        if (v < 0 || v >= c.n) buf.fill(0, o + i, o + iEnd);
        else {
          const ro = v * c.n,
            bx = ci * CELL;
          for (let k = i; k < iEnd; k++)
            buf[o + k] = c.px[ro + Math.min(c.n - 1, Math.floor((x0 + (k + 0.5) * res - bx) / c.res))];
        }
      }
      i = Math.max(iEnd, i + 1);
    }
    if (ECHT && Math.abs(y) < 119)
      for (let k = 0; k < n; k++) buf[o + k] = echtCode(x0 + (k + 0.5) * res, y, buf[o + k]);
  }
  function guideAt(x, y) {
    const G = S.guide,
      half = (GN * GR) / 2;
    const fresh = !(Math.abs(x - (G.x0 + half)) < 32 && Math.abs(y - (G.y0 + half)) < 32);
    if (!fresh && G.c && !G.job) return;
    // a new window, or new data: refilled within ~3 ms a frame
    if (!G.job || fresh) {
      const x0 = Math.floor((x - half) / 8) * 8,
        y0 = Math.floor((y - half) / 8) * 8;
      if (G.job && G.job.x0 === x0 && G.job.y0 === y0) {
        // the same window: go on
      } else G.job = { x0, y0, row: 0, buf: new Uint8Array(GN * GN) };
    }
    const J = G.job,
      t0 = performance.now();
    while (J.row < GN && performance.now() - t0 < 3) {
      const r1 = Math.min(GN, J.row + 32);
      for (let j = J.row; j < r1; j++) fillRow(J.buf, j * GN, J.x0, J.y0 + (j + 0.5) * GR, GN, GR);
      J.row = r1;
    }
    if (J.row < GN) return;
    gData.set(J.buf);
    gTex.needsUpdate = true;
    G.x0 = J.x0;
    G.y0 = J.y0;
    G.c = true;
    G.job = null;
    U.uBwG.value.set(G.x0, G.y0, 1 / (GN * GR), 1 / (GN * GR));
    markDirty();
  }
  // ---------- the site: the garden map with what the runtime knows ----------
  // natur-stauden: in two layers. The ground (`basis`: the garden map, the brook, the middle – it changes with the phase, a few rows a frame) and what
  // stands, lies, carries or opens (bw_frei.js – worked out at once, so that a thing set down clears its place in the same picture). The texture:
  // red the code, green what grows there: 0 all of it, 128 no flowers (the edge of a thing), 255 short lawn only (before a door, under a table)
  const SR = 0.25,
    SW = Math.round((SITE.x1 - SITE.x0) / SR),
    SH = Math.round((SITE.y1 - SITE.y0) / SR);
  const sData = new Uint8Array(SW * SH * 2),
    sTex = new THREE.DataTexture(sData, SW, SH, THREE.RGFormat, THREE.UnsignedByteType);
  sTex.magFilter = sTex.minFilter = THREE.NearestFilter;
  sTex.generateMipmaps = false;
  U.tBwS.value = sTex;
  const basis = new Uint8Array(SW * SH), // the code without any thing
    // 1: nothing ever (the water, the bridge, the gravel of the middle) · 2: inside Falko's garden · 4: the brook's bank (its growth stays, whatever is
    // planned across it)
    marke = new Uint8Array(SW * SH),
    klasse = new Uint8Array(SW * SH), // a class that something planned gives the place (a lawn, a meadow)
    DING = BWFREI.schicht({ x0: SITE.x0, y0: SITE.y0, res: SR, w: SW, h: SH });
  S.site = { res: SR, w: SW, h: SH, px: null, job: null, n: 0, formen: 0, ms: 0 };
  // the ground again (the garden map has come, another phase, the terrace of today moved)
  function basisNeu() {
    S.site.job = { row: 0, buf: new Uint8Array(SW * SH), m: new Uint8Array(SW * SH) };
  }
  // something came, moved or went
  let dinge = true;
  function siteDirty() {
    dinge = true;
  }
  const verlegt = () => !!(window.GBBEST && GBBEST.terrasseVerlegt && GBBEST.terrasseVerlegt());
  // the things over the ground, all at once (about 2 ms; a form is turned into its cells only the first time)
  const ALT = { cg: null, wg: null, ph: NaN, tueren: -1, terr: null };
  let fernUm = 0;
  function dingeLegen() {
    const t0 = performance.now(),
      G2R = Math.PI / 180,
      L = BWFREI.formen({
        R: GRASS.footRects ? GRASS.footRects() : [],
        FOOT: (window.SITE_FOOT || []).map(f => ({
          box: [...worldOf(f.b, f.ox || 0, f.oy || 0), Math.sin(f.b.az * G2R), Math.cos(f.b.az * G2R), f.hx, f.hy],
        })),
        COL,
        WALK,
        DOORS: window.DOORS || {},
        ph: window.PHASE | 0,
        varOk,
        boden: (x, y) => KERN.ground(x, y),
        SITE,
      });
    // (v26-fluss: a whole new garden brings a hundred forms – their cells first, a few ms a picture)
    if (S.site.formen && !DING.vorab(L, HAEPPCHEN.ms(6))) return false;
    DING.lege(L);
    // garten-pflanzen (marked, V20s): areas planned in „Garten gestalten“ say what grows there – a lawn mown short, a hay meadow with its flowers
    // (gbau/gb_3d.js: window.SITE_KLASSE [{ r: rect { c, az, hx, hy } or outline (natur-wege), k: class }]); the vigour as the map has it
    klasse.fill(0);
    for (const q of window.SITE_KLASSE || []) {
      const Z = DING.zellen(BWFREI.ausRect(q.r, 0, 0, 'K'));
      // (nur: natur-jahre – only where one of these kinds grows)
      if (q.nur) {
        for (let i = 0; i < Z.length; i++) if (q.nur.includes((klasse[Z[i]] || basis[Z[i]]) & 31)) klasse[Z[i]] = q.k;
      } else for (let i = 0; i < Z.length; i++) klasse[Z[i]] = q.k;
    }
    S.site.formen = L.length;
    zusammen();
    S.site.ms = +(performance.now() - t0).toFixed(1);
    return true;
  }
  function zusammen() {
    const px = S.site.px,
      T = DING.T;
    if (!px) return;
    for (let i = 0; i < px.length; i++) {
      let c = basis[i];
      const m = marke[i],
        t = T[i];
      if (klasse[i] && !(m & 4)) c = klasse[i] | (c & 0xe0 || 0x60);
      if (!(c & 31) || m & 1 || t > 2) c = 0;
      // a lawn inside Falko's garden is his own (class 18): it grows until he mows it
      else if ((c & 31) === 1 && m & 2) c = (c & 0xe0) | 18;
      px[i] = c;
      sData[i * 2] = c;
      sData[i * 2 + 1] = t === 2 ? 255 : t === 1 ? 128 : 0;
    }
    sTex.needsUpdate = true;
    fernUm = performance.now() + 700; // (the far bloom follows when all has been set down)
    markDirty();
  }
  // what a thing leaves of the place: 0 all, 1 no flowers, 2 short lawn, 3 nothing (bw_frei.js)
  function dingAt(x, y) {
    const u = Math.floor((x - SITE.x0) / SR),
      v = Math.floor((y - SITE.y0) / SR);
    return u >= 0 && v >= 0 && u < SW && v < SH ? DING.T[v * SW + u] : 0;
  }
  // natur-boden: the banks of the brook are overgrown down to the water – tall and lush at its edge, grass above; bare only the bridge, the stairs and
  // a drive over it
  function uferCode(x, y) {
    const [t] = STREAM.loc(x, y),
      a = Math.abs(STREAM.across(x, y)),
      r = BODENREIN.rausch(x * 0.8, y * 0.8);
    if (STREAM.quer(t, 0.5) || a < 0.62 + 0.25 * r) return 0;
    if (STREAM.STAIRS.some(q => Math.abs(t - q.t) < STREAM.SW + 0.3)) return 0;
    if (Math.abs(t - STREAM.TERR.t) < STREAM.TERR.ht + 0.3) return 18 | (3 << 5); // before the seat at the water the view stays open
    return a < 1.0 ? 18 | (6 << 5) : a < 1.35 + 0.8 * r ? 8 | (3 << 5) : 18 | (5 << 5);
  }
  // the ground's code at a place; + 256: nothing ever grows there, + 512: inside Falko's garden, + 1024: the brook's bank
  function siteCode(x, y) {
    // the garden map (or the rules) …
    let c;
    const g = S.garden,
      [gx, gy] = LAGE.zurueck(x, y); // the place in the garden's drawing (the map of the garden was made with it)
    if (g && ECHT && !inPoly(x, y, STREAM.GARTEN)) {
      c = dataAt(x, y);
      // what the drawing's border held beyond the real one: Hubert's lawn in the west, Ronald's meadow in the east
      if (((c & 31) === 1 || (c & 31) === 7) && x > -16 && x < 20 && y > -48 && y < 40) c = (gx > 5 ? 4 : 1) | (5 << 5);
    } else if (g) {
      const u = Math.floor((gx - g.x0) / g.res),
        v = g.h - 1 - Math.floor((gy - g.y0) / g.res);
      c = u >= 0 && v >= 0 && u < g.w && v < g.h ? g.px[v * g.w + u] : dataAt(x, y);
      // (v25-blick: … and the hem along the drawing's border is lawn, too: half a metre wide it ran two to four metres inside the real one – a single file of
      // weeds straight across the mown lawn. What nobody mows along the real border: garden/boden_rein.js)
      if (ECHT && (c & 31) === 7) c = 1 | (5 << 5);
      // the old brook and its bank at the north border are lawn today, as far as the real channel leaves them
      if (ECHT && gy > 17) {
        if ([0, 7, 8, 3, 9, 10].includes(c & 31)) c = 1 | (5 << 5);
        const s = echtStreifen(x, y);
        if (s >= 0) c = s;
      }
    } else c = S.fallback ? ruleAt(x, y) : dataAt(x, y);
    // … and nothing where the runtime knows better (what stands or lies: bw_frei.js)
    const nie = 256;
    // natur-boden: in the garden of today only the slab with the old garage keeps the grass out, later the pavilion with its gravel
    if (NOPATH.value ? gx > 0 && gx < 4 && gy > 0 && gy < 4 : gx > -1.0 && gx < 6.8 && gy > -1.0 && gy < 5.0)
      return nie;
    if (STREAM.onBridge(x, y)) return nie;
    if (STREAM.inDitch(x, y, 0.2)) {
      c = ECHT ? uferCode(x, y) : 0;
      if (!c) return nie;
      c |= 1024;
    }
    if (!NOPATH.value && gravelMask(x, y) > 0.08) return nie;
    if (inPoly(x, y, STREAM.GARTEN)) c |= 512;
    const T = STREAM.TERR;
    // garten-bestand (marked, V20t): a draft moved or took away the slab terrace – its place of today grows again (gbau/gb_bestand.js;
    // where it lies now GRASS.bare keeps the grass out)
    if (T && !verlegt()) {
      const [t, o] = STREAM.loc(x, y);
      if (t > T.t - T.ht - 0.85 && t < T.t + T.ht + 0.25 && o > T.o - T.ho - 0.9 && o < T.o + T.ho + 0.25) return nie;
    }
    return c;
  }
  // the ground: within ~3 ms a frame (the first time, another phase); the things lie over it in the meantime as they are
  function siteTick() {
    const st = S.site,
      J = st.job;
    if (!J) return false;
    const t0 = performance.now();
    while (J.row < SH && performance.now() - t0 < 3) {
      const v = J.row++,
        y = SITE.y0 + (v + 0.5) * SR,
        o = v * SW;
      for (let u = 0; u < SW; u++) {
        const c = siteCode(SITE.x0 + (u + 0.5) * SR, y);
        J.buf[o + u] = c & 255;
        J.m[o + u] = c >> 8;
      }
    }
    if (J.row < SH) return true;
    basis.set(J.buf);
    marke.set(J.m);
    st.px = st.px || new Uint8Array(SW * SH);
    st.job = null;
    if ((window.SITE_KLASSE || []).some(q => q.nur)) dinge = true; // (they ask what grew there)
    zusammen();
    return false;
  }
  let lastPath = -1;
  function tick() {
    const te = verlegt();
    if (NOPATH.value !== lastPath || te !== ALT.terr) {
      lastPath = NOPATH.value;
      ALT.terr = te;
      basisNeu();
    }
    if (!wartet()) siteTick();
    // natur-stauden: the things in the very picture in which they stand there – what the garden reports (GRASS.onFoot), new walk surfaces and
    // obstacles (game/walkable.js rebuildGrids makes new grids), another phase, a door more or less
    const n = Object.keys(window.DOORS || {}).length;
    if (dinge || CG !== ALT.cg || WG !== ALT.wg || window.PHASE !== ALT.ph || n !== ALT.tueren) {
      dinge = false;
      Object.assign(ALT, { cg: CG, wg: WG, ph: window.PHASE, tueren: n });
      dinge = !dingeLegen(); // (v26-fluss: not through yet – on with the next picture)
    }
    if (fernUm && performance.now() > fernUm) {
      fernUm = 0;
      S.site.n++;
    }
  }
  const state = () => ({
    index: S.phase,
    fallback: S.fallback,
    cells: S.cells.size,
    loaded: S.loaded,
    dropped: S.dropped,
    garden: !!S.garden,
    guide: [S.guide.x0, S.guide.y0],
    site: S.site.n,
    dinge: { formen: S.site.formen, ms: S.site.ms, n: DING.n },
    err: S.err,
  });
  Object.assign(S, {
    codeAt,
    dataAt,
    dingAt,
    want,
    U,
    siteDirty,
    basisNeu,
    neu: stale,
    tick,
    state,
    SITE,
    ruleAt,
    wartet,
    offen,
  }); // (neu, v27: something out there stands elsewhere now)
  return S;
})();
if (typeof window !== 'undefined') window.BWKARTE = BWKARTE;
