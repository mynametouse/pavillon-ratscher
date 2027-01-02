// ===================== planer: a small map of its own (KARTE) =====================
// Web Mercator on one canvas, no library: tiles of pictures, drag, wheel to the pointer, a calm flight to a place; on top layers that draw and take the mouse.
//   KARTE.baue(el, { ort: { lon, lat } | [lon, lat], zoom, modus: 'luftbild' | 'karte', lagen: [more layers of tiles, as LUFTBILD.lagen() gives them] }) → karte
//       zoom as everywhere on the web: 19 is about 19 cm a pixel here
//   karte.aufBild([lon, lat]) → [px, py]   .vomBild([px, py]) → [lon, lat]     CSS pixels from the map's upper left corner
//   karte.zeige(lon, lat, zoom, { sofort, reise })   .passe([w, s, o, n], { rand (px, or { l, r, t, b }), hoechstens, sofort })   .ort() → { lon, lat, zoom }   .meterProPx() → real metres
//       both give a promise: true when it has arrived, false when somebody has taken hold of the map on the way. reise: whoever does that is there at once
//   karte.schicht({ male(ctx, karte, t) → true: draw again, maus(ev, karte) → true: used up }) → { weg(), neu() }
//       ev = { typ: 'pointerdown' | 'pointermove' | 'pointerup' | 'dblclick' | 'contextmenu' | 'wheel' | 'pointerleave', px: [x, y], e }. The layer hung in last gets the mouse
//       first. Who uses up a pointerdown gets every pointermove up to the pointerup, and the map does not slide.
//       Of a press that nobody used up and that did not drag the map, the layers get the pointerup, too; then it is a 'klick'.
//   karte.hoer('bewegt' | 'ruht' | 'klick' | 'zeiger' | 'stoerung' | 'modus', fn) → weg()     klick: { lonlat, px, e }, a press without a drag that no layer used up
//   karte.modus('luftbild' | 'karte')   .aelter(true | false)  the older photo of a place that has two   .bild({ ort, kasten: [w, s, o, n] in metres around ort, mProPx, infrarot })  the photo as pixels (luftbild.js)
//   karte.welt([lon, lat]) → [0 … 1, 0 … 1]   .ausWelt([u, v]) → [px, py]     for layers with many points: the first once, the second every time
//   karte.platz([x0, y0, x1, y1], immer) → bool      while drawing: is this box still free of writing? Then it is taken. immer: taken in any case
//   karte.nadel([lon, lat] | null) → where the needle stands: „this is what you looked for“; without an argument it only tells
//   karte.schalter(text, titel, tu) → button      a switch beside „Luftbild | Karte“, in a box of its own (parentNode); who asked for it keeps aria-pressed right
//   karte.el  .neu()  .weg()
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { LAND } from './laender.js';
import { LUFTBILD } from './luftbild.js';
import { stil } from './stil.js';
import { WELTKARTE } from './weltkarte.js';
export const KARTE = (() => {
  const CSS = `
.gk{--gkp:var(--papier,#f6f7f3);--gkt:var(--tinte,#23241f);--gkl:var(--linie,#cfd3c8);position:absolute;inset:0;overflow:hidden;background:#dfe3d6;touch-action:none;outline:none;user-select:none;-webkit-user-select:none;font:400 13px/1.4 var(--gk-schrift,"IBM Plex Sans",system-ui,"Segoe UI",Roboto,sans-serif);color:var(--gkt)}
.gk>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gk:focus,.gk:focus-visible{outline:none}
.gk:focus-visible:not(.maus)::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 3px #f4c542;pointer-events:none}
.gk-knoepfe{position:absolute;right:12px;top:12px;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
.gk-reihe{display:flex;gap:10px}
.gk-seg{pointer-events:auto;display:flex;border-radius:9px;overflow:hidden;background:var(--gkp);box-shadow:0 1px 5px #0005}
.gk-seg.auf{flex-direction:column}
.gk-seg[hidden]{display:none}
.gk-seg button{border:0;background:transparent;color:var(--gkt);font:500 13px/1 inherit;font-family:inherit;min-height:34px;padding:0 13px;cursor:pointer}
.gk-seg.auf button{width:36px;height:36px;padding:0;font-size:20px;line-height:1}
.gk-seg button+button{border-left:1px solid var(--gkl)}
.gk-seg.auf button+button{border-left:0;border-top:1px solid var(--gkl)}
.gk-seg button:hover{background:var(--platte,#e2e5dd)}
.gk-seg button[aria-pressed=true]{background:var(--gkt);color:var(--auf,#fff)}
.gk-seg button:focus-visible{outline:3px solid #f4c542;outline-offset:-3px}
.gk-fuss{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;align-items:flex-end;gap:12px;pointer-events:none}
.gk-mass{margin:0 0 9px 12px;font-weight:500;font-size:12px;color:#fff;text-shadow:0 0 3px #000,0 0 6px #000;white-space:nowrap}
.gk-mass i{display:block;height:5px;margin-top:2px;border:2px solid #fff;border-top:0;filter:drop-shadow(0 0 1.5px #000)}
.gk-quellen{pointer-events:auto;font-size:11px;line-height:1.35;padding:3px 8px;background:color-mix(in srgb,var(--gkp) 90%,transparent);border-top-left-radius:7px;max-width:min(70%,720px);text-align:right}
.gk-quellen a{color:inherit}
.gk-kurz{display:none;border:0;background:transparent;color:inherit;font:inherit;min-height:26px;padding:4px 6px;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.gk-hinweis{position:absolute;left:12px;right:292px;top:12px;width:fit-content;max-width:460px;margin-inline:auto;background:var(--gkp);border-left:4px solid #e2a21d;border-radius:8px;box-shadow:0 3px 14px #0005;padding:9px 13px;display:flex;gap:12px;align-items:center}
.gk-hinweis[hidden]{display:none}
@media (max-width:700px){.gk-hinweis{right:62px;top:56px;margin-inline:0;flex-wrap:wrap;gap:8px 12px}.gk-quellen{max-width:80%;font-size:10px;line-height:1.3;padding:2px 6px}.gk-kurz{display:inline-block;pointer-events:auto}.gk-quellen.zu .gk-lang{display:none}.gk-quellen.selbst{pointer-events:none}}
.gk-hinweis button{border:1px solid var(--gkl);background:var(--feld,#fff);border-radius:7px;padding:6px 10px;font:500 13px/1.2 inherit;font-family:inherit;cursor:pointer;white-space:nowrap;color:inherit}
`;
  const VON = 5.4,
    BIS = 21.6,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    welt = p => GRUNDGEO.kachel(0, p[0], p[1]),
    ausweltGrad = w => GRUNDGEO.kachelGrad(0, w[0], w[1]);

  function baue(el, o = {}) {
    stil('gk', CSS);
    const D = el.ownerDocument,
      W = D.defaultView,
      mach = (name, klasse, in_) => {
        const e = D.createElement(name);
        if (klasse) e.className = klasse;
        if (in_) in_.appendChild(e);
        return e;
      };
    const kiste = mach('div', 'gk', el);
    kiste.tabIndex = 0;
    kiste.setAttribute('role', 'application');
    kiste.setAttribute('aria-label', T('Karte: ziehen verschiebt, das Mausrad zoomt'));
    const cv = mach('canvas', '', kiste),
      g = cv.getContext('2d', { alpha: false });
    const start = o.ort ? (Array.isArray(o.ort) ? o.ort : [o.ort.lon, o.ort.lat]) : [10.35, 51.15];
    let m = welt(start), // the middle of the picture, 0 … 1 across the world
      z = clamp(o.zoom ?? 5.8, VON, BIS),
      zZiel = z,
      anker = null, // { px, w }: while zooming this place stays under the pointer
      flug = null,
      schwung = null,
      B = 1,
      H = 1,
      dpr = 1,
      modus = o.modus || 'luftbild',
      aelter = false, // where there are two photos: the older one, which shows more
      rahmenId = 0,
      vor = 0,
      ruhe = 0,
      tot = false;
    const S = (zoom = z) => 256 * 2 ** zoom,
      ausWelt = w => [(w[0] - m[0]) * S() + B / 2, (w[1] - m[1]) * S() + H / 2],
      inWelt = px => [m[0] + (px[0] - B / 2) / S(), m[1] + (px[1] - H / 2) / S()],
      aufBild = p => ausWelt(welt(p)),
      vomBild = px => ausweltGrad(inWelt(px)),
      ort = () => {
        const [lon, lat] = ausweltGrad(m);
        return { lon, lat, zoom: z };
      },
      meterProPx = () => (2 * Math.PI * 6378137) / S() / GRUNDGEO.streckung(ort().lat);

    // ---------------- who listens ----------------
    const ohren = {};
    const hoer = (name, fn) => {
      (ohren[name] = ohren[name] || new Set()).add(fn);
      return () => ohren[name].delete(fn);
    };
    const sag = (name, was) => ohren[name] && [...ohren[name]].forEach(fn => fn(was));

    // ---------------- tiles ----------------
    // (beyond the border the map is drawn here, weltkarte.js: only for whoever looks there, in Germany nobody asks for it)
    const weltkarte = WELTKARTE.baue(),
      lagen = [weltkarte.lage, ...LUFTBILD.lagen({ aelter: () => aelter }), ...(o.lagen || [])],
      vorrat = new Map(), // key → { bilder: [Image], offen, da, fehlt, t0, zuletzt }
      warte = [];
    const laufend = {}; // layer → pictures on their way. Each has its own places: a photo service that hangs must not hold up the map below it
    const GLEICHZEITIG = 6,
      GEDULD = 15000;
    const schluessel = (L, tz, x, y) => `${L.id}/${tz}/${x}/${y}`;
    // one tile: made of one picture, or of several where two states meet
    function kachel(L, tz, x, y, holen) {
      const s = schluessel(L, tz, x, y);
      let k = vorrat.get(s);
      if (k && k.fehlt && holen && W.performance.now() > k.wieder) {
        vorrat.delete(s);
        k = null;
      }
      if (!k && holen) {
        const A = L.adressen(tz, x, y);
        k = { L, s, x: (x + 0.5) / 2 ** tz, y: (y + 0.5) / 2 ** tz, tz, A, bilder: [], offen: A.length, da: false, leer: !A.length, t0: 0, versuche: 0 }; // prettier-ignore
        vorrat.set(s, k);
        if (A.length) warte.push(k);
      }
      if (k) k.zuletzt = rahmenZahl;
      return k;
    }
    function pumpe() {
      if (tot) return;
      // what lies nearest to the middle first; what nobody looks at any more is dropped
      for (let i = warte.length - 1; i >= 0; i--)
        if (warte[i].zuletzt < rahmenZahl - 30) {
          vorrat.delete(warte[i].s);
          warte.splice(i, 1);
        }
      warte.sort((a, b) => a.L.rang - b.L.rang || Math.hypot(a.x - m[0], a.y - m[1]) - Math.hypot(b.x - m[0], b.y - m[1])); // prettier-ignore
      for (let i = 0; i < warte.length; i++) {
        const k = warte[i];
        if ((laufend[k.L.id] || 0) >= GLEICHZEITIG) continue;
        warte.splice(i--, 1);
        k.A.forEach((a, j) => lade(k, a, j));
      }
    }
    function lade(k, a, i) {
      const lage = k.L.id,
        q = quelleVon(a.quelle);
      laufend[lage] = (laufend[lage] || 0) + 1;
      const b = new W.Image();
      let uhr = 0,
        gemalt = null;
      const ende = gut => {
        W.clearTimeout(uhr);
        b.onload = b.onerror = null;
        if (!gut) b.src = '';
        laufend[lage]--;
        // (another one has this ground in his picture as well)
        if (!gut && a.sonst) {
          merke(k.L, a.quelle, gut, true);
          return lade(k, (k.A[i] = a.sonst), i);
        }
        k.offen--;
        if (gut) k.bilder[i] = gemalt || (a.faerbe || k.L.faerbe || (q => q))(b);
        else k.schlecht = (k.schlecht || 0) + 1;
        if (!k.offen) {
          // (the lowest one is white where its state ends: without all those above it the map shows instead)
          if (k.schlecht && k.A[0].weiss) k.bilder[0] = null;
          k.da = k.bilder.some(Boolean);
          k.fehlt = !k.da;
          if (k.fehlt) k.wieder = W.performance.now() + 15000;
        }
        merke(k.L, a.quelle, gut);
        pumpe();
        neu();
      };
      // (it has not answered a moment ago: not asked again at once, the map below shows meanwhile)
      if (q.still && W.performance.now() < q.wieder) return void W.setTimeout(ende, 0, false);
      if (!q.gut && !q.uhr) q.uhr = W.setTimeout(() => !q.gut && !q.still && !tot && sag('stoerung', { lage, quelle: a.quelle, langsam: true }), 6000); // prettier-ignore
      if (a.mal) {
        let da = false;
        const fertig = c => da || ((da = true), (gemalt = c || null), ende(!!c));
        uhr = W.setTimeout(fertig, GEDULD, null);
        return void a.mal().then(fertig, () => fertig(null));
      }
      b.decoding = 'async';
      if (k.L.lesbar || a.lesbar) b.crossOrigin = 'anonymous';
      b.onload = () => (b.decode ? b.decode().then(() => ende(true)).catch(() => ende(b.naturalWidth > 0)) : ende(true)); // prettier-ignore
      b.onerror = () => ende(false);
      uhr = W.setTimeout(() => ende(false), GEDULD);
      b.src = a.url;
    }
    // a source that fails again and again is said (once), a success takes it back
    const zustand = {}; // source → { schlecht: failures in a row, still: given up for now, wieder: until when, gut: it has answered once, uhr }
    const quelleVon = quelle => (zustand[quelle] = zustand[quelle] || { schlecht: 0, still: false, wieder: 0, gut: false, uhr: 0 }); // prettier-ignore
    // (leise: somebody else steps in, nobody has to hear of it)
    function merke(L, quelle, gut, leise) {
      const q = quelleVon(quelle);
      if (gut) {
        if (q.still || !q.gut) sag('stoerung', { lage: L.id, quelle, gut: true });
        W.clearTimeout(q.uhr);
        Object.assign(q, { schlecht: 0, still: false, gut: true });
      } else if (++q.schlecht >= 3) {
        if (!q.still && !leise) sag('stoerung', { lage: L.id, quelle, gut: false });
        if (!q.still || W.performance.now() > q.wieder) q.wieder = W.performance.now() + 45000;
        q.still = true;
      }
    }
    function nochmal() {
      for (const [s, k] of vorrat) if (k.fehlt) vorrat.delete(s);
      for (const q in zustand) (W.clearTimeout(zustand[q].uhr), delete zustand[q]);
      neu();
    }
    function raeumAuf() {
      if (vorrat.size < 260) return;
      const alt = [...vorrat.values()].filter(k => !k.offen && k.zuletzt < rahmenZahl - 2).sort((a, b) => a.zuletzt - b.zuletzt); // prettier-ignore
      for (const k of alt.slice(0, vorrat.size - 200)) vorrat.delete(k.s);
    }

    // ---------------- drawing ----------------
    let rahmenZahl = 0;
    const stufe = (L, zoom) => clamp(Math.round(zoom + Math.log2(dpr) * 0.8 - Math.log2(L.kachel / 256) + (L.schaerfer || 0)), L.von, L.bis); // prettier-ignore
    function bereich(tz, mitte, zoom) {
      const n = 2 ** tz,
        s = S(zoom);
      return {
        n,
        x0: Math.floor((mitte[0] - B / 2 / s) * n),
        x1: Math.floor((mitte[0] + B / 2 / s) * n),
        y0: Math.max(0, Math.floor((mitte[1] - H / 2 / s) * n)),
        y1: Math.min(n - 1, Math.floor((mitte[1] + H / 2 / s) * n)),
      };
    }
    const vollDa = k => k && (k.leer || (k.da && !k.offen));
    const RAND = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // prettier-ignore
    function maleKachel(k, qx, qy, q, x0, y0, x1, y1) {
      const male = (b, dx, dy) => {
        const n = b.naturalWidth || b.width,
          s = (1.5 * (x1 - x0)) / (q * n);
        g.drawImage(b, qx * n, qy * n, q * n, q * n, x0 + dx * s, y0 + dy * s, x1 - x0, y1 - y0);
      };
      const B = k.bilder.filter(Boolean);
      if (B.length < 2) return B.forEach(b => male(b, 0, 0));
      // (two states cut their photos at the border to the pixel, and the one between them belongs to nobody, a white line in the Rhine: below itself the upper one reaches a little further)
      g.save();
      g.beginPath();
      g.rect(x0, y0, x1 - x0, y1 - y0);
      g.clip();
      B.forEach((b, i) => {
        if (i) for (const [dx, dy] of RAND) male(b, dx, dy);
        male(b, 0, 0);
      });
      g.restore();
    }
    function maleLage(L, t, holen) {
      const a0 = L.deckt(z, modus);
      if (a0 <= 0) return false;
      const tz = stufe(L, z),
        R = bereich(tz, m, z),
        s = S() / R.n,
        X = x => Math.round(((x / R.n - m[0]) * S() + B / 2) * dpr) / dpr,
        Y = y => Math.round(((y / R.n - m[1]) * S() + H / 2) * dpr) / dpr;
      let weiter = false;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = s > L.kachel * 1.02 || s < L.kachel * 0.98 ? 'medium' : 'low';
      for (let y = R.y0; y <= R.y1; y++)
        for (let x = R.x0; x <= R.x1; x++) {
          const wx = ((x % R.n) + R.n) % R.n,
            k = kachel(L, tz, wx, y, holen),
            x0 = X(x),
            x1 = X(x + 1),
            y0 = Y(y),
            y1 = Y(y + 1);
          let alpha = 0;
          if (vollDa(k) && k.da) {
            if (!k.t0) k.t0 = t;
            alpha = ruhig ? 1 : clamp((t - k.t0) / 220, 0, 1);
            if (alpha < 1) weiter = true;
          }
          if (alpha < 1 && !(k && k.leer)) {
            // meanwhile: the nearest coarser tile there is, else finer ones left from before
            let gemalt = false;
            for (let d = 1; d <= 6 && tz - d >= L.von && !gemalt; d++) {
              const v = vorrat.get(schluessel(L, tz - d, wx >> d, y >> d));
              if (v && v.da) {
                const q = 1 / 2 ** d;
                v.zuletzt = rahmenZahl;
                g.globalAlpha = a0;
                maleKachel(v, (wx & (2 ** d - 1)) * q, (y & (2 ** d - 1)) * q, q, x0, y0, x1, y1);
                gemalt = true;
              }
            }
            if (!gemalt && tz < L.bis)
              for (let i = 0; i < 4; i++) {
                const v = vorrat.get(schluessel(L, tz + 1, wx * 2 + (i & 1), y * 2 + (i >> 1)));
                if (v && v.da) {
                  g.globalAlpha = a0;
                  const hx = (x1 - x0) / 2,
                    hy = (y1 - y0) / 2;
                  maleKachel(v, 0, 0, 1, x0 + (i & 1) * hx, y0 + (i >> 1) * hy, x0 + (i & 1) * hx + hx, y0 + (i >> 1) * hy + hy); // prettier-ignore
                }
              }
          }
          if (alpha > 0) {
            g.globalAlpha = a0 * alpha;
            maleKachel(k, 0, 0, 1, x0, y0, x1, y1);
          }
        }
      g.globalAlpha = 1;
      return weiter;
    }
    // (a layer that is only for some countries: where the middle of the picture lies decides)
    const hier = (L, w) => !L.wo || L.wo(...ausweltGrad(w));
    // is a layer complete over the whole picture? Then nothing below it has to be drawn or loaded
    function deckend(L) {
      if (L.deckt(z, modus) < 1 || (L.reicht && !L.reicht(kastenGrad()))) return false;
      const tz = stufe(L, z),
        R = bereich(tz, m, z);
      for (let y = R.y0; y <= R.y1; y++)
        for (let x = R.x0; x <= R.x1; x++) {
          const k = vorrat.get(schluessel(L, tz, ((x % R.n) + R.n) % R.n, y));
          if (!(k && k.da && !k.offen && k.t0 && W.performance.now() - k.t0 > 240 && !k.schlecht)) return false;
          if (k.bilder.some(b => b && b.luecken)) return false; // (the sea is the map's)
        }
      return true;
    }
    // whose pictures of a layer are on the screen
    function wessen(L) {
      const tz = stufe(L, z),
        R = bereich(tz, m, z),
        S = new Set();
      for (let y = R.y0; y <= R.y1; y++)
        for (let x = R.x0; x <= R.x1; x++) {
          const k = vorrat.get(schluessel(L, tz, ((x % R.n) + R.n) % R.n, y));
          if (k && k.da) k.A.forEach((a, i) => k.bilder[i] && S.add(a.quelle));
        }
      return [...S];
    }
    // the layers that can be seen: what lies under a complete one is left out
    function sichtbar() {
      const A = lagen.filter(L => L.deckt(z, modus) > 0 && hier(L, m));
      let unten = 0;
      A.forEach((L, i) => {
        if (L.dicht && deckend(L)) unten = i;
      });
      return A.slice(unten);
    }
    // until the map is there (or if it does not come): the outlines of the states
    const formen = LAND.alle().flatMap(l => l.ringe.map(r => r.P.map(welt)));
    function maleLaender() {
      g.beginPath();
      for (const P of formen) {
        P.forEach((w, i) => {
          const p = ausWelt(w);
          g[i ? 'lineTo' : 'moveTo'](p[0], p[1]);
        });
        g.closePath();
      }
      g.fillStyle = '#eef0e4';
      g.fill();
      g.strokeStyle = '#a9b39a';
      g.lineWidth = 1;
      g.stroke();
    }
    let gezeigt = '';
    const ruhig = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const schichten = [];
    function rahmen(t) {
      rahmenId = 0;
      if (tot) return;
      rahmenZahl++;
      const dt = vor ? Math.min(60, t - vor) : 16;
      vor = t;
      const unterwegs = bewege(dt, t);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#dfe3d6';
      g.fillRect(0, 0, B, H);
      // (on the way only what is there is shown; the tiles of the destination were asked for when it set out)
      const holen = !flug && Math.abs(zZiel - z) < 0.35;
      let weiter = unterwegs;
      const sicht = sichtbar();
      const da = sicht.map(L => L.id + (L.id === 'luftbild' ? wessen(L) : '')).join();
      if (da !== gezeigt) {
        gezeigt = da;
        fuss();
      }
      if (sicht[0].id === 'grundkarte' && z < 11 && !deckend(sicht[0])) maleLaender();
      for (const L of sicht) weiter = maleLage(L, t, holen) || weiter;
      pumpe();
      schrift.length = 0;
      if (nadel) maleNadel(aufBild(nadel));
      for (const s of schichten) {
        g.save();
        try {
          if (s.male && s.male(g, karte, t) === true) weiter = true;
        } finally {
          g.restore();
        }
      }
      raeumAuf();
      if (weiter) neu();
      else vor = 0;
    }
    const schrift = []; // boxes of this frame with writing in them
    function platz(k, immer) {
      if (!immer && schrift.some(q => q[0] < k[2] && k[0] < q[2] && q[1] < k[3] && k[1] < q[3])) return false;
      schrift.push(k);
      return true;
    }
    let nadel = null;
    function maleNadel([x, y]) {
      g.save();
      g.beginPath();
      g.ellipse(x, y, 5, 2.2, 0, 0, 7);
      g.fillStyle = 'rgba(20,28,16,.45)';
      g.fill();
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x - 3, y - 9, x - 11, y - 13, x - 11, y - 22);
      g.arc(x, y - 22, 11, Math.PI, 0);
      g.bezierCurveTo(x + 11, y - 13, x + 3, y - 9, x, y);
      g.fillStyle = '#23241f';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#fff';
      g.stroke();
      g.beginPath();
      g.arc(x, y - 22, 4, 0, 7);
      g.fillStyle = '#ffd24a';
      g.fill();
      g.restore();
    }
    function neu() {
      if (!rahmenId && !tot) rahmenId = W.requestAnimationFrame(rahmen);
    }

    // ---------------- moving ----------------
    let gemeldet = '';
    function bewege(dt, t) {
      let unterwegs = false;
      if (flug) {
        const a = clamp((t - (flug.t0 = flug.t0 || t)) / flug.dauer, 0, 1),
          e = a < 0.5 ? 2 * a * a : 1 - (2 - 2 * a) ** 2 / 2,
          q = flug.bahn(e);
        m = [q[0], q[1]];
        z = zZiel = Math.log2(B / q[2] / 256);
        if (a >= 1) {
          m = flug.m;
          z = zZiel = flug.z;
          const f = flug.fertig;
          flug = null;
          f(true);
        } else unterwegs = true;
      } else {
        if (Math.abs(zZiel - z) > 0.002) {
          z += (zZiel - z) * (ruhig ? 1 : 1 - Math.exp(-dt / 75));
          if (Math.abs(zZiel - z) <= 0.002) z = zZiel;
          else unterwegs = true;
          if (anker) m = [anker.w[0] - (anker.px[0] - B / 2) / S(), anker.w[1] - (anker.px[1] - H / 2) / S()];
        }
        if (schwung) {
          m = [m[0] - (schwung[0] * dt) / S(), m[1] - (schwung[1] * dt) / S()];
          const f = Math.exp(-dt / 160);
          schwung = [schwung[0] * f, schwung[1] * f];
          if (Math.hypot(...schwung) < 0.02) schwung = null;
          else unterwegs = true;
        }
      }
      m[1] = clamp(m[1], 0.001, 0.999);
      m[0] = m[0] - Math.floor(m[0]);
      const jetzt = `${m[0].toFixed(9)} ${m[1].toFixed(9)} ${z.toFixed(4)} ${B} ${H} ${modus}`;
      if (jetzt !== gemeldet) {
        gemeldet = jetzt;
        sag('bewegt', ort());
        W.clearTimeout(ruhe);
        ruhe = W.setTimeout(() => {
          if (tot) return;
          fuss();
          wannWar();
          sag('ruht', ort());
          neu();
        }, 220);
      }
      return unterwegs;
    }
    // the flight ends where it is, a journey at its end (an address somebody has looked for: nobody wants to be left standing half way); who waits for it hears whether it has arrived
    function halt(hin = true) {
      const f = flug,
        da = !!f && !!f.reise && hin;
      flug = schwung = null;
      if (da) {
        m = f.m;
        z = f.z;
      }
      zZiel = z;
      anker = null;
      if (f) f.fertig(da);
    }
    // a press or a turn of the wheel on a journey only means „faster“: it is used up, with the rest of an impatient double tap and of a wheel still turning
    let stumm = 0; // until when, on the clock of the events
    function eilig(e) {
      if (flug && flug.reise) {
        halt();
        neu();
        stumm = e.timeStamp + 450;
      }
      return e.timeStamp < stumm;
    }
    function zoomeUm(d, px) {
      if (flug) halt();
      schwung = null;
      const p = px || [B / 2, H / 2];
      anker = { px: p, w: inWelt(p) };
      zZiel = clamp(zZiel + d, VON, BIS);
      neu();
    }
    // pan and zoom as one calm movement: van Wijk and Nuij, Smooth and efficient zooming and panning, 2003
    function bahn(m1, z1) {
      const rho2 = 2,
        rho = Math.sqrt(rho2),
        w0 = B / S(),
        w1 = B / S(z1),
        dx = m1[0] - m[0],
        dy = m1[1] - m[1],
        d1 = Math.hypot(dx, dy),
        [x0, y0] = m;
      if (d1 < 1e-12) {
        const s = Math.log(w1 / w0) / rho;
        return { s: Math.abs(s), q: a => [x0 + a * dx, y0 + a * dy, w0 * Math.exp(rho * a * s)] };
      }
      const b0 = (w1 * w1 - w0 * w0 + rho2 * rho2 * d1 * d1) / (2 * w0 * rho2 * d1),
        b1 = (w1 * w1 - w0 * w0 - rho2 * rho2 * d1 * d1) / (2 * w1 * rho2 * d1),
        r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0),
        r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1),
        s = (r1 - r0) / rho,
        c0 = Math.cosh(r0);
      return {
        s: Math.abs(s),
        q: a => {
          const u = (w0 / (rho2 * d1)) * (c0 * Math.tanh(rho * a * s + r0) - Math.sinh(r0));
          return [x0 + u * dx, y0 + u * dy, (w0 * c0) / Math.cosh(rho * a * s + r0)];
        },
      };
    }
    function zeige(lon, lat, zoom = z, { sofort = false, reise = false } = {}) {
      const m1 = welt([lon, lat]),
        z1 = clamp(zoom, VON, BIS);
      halt(false);
      return new Promise(fertig => {
        // what will be seen there is fetched right away
        for (const L of lagen)
          if (L.deckt(z1, modus) > 0 && hier(L, m1)) {
            const tz = stufe(L, z1),
              R = bereich(tz, m1, z1);
            if (L.dicht || !lagen.some(q => q.dicht && q.deckt(z1, modus) >= 1))
              for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) kachel(L, tz, ((x % R.n) + R.n) % R.n, y, true); // prettier-ignore
          }
        for (const k of warte) k.zuletzt = rahmenZahl + 240; // (wanted when it arrives)
        if (sofort || ruhig || B < 2) {
          m = m1;
          z = zZiel = z1;
          neu();
          fertig(true);
          return;
        }
        const b = bahn(m1, z1);
        flug = { bahn: b.q, m: m1, z: z1, dauer: clamp(b.s * 420, 350, 2300), fertig, reise, t0: 0 };
        neu();
      });
    }
    function passe([w, s, e, n], { rand = 60, hoechstens = 20, sofort } = {}) {
      const R = typeof rand === 'number' ? { l: rand, r: rand, t: rand, b: rand } : rand,
        a = welt([w, n]),
        b = welt([e, s]),
        q = Math.min((B - R.l - R.r) / Math.max(1e-12, b[0] - a[0]), (H - R.t - R.b) / Math.max(1e-12, b[1] - a[1])),
        nah = Math.min(hoechstens, Math.log2(Math.max(1, q) / 256)),
        px = 256 * 2 ** nah,
        [lon, lat] = ausweltGrad([(a[0] + b[0] + (R.r - R.l) / px) / 2, (a[1] + b[1] + (R.b - R.t) / px) / 2]);
      return zeige(lon, lat, nah, { sofort });
    }

    // ---------------- mouse, fingers, keys ----------------
    const stelle = e => {
      const r = kiste.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    let besitzer = null, // the layer that took the pointerdown
      zug = null; // the map itself is being dragged
    const finger = new Map();
    function gib(typ, e, px = stelle(e)) {
      const ev = { typ, px, e };
      for (let i = schichten.length - 1; i >= 0; i--)
        if (schichten[i].maus && schichten[i].maus(ev, karte) === true) return schichten[i];
      return null;
    }
    cv.addEventListener('pointerdown', e => {
      kiste.classList.add('maus'); // (no ring round the map for a click)
      kiste.focus({ preventScroll: true });
      finger.set(e.pointerId, stelle(e));
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {
        // (a pointer made up by a test)
      }
      if (finger.size > 1) {
        // two fingers: no layer, pinch
        zug = null;
        const [a, b] = [...finger.values()];
        halt();
        zug = { zwei: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: z, w: inWelt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) };
        return;
      }
      const nur = eilig(e); // (it may become a drag, but not a click)
      besitzer = nur ? null : gib('pointerdown', e);
      if (besitzer || e.button) return;
      if (Math.abs(zZiel - z) < 0.05) halt();
      schwung = null;
      const p = stelle(e);
      zug = { p, w: inWelt(p), los: false, L: [[e.timeStamp, ...p]], nur };
    });
    cv.addEventListener('pointermove', e => {
      const p = stelle(e);
      if (finger.has(e.pointerId)) finger.set(e.pointerId, p);
      if (besitzer) {
        besitzer.maus({ typ: 'pointermove', px: p, e }, karte);
        return;
      }
      if (zug && zug.zwei) {
        const [a, b] = [...finger.values()];
        if (!b) return;
        const q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        z = zZiel = clamp(zug.z0 + Math.log2(Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])) / zug.zwei), VON, BIS);
        m = [zug.w[0] - (q[0] - B / 2) / S(), zug.w[1] - (q[1] - H / 2) / S()];
        neu();
        return;
      }
      if (zug) {
        if (!zug.los && Math.hypot(p[0] - zug.p[0], p[1] - zug.p[1]) < 4) return;
        if (!zug.los) kiste.classList.add('zieht');
        zug.los = true;
        zZiel = z;
        m = [zug.w[0] - (p[0] - B / 2) / S(), zug.w[1] - (p[1] - H / 2) / S()];
        zug.L.push([e.timeStamp, ...p]);
        if (zug.L.length > 6) zug.L.shift();
        cv.style.cursor = 'grabbing';
        neu();
        return;
      }
      if (!gib('pointermove', e)) sag('zeiger', { lonlat: vomBild(p), px: p, e });
    });
    const los = e => {
      finger.delete(e.pointerId);
      if (besitzer) {
        const b = besitzer;
        besitzer = null;
        b.maus({ typ: 'pointerup', px: stelle(e), e }, karte);
        return;
      }
      const q = zug;
      zug = null;
      kiste.classList.remove('zieht');
      if (!q || q.zwei) return;
      cv.style.cursor = '';
      if (q.los) {
        // let go while moving: it glides on
        const a = q.L[0],
          b = q.L[q.L.length - 1],
          dt = b[0] - a[0];
        if (!ruhig && e.type === 'pointerup' && dt > 8 && e.timeStamp - b[0] < 60) {
          const v = [(b[1] - a[1]) / dt, (b[2] - a[2]) / dt];
          if (Math.hypot(...v) > 0.15) schwung = v.map(c => clamp(c, -4, 4));
        }
        neu();
      } else if (e.type === 'pointerup' && !q.nur && !gib('pointerup', e)) sag('klick', { lonlat: vomBild(q.p), px: q.p, e }); // prettier-ignore
    };
    cv.addEventListener('pointerup', los);
    cv.addEventListener('pointercancel', los);
    cv.addEventListener('pointerleave', e => {
      if (!besitzer && !zug) gib('pointerleave', e);
    });
    cv.addEventListener('dblclick', e => {
      if (!eilig(e) && !gib('dblclick', e)) zoomeUm(e.shiftKey ? -1 : 1, stelle(e));
    });
    cv.addEventListener('contextmenu', e => {
      if (gib('contextmenu', e)) e.preventDefault();
    });
    cv.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        if (eilig(e)) return void (stumm = e.timeStamp + 300); // (as long as it goes on turning)
        if (gib('wheel', e)) return;
        const d = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
        zoomeUm(-clamp(d, -300, 300) / (e.ctrlKey ? 60 : 190), stelle(e));
      },
      { passive: false }
    );
    kiste.addEventListener('blur', () => kiste.classList.remove('maus'));
    kiste.addEventListener('keydown', e => {
      // (the ring is for whoever moves the map by keys, not for Esc, Entf or Strg+Z between two clicks)
      if (/^(Arrow|Tab$|[-+=]$)/.test(e.key)) kiste.classList.remove('maus');
      if (e.target !== kiste || e.ctrlKey || e.metaKey || e.altKey) return;
      const P = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (P) {
        halt();
        m = [m[0] + (P[0] * 90) / S(), m[1] + (P[1] * 90) / S()];
        neu();
      } else if (e.key === '+' || e.key === '=') zoomeUm(1);
      else if (e.key === '-') zoomeUm(-1);
      else return;
      e.preventDefault();
    });

    // ---------------- buttons, scale, sources ----------------
    const knoepfe = mach('div', 'gk-knoepfe', kiste);
    const knopf = (in_, text, titel, tu) => {
      const b = mach('button', '', in_);
      b.type = 'button';
      b.textContent = text;
      if (titel) {
        b.title = titel;
        b.setAttribute('aria-label', titel);
      }
      b.addEventListener('click', tu);
      return b;
    };
    const reihe = mach('div', 'gk-reihe', knoepfe),
      wahl = mach('div', 'gk-seg', reihe),
      wahlen = {
        luftbild: knopf(wahl, T('Luftbild'), '', () => setzModus('luftbild')),
        karte: knopf(wahl, T('Karte'), '', () => setzModus('karte')),
      };
    // two photos of a place (Sicily): the newest is shown, the older one shows more. Each says its year
    const jahre = mach('div', 'gk-seg', knoepfe);
    jahre.hidden = true;
    let jahreVon = '';
    function zeigJahre() {
      const J = modus === 'luftbild' && z >= LUFTBILD.AB ? LUFTBILD.jahre(ort().lon, ort().lat) : [],
        was = J.map(q => q.land).join();
      jahre.hidden = !J.length;
      if (J.length && was !== jahreVon) {
        jahreVon = was;
        jahre.textContent = '';
        J.forEach(({ jahr }, i) => knopf(jahre, i ? T('{jahr}, schärfer', { jahr }) : jahr, i ? T('Das ältere Luftbild, auf dem man mehr erkennt') : T('Das neueste Luftbild'), () => setzJahr(!!i))); // prettier-ignore
      }
      [...jahre.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === aelter)));
    }
    function setzJahr(alt) {
      if (alt !== undefined && alt !== aelter) {
        aelter = alt;
        sagHinweis('');
        neu();
      }
      fuss();
      return aelter;
    }
    const lupe = mach('div', 'gk-seg auf', knoepfe);
    knopf(lupe, '+', T('Näher heran'), () => zoomeUm(1));
    knopf(lupe, '−', T('Weiter weg'), () => zoomeUm(-1));
    const hinweis = mach('div', 'gk-hinweis', kiste);
    hinweis.hidden = true;
    hinweis.setAttribute('role', 'status');
    const fussEl = mach('div', 'gk-fuss', kiste),
      mass = mach('div', 'gk-mass', fussEl),
      massText = mach('span', '', mass),
      massStrich = mach('i', '', mass),
      quellen = mach('div', 'gk-quellen', fussEl),
      quellenLang = mach('span', 'gk-lang', quellen);
    // on a phone five lines of sources would lie on a third of the map: they are read out in full at first, then one short line stands for them, and a tap opens them again. As long as they
    // came by themselves (selbst) they take no tap: it goes through to the map, and they are gone with it. (A tester who meant his garden would have landed on the page of an office, 2.1.2027)
    const quellenKurz = mach('button', 'gk-kurz', quellen);
    quellenKurz.type = 'button';
    quellenKurz.textContent = T('© BKG, Länder, OpenStreetMap');
    const klappe = zu => {
      quellen.classList.toggle('zu', zu);
      quellenKurz.setAttribute('aria-expanded', String(!zu));
    };
    klappe(false);
    quellen.classList.add('selbst');
    const falte = () => !tot && quellen.classList.contains('selbst') && klappe(true);
    quellenKurz.addEventListener('click', () => {
      quellen.classList.remove('selbst'); // (whoever has tapped it decides from then on)
      klappe(!quellen.classList.contains('zu'));
    });
    W.setTimeout(falte, 6000);
    cv.addEventListener('pointerdown', falte);
    const extra = new Map(); // sources of other parts (parcels, search): name → [{ text, link }]
    function fuss() {
      const mpp = meterProPx(),
        lang = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5].filter(v => v / mpp <= 120).pop() || 1; // prettier-ignore
      massText.textContent = lang < 1000 ? T('{m} m', { m: lang }) : T('{km} km', { km: lang / 1000 });
      massStrich.style.width = Math.round(lang / mpp) + 'px';
      zeigJahre();
      const Q = [];
      const nimm = q => q && !Q.some(p => p.text === q.text) && Q.push(q);
      for (const L of sichtbar().reverse()) L.quellen(ort(), wessen(L)).forEach(nimm);
      for (const q of extra.values()) q.forEach(nimm);
      quellenLang.textContent = '';
      Q.forEach((q, i) => {
        if (i) quellenLang.append(' · ');
        if (!q.link) return quellenLang.append(q.text);
        const a = mach('a', '', quellenLang);
        a.href = q.link;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = q.text;
      });
    }
    // near enough to see a single property: when was this photo taken?
    function wannWar() {
      const o = ort(),
        [land] = modus === 'luftbild' && o.zoom >= 17 ? LAND.bei(o.lon, o.lat, 0.5) : [];
      if (land && !LUFTBILD.quelle(land, o).stand) LUFTBILD.tag(land, o).then(d => d && !tot && fuss());
    }
    function quelle(name, L) {
      if (L && L.length) extra.set(name, L);
      else extra.delete(name);
      fuss();
    }
    function sagHinweis(text, tat, tu) {
      hinweis.hidden = !text;
      hinweis.textContent = '';
      if (!text) return;
      mach('span', '', hinweis).textContent = text;
      if (tat) knopf(hinweis, tat, '', tu);
    }
    hoer('stoerung', s => {
      if (!/^luftbild/.test(s.lage)) return;
      if (s.gut) sagHinweis('');
      else if (s.langsam) sagHinweis(LUFTBILD.langsam(s.quelle));
      else
        LUFTBILD.finde(s.quelle, { ort: ort() }).then(anders => {
          if (tot) return;
          if (anders) return void (sagHinweis(''), nochmal());
          sagHinweis(LUFTBILD.ausfall(s.quelle), T('Nochmal versuchen'), () => (sagHinweis(''), nochmal()));
        });
    });
    function setzModus(neuer) {
      if (neuer === undefined) return modus;
      if (neuer !== modus && wahlen[neuer]) {
        modus = neuer;
        sagHinweis('');
        sag('modus', modus);
      }
      for (const k in wahlen) wahlen[k].setAttribute('aria-pressed', String(k === modus));
      fuss();
      neu();
      return modus;
    }
    const kastenGrad = () => {
      const [w, n] = vomBild([0, 0]),
        [e, s] = vomBild([B, H]);
      return [w, s, e, n];
    };

    // ---------------- size ----------------
    function groesse() {
      const r = kiste.getBoundingClientRect(),
        d = Math.min(2, W.devicePixelRatio || 1);
      if (!r.width || !r.height || (r.width === B && r.height === H && d === dpr)) return;
      // (only as tall as the panel beneath leaves it, a phone: what lies at the top edge stays there, or a corner just set would jump away from under the finger)
      if (B === r.width && H && !flug) m = [m[0], m[1] + (r.height - H) / 2 / S()];
      B = r.width;
      H = r.height;
      dpr = d;
      cv.width = Math.round(B * dpr);
      cv.height = Math.round(H * dpr);
      if (rahmenId) W.cancelAnimationFrame(rahmenId);
      rahmenId = 0;
      rahmen(W.performance.now()); // (at once: a canvas that changed its size is empty)
    }

    const karte = {
      el: kiste,
      weltkarte,
      aufBild,
      vomBild,
      welt,
      ausWelt,
      ort,
      kasten: kastenGrad,
      meterProPx,
      zeige,
      passe,
      zoomeUm,
      hoer,
      neu,
      nochmal,
      quelle,
      hinweis: sagHinweis,
      platz,
      nadel(p) {
        if (p !== undefined) ((nadel = p), neu());
        return nadel;
      },
      schalter(text, titel, tu) {
        const s = mach('div', 'gk-seg');
        reihe.insertBefore(s, reihe.firstChild);
        return knopf(s, text, titel, tu);
      },
      modus: setzModus,
      aelter: setzJahr,
      bild: w => LUFTBILD.bild(w),
      schicht(s) {
        schichten.push(s);
        neu();
        return {
          neu,
          weg() {
            const i = schichten.indexOf(s);
            if (i >= 0) schichten.splice(i, 1);
            if (besitzer === s) besitzer = null;
            neu();
          },
        };
      },
      // for tests: it stands still, and nothing is on its way any more
      fertig: () => !flug && !schwung && Math.abs(zZiel - z) < 0.002 && !Object.values(laufend).some(Boolean) && !warte.length && !rahmenId, // prettier-ignore
      weg() {
        tot = true;
        W.clearTimeout(ruhe);
        if (rahmenId) W.cancelAnimationFrame(rahmenId);
        beobachter.disconnect();
        kiste.remove();
      },
    };
    const beobachter = new W.ResizeObserver(groesse);
    beobachter.observe(kiste);
    groesse();
    setzModus(modus);
    return karte;
  }
  return { baue, VON, BIS };
})();
