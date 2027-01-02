// planer: what one sees while a garden loads (SCHAU, …/planer/garten.html). First one's own plot: the aerial photo, a light runs round the border, house and trees light up. Then the planner
// itself, in real pictures: whole gardens with one click, a tree moved, a way drawn, a fire, a summer house going up, ten years … each with one sentence and where it is found.
// It never makes anybody wait: when the garden is there it ends, wherever it stands. Nothing of it needs the page once it runs: the plot is drawn by a worker (schau_arbeiter.js), the film
// (planer/schau/schau.mp4) plays by itself, the sentences are moved by CSS – the page computes meanwhile. The film comes after the program of the garden and only over a net that has
// room for it; else, and for somebody who wants fewer moving pictures, a picture of each chapter stands for it.
// Falko, 2.1.2027, on his phone: „… im Querformat und schwer zu sehen und viel zu klein … Und überhaupt ist etwas unklar, dass das jetzt gerade ein Video ist. Man denkt, das würde schon
// losgehen.“ So whoever uses fingers gets an upright film (schau/hoch.mp4) with nothing of the program in it, in a frame, with a word on it that says what it is; and beside the bar stands
// how far one's own garden has come. A phone may be turned meanwhile: held across, the film stands at the left and the words beside it. A laptop keeps the wide film and none of this.
//   SCHAU.frei(el, { links, unten }) → { l, r, o, u, lage, buehne }  the part of el (#ladebild) in which the plan is to stand, or null: no show here (may be asked again: the phone was turned)
//   SCHAU.auf(el, paket, frei, lege)   it begins; lege() → frei: the plan laid anew           SCHAU.foto(promise)  the photo of the ground (welt/dachfarbe.js), as soon as it is there
//   SCHAU.stand()  (for the tests) → { art: 'foto' | 'plan', film: 'film' | 'bilder' | '', aufrecht, kapitel, sek, licht: { t, bilder } }
//   ?schau     plays it in a browser that is driven by a program as well          ?schau=<n>  begins with chapter n (0 …)
import { SCHAUREIN } from './schau_rein.js';
import { SCHAUBILD } from './schau_bild.js';
import { KAPITEL, HOCH } from './schau_kapitel.js';
import { RISS } from '../src/grund/ablage/ablage_riss.js';
import { LUFTBILD } from '../src/grund/karte/luftbild.js';
import { T } from '../src/grund/grund_text.js';
export const SCHAU = (() => {
  const MERK = 'gp-schau-v1', // the chapter the next garden begins with
    BREIT = 720,
    // (no film there yet: the sentences alone, each as long as one needs to read it)
    zeiten = (K, S) => (K.L.length ? K : { dauer: S.length * 4.6, L: S.map((s, i) => [s.id, i * 4.6]) }),
    // the two films, each with its chapters, its sentences and its pictures; schwer: bytes, where the server does not say
    BREITER = { K: zeiten(KAPITEL, SCHAUREIN.SAETZE), S: SCHAUREIN.SAETZE, film: () => window.PLANER_SCHAUFILM, bilder: () => window.PLANER_SCHAUBILDER, schwer: 5e6 }, // prettier-ignore
    AUFRECHTER = { K: zeiten(HOCH, SCHAUREIN.HOCH), S: SCHAUREIN.HOCH, film: () => (window.PLANER_SCHAUHOCH || {}).film, bilder: () => (window.PLANER_SCHAUHOCH || {}).bilder, schwer: 2.2e6 }, // prettier-ignore
    KAMERA = '<svg viewBox="0 0 20 14" aria-hidden="true"><rect x="0" y="0" width="13" height="14" rx="3.2"/><path d="M14.4 5.1 20 1.4v11.2l-5.6-3.7z"/></svg>'; // prettier-ignore
  const STIL = `
#ladebild.mit-schau{transition:opacity .36s ease}
#lb-platz{position:absolute;inset:0;width:100%;height:100%;display:block}
#ladebild .ls-quelle{position:absolute;z-index:1;right:12px;bottom:4px;max-width:62%;margin:0;padding:0;color:#fff;font:400 11px/1.35 var(--f-body);text-align:right;text-shadow:0 1px 3px rgb(0 0 0/.8),0 0 8px rgb(0 0 0/.5)}
#ladebild .ls-schleier{position:absolute;inset:0;background:rgb(18 22 14/.5);opacity:0;pointer-events:none}
#ladebild .ls-buehne{position:absolute;z-index:1;overflow:hidden;border-radius:16px;background:#23241f;box-shadow:0 18px 52px rgb(12 16 8/.45);opacity:0;pointer-events:none}
#ladebild .ls-kiste{position:absolute;inset:0}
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
}
/* fingers: the film in a frame, with a word on it, and how far one's own garden has come */
#ladebild.ls-hand{--ls-l:env(safe-area-inset-left,0px);--ls-r:env(safe-area-inset-right,0px);background:#e3e6d8}
#ladebild.ls-hand .ls-buehne{box-sizing:border-box;border:5px solid #f5f3ea;border-radius:20px;background:#23241f;box-shadow:0 0 0 1px rgb(20 24 16/.28),0 16px 44px rgb(12 16 8/.5)}
#ladebild .ls-marke{position:absolute;z-index:2;left:9px;top:9px;max-width:calc(100% - 18px);box-sizing:border-box;margin:0;padding:6px 12px 6px 10px;display:flex;align-items:center;gap:7px;border-radius:999px;background:rgb(18 22 14/.78);color:#fff;font:400 13px/1.25 var(--f-body);white-space:nowrap}
#ladebild .ls-marke b{font-weight:600}
#ladebild .ls-marke svg{flex:none;width:17px;height:12px;fill:currentColor}
#ladebild .ls-marke.eng span{display:none}
#ladebild .ls-stand{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 0 8px;font:600 15px/18px var(--f-body);color:var(--ink);text-align:left}
#ladebild .ls-stand b{font-weight:600;font-variant-numeric:tabular-nums}
#ladebild.ls-hand .lb-balken,#ladebild.ls-hand:has(>#lb-wahl) .lb-balken{height:6px;background:rgb(127 127 120/.32);box-shadow:none}
@media (min-width:${BREIT}px){
#ladebild.ls-hand .ls-karte{height:86px}
#ladebild.ls-hand .ls-stand{margin-top:8px}
}
@media (max-width:${BREIT - 1}px){
#ladebild.ls-hand .ls-karte{height:96px}
#ladebild.ls-hand .lb-unten{left:8px;right:8px;bottom:calc(8px + var(--ls-u));box-sizing:border-box;padding:12px 16px 14px;border-radius:18px;background:var(--paper);box-shadow:0 8px 26px rgb(20 26 40/.2)}
#ladebild.ls-hand:has(>#lb-wahl) .lb-unten{left:0;right:0;bottom:0;padding:0 16px calc(18px + var(--ls-u));background:none;box-shadow:none}
#ladebild.ls-hand #lb-wahl{padding-bottom:calc(58px + var(--ls-u))}
#ladebild.ls-hand .ls-quelle{bottom:calc(69px + var(--ls-u))}
}
@media (max-width:${BREIT - 1}px) and (max-height:600px){
#ladebild.ls-hand:has(>#lb-wahl) .ls-karte{height:82px}
#ladebild.ls-hand #lb-wahl{padding-top:12px}
#ladebild.ls-hand #lb-wahl h2{margin-bottom:8px}
#ladebild.ls-hand #lb-wahl p:not(.ls-quelle),#ladebild.ls-hand #lb-wahl button small{display:none}
}
/* a phone held across: the film as high as the window, beside it the sentence, what one could begin with, and the bar */
#ladebild.ls-quer{position:fixed;inset:0;--ls-o:env(safe-area-inset-top,0px);--ls-u:max(19px,env(safe-area-inset-bottom,0px))}
#ladebild.ls-quer .lb-unten,#ladebild.ls-quer:has(>#lb-wahl) .lb-unten{left:var(--ls-x);right:calc(10px + var(--ls-r));bottom:var(--ls-u);width:auto;transform:none;box-sizing:border-box;padding:11px 16px 13px;border-radius:16px;background:var(--paper);box-shadow:0 1px 7px rgb(20 26 40/.22)}
#ladebild.ls-quer .ls-karte{position:fixed;z-index:3;left:var(--ls-x);right:calc(10px + var(--ls-r));top:10px;bottom:calc(var(--ls-u) + 63px);height:auto;border-radius:16px;background:var(--paper);box-shadow:0 1px 7px rgb(20 26 40/.22)}
#ladebild.ls-quer .ls-karte p{padding:0 22px}
#ladebild.ls-quer .ls-karte b{font-size:21px}
#ladebild.ls-quer .ls-karte small{font-size:15px}
#ladebild.ls-quer .ls-stand{margin:0 0 7px}
#ladebild.ls-quer .ls-quelle,#ladebild.ls-quer #lb-wahl .ls-quelle{position:fixed;right:calc(12px + var(--ls-r));bottom:3px;max-width:calc(100% - var(--ls-x) - 24px - var(--ls-r));font-size:10px}
#ladebild.ls-quer:has(>#lb-wahl) .ls-karte{bottom:auto;height:62px}
#ladebild.ls-quer:has(>#lb-wahl) .ls-karte p{gap:1px;padding:0 16px}
#ladebild.ls-quer:has(>#lb-wahl) .ls-karte b{font-size:16px}
#ladebild.ls-quer:has(>#lb-wahl) .ls-karte small{font-size:13px}
#ladebild.ls-quer #lb-wahl{display:flex;left:var(--ls-x);right:calc(10px + var(--ls-r));top:79px;bottom:calc(var(--ls-u) + 63px);width:auto;box-sizing:border-box;padding:8px 0 0;border:0;border-radius:16px;background:var(--paper);box-shadow:0 1px 7px rgb(20 26 40/.22);overflow:hidden}
#ladebild.ls-quer #lb-wahl h2{padding:0 16px;font-size:15px}
#ladebild.ls-quer #lb-wahl p:not(.ls-quelle){display:none}
#ladebild.ls-quer #lb-wahl .lw-liste{flex:1;min-height:0;display:flex;gap:9px;overflow:auto hidden;padding:6px 16px 10px;scrollbar-width:none}
#ladebild.ls-quer #lb-wahl button{flex:none;width:auto;height:100%;box-sizing:border-box;padding:0 0 6px;min-height:0}
#ladebild.ls-quer #lb-wahl button img{flex:1;min-height:0;width:auto;height:0;min-width:116px;aspect-ratio:auto}
#ladebild.ls-quer #lb-wahl button b{margin-top:4px;font-size:13.5px}
#ladebild.ls-quer #lb-wahl button small{display:none}
@media (max-height:300px){
#ladebild.ls-quer #lb-wahl{padding-top:6px}
#ladebild.ls-quer #lb-wahl .lw-liste{padding:4px 16px 8px}
#ladebild.ls-quer #lb-wahl button{padding:0}
#ladebild.ls-quer #lb-wahl button b{position:absolute;left:0;right:0;bottom:0;margin:0;padding:15px 9px 5px;background:linear-gradient(transparent,rgb(18 22 14/.82));color:#fff}
}
@media (min-height:320px){
#ladebild.ls-quer:has(>#lb-wahl) .ls-karte{height:72px}
#ladebild.ls-quer #lb-wahl{top:89px}
#ladebild.ls-quer:not(:has(>#lb-wahl)) .ls-karte b{font-size:24px}
#ladebild.ls-quer:not(:has(>#lb-wahl)) .ls-karte small{font-size:16px}
}`;
  const E = (was, o, ...kinder) => {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o)) e.setAttribute(k, v);
    e.append(...kinder);
    return e;
  };
  const lies = () => {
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
    finger = () => matchMedia('(pointer: coarse)').matches,
    jetzt = () => performance.timeOrigin + performance.now(),
    datei = name => new URL(name, document.baseURI).href;
  let sag = Object.assign(() => 0, { stumm: true }),
    frage = null,
    zeig = () => 0, // the photo has come, or there is none
    zustand = () => ({});
  const stand = () => new Promise(ja => ((frage = q => ja({ ...zustand(), licht: q })), sag({ stand: true }) || (sag.stumm && frage(null)))); // prettier-ignore

  function frei(el, { links = 0, unten = 0 } = {}) {
    const hand = finger(),
      lage = SCHAUREIN.lage(innerWidth, innerHeight, hand);
    if ((!Q.has('schau') && navigator.webdriver) || innerHeight < (hand ? 230 : 340)) return null;
    // (first the look, then the measure: on a phone the picture reaches up to the top of the screen)
    if (!document.getElementById('lb-schau-stil')) document.head.append(E('style', { id: 'lb-schau-stil' }, STIL));
    el.classList.add('mit-schau');
    el.classList.toggle('ls-hand', hand);
    el.classList.toggle('ls-quer', lage === 'quer');
    const b = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight,
      rand = q => parseFloat(getComputedStyle(el).getPropertyValue(q)) || 0, // (the notch of a phone, the line at its bottom)
      kasten = el.querySelector('#lb-wahl'),
      wahl = (unten || hand) && kasten && kasten.offsetHeight ? kasten.offsetHeight + 2 : 0;
    let F, // for the plan of the plot, with the line of its numbers above it
      B; // for the film
    if (lage === 'breit') B = F = { l: links, r: 0, o: 10, u: hand ? 164 : 124 };
    else if (lage === 'quer') {
      B = { l: rand('--ls-l'), r: rand('--ls-r'), o: 0, u: 0 };
      const q = SCHAUREIN.buehne({ b, h, lage, frei: B, aufrecht: true }),
        x = Math.round(q.x + q.w + 12);
      el.style.setProperty('--ls-x', x + 'px');
      F = { l: B.l, r: b - x, o: 36, u: 4 };
    } else {
      F = { l: 0, r: 0, o: 130 + rand('--ls-o'), u: wahl || (hand ? 65 : 48) + rand('--ls-u') };
      B = hand ? { ...F, o: (wahl && innerHeight <= 600 ? 89 : 103) + rand('--ls-o') } : F;
    }
    B = { ...B };
    F.u = Math.max(0, Math.min(F.u, h - F.o - 180)); // (never lower than the plan is drawn)
    return { ...F, lage, buehne: hand ? B : F };
  }

  function auf(el, p, F, lege = () => F) {
    const hand = finger(),
      still = ruhig(),
      groesse = () => ({ b: el.clientWidth || innerWidth, h: el.clientHeight || innerHeight });
    let { b, h } = groesse();
    const FILM = hand && (AUFRECHTER.film() || AUFRECHTER.bilder()) && SCHAUREIN.aufrecht({ b, h, lage: F.lage, frei: F.buehne }) ? AUFRECHTER : BREITER, // prettier-ignore
      { K, S: SAETZE } = FILM,
      n = K.L.length,
      sprache = document.documentElement.lang || 'de',
      war = lies(),
      ab = (Q.get('schau') ? +Q.get('schau') || 0 : war) % n,
      geplant = Object.keys(RISS.geplant(p)).length > 0,
      wieder = geplant || war > 0,
      Z = SCHAUREIN.zaehlt(p),
      leer = !Z.haus && !Z.baum && !Z.strauch,
      // (what somebody has planned already stands in the plan: that is his garden, and no photo lies over it)
      platz = () => Object.assign(SCHAUREIN.platz(p, { b, h, frei: F }), geplant ? { haeuser: [], baeume: [] } : {});
    const plan = el.querySelector(':scope > img');

    // ---------------- one's own plot ----------------
    // (no text of the page: what the worker writes into its picture is translated here, once more when the table of the language has come)
    const hier = s => (window.SPRACHE ? window.SPRACHE.u(s) : s),
      viele = (z, eins, mehr) => (!z ? '' : hier(z === 1 ? eins : T(mehr, { n: z.toLocaleString('de') }))),
      // (a phone held across has room for the square metres alone)
      sagt = () => ({
        was: hier(T('dein Grundstück')),
        ...(F.lage === 'quer' ? { haus: '', gruen: '' } : zaehlt()),
      }),
      zaehlt = () => ({
        haus: Z.haus === 1 && Z.wohnhaus === 1 ? hier(T('1 Haus')) : viele(Z.haus, T('1 Gebäude'), '{n} Gebäude'),
        gruen: [viele(Z.baum, T('1 Baum'), '{n} Bäume'), viele(Z.strauch, T('1 Strauch'), '{n} Sträucher')].filter(Boolean).join(', '), // prettier-ignore
      }),
      worte = geplant ? null : sagt(),
      andereSprache = () => sag({ worte: worte && sagt(), sprache: document.documentElement.lang || 'de' });
    addEventListener('sprache', andereSprache);
    // where the light runs and where the numbers stand, in this window
    function licht() {
      const M = platz(),
        breit = F.lage === 'breit',
        rand = 16,
        [bw, bh] = worte ? SCHAUBILD.block(worte) : [0, 0],
        X = { x0: F.l + rand, x1: b - rand, y0: F.o + 26, y1: h - F.u - 10 },
        [ex, ey] = !breit ? [F.l + rand, F.o - (F.lage === 'quer' ? 27 : 9)] : worte ? SCHAUREIN.ecke(M, [bw, bh], X) : [0, 0], // prettier-ignore
        rechts = breit && ex > (X.x0 + X.x1 - bw) / 2;
      return { M, opt: { b, h, dpr: Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (b * h))), worte: worte && sagt(), ecke: [rechts ? ex + bw : ex, ey, rechts], klein: !breit, bis: b - F.r - rand } }; // prettier-ignore
    }
    const cv = E('canvas', { id: 'lb-platz', 'aria-hidden': 'true' });
    let arbeiter = null;
    if (window.PLANER_SCHAU && cv.transferControlToOffscreen && typeof Worker === 'function')
      try {
        const { M, opt } = licht();
        arbeiter = new Worker(datei(window.PLANER_SCHAU), { type: 'module' });
        const o = cv.transferControlToOffscreen();
        arbeiter.onmessage = e => e.data.stand && frage && frage(e.data.stand);
        // (what goes wrong there stops the light, not the garden: laden.js would say that it could not be loaded)
        arbeiter.onerror = e => (e.preventDefault(), console.warn('the plot does not light up:', e.message));
        arbeiter.postMessage({ cv: o, M, schrift: datei('schrift/ibm-plex-sans-latin-600-normal.woff2'), opt: { ...opt, ruhig: still, sprache } }, [o]); // prettier-ignore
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
      auchNoch = hand && (wieder || leer) ? T('Solange dein Garten lädt, siehst du hier, was du darin machen kannst.') : leer || geplant ? T('Dein Garten kommt gleich.') : T('Was heute dort steht, steht auch im Planer.'); // prettier-ignore
    el.querySelector('.lb-unten').prepend(karte);
    // how far one's own garden has come: what the bar shows, nothing else (boot/laden_bild.js: each part of the start has the share of the time it took here last time)
    const zahl = E('b', {}),
      stand_ = hand && E('p', { class: 'ls-stand', 'aria-hidden': 'true' }, E('span', {}, T('Dein Garten lädt noch')), zahl), // prettier-ignore
      prozent = new Intl.NumberFormat(sprache, { style: 'percent' }),
      zaehle = () => {
        const q = getComputedStyle(el.querySelector('.lb-balken i')).transform.match(/^matrix\(([\d.e-]+)/),
          t = prozent.format(Math.min(1, Math.round(100 * (q ? +q[1] : 0)) / 100));
        if (zahl.textContent !== t) zahl.textContent = t;
      };
    let zaehler = 0;
    if (stand_) {
      el.querySelector('.lb-balken').before(stand_);
      zaehle();
      zaehler = setInterval(zaehle, 200);
    }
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
          return satz(T(hand && s.tipp ? s.tipp : s.satz), T(hand && s.finger ? s.finger : s.wo), los + q.von, los + q.bis); // prettier-ignore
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
      kiste = E('div', { class: 'ls-kiste' }),
      buehne = E('div', { class: 'ls-buehne', 'aria-hidden': 'true' }, kiste),
      // the word on the film: that it is one
      marke = E('p', { class: 'ls-marke' }),
      heisst = was => {
        marke.innerHTML = KAMERA;
        marke.append(E('b', {}, was), E('span', {}, T('Was du hier machen kannst')));
      };
    if (hand) buehne.append(marke);
    let offen = false;
    function passe() {
      const q = SCHAUREIN.buehne({ ...groesse(), lage: F.lage, frei: F.buehne, aufrecht: FILM === AUFRECHTER, quelle: !!el.querySelector('.ls-quelle') }); // prettier-ignore
      Object.assign(buehne.style, { width: q.w + 'px', height: q.h + 'px', left: q.x + 'px', top: q.y + 'px' });
      marke.classList.toggle('eng', q.w < 330);
    }
    // the phone was turned, or its window has another size: the plan, the light, the film and the words in their new places
    let dreht = 0;
    const gedreht = () => {
        clearTimeout(dreht);
        dreht = setTimeout(dreh, 90);
      },
      dreh = () => {
        const g = groesse();
        if (zuEnde || (g.b === b && g.h === h)) return;
        F = lege() || F;
        ({ b, h } = groesse());
        if (arbeiter) arbeiter.postMessage(licht());
        passe();
      };
    if (hand) addEventListener('resize', gedreht);
    function oeffne() {
      if (offen) return;
      offen = true;
      passe();
      if (!hand) addEventListener('resize', passe);
      const in_ = Math.round(C.beginn - jetzt());
      schleier.style.animation = `ls-da ${still ? '1ms' : '.7s'} ${in_}ms both`;
      buehne.style.animation = still ? `ls-da 1ms ${in_}ms both` : `ls-buehne .6s ${in_}ms cubic-bezier(.2,.8,.3,1) both`; // prettier-ignore
      (el.querySelector('#lb-platz') || plan || el.firstChild).after(schleier, buehne);
      setTimeout(() => sag({ halt: true }), Math.max(0, in_) + 900);
    }
    // a picture for each chapter, moved by CSS alone; each lies on the one before
    function bilder(nochmal) {
      const BILD = FILM.bilder();
      if (film !== (nochmal ? 'bilder' : '') || !BILD) return;
      film = 'bilder';
      heisst(T('Ein paar Bilder'));
      const t = jetzt(),
        los = C.beginn + Math.max(0, Math.floor((t - C.beginn) / D)) * D,
        letztes = nochmal && kiste.lastElementChild,
        L = [];
      for (const q of SCHAUREIN.runde(K, C.ab)) {
        if (!BILD[q.id]) continue;
        const ab_ = Math.round(los + q.von - t),
          i = E('img', { alt: '', decoding: 'async', fetchpriority: 'low', 'data-k': q.id, style: still ? `animation:ls-da 1ms ${ab_}ms both` : `animation:ls-da .5s ${ab_}ms both,ls-nah ${Math.round(q.bis - q.von + 600)}ms ${ab_}ms linear both` }); // prettier-ignore
        i.src = datei(BILD[q.id]);
        L.push(i);
      }
      if (letztes) letztes.style.cssText = 'opacity:1';
      kiste.replaceChildren(...(letztes ? [letztes] : []), ...L);
      oeffne();
    }
    // the film: fetched as a whole after the program of the garden, so that nothing has to be asked for while the page computes
    const abbruch = new AbortController();
    async function holeFilm(letzte) {
      if (still || !FILM.film() || !SCHAUREIN.netz(navigator.connection || {}, letzte)) return;
      const r = await fetch(datei(FILM.film()), { priority: 'low', signal: abbruch.signal });
      if (!r.ok || !r.body) return;
      // (a browser that does not say how good its net is: the film itself does. Too slow: it does not take what the garden needs)
      const L = [],
        t0 = performance.now(),
        ganz = +r.headers.get('content-length') || FILM.schwer,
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
      kiste.append(w);
      saetze();
      oeffne();
      setTimeout(() => heisst(T('Film ohne Ton')), Math.max(0, C.beginn - jetzt()));
      if (kiste.querySelector('img')) setTimeout(() => kiste.querySelectorAll('img').forEach(i => i.remove()), C.beginn - jetzt() + 700); // prettier-ignore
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
      // (the stage would cover half of the numbers, in a wide window; on a tall phone they would stand above it without their plot: they go as it comes)
      sag({ los, tempo, weg: (hand || F.lage === 'breit') && (FILM.bilder() || FILM.film()) ? los + lang : 0 });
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
            ((F.lage === 'hoch' && el.querySelector('#lb-wahl')) || el).append(E('p', { class: 'ls-quelle' }, LUFTBILD.name(f.quelle))); // prettier-ignore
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
        clearInterval(zaehler);
        clearTimeout(dreht);
        abbruch.abort();
        document.removeEventListener('visibilitychange', sichtbar);
        removeEventListener('sprache', andereSprache);
        removeEventListener('resize', passe);
        removeEventListener('resize', gedreht);
        setTimeout(() => {
          if (arbeiter) arbeiter.terminate();
          if (v) (v.pause(), URL.revokeObjectURL(v.src), v.removeAttribute('src'));
          for (const e of [cv, karte, stand_, schleier, buehne, el.querySelector('.ls-quelle')]) if (e) e.remove();
          el.classList.remove('mit-schau', 'ls-hand', 'ls-quer');
        }, 700);
      };
    document.addEventListener('visibilitychange', sichtbar);
    const blick = new MutationObserver(() => el.classList.contains('fertig') && (blick.disconnect(), ende()));
    blick.observe(el, { attributes: true, attributeFilter: ['class'] });
    zustand = () => ({ art: foto ? 'foto' : 'plan', film, aufrecht: FILM === AUFRECHTER, offen, kapitel: dran() < 0 ? '' : K.L[dran()][0], sek: v ? v.currentTime : null, spielt: !!v && !v.paused }); // prettier-ignore
  }
  return { frei, auf, foto: q => zeig(q), stand };
})();
window.SCHAU = SCHAU;
