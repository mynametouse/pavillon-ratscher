// ===================== planer: a map of one picture, for trying and testing (MUSTERKARTE) =====================
// Stands in for the real map (grund/karte) with exactly its shape, but shows a single picture that lies in the metres of a property – an invented aerial photo
// (baeume_muster.js) or a small one of a public park – and asks no service.
//   MUSTERKARTE.baue(el, { ort, bild: { data: { width, height, data }, x0, y0, mProPx, infrarot? }, zoom }) → karte
//     karte.el .zoom .aufBild([lon, lat]) → [px, py] .vomBild([px, py]) → [lon, lat] .zeige(lon, lat, zoom)
//     karte.schicht({ male(ctx, karte), maus(ev, karte) → true: taken }) → { weg(), neu() }      ev = { typ, px: [x, y], e }, typ: pointerdown | pointermove | pointerup | dblclick | wheel
//     karte.hoer('bewegt' | 'klick', fn) → off      karte.bild({ ort, kasten: [w, s, e, n], mProPx, infrarot }) → { data: ImageData, x0, y0, mProPx, stand, quelle } | null
// x0, y0: the north west corner of the picture; its first row lies in the north. A pointerdown that is taken holds the map still until the button is let go.
import { GRUNDGEO } from '../grund_geo.js';
export const MUSTERKARTE = (() => {
  const ERDE = 2 * Math.PI * 6378137;
  function leinwand(B) {
    const c = document.createElement('canvas');
    c.width = B.width;
    c.height = B.height;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(B.data), B.width, B.height), 0, 0);
    return c;
  }
  function baue(el, { ort, bild, zoom = 19 }) {
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d'),
      U = leinwand(bild.data),
      schichten = [],
      ohren = { bewegt: new Set(), klick: new Set() };
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.appendChild(c);
    let m = GRUNDGEO.merc(ort.lon, ort.lat),
      z = zoom,
      w = 0,
      h = 0,
      wartet = false,
      zug = null; // a drag of the map: { px, m, weit }   or one that a layer has taken: { schicht }
    const res = () => ERDE / 256 / 2 ** z, // metres of Web Mercator in a pixel of the page
      sage = (was, ...a) => ohren[was].forEach(fn => fn(...a));
    const karte = {
      el,
      ort,
      get zoom() {
        return z;
      },
      aufBild(p) {
        const q = GRUNDGEO.merc(p[0], p[1]);
        return [w / 2 + (q[0] - m[0]) / res(), h / 2 - (q[1] - m[1]) / res()];
      },
      vomBild: p => GRUNDGEO.mercGrad(m[0] + (p[0] - w / 2) * res(), m[1] - (p[1] - h / 2) * res()),
      zeige(lon, lat, zoom = z) {
        m = GRUNDGEO.merc(lon, lat);
        z = Math.max(15, Math.min(23, zoom));
        neu();
        sage('bewegt');
      },
      schicht(s) {
        schichten.push(s);
        neu();
        return { neu, weg: () => (schichten.splice(schichten.indexOf(s), 1), neu()) };
      },
      hoer(was, fn) {
        ohren[was].add(fn);
        return () => ohren[was].delete(fn);
      },
      async bild({ kasten, mProPx = bild.mProPx, infrarot = false }) {
        const Q = infrarot ? bild.infrarot : bild.data;
        if (!Q) return null;
        // the picture is resampled the way the real map does it from its tiles
        const [x0, s, x1, y1] = kasten,
          b = Math.round((x1 - x0) / mProPx),
          t = Math.round((y1 - s) / mProPx),
          k = document.createElement('canvas'),
          g = k.getContext('2d', { willReadFrequently: true }),
          f = bild.mProPx / mProPx;
        k.width = b;
        k.height = t;
        g.drawImage(Q === bild.data ? U : leinwand(Q), (bild.x0 - x0) / mProPx, (y1 - bild.y0) / mProPx, Q.width * f, Q.height * f); // prettier-ignore
        return { data: g.getImageData(0, 0, b, t), x0, y0: y1, mProPx, stand: bild.stand, quelle: bild.quelle };
      },
      weg() {
        beob.disconnect();
        c.remove();
      },
    };
    function male() {
      wartet = false;
      const d = window.devicePixelRatio || 1;
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
        c.width = Math.round(w * d);
        c.height = Math.round(h * d);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#8d9184';
      ctx.fillRect(0, 0, c.width, c.height);
      // where three corners of the picture lie on the page says how it lies there
      const an = (x, y) => karte.aufBild(GRUNDGEO.grad(ort, x, y)),
        b = bild.mProPx,
        A = an(bild.x0, bild.y0),
        B = an(bild.x0 + U.width * b, bild.y0),
        C = an(bild.x0, bild.y0 - U.height * b);
      ctx.setTransform((d * (B[0] - A[0])) / U.width, (d * (B[1] - A[1])) / U.width, (d * (C[0] - A[0])) / U.height, (d * (C[1] - A[1])) / U.height, d * A[0], d * A[1]); // prettier-ignore
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(U, 0, 0);
      for (const s of schichten) {
        ctx.setTransform(d, 0, 0, d, 0, 0);
        ctx.save();
        s.male(ctx, karte);
        ctx.restore();
      }
    }
    function neu() {
      if (wartet) return;
      wartet = true;
      requestAnimationFrame(male);
    }
    const mass = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      neu();
    };
    const beob = new ResizeObserver(mass);
    beob.observe(el);
    mass();

    // ---------------- the pointer ----------------
    const ort2 = e => {
        const r = c.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      },
      // the layer put on last is asked first
      frage = (typ, e) => {
        for (const s of schichten.slice().reverse()) if (s.maus && s.maus({ typ, px: ort2(e), e }, karte)) return s;
        return null;
      };
    c.addEventListener('pointerdown', e => {
      const s = frage('pointerdown', e);
      c.setPointerCapture(e.pointerId);
      zug = s ? { schicht: s } : { px: ort2(e), m: m.slice(), weit: 0 };
    });
    c.addEventListener('pointermove', e => {
      if (zug && zug.schicht) return void zug.schicht.maus({ typ: 'pointermove', px: ort2(e), e }, karte);
      if (!zug) return void frage('pointermove', e);
      const p = ort2(e),
        dx = p[0] - zug.px[0],
        dy = p[1] - zug.px[1];
      zug.weit = Math.max(zug.weit, Math.hypot(dx, dy));
      if (zug.weit < 4) return;
      m = [zug.m[0] - dx * res(), zug.m[1] + dy * res()];
      neu();
      sage('bewegt');
    });
    const los = e => {
      const alt = zug;
      zug = null;
      if (alt && alt.schicht) return void alt.schicht.maus({ typ: 'pointerup', px: ort2(e), e }, karte);
      frage('pointerup', e);
      if (alt && alt.weit < 4) sage('klick', karte.vomBild(ort2(e)), e);
    };
    c.addEventListener('pointerup', los);
    c.addEventListener('pointercancel', los);
    c.addEventListener('dblclick', e => void frage('dblclick', e));
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        if (frage('wheel', e)) return;
        const p = ort2(e),
          vor = karte.vomBild(p),
          q = GRUNDGEO.merc(vor[0], vor[1]);
        z = Math.max(15, Math.min(23, z - Math.sign(e.deltaY) * 0.25));
        // the place under the pointer stays under it
        m = [q[0] - (p[0] - w / 2) * res(), q[1] + (p[1] - h / 2) * res()];
        neu();
        sage('bewegt');
      },
      { passive: false }
    );
    return karte;
  }
  return { baue };
})();
