// planer: what one sees while a garden loads (SCHAU, …/planer/garten.html). First one's own plot: the aerial photo, a light runs round the border, house and trees light up. Then the planner
// itself, in real pictures: whole gardens with one click, a tree moved, a way drawn, a fire, a summer house going up, ten years … each with one sentence and where it is found.
// It never makes anybody wait: when the garden is there it ends, wherever it stands. Nothing of it needs the page once it runs: the plot is drawn by a worker (schau_arbeiter.js), the film
// (planer/schau/schau.mp4) plays by itself, the sentences are moved by CSS – the page computes meanwhile. The film comes after the program of the garden and only over a net that has
// room for it; else, and for somebody who wants fewer moving pictures, a picture of each chapter stands for it.
//   SCHAU.frei(el, { links, unten }) → { l, r, o, u }  the part of el (#ladebild) in which the plan is to stand, or null: no show here
//   SCHAU.auf(el, paket, frei)     it begins                    SCHAU.foto(promise)  the photo of the ground (welt/dachfarbe.js), as soon as it is there
//   SCHAU.stand()  (for the tests) → { art: 'foto' | 'plan', film: 'film' | 'bilder' | '', kapitel, sek, licht: { t, bilder } }
//   ?schau     plays it in a browser that is driven by a program as well          ?schau=<n>  begins with chapter n (0 …)
import { SCHAUREIN } from './schau_rein.js';
import { SCHAUBILD } from './schau_bild.js';
import { KAPITEL } from './schau_kapitel.js';
import { RISS } from '../src/grund/ablage/ablage_riss.js';
import { LUFTBILD } from '../src/grund/karte/luftbild.js';
import { T } from '../src/grund/grund_text.js';
export const SCHAU = (() => {
  const MERK = 'gp-schau-v1', // the chapter the next garden begins with
    { SAETZE } = SCHAUREIN,
    // (no film there yet: the sentences alone, each as long as one needs to read it)
    K = KAPITEL.L.length ? KAPITEL : { dauer: SAETZE.length * 4.6, L: SAETZE.map((s, i) => [s.id, i * 4.6]) },
    BREIT = 720;
  const STIL = `
#ladebild.mit-schau{transition:opacity .36s ease}
#lb-platz{position:absolute;inset:0;width:100%;height:100%;display:block}
#ladebild .ls-quelle{position:absolute;z-index:1;right:12px;bottom:4px;max-width:62%;margin:0;padding:0;color:#fff;font:400 11px/1.35 var(--f-body);text-align:right;text-shadow:0 1px 3px rgb(0 0 0/.8),0 0 8px rgb(0 0 0/.5)}
#ladebild .ls-schleier{position:absolute;inset:0;background:rgb(18 22 14/.5);opacity:0;pointer-events:none}
#ladebild .ls-buehne{position:absolute;z-index:1;overflow:hidden;border-radius:16px;background:#23241f;box-shadow:0 18px 52px rgb(12 16 8/.45);opacity:0;pointer-events:none}
#ladebild .ls-buehne :is(img,video){position:absolute;inset:0;width:100%;height:100%;object-fit:cover;-webkit-mask-image:none;mask-image:none;opacity:0}
@keyframes ls-buehne{from{opacity:0;transform:translateY(12px) scale(.975)}to{opacity:1;transform:none}}
@keyframes ls-da{from{opacity:0}to{opacity:1}}
@keyframes ls-nah{from{transform:scale(1)}to{transform:scale(1.06)}}
@keyframes ls-rein{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}
@keyframes ls-raus{from{opacity:1}to{opacity:0}}
#ladebild.mit-schau .lb-satz{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
#ladebild .ls-karte{position:relative;height:74px;pointer-events:none}
#ladebild .ls-karte p{position:absolute;inset:0;margin:0;display:flex;flex-direction:column;justify-content:center;gap:4px;opacity:0;text-align:center;text-wrap:balance}
#ladebild .ls-karte b{font:600 21px/1.25 var(--f-body);letter-spacing:-.005em}
#ladebild .ls-karte small{font:400 14px/1.35 var(--f-body);color:var(--muted)}
#ladebild.mit-schau .lb-unten{z-index:3;pointer-events:none;color:var(--ink)}
#ladebild.mit-schau .lb-balken{height:5px;background:rgb(127 127 120/.3);box-shadow:none}
@media (min-width:${BREIT}px){
#ladebild.mit-schau .lb-unten{bottom:22px;width:min(620px,calc(100% - 48px));box-sizing:border-box;padding:8px 22px 14px;border-radius:18px;background:var(--paper);box-shadow:0 10px 34px rgb(20 26 40/.22)}
#ladebild.mit-schau:has(>#lb-wahl) .lb-unten{width:min(620px,calc(100% - 392px))}
}
@media (max-width:${BREIT - 1}px){
#ladebild.mit-schau{position:fixed;inset:0;--ls-o:env(safe-area-inset-top,0px);--ls-u:env(safe-area-inset-bottom,0px)}
#ladebild .ls-quelle{bottom:calc(52px + var(--ls-u));max-width:calc(100% - 24px);font-size:10px}
#ladebild #lb-wahl .ls-quelle{bottom:calc(100% + 5px)}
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
  const n = K.L.length,
    lies = () => {
      try {
        return Math.max(0, Math.floor(+localStorage.getItem(MERK) || 0));
      } catch (e) {
        return 0;
      }
    },
    merke = nr => {
      try {
        localStorage.setItem(MERK, String(nr));
      } catch (e) {}
    };
  const Q = new URLSearchParams(location.search),
    ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    jetzt = () => performance.timeOrigin + performance.now(),
    datei = name => new URL(name, document.baseURI).href;
  let sag = Object.assign(() => 0, { stumm: true }),
    frage = null,
    zeig = () => 0, // the photo has come, or there is none
    zustand = () => ({});
  const stand = () => new Promise(ja => ((frage = q => ja({ ...zustand(), licht: q })), sag({ stand: true }) || (sag.stumm && frage(null)))); // prettier-ignore

  function frei(el, { links = 0, unten = 0 } = {}) {
    if ((!Q.has('schau') && navigator.webdriver) || innerHeight < 340) return null;
    // (first the look, then the measure: on a phone the picture reaches up to the top of the screen)
    document.head.append(E('style', { id: 'lb-schau-stil' }, STIL));
    el.classList.add('mit-schau');
    const h = el.clientHeight || innerHeight,
      rand = q => parseFloat(getComputedStyle(el).getPropertyValue(q)) || 0, // (the notch of a phone, the line at its bottom)
      wahl = unten && el.querySelector('#lb-wahl'),
      F = innerWidth >= BREIT ? { l: links, r: 0, o: 10, u: 124 } : { l: 0, r: 0, o: 130 + rand('--ls-o'), u: wahl ? wahl.offsetHeight + 2 : 48 + rand('--ls-u') }; // prettier-ignore
    F.u = Math.max(0, Math.min(F.u, h - F.o - 180)); // (never lower than the plan is drawn)
    return F;
  }

  function auf(el, p, F) {
    const breit = innerWidth >= BREIT,
      finger = matchMedia('(pointer: coarse)').matches,
      still = ruhig(),
      b = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight,
      sprache = document.documentElement.lang || 'de',
      war = lies(),
      ab = (Q.get('schau') ? +Q.get('schau') || 0 : war) % n,
      geplant = Object.keys(RISS.geplant(p)).length > 0,
      wieder = geplant || war > 0,
      M = SCHAUREIN.platz(p, { b, h, frei: F }),
      Z = SCHAUREIN.zaehlt(p),
      leer = !Z.haus && !Z.baum && !Z.strauch;
    const plan = el.querySelector(':scope > img');

    // ---------------- one's own plot ----------------
    // (no text of the page: what the worker writes into its picture is translated here, once more when the table of the language has come)
    const hier = s => (window.SPRACHE ? window.SPRACHE.u(s) : s),
      viele = (z, eins, mehr) => (!z ? '' : hier(z === 1 ? eins : T(mehr, { n: z.toLocaleString('de') }))),
      sagt = () => ({
        was: hier(T('dein Grundstück')),
        haus: Z.haus === 1 && Z.wohnhaus === 1 ? hier(T('1 Haus')) : viele(Z.haus, T('1 Gebäude'), '{n} Gebäude'),
        gruen: [viele(Z.baum, T('1 Baum'), '{n} Bäume'), viele(Z.strauch, T('1 Strauch'), '{n} Sträucher')].filter(Boolean).join(', '), // prettier-ignore
      }),
      worte = geplant ? null : sagt(),
      andereSprache = () => sag({ worte: worte && sagt(), sprache: document.documentElement.lang || 'de' });
    addEventListener('sprache', andereSprache);
    // (what somebody has planned already stands in the plan: that is his garden, and no photo lies over it)
    if (geplant) Object.assign(M, { haeuser: [], baeume: [] });
    const cv = E('canvas', { id: 'lb-platz', 'aria-hidden': 'true' });
    let arbeiter = null;
    if (window.PLANER_SCHAU && cv.transferControlToOffscreen && typeof Worker === 'function')
      try {
        const rand = 16,
          [bw, bh] = worte ? SCHAUBILD.block(worte) : [0, 0],
          X = { x0: F.l + rand, x1: b - rand, y0: F.o + 26, y1: h - F.u - 10 },
          [ex, ey] = !breit ? [rand, F.o - 9] : worte ? SCHAUREIN.ecke(M, [bw, bh], X) : [0, 0],
          rechts = breit && ex > (X.x0 + X.x1 - bw) / 2;
        arbeiter = new Worker(datei(window.PLANER_SCHAU), { type: 'module' });
        const o = cv.transferControlToOffscreen();
        arbeiter.onmessage = e => e.data.stand && frage && frage(e.data.stand);
        // (what goes wrong there stops the light, not the garden: laden.js would say that it could not be loaded)
        arbeiter.onerror = e => (e.preventDefault(), console.warn('the plot does not light up:', e.message));
        arbeiter.postMessage({ cv: o, M, schrift: datei('schrift/ibm-plex-sans-latin-600-normal.woff2'), opt: { b, h, dpr: Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (b * h))), ruhig: still, sprache, worte, ecke: [rechts ? ex + bw : ex, ey, rechts] } }, [o]); // prettier-ignore
        (plan || el.firstChild).after(cv);
      } catch (e) {
        arbeiter = null; // (then the plan, quiet)
      }
    sag = d => arbeiter && (arbeiter.postMessage(d), true);
    sag.stumm = !arbeiter;

    // ---------------- the sentences ----------------
    const karte = E('div', { class: 'ls-karte', 'aria-hidden': 'true' }),
      da = jetzt(),
      erster = wieder ? T('Schön, dass du wieder da bist.') : leer ? T('Noch ist hier alles frei.') : T('Das ist dein Grundstück.'), // prettier-ignore
      auchNoch = leer || geplant ? T('Dein Garten kommt gleich.') : T('Was heute dort steht, steht auch im Planer.');
    el.querySelector('.lb-unten').prepend(karte);
    // chapter C.ab begins at C.beginn (ms, the clock of the page): that is all one has to know to say what is on when. Until then the plot has the picture
    let C = null,
      uhr = 0,
      film = '',
      v = null,
      zuEnde = false;
    const D = K.dauer * 1000,
      satz = (kopf, klein, von, bis) => {
        const t = jetzt(),
          an = still ? `ls-da 1ms ${Math.round(von - t)}ms both` : `ls-rein .42s ${Math.round(von - t + 90)}ms cubic-bezier(.2,.8,.3,1) both`, // prettier-ignore
          aus = !bis ? '' : still ? `,ls-raus 1ms ${Math.round(bis - t)}ms forwards` : `,ls-raus .28s ${Math.round(bis - t - 230)}ms linear forwards`, // prettier-ignore
          q = E('p', { style: 'animation:' + an + aus }, E('b', {}, kopf));
        if (klein) q.append(E('small', {}, klein));
        return q;
      };
    function saetze() {
      clearTimeout(uhr);
      if (!C) return karte.replaceChildren(satz(erster, auchNoch, da));
      // (this time round, and the first one of the next)
      const t = jetzt(),
        los = C.beginn + Math.max(0, Math.floor((t - C.beginn) / D)) * D,
        R = SCHAUREIN.runde(K, C.ab),
        L = [...R, { ...R[0], von: D, bis: D + R[0].bis }].map(q => {
          const s = SAETZE.find(a => a.id === q.id) || SAETZE[q.nr];
          return satz(T(finger && s.tipp ? s.tipp : s.satz), T(finger && s.finger ? s.finger : s.wo), los + q.von, los + q.bis); // prettier-ignore
        });
      karte.replaceChildren(...(t < C.beginn ? [satz(erster, auchNoch, da, C.beginn)] : []), ...L);
      uhr = setTimeout(() => (gleich(), saetze(), bilder(true)), los + D + 400 - t);
    }
    // where the film really is: it may have waited, or the window was hidden
    function gleich() {
      if (!v || v.paused || v.readyState < 2) return;
      const soll = SCHAUREIN.stelle(K, C.ab, C.beginn - jetzt()),
        vor = ((((soll - v.currentTime + K.dauer * 1.5) % K.dauer) + K.dauer) % K.dauer) - K.dauer / 2;
      if (Math.abs(vor) > 0.2) C.beginn += vor * 1000;
    }
    saetze();

    // ---------------- the stage: film or pictures ----------------
    const schleier = E('div', { class: 'ls-schleier' }),
      buehne = E('div', { class: 'ls-buehne', 'aria-hidden': 'true' });
    let offen = false;
    function passe() {
      const w = el.clientWidth - F.l - F.r - 24,
        t = el.clientHeight - F.o - F.u - 20,
        B = Math.min(w, (t * 16) / 9, 1240);
      Object.assign(buehne.style, { width: B + 'px', height: (B * 9) / 16 + 'px', left: F.l + 12 + (w - B) / 2 + 'px', top: F.o + (breit ? 4 : 14) + (t - (B * 9) / 16) / 2 + 'px' }); // prettier-ignore
    }
    function oeffne() {
      if (offen) return;
      offen = true;
      passe();
      addEventListener('resize', passe);
      const in_ = Math.round(C.beginn - jetzt());
      schleier.style.animation = `ls-da ${still ? '1ms' : '.7s'} ${in_}ms both`;
      buehne.style.animation = still ? `ls-da 1ms ${in_}ms both` : `ls-buehne .6s ${in_}ms cubic-bezier(.2,.8,.3,1) both`; // prettier-ignore
      (el.querySelector('#lb-platz') || plan || el.firstChild).after(schleier, buehne);
      setTimeout(() => sag({ halt: true }), Math.max(0, in_) + 900);
    }
    // a picture for each chapter, moved by CSS alone; each lies on the one before
    function bilder(nochmal) {
      if (film !== (nochmal ? 'bilder' : '') || !window.PLANER_SCHAUBILDER) return;
      film = 'bilder';
      const t = jetzt(),
        los = C.beginn + Math.max(0, Math.floor((t - C.beginn) / D)) * D,
        letztes = nochmal && buehne.lastElementChild,
        L = [];
      for (const q of SCHAUREIN.runde(K, C.ab)) {
        if (!window.PLANER_SCHAUBILDER[q.id]) continue;
        const ab_ = Math.round(los + q.von - t),
          i = E('img', { alt: '', decoding: 'async', fetchpriority: 'low', 'data-k': q.id, style: still ? `animation:ls-da 1ms ${ab_}ms both` : `animation:ls-da .5s ${ab_}ms both,ls-nah ${Math.round(q.bis - q.von + 600)}ms ${ab_}ms linear both` }); // prettier-ignore
        i.src = datei(window.PLANER_SCHAUBILDER[q.id]);
        L.push(i);
      }
      if (letztes) letztes.style.cssText = 'opacity:1';
      buehne.replaceChildren(...(letztes ? [letztes] : []), ...L);
      oeffne();
    }
    // the film: fetched as a whole after the program of the garden, so that nothing has to be asked for while the page computes
    const abbruch = new AbortController();
    async function holeFilm(letzte) {
      if (still || !window.PLANER_SCHAUFILM || !SCHAUREIN.netz(navigator.connection || {}, letzte)) return;
      const r = await fetch(datei(window.PLANER_SCHAUFILM), { priority: 'low', signal: abbruch.signal });
      if (!r.ok || !r.body) return;
      // (a browser that does not say how good its net is: the film itself does. Too slow: it does not take what the garden needs)
      const L = [],
        t0 = performance.now(),
        ganz = +r.headers.get('content-length') || 5e6,
        R = r.body.getReader();
      let da_ = 0;
      for (;;) {
        const { done, value } = await R.read();
        if (done) break;
        L.push(value);
        da_ += value.length;
        const ms = performance.now() - t0;
        if (ms > 2500 && ((ganz - da_) * ms) / da_ > 14000) return abbruch.abort();
      }
      const u = URL.createObjectURL(new Blob(L, { type: 'video/mp4' })),
        w = E('video', { playsinline: '', muted: '', loop: '', preload: 'auto', tabindex: '-1', disablepictureinpicture: '' }); // prettier-ignore
      w.muted = true;
      w.src = u;
      await new Promise((ja, nein) => ((w.onloadedmetadata = ja), (w.onerror = () => nein(Error('no film')))));
      while (!C && !zuEnde) await new Promise(ja => setTimeout(ja, 60)); // (the plot first)
      if (zuEnde) return;
      // it takes over at the next chapter that has not begun yet, a little ahead and unseen
      const t0_ = jetzt(),
        t = t0_ - C.beginn;
      let nr = C.ab,
        in_ = -t;
      if (in_ < 350) {
        const m = t % D,
          q = SCHAUREIN.runde(K, C.ab).find(a => a.von - m > 700) || { nr: C.ab, von: D };
        ((nr = q.nr), (in_ = q.von - m));
      }
      w.currentTime = SCHAUREIN.stelle(K, nr, in_);
      await w.play();
      if (zuEnde) return;
      v = w;
      C = { ab: nr, beginn: t0_ + in_ };
      gleich();
      film = 'film';
      w.style.animation = `ls-da .4s ${Math.round(C.beginn - jetzt() - (offen ? 0 : 400))}ms both`;
      buehne.append(w);
      saetze();
      oeffne();
      if (buehne.querySelector('img')) setTimeout(() => buehne.querySelectorAll('img').forEach(i => i.remove()), C.beginn - jetzt() + 700); // prettier-ignore
    }
    // when the program of the garden has come (window.PLANER_PROGRAMM, laden.js): its size and its time say how good the net is
    let warte = 0;
    const programm = window.PLANER_PROGRAMM ? datei(window.PLANER_PROGRAMM) : '',
      schau_ = () => {
        const q = programm && performance.getEntriesByName(programm).find(a => a.responseEnd > 0);
        if (!q && jetzt() - da < 30000) return;
        clearInterval(warte);
        holeFilm(q && q.transferSize ? { bytes: q.encodedBodySize, ms: q.responseEnd - q.responseStart } : null).catch(() => 0); // prettier-ignore
      };
    warte = setInterval(schau_, 200);

    // ---------------- it begins: with the photo, or after a moment without it ----------------
    const tempo = wieder ? 1.7 : 1,
      lang = still ? 5200 : geplant || !arbeiter ? 3200 : SCHAUBILD.DAUER / tempo + 200;
    function beginne() {
      if (C || zuEnde) return;
      const los = jetzt() + 60;
      // (in a wide window the stage would cover half of the numbers: they go as it comes)
      sag({ los, tempo, weg: breit && (window.PLANER_SCHAUBILDER || window.PLANER_SCHAUFILM) ? los + lang : 0 });
      C = { ab, beginn: los + lang };
      saetze();
      setTimeout(bilder, still ? 0 : Math.max(0, lang - 1200)); // (no film by then: the pictures, on time)
    }
    let foto = false;
    const spaet = setTimeout(beginne, geplant || !arbeiter ? 0 : 2400);
    zeig = async q => {
      const f = !geplant && arbeiter && (await Promise.resolve(q).catch(() => null));
      if (f && f.data && !C)
        try {
          const B = await createImageBitmap(f.data);
          if (!C && !zuEnde) {
            foto = true;
            arbeiter.postMessage({ foto: B, kasten: [f.x0, f.y0, f.mProPx] }, [B]);
            // (on a phone right above the choice, however high that is)
            ((!breit && el.querySelector('#lb-wahl')) || el).append(E('p', { class: 'ls-quelle' }, LUFTBILD.name(f.quelle))); // prettier-ignore
          }
        } catch (e) {}
      clearTimeout(spaet);
      beginne();
    };

    // ---------------- the garden is there: boot/laden_bild.js lets the picture fade ----------------
    const sichtbar = () => !document.hidden && (gleich(), saetze()),
      dran = () =>
        C && jetzt() >= C.beginn ? SCHAUREIN.kapitel(K, SCHAUREIN.stelle(K, C.ab, C.beginn - jetzt())) : -1,
      ende = () => {
        zuEnde = true;
        gleich();
        // (counted from n on: so one sees that somebody has been here)
        merke(n + (dran() < 0 ? ab : (dran() + 1) % n));
        clearTimeout(uhr);
        clearTimeout(spaet);
        clearInterval(warte);
        abbruch.abort();
        document.removeEventListener('visibilitychange', sichtbar);
        removeEventListener('sprache', andereSprache);
        removeEventListener('resize', passe);
        setTimeout(() => {
          if (arbeiter) arbeiter.terminate();
          if (v) (v.pause(), URL.revokeObjectURL(v.src), v.removeAttribute('src'));
          for (const e of [cv, karte, schleier, buehne, el.querySelector('.ls-quelle')]) if (e) e.remove();
          el.classList.remove('mit-schau');
        }, 700);
      };
    document.addEventListener('visibilitychange', sichtbar);
    const blick = new MutationObserver(() => el.classList.contains('fertig') && (blick.disconnect(), ende()));
    blick.observe(el, { attributes: true, attributeFilter: ['class'] });
    zustand = () => ({ art: foto ? 'foto' : 'plan', film, offen, kapitel: dran() < 0 ? '' : K.L[dran()][0], sek: v ? v.currentTime : null, spielt: !!v && !v.paused }); // prettier-ignore
  }
  return { frei, auf, foto: q => zeig(q), stand };
})();
window.SCHAU = SCHAU;
