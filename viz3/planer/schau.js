// planer: the show while a garden loads (SCHAU, …/planer/garten.html): one's own plot rises as a small model, a hand plans a garden in it, and a short sentence says how it is done.
// Falko, 31.12.2026: „… der die User in Stimmung bringt und vllt. gleichzeitig erklärt wie der Planer funktioniert, aber kurzweilig“ (docs/planer/tempo.md, „Der Ladebildschirm“)
// It never makes anybody wait: when the garden is there the show ends, wherever it stands. It is drawn beside the page (schau_arbeiter.js) and leaves the machine to what is loaded.
// The sentences are part of the page, moved by CSS alone: they change also while the page computes.
//   SCHAU.auf(el, paket, { links, unten }) → true: it plays in el (#ladebild)     false: not here (moving pictures unwanted, no canvas): the plan is shown as before
//   SCHAU.stand()          (for the tests) what is going on in the picture
//   SCHAU.farben(paket)    the houses as they look by now (their roofs from the aerial photo, welt/dachfarbe.js)
//   ?schau     plays it in a browser that is driven by a program as well          ?schau=<n>  begins with scene n
import { SCHAUREIN } from './schau_rein.js';
import { RISS } from '../src/grund/ablage/ablage_riss.js';
import { seiteVonOben } from '../src/grund/pruefer/blick_von_oben.js';
import { BAULOOK } from '../src/grund/bau/bau_look.js';
import { T } from '../src/grund/grund_text.js';
export const SCHAU = (() => {
  const MERK = 'gp-schau-v1'; // the scene the next garden begins with
  const STIL = `
#lb-schau{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .5s;touch-action:none;cursor:grab}
#lb-schau.da{opacity:1}
#lb-schau.zieht{cursor:grabbing}
#ladebild.mit-schau .lb-satz{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
#ladebild .ls-karte{position:relative;height:74px;pointer-events:none}
#ladebild .ls-karte p{position:absolute;inset:0;margin:0;display:flex;flex-direction:column;justify-content:center;gap:4px;opacity:0;text-align:center;text-wrap:balance}
#ladebild .ls-karte b{font:600 21px/1.25 var(--f-body);letter-spacing:-.005em}
#ladebild .ls-karte small{font:400 14px/1.35 var(--f-body);color:var(--muted)}
@keyframes ls-rein{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}
@keyframes ls-raus{from{opacity:1}to{opacity:0}}
#ladebild.mit-schau .lb-unten{z-index:3;pointer-events:none;color:var(--ink)}
#ladebild.mit-schau .lb-balken{height:5px;background:rgb(127 127 120/.3);box-shadow:none}
@media (min-width:720px){
#ladebild.mit-schau .lb-unten{bottom:22px;width:min(600px,calc(100% - 48px));box-sizing:border-box;padding:8px 22px 14px;border-radius:18px;background:var(--paper);box-shadow:0 10px 34px rgb(20 26 40/.22)}
#ladebild.mit-schau:has(>#lb-wahl) .lb-unten{width:min(600px,calc(100% - 392px))}
}
@media (max-width:719px){
#ladebild .ls-karte{position:fixed;z-index:3;left:8px;right:8px;top:calc(7px + env(safe-area-inset-top,0px));height:104px;border-radius:18px;background:var(--paper);box-shadow:0 8px 26px rgb(20 26 40/.2)}
#ladebild .ls-karte p{padding:0 16px}
#ladebild .ls-karte b{font-size:18.5px}
#ladebild .ls-karte small{font-size:13.5px}
#ladebild.mit-schau .lb-unten{left:0;right:0;bottom:0;width:auto;transform:none;padding:0 22px calc(20px + env(safe-area-inset-bottom,0px))}
#ladebild.mit-schau .lb-balken{background:rgb(255 255 255/.55);box-shadow:0 1px 6px rgb(20 26 40/.25)}
#ladebild.mit-schau #lb-wahl{bottom:0;padding:14px 0 calc(48px + env(safe-area-inset-bottom,0px));border-radius:20px 20px 0 0;background:var(--paper);box-shadow:0 -6px 26px rgb(20 26 40/.18)}
#ladebild.mit-schau:has(>#lb-wahl) .lb-balken{background:rgb(127 127 120/.3);box-shadow:none}
}`;
  const E = (was, o, ...kinder) => {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o)) e.setAttribute(k, v);
    e.append(...kinder);
    return e;
  };
  const lies = () => {
      try {
        return Math.max(0, Math.floor(+localStorage.getItem(MERK) || 0)) % SCHAUREIN.SZENEN.length;
      } catch (e) {
        return 0;
      }
    },
    merke = n => {
      try {
        localStorage.setItem(MERK, String(n % SCHAUREIN.SZENEN.length));
      } catch (e) {}
    };
  const Q = new URLSearchParams(location.search);
  // a house in the colours it will have in 3D (bau/bau_look.js; there as light, here as a paint)
  const sicht = (c, k) => '#' + c.map(v => ((v *= k), Math.round(255 * Math.min(1, v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'))).join(''), // prettier-ignore
    bild = (d, ort) => {
      try {
        const g = d.grundriss,
          links = g.reduce((s, a, i) => s + a[0] * g[(i + 1) % g.length][1] - g[(i + 1) % g.length][0] * a[1], 0) > 0,
          L = BAULOOK.von({ ...d, grundriss: links ? g : [...g].reverse() }, { land: BAULOOK.land(ort) });
        return { wohn: /^(wohn|mehr|oeff)/.test(L.art), kamin: !!L.kamin, wand: sicht(L.wand.farbe, 1.25), dach: sicht(L.dach.farbe, 1.5) }; // prettier-ignore
      } catch (e) {
        return {}; // (then the colours of the model)
      }
    };
  let sag = () => 0,
    spielt = false,
    frage = null;
  // (for the tests) → { zeit, bilder, kosten: ms a frame, blumen, gedreht, wo: a free place in the picture }
  const stand = () => new Promise(ja => ((frage = ja), sag({ stand: true })));
  function farben(p) {
    if (spielt) sag({ farben: Object.fromEntries(p.bestand.filter(d => d.typ === 'haus').map(d => { const { wand, dach } = bild(d, p.ort); return [d.id, wand ? { wand, dach } : {}]; })) }); // prettier-ignore
  }
  function auf(el, p, { links = 0, unten = 0 } = {}) {
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches,
      soll = Q.has('schau');
    if (!window.PLANER_SCHAU || (!soll && (ruhig || navigator.webdriver)) || innerHeight < 340) return false;
    const cv = E('canvas', { id: 'lb-schau', 'aria-hidden': 'true' });
    if (!cv.getContext) return false;
    const breit = innerWidth >= 720,
      finger = matchMedia('(pointer: coarse)').matches,
      ab = Q.get('schau') ? +Q.get('schau') % SCHAUREIN.SZENEN.length : lies(),
      geplant = RISS.geplant(p),
      M = SCHAUREIN.modell({ ...p, bestand: p.bestand.map(d => (d.typ === 'haus' ? { ...d, bild: bild(d, p.ort) } : d)) }, geplant, seiteVonOben(p, breit ? undefined : { W: innerWidth, H: innerHeight, rand: { t: 112, b: 76 }, el: 50, gross: 0.6 })), // prettier-ignore
      A = SCHAUREIN.ablauf(ab),
      b = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight,
      dpr = Math.min(window.devicePixelRatio || 1, breit ? 1.5 : 2, Math.sqrt(1.5e6 / (b * h))),
      sprache = document.documentElement.lang || 'de',
      opt = {
        b,
        h,
        dpr,
        ablauf: A,
        frei: breit ? { l: links, r: 0, o: 10, u: 118 } : { l: 0, r: 0, o: 126, u: 48 + unten },
        worte: { m2: `${Math.round(M.m2).toLocaleString(sprache)} m²`, jahre: Array.from({ length: 11 }, (_, i) => (!i ? T('heute') : i === 1 ? T('in 1 Jahr') : T('in {n} Jahren', { n: i }))) }, // prettier-ignore
      };
    document.head.append(E('style', { id: 'lb-schau-stil' }, STIL));
    el.classList.add('mit-schau');
    el.prepend(cv);
    // ---- the sentences ----
    const karte = E('div', { class: 'ls-karte', 'aria-hidden': 'true' }),
      wieder = Object.keys(geplant).length > 0 || ab > 0,
      leer = !M.haeuser.length && !M.baeume.length,
      start = performance.timeOrigin + performance.now(),
      jetzt = () => performance.timeOrigin + performance.now() - start,
      satz = s => (s.id === 'anfang' && wieder ? T('Schön, dass du wieder da bist.') : s.id === 'heute' && leer ? T('Noch ist hier alles frei.') : T(s.satz)); // prettier-ignore
    document.querySelector('#ladebild .lb-unten').prepend(karte);
    let uhr = 0;
    const ENDE = A[A.length - 1].bis,
      A0 = A.find(s => s.nr >= 0).von;
    // (after the last scene it goes on with the first one, in the picture as well: schau_bild.js)
    (function runde(n) {
      const v = n ? ENDE + (n - 1) * (ENDE - A0) - A0 : 0,
        t = jetzt();
      const L = A.filter(s => !n || s.nr >= 0).map(s => {
        const w = s.wo && T(finger && s.finger ? s.finger : s.wo),
          q = E('p', { style: `animation:ls-rein .42s ${Math.round(v + s.von - t + 120)}ms cubic-bezier(.2,.8,.3,1) both,ls-raus .3s ${Math.round(v + s.bis - t - 220)}ms linear forwards` }, E('b', {}, satz(s))); // prettier-ignore
        if (w) q.append(E('small', {}, w));
        return q;
      });
      karte.replaceChildren(...L);
      uhr = setTimeout(runde, v + ENDE - t, n + 1);
    })(0);
    // ---- the picture ----
    let schluss = () => cv.remove();
    const adresse = new URL(window.PLANER_SCHAU, document.baseURI).href,
      da = () => cv.classList.add('da'),
      selbst = () =>
        import(adresse).then(m => {
          const B = m.SCHAUBILD.neu(cv, M, opt),
            halt = m.laufe(B, jetzt, da);
          sag = d => (d.stand ? frage && frage({ ...B.stand(), ...m.LAUF }) : d.klick ? B.klick(...d.klick, jetzt()) : d.ende ? B.ende(jetzt()) : d.farben ? B.farben(d.farben, jetzt()) : B.dreh(d.dreh, d.los)); // prettier-ignore
          schluss = () => (halt(), cv.remove());
        });
    if (cv.transferControlToOffscreen && typeof Worker === 'function')
      try {
        const w = new Worker(adresse, { type: 'module' }),
          o = cv.transferControlToOffscreen();
        w.onmessage = e => (e.data.stand ? frage && frage(e.data.stand) : da());
        // (what goes wrong there stops the show, not the garden: laden.js would say that it could not be loaded)
        w.onerror = e => (e.preventDefault(), console.warn('the show while loading stopped:', e.message));
        w.postMessage({ cv: o, M, opt, start }, [o]);
        sag = d => w.postMessage(d);
        schluss = () => (w.terminate(), cv.remove());
      } catch (e) {
        selbst().catch(() => 0);
      }
    else selbst().catch(() => 0);
    // ---- to play with: turn the plot, a flower where one clicks ----
    let zeiger = null;
    cv.addEventListener('pointerdown', e => {
      zeiger = { x: e.clientX, x0: e.clientX, y0: e.clientY, weit: 0, v: 0, id: e.pointerId };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (f) {}
    });
    cv.addEventListener('pointermove', e => {
      if (!zeiger || e.pointerId !== zeiger.id) return;
      const dx = e.clientX - zeiger.x;
      zeiger.x = e.clientX;
      zeiger.weit = Math.max(zeiger.weit, Math.hypot(e.clientX - zeiger.x0, e.clientY - zeiger.y0));
      if (zeiger.weit < 6) return;
      cv.classList.add('zieht');
      zeiger.v = dx * 0.006;
      sag({ dreh: zeiger.v });
    });
    const los = e => {
      if (!zeiger || e.pointerId !== zeiger.id) return;
      const r = cv.getBoundingClientRect();
      if (e.type === 'pointerup' && zeiger.weit < 6) sag({ klick: [e.clientX - r.left, e.clientY - r.top] });
      else sag({ dreh: zeiger.v, los: true });
      zeiger = null;
      cv.classList.remove('zieht');
    };
    cv.addEventListener('pointerup', los);
    cv.addEventListener('pointercancel', los);
    // ---- the garden is there: boot/laden_bild.js lets the picture fade ----
    const ende = () => {
      const t = jetzt() % ENDE,
        s = A.find(q => t < q.bis) || A[A.length - 1];
      merke((s.nr < 0 ? ab : s.nr) + 1);
      sag({ ende: true });
      clearTimeout(uhr);
      setTimeout(() => (schluss(), karte.remove()), 900);
    };
    const blick = new MutationObserver(() => el.classList.contains('fertig') && (blick.disconnect(), ende()));
    blick.observe(el, { attributes: true, attributeFilter: ['class'] });
    return (spielt = true);
  }
  return { auf, farben, stand };
})();
window.SCHAU = SCHAU;
window.SCHAU_SZENEN = SCHAUREIN.SZENEN.map(s => T(s.satz)); // (for the tests)
