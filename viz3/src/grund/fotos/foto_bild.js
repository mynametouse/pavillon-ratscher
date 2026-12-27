// ===================== planer: „vorher und nachher“ as one picture (FOTOBILD) =====================
// The comparison of the diary (gg/gg_tagebuch_blick.js) shows photo and plan from one and the same spot; here both go onto one sheet to send or to print. A button in its head
// opens three small sheets as they will be – beside each other, one below the other, cut at the slider –, a click on one saves it. The plan is drawn anew for it, as large as
// the photo is, not as large as the page. Nothing leaves the browser; under the picture stands whose data the plan shows (foto_blatt.js).
//   FOTOBILD.knopf(kopf)            puts the button into the head of the comparison that is open
//   FOTOBILD.schale(an)             the three small sheets, open or closed
//   FOTOBILD.blatt(art, b) → Promise of a canvas            FOTOBILD.sichere(art) → Promise of the name of the file
import { cam, R, stage } from '../../core/head.js';
import { toast } from '../../audio/audio.js';
import { resize } from '../../game/camera.js';
import { RENDER } from '../../render/render.js';
import { GGTBREIN } from '../../gg/gg_tagebuch_rein.js';
import { GGTBBLICK } from '../../gg/gg_tagebuch_blick.js';
import { T } from '../grund_text.js';
import { FOTOBLATT } from './foto_blatt.js';
export const FOTOBILD = (() => {
  const S = GGTBBLICK.S,
    KLEIN = 178, // px: one picture of a small sheet
    NAMEN = {
      neben: () => T('Nebeneinander'),
      unter: () => T('Untereinander'),
      schnitt: () => T('Am Schieber geteilt'),
    };
  let el = null,
    zwei = null; // the two pictures of the open tray
  const leinwand = (w, h) =>
    Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });

  // the plan from where the photo was taken, w × h pixels of its own: the canvas of the page takes that size for one picture and has its old one again in the same task
  function modell(w, h) {
    const G = window.GAME,
      C = RENDER.composer,
      r = S.r,
      dicht = R.getPixelRatio(),
      cDicht = C && C._pixelRatio,
      c = leinwand(w, h);
    if (S.flug) Object.assign(S, { k: S.flug.B, flug: null });
    try {
      S.r = { ...r, h: Math.max(1, stage.clientHeight) }; // (the photo's part is the whole canvas now)
      R.setPixelRatio(1);
      R.setSize(w, h, false);
      if (C) {
        C.setPixelRatio(1);
        C.setSize(w, h);
      }
      cam.aspect = w / h;
      G.shot();
      c.getContext('2d').drawImage(R.domElement, 0, 0, w, h);
    } finally {
      S.r = r;
      R.setPixelRatio(dicht);
      if (C) C.setPixelRatio(cDicht);
      resize();
      G.shot();
    }
    return c;
  }
  const lade = async f => {
    const m = new Image();
    m.src = await S.o.hole(f.id);
    await m.decode();
    return m;
  };
  // left what the photo shows, right what stands at the right of the page: the draft, the garden of today, or another photo
  async function paar() {
    const f = S.o.fotos[S.i],
      j = /^f\d+$/.test(S.re) ? S.o.fotos[+S.re.slice(1)] : null,
      a = f.w / f.h,
      b = Math.max(1200, Math.min(1600, f.w)),
      V = await lade(f),
      N = j ? await lade(j) : modell(b, Math.round(b / a));
    return {
      a,
      b,
      V,
      N,
      teil: S.teil,
      tag: f.tag,
      titel: S.o.titel || '',
      worte: [GGTBREIN.datum(f.tag), j ? GGTBREIN.datum(j.tag) : S.re === 'heute' ? T('Modell von heute') : T('So soll es werden')], // prettier-ignore
    };
  }

  // ---------------- the sheet ----------------
  function zeichne(art, p, b) {
    const m = FOTOBLATT.mass(art, p.a, b, p.teil),
      c = leinwand(m.w, m.h),
      x = c.getContext('2d'),
      stil = getComputedStyle(document.body),
      schrift = (dick, g, name) => `${dick} ${g.toFixed(1)}px ${stil.getPropertyValue(name) || 'sans-serif'}`,
      [L, Q] = m.bilder,
      g = m.schnitt === undefined ? 0 : m.schnitt - L.x,
      lege = (q, r, von, bis) => {
        x.save();
        x.beginPath();
        x.rect(r.x + von, r.y, bis - von, r.h);
        x.clip();
        // (another photo may have another shape: it fills its place)
        const w = q.naturalWidth || q.width,
          h = q.naturalHeight || q.height,
          k = Math.max(r.w / w, r.h / h);
        x.drawImage(q, r.x + (r.w - w * k) / 2, r.y + (r.h - h * k) / 2, w * k, h * k);
        x.restore();
      };
    x.fillStyle = '#fbf8f0';
    x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high';
    lege(p.V, L, 0, g || L.w);
    lege(p.N, Q, g, Q.w);
    if (g) {
      x.fillStyle = '#fff';
      x.fillRect(m.schnitt - m.schrift * 0.08, L.y, Math.max(1, m.schrift * 0.16), L.h);
    }
    if (b < 400) return c;
    // what one sees, in the corner of each
    const s = m.schrift;
    x.textBaseline = 'middle';
    p.worte.forEach((wort, i) => {
      x.font = schrift(600, s, '--f-body');
      const w = x.measureText(wort).width + s * 1.5,
        r = m.bilder[i],
        X = g && i ? r.x + r.w - s * 0.7 - w : r.x + s * 0.7,
        Y = r.y + s * 0.7;
      x.fillStyle = 'rgba(43,40,34,.8)';
      x.beginPath();
      x.roundRect(X, Y, w, s * 1.9, s * 0.95);
      x.fill();
      x.fillStyle = '#fff';
      x.fillText(wort, X + s * 0.75, Y + s);
    });
    // under them the name of the view, and whose data it is
    const F = m.fuss,
      quellen = FOTOBLATT.quellen(window.GRUNDSTUECK && window.GRUNDSTUECK.quellen);
    x.fillStyle = '#2d2b26';
    x.font = schrift(700, s * 1.25, '--f-display');
    x.fillText(p.titel, F.x, F.y + F.h / 2, F.w * (quellen ? 0.42 : 1));
    if (quellen) {
      x.fillStyle = '#7a7466';
      x.textAlign = 'right';
      x.font = schrift(400, s * 0.62, '--f-body');
      const Z = FOTOBLATT.zeilen(T('Daten: {quellen}', { quellen }), F.w * 0.55, t => x.measureText(t).width);
      Z.forEach((z, i) => x.fillText(z, F.x + F.w, F.y + F.h / 2 + (i - (Z.length - 1) / 2) * s * 0.82, F.w * 0.55));
    }
    return c;
  }
  const blatt = async (art, b) => {
    const p = zwei || (await paar());
    return zeichne(art, p, b || p.b);
  };
  async function sichere(art) {
    const p = zwei || (await paar()),
      c = zeichne(art, p, p.b),
      b = await new Promise(ja => c.toBlob(ja, 'image/jpeg', 0.92));
    // (an empty picture is a few kilobytes: the graphics card was just taken away)
    if (!b || b.size < 20000) return (toast(T('Das Bild ist nichts geworden. Versuch es noch einmal.')), null);
    const a = document.createElement('a'),
      url = URL.createObjectURL(b);
    a.href = url;
    a.download = FOTOBLATT.name(p.titel, p.tag);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
    schale(false);
    const k = knoten();
    if (k) {
      k.textContent = T('Gesichert unter „Downloads“');
      setTimeout(() => (k.textContent = T('Als Bild speichern')), 3500);
    }
    return a.download;
  }

  // ---------------- the tray with the three small sheets ----------------
  const knoten = () => S.el && S.el.querySelector('[data-gp-bild]');
  async function schale(an) {
    if (el) el.remove();
    el = zwei = null;
    const k = knoten();
    if (k) k.classList.toggle('on', !!an);
    if (!an || !GGTBBLICK.an) return;
    const e = (el = document.createElement('div'));
    e.className = 'gp-fo-schale';
    e.setAttribute('role', 'group');
    e.setAttribute('aria-label', T('Vorher und nachher als Bild speichern'));
    e.textContent = T('Einen Augenblick …');
    S.el.append(e);
    await new Promise(ja => setTimeout(ja, 30)); // (so that one sees it before the large picture is drawn)
    try {
      const p = await paar();
      if (el !== e) return;
      zwei = p;
      e.replaceChildren(
        ...FOTOBLATT.ARTEN.map(art => {
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.gpArt = art;
          b.append(zeichne(art, p, art === 'neben' ? KLEIN * 0.72 : art === 'unter' ? KLEIN * 0.62 : KLEIN), Object.assign(document.createElement('span'), { textContent: NAMEN[art]() })); // prettier-ignore
          b.addEventListener('click', () => sichere(art));
          return b;
        })
      );
    } catch (f) {
      console.warn('FOTOBILD', f);
      schale(false);
      toast(T('Das Bild ist nichts geworden. Versuch es noch einmal.'));
    }
  }
  function knopf(kopf) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gg-btn sm gp-fo-bild';
    b.dataset.gpBild = '';
    b.title = T('Foto und Plan zusammen auf ein Bild, zum Verschicken oder Ausdrucken');
    b.textContent = T('Als Bild speichern');
    b.addEventListener('click', () => schale(!el));
    kopf.append(b);
    el = zwei = null;
  }
  // Esc closes the tray first; and whatever changes the view behind it makes its pictures old
  window.addEventListener(
    'keydown',
    e => {
      if (!el || e.key !== 'Escape' || !GGTBBLICK.an) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      schale(false);
    },
    true
  );
  window.addEventListener('pointerdown', e => el && !e.target.closest('.gp-fo-schale,[data-gp-bild]') && schale(false), true); // prettier-ignore
  return {
    knopf,
    schale,
    blatt,
    sichere,
    get offen() {
      return !!el;
    },
  };
})();
window.FOTOBILD = FOTOBILD;
