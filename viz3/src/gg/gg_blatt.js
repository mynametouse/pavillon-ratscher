// ===================== V60: on a phone a window is a sheet that comes up from below (GGBLATT) =====================
// Falko, 30.12.2026, 0:54: „… einer vollständigen Version, die fürs Handy geeignet ist“. On the laptop the window of the workshop stands beside the hall; on a phone it lay over all of it, and
// what one ticked could not be seen. Here it takes the lower half: its head is the handle – a tap or a pull makes it the whole height or just the head –, and the picture moves up into what is left
// free above it (the view's centre is shifted, the camera stays where it is, so every view and every tap fits). The properties of a chosen thing cover the lower third: there the picture gives way
// only as far as the thing needs to be seen. Laptop, tablet and the phone held sideways have none of this.
//   GGBLATT.an()         is it a phone held upright?                     GGBLATT.frei()   the height of the picture above the sheet, below the bar, in points
//   GGBLATT.stand(id, s) 'halb' | 'ganz' | 'klein' (no s: how it stands)
import { GERAET } from '../boot/geraet.js';
import { $, cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
export const GGBLATT = (() => {
  const S = { da: new Map(), ist: 0, soll: 0, w: 0, h: 0, oben: 64, zug: null },
    // the windows that are sheets; more of them can be named here
    BLATT = ['ggwb'],
    STAND = ['klein', 'halb', 'ganz'],
    // … and what else may lie there: as high as it is
    FENSTER =
      ':scope>:is(.gg-fenster,.gg-sonne-pan,.gg-pfade-pan,.gg-luft-pan,#ggzeit,#ggpop,#ggjahre,#ggvs,#ggassi,#ggbluete,#ggarbeiten,#ggernte)',
    feld = () => $('p-3d') || document.body,
    an = () => GERAET.handy && window.innerHeight > window.innerWidth,
    sieht = e => !!e && !e.hidden && e.offsetHeight > 0;
  const hoehe = (s, e, H) => {
    if (s === 'ganz') return Math.round(H - S.oben);
    if (s === 'klein') {
      const k = e.querySelector('header'),
        r = e.querySelector(':scope > nav');
      return (k ? k.offsetHeight : 48) + (r ? r.offsetHeight : 0) + 6;
    }
    return Math.round(H * 0.5);
  };
  function setze(id, s) {
    const e = $(id);
    if (!e || !STAND.includes(s)) return;
    S.da.set(id, s);
    e.dataset.blatt = s;
    messe();
  }
  const stand = (id, s) => (s ? setze(id, s) : S.da.get(id) || 'halb');
  // what covers the picture from below, and how far the picture has to move up for it
  function messe() {
    const F = feld(),
      H = F.clientHeight,
      W = F.clientWidth;
    let soll = 0;
    S.frei = H - S.oben - 70;
    document.documentElement.style.removeProperty('--blatt-h');
    if (an() && H) {
      let unten = 0;
      for (const id of BLATT) {
        const e = $(id);
        if (!sieht(e)) continue;
        const s = S.da.get(id) || 'halb',
          h = hoehe(s, e, H);
        if (e.dataset.blatt !== s) e.dataset.blatt = s;
        if (e.style.height !== h + 'px') e.style.height = h + 'px';
        unten = Math.max(unten, h);
      }
      if (unten) {
        document.documentElement.style.setProperty('--blatt-h', unten + 'px');
        S.frei = Math.max(120, H - unten - S.oben - 50);
        // (as a whole page there is nothing of the picture left to look at: it stays where it was)
        soll = unten > H * 0.72 ? S.soll : Math.max(0, (unten + 44 - S.oben) / 2);
      } else {
        const e = $('ggeig'),
          D = window.GGFENSTER && sieht(e) && window.GG && window.GG.sel ? window.GGFENSTER.dingKasten() : null;
        if (D) {
          const r = e.getBoundingClientRect(),
            o = r.top - F.getBoundingClientRect().top,
            // (its box is measured in the picture as it is shifted now)
            mitte = (D[1] + D[3]) / 2 + S.ist;
          if (r.width > W * 0.7 && o > H * 0.35) soll = Math.max(0, Math.min(H * 0.32, mitte - (o + S.oben) / 2));
        } else {
          // (V85: every window comes from below there, css/daumen.css: the garden moves into the middle of what it leaves free)
          const u = F.getBoundingClientRect().bottom;
          let hoch = 0;
          for (const e of F.querySelectorAll(FENSTER + ',#stage>#gggaeste')) {
            const r = sieht(e) && e.getBoundingClientRect();
            if (r && r.width > W * 0.7 && Math.abs(r.bottom - u) < 3) hoch = Math.max(hoch, r.height);
          }
          if (hoch > 90 && hoch < H * 0.72) soll = Math.max(0, (hoch - S.oben) / 2);
        }
      }
    }
    S.soll = Math.round(soll);
    platz(F, W, H);
  }
  // what the sheets leave free, for css/daumen.css: a note stands above a sheet from below, or beside one from the side (--gd-hinweis, --gd-hl, --gd-hr)
  function platz(F, W, H) {
    if (!W || !H || !(window.GGDAUMEN && window.GGDAUMEN.an())) return;
    const f = F.getBoundingClientRect();
    let hoch = 0,
      links = 0,
      rechts = 0;
    for (const e of F.querySelectorAll(FENSTER + ',:scope>:is(#ggeig,#ggbib:not(.zu)),#stage>#gggaeste')) {
      const r = sieht(e) && e.getBoundingClientRect();
      if (!r || !r.width || Math.abs(r.bottom - f.bottom) > 3) continue;
      if (r.width > W * 0.7) hoch = Math.max(hoch, r.height);
      else if (Math.abs(r.left - f.left) < 3) links = Math.max(links, r.width);
      else if (Math.abs(r.right - f.right) < 3) rechts = Math.max(rechts, r.width);
    }
    for (const [k, v] of [
      ['--gd-hoehe', H],
      // (no room above it: at its lower end)
      ['--gd-hinweis', hoch && H - hoch > 190 ? hoch + 12 : 16],
      ['--gd-hl', links ? links + 12 : 12],
      ['--gd-hr', rechts ? rechts + 12 : 12],
    ]) {
      const t = Math.round(v) + 'px';
      if (S[k] !== t) F.style.setProperty(k, (S[k] = t));
    }
  }
  function zeichne(dt) {
    const F = feld(),
      w = F.clientWidth,
      h = F.clientHeight;
    if (!w || !h) return;
    const d = S.soll - S.ist;
    if (Math.abs(d) < 0.5) {
      if (S.ist === S.soll && S.w === w && S.h === h) return;
      S.ist = S.soll;
    } else S.ist += d * Math.min(1, dt * 9);
    S.w = w;
    S.h = h;
    if (S.ist > 0.5) cam.setViewOffset(w, h, 0, S.ist, w, h);
    else if (cam.view) cam.clearViewOffset();
  }
  if (GERAET.handy) {
    let acc = 1;
    KERN.tick(dt => {
      acc += dt;
      if (acc > 0.18 && !S.zug) {
        acc = 0;
        messe();
      }
      zeichne(dt);
    }, 'gg/gg_blatt');
    // the head is the handle: pulled it follows the finger, let go it takes the nearest of the three heights; a tap goes from the half to the whole and back
    const kopf = e => {
      const w = e.target.closest && e.target.closest('.gg-fenster'),
        k = w && e.target.closest('header');
      return k && BLATT.includes(w.id) && !e.target.closest('button,a,input,select') ? w : null;
    };
    // (heard on the way down: the windows keep to themselves what happens in them)
    const hoere = (art, f) => document.addEventListener(art, f, true);
    hoere('pointerdown', e => {
      const w = an() && kopf(e);
      if (!w) return;
      S.zug = { w, id: e.pointerId, y: e.clientY, h: w.offsetHeight, t: performance.now(), weg: 0 };
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch (x) {
        /* the browser keeps the finger to itself */
      }
    });
    hoere('pointermove', e => {
      const z = S.zug;
      if (!z || e.pointerId !== z.id) return;
      z.weg = e.clientY - z.y;
      z.w.style.height = Math.max(60, Math.min(feld().clientHeight - S.oben, z.h - z.weg)) + 'px';
    });
    const los = e => {
      const z = S.zug;
      if (!z || e.pointerId !== z.id) return;
      S.zug = null;
      const H = feld().clientHeight,
        jetzt = stand(z.w.id),
        v = z.weg / Math.max(40, performance.now() - z.t); // points a millisecond, downwards
      if (Math.abs(z.weg) < 8) return setze(z.w.id, jetzt === 'halb' ? 'ganz' : 'halb');
      const L = STAND.map(s => [s, hoehe(s, z.w, H)]),
        ziel = z.h - z.weg - v * 180;
      setze(z.w.id, L.reduce((b, q) => (Math.abs(q[1] - ziel) < Math.abs(b[1] - ziel) ? q : b))[0]);
    };
    hoere('pointerup', los);
    hoere('pointercancel', los);
  }
  return {
    an,
    stand,
    messe,
    frei: () => (messe(), S.frei),
    get versatz() {
      return S.ist;
    },
    S,
  };
})();
window.GGBLATT = GGBLATT;
