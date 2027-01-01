// ---------------- boot ----------------
// V16a: the light follows the game clock unless a fixed mood was chosen (new key: the old default 'gold' is not carried over)
// V16b4: every start step on its own – one that throws (a saved setting this version does not expect, a driver quirk) is logged and shown
// under the loading text, the others and the GPU preparation still run (before, the rest of the start was skipped and the page stayed at
// „Modell wird aufgebaut …“ for ever)
import { LADEBILD } from './laden_bild.js';
import { LADEZEIT } from './laden_zeit.js';
import { LADESHADER } from './laden_shader.js';
import { SAVE } from '../core/save.js';
import { $, cam, OFFLINE, QS, R, scene, VARIANT } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { DIRTY, LOAD, LOADLOG, markDirty, SV, VEG, whenLoaded } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { COL, WALK } from '../core/geo.js';
import { sunFollow } from '../garden/env.js';
import { GLINFO, prepareGPU, RENDER, renderFrame, setQuality } from '../render/render.js';
import { adaptExposure, MODES, setMode } from '../render/modes.js';
import { DKEYS, DOOR, EYE, floorAt, nearDoor, P, PHASE, setDoorNow, setPhase, toggleDoor } from '../game/walkable.js';
import { CAM3, go, placeName, setView3 } from '../game/player.js';
import { applyCam, cam3Update, resize } from '../game/camera.js';
import { look, qualLabel, setCollide } from '../game/input.js';
import { audio, setSound, soundLabel, toast } from '../audio/audio.js';
import { PHASES } from '../pavilion/phases.js';
import { setVariant } from '../pavilion/variant.js';
import { perfTest } from '../render/perf.js';
import { FARBBUENDEL } from '../render/farb_buendel.js';
import { LADETAKT } from './laden_takt.js'; // v25-fluss
import { LADEBILDER } from './laden_bilder.js'; // natur-start
import { LADEVORRAT } from './laden_vorrat.js'; // natur-start
import { OHNE3D } from './ohne_3d.js'; // V55
import { PLAY } from '../game/play.js';
import { VEH } from '../vehicles/vehicle.js';
import { frame, gangart, physics } from '../game/game.js';
import { REPORT } from './report.js';
const bootStep = (name, f) => {
  try {
    f();
  } catch (e) {
    console.error('Start: ' + name, e);
    LOADLOG.err('Start (' + name + '): ' + ((e && e.message) || e));
  }
};
let l0 = 'auto';
try {
  l0 = SAVE.raw('pav-light2') || l0;
} catch (e) {}
if (!MODES[l0] && l0 !== 'auto' && l0 !== 'night') l0 = 'auto';
bootStep('Licht', () => {
  try {
    setMode(l0);
  } catch (e) {
    LOADLOG.err('Licht „' + l0 + '“: ' + ((e && e.message) || e));
    l0 = 'auto';
    try {
      SAVE.setRaw('pav-light2', 'auto');
    } catch (e2) {}
    setMode('auto');
  }
  document
    .querySelectorAll('[data-light]')
    .forEach(x => x.setAttribute('aria-pressed', x.dataset.light === l0 ? 'true' : 'false'));
  if (l0 !== 'auto' && l0 !== 'night') audio.setTime(l0);
});
bootStep('Größe', () => resize());
bootStep('Variante', () => setVariant(VARIANT, { save: false }));
bootStep('Ansicht', () => go('modell'));
bootStep('Kollision', () => setCollide(true));
bootStep('Ton', () => soundLabel());
bootStep('Grafikstufe', () => qualLabel());
bootStep('Bauphase', () => setPhase(PHASES.length - 1));
bootStep('Luken', () => {
  for (const k of ['hatch', 'roofhatch']) setDoorNow(k, true);
}); // the trapdoor and the roof hatch usually stand open
requestAnimationFrame(frame);
// laden: the graphics driver begins with the programs while the files are still on their way
setTimeout(() => LADESHADER.frueh(() => !LOAD.allIn, startNr()), 0); // (v25-fluss: for the phase it will open with)
// phase 2: ?szenario=name starts in a situation a feature registered (KERN.scenario, core/kern.js) – once the model is up
{
  const sz = QS.get('szenario');
  if (sz)
    KERN.until(() => LOAD.ready, 3600).then(
      () =>
        setTimeout(() => {
          const s = KERN.scenario(sz);
          if (!s)
            return LOADLOG.err(
              'Szenario „' +
                sz +
                '“ gibt es nicht (' +
                KERN.scenarios()
                  .map(x => x.name)
                  .join(', ') +
                ')'
            );
          try {
            s.run();
            KERN.emit('scenario', { name: sz });
          } catch (e) {
            LOADLOG.err('Szenario ' + sz + ': ' + ((e && e.message) || e));
          }
        }, 400),
      () => {}
    );
}
// Falko, 23.10.2026: the start shows today's garden – construction phase 0 'Bestand' (the old garage on its slab), not the pavilion.
// The model is built and the GPU prepared with the whole pavilion (bootStep 'Bauphase'), so later phases need no new shaders.
// ?bauphase=N or ?bauphase=fertig starts elsewhere. On the test server (localhost) the default is 'fertig', so every older test keeps its
// built pavilion; test/kern2.py checks the real start with ?bauphase=0.
function startNr() {
  const q = QS.get('bauphase') ?? (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'fertig' : '0'),
    n = q === 'fertig' ? PHASES.length - 1 : parseInt(q, 10);
  return Number.isFinite(n) ? n : 0;
}
let phase0Done = false;
function startPhase() {
  if (phase0Done) return;
  phase0Done = true;
  try {
    setPhase(startNr());
  } catch (e) {
    LOADLOG.err('Bauphase: ' + ((e && e.message) || e));
  }
}
const hideLoading = () => {
  if (OHNE3D.S.sturz) return; // (the graphics gave up meanwhile: what stands there now says so, and the page loads anew)
  startPhase();
  const ld = $('loading');
  if (ld) ld.hidden = true;
  LADEBILD.fertig(); // laden: the picture fades out over the garden
  const li = $('loadinfo');
  if (li) li.remove();
  LOAD.ready = true;
  window.PAV_LOADED = true;
  OHNE3D.fertig();
  LADETAKT.ende(); // v25-fluss
  LADEVORRAT.ende(); // natur-start
  LOADLOG.end();
  markDirty(true);
  qualLabel();
};
// V16b5: an error after loading (in a frame, a click) no longer covers the model with „konnte nicht geladen werden“ (build.py says that only
// while loading, game.js keeps the frames going): the model runs on, the error is in the log (pav-loadlog) and named now and then
{
  let shownT = -1e9;
  window.addEventListener('error', e => {
    const m = String(e.message || (e.error && e.error.message) || '');
    if (!window.PAV_LOADED || /ResizeObserver|^Script error/i.test(m)) return;
    const now = performance.now();
    if (now - shownT < 30000) return;
    shownT = now;
    toast(
      'Kurzer Fehler im Modell (' +
        (m.replace(/^Uncaught\s*/, '').slice(0, 90) || 'unbekannt') +
        ') – es läuft weiter. Falls etwas hängt: Seite neu laden.',
      7000
    );
  });
}
const sayLoading = t => {
  if (OHNE3D.S.sturz) return;
  LOAD.alive = performance.now();
  LOADLOG.note(t);
  const ld = $('loading');
  if (ld && !ld.hidden && ld.textContent !== t) ld.textContent = t;
};
// V16b4: the seconds since the start, where the last attempt stopped if it did not finish (crash or hang), the steps of the load log.
// laden (Falko, 23.12.2026: lines of source code ran under the loading text): all of it only behind the button „Protokoll“, in plain words; with
// ?diag=1 it is open from the beginning
{
  const ld = $('loading');
  if (ld && !OFFLINE) {
    const el = document.createElement('div'),
      t0 = performance.now(),
      knopf = $('lb-prot');
    let auf = /[?&]diag=1/.test(location.search) || !knopf;
    el.id = 'loadinfo';
    el.classList.toggle('zu', !auf);
    ld.parentNode.appendChild(el);
    const line = (txt, strong) => {
      const d = document.createElement('div');
      d.textContent = txt;
      if (strong) d.className = 'stark';
      el.appendChild(d);
    };
    const P0 = LOADLOG.prev,
      prev =
        P0 && P0.steps && P0.steps.length
          ? 'Der letzte Ladeversuch' +
            (P0.at ? ' (vor ' + Math.max(1, Math.round((Date.now() - P0.at) / 60000)) + ' min)' : '') +
            ' brach ab bei „' +
            P0.steps[P0.steps.length - 1][1] +
            '“ nach ' +
            Math.round(P0.t / 1000) +
            ' s.'
          : '';
    if (P0) LOADLOG.note('vorheriger Versuch offen: ' + (prev || '?'), true);
    const knoepfe = () => {
      const a = document.createElement('div');
      a.className = 'acts';
      const b = (txt, f) => {
        const x = document.createElement('button');
        x.type = 'button';
        x.textContent = txt;
        x.onclick = f;
        a.appendChild(x);
      };
      b('Bericht', () => REPORT.show()); // the whole report to copy or to report on GitHub (boot/report.js)
      if (knopf) b('Schließen', () => zeige(false));
      el.appendChild(a);
    };
    const draw = () => {
      const s = Math.round((performance.now() - t0) / 1000),
        oben = el.scrollTop,
        unten = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
      el.textContent = '';
      line(s + ' s');
      if (prev) line(prev, true);
      if (!LOAD.allIn && s > 20 && LOAD.pending && LOAD.pending.size) {
        const now = performance.now(),
          slow = [...LOAD.pending]
            .filter(([u, t]) => now - t > 15000)
            .map(([u]) => String(u).split('?')[0].split('/').slice(-2).join('/'));
        if (slow.length) {
          line(
            'Noch nicht da: ' + slow.slice(0, 3).join(', ') + (slow.length > 3 ? ' (+' + (slow.length - 3) + ')' : ''),
            true
          );
          if (!el.dataset.slow) {
            el.dataset.slow = '1';
            LOADLOG.note('wartet auf: ' + slow.slice(0, 4).join(', '), true);
          }
        }
      }
      if (!auf) return;
      for (const e of LOADLOG.errs.slice(-3)) line('Fehler: ' + e.slice(0, 160), true);
      for (const x of LOADLOG.steps) {
        const d = document.createElement('div'),
          b = document.createElement('b');
        d.className = 'z';
        b.textContent = (x[0] / 1000).toFixed(1).replace('.', ',') + ' s';
        d.append(b, x[1]);
        el.appendChild(d);
      }
      for (const z of LADEZEIT.zeilen()) line(z);
      line(String(window.GLINFO ? GLINFO.renderer : '') + ' · ' + navigator.userAgent.slice(0, 110));
      knoepfe();
      el.scrollTop = unten ? el.scrollHeight : oben;
    };
    const zeige = an => {
      auf = an;
      el.classList.toggle('zu', !an);
      if (knopf) knopf.setAttribute('aria-expanded', an ? 'true' : 'false');
      draw();
      if (an) el.scrollTop = el.scrollHeight;
    };
    if (knopf) {
      knopf.hidden = false;
      knopf.onclick = () => zeige(!auf);
    }
    const iv = setInterval(() => {
      if (LOAD.ready || ld.hidden) {
        clearInterval(iv);
        el.remove();
        if (knopf) knopf.hidden = true;
        return;
      }
      draw();
    }, 1000);
    draw();
  }
}
// show the model only when every shader is compiled and every texture is on the GPU – otherwise the first minute stutters
// V16b2: without a graphics card (software rendering) say once per visit why it is slow and what helps
// altlasten (23.12.2026): … where it can be read. It came 2.5 s after the load and was gone 15 s later – on the website behind the start screen, which lies over
// the page until a mode is chosen (modus/modus.js), or behind „Was ist neu?“ (gg/gg_neu.js). Now it comes when neither has been there for 2.5 s
const softHint = () => {
  if (!window.GLINFO || !GLINFO.soft || OFFLINE) return;
  try {
    if (sessionStorage.getItem(SAVE.name('pav-soft')) === '1') return;
  } catch (e) {}
  let frei = 0;
  const iv = setInterval(() => {
    frei = document.body.dataset.modwahl === '1' || document.querySelector('#ggneu:not([hidden])') ? 0 : frei + 1;
    if (frei < 5) return;
    clearInterval(iv);
    try {
      sessionStorage.setItem(SAVE.name('pav-soft'), '1');
    } catch (e) {}
    toast(
      'Dieser Browser zeichnet ohne Grafikkarte (Software-Grafik' +
        (/basic render/i.test(GLINFO.renderer) ? ': „Microsoft Basic Render Driver“' : '') +
        '), deshalb läuft das Modell auf „schnell“ und eher ruckelig. Abhilfe: in Chrome unter Einstellungen → System „Grafikbeschleunigung verwenden, wenn verfügbar“ einschalten und den Browser neu starten – oder den Grafiktreiber aktualisieren.',
      15000
    );
  }, 500);
};
// laden: the world's first steps behind the loading screen. What is worked out in small steps beside the game – the map of the lawn, of the blades,
// the houses' plans, the streets' things – waited while the page loaded (game/game.js); it is done now, at most two and a half seconds, until a step
// costs next to nothing: the page opens calm, and nothing on the lawn changes under one's eyes
async function vorlauf() {
  if (OFFLINE || window.FREEZE) return;
  LADEZEIT.beginne('Vorlauf');
  const offen = () =>
    (window.BODENECHT && BODENECHT.jetzt().offen) ||
    (window.BWKARTE && ((BWKARTE.site && BWKARTE.site.job) || (BWKARTE.offen && BWKARTE.offen())));
  const t0 = performance.now(),
    grenze = GLINFO.soft ? 6000 : 2500;
  // (natur-start: at rest is also a world whose step costs no more than the cheapest so far. On a slow machine that is more than seven milliseconds, and the page waited the full
  // two and a half seconds for nothing)
  let ruhig = 0,
    luft = t0,
    tief = Infinity;
  while (ruhig < (tief < 7 ? 8 : 20) && performance.now() - t0 < grenze) {
    const a = performance.now();
    if (window.BWKARTE && BWKARTE.site) for (let k = 0; k < 8 && BWKARTE.site.job; k++) BWKARTE.tick();
    KERN.update(0.033);
    for (const fn of window.TICKS || [])
      try {
        fn(0.033);
      } catch (e) {}
    const d = performance.now() - a;
    tief = Math.min(tief, d);
    ruhig = d < Math.max(7, tief * 1.4) && !offen() ? ruhig + 1 : 0;
    if (performance.now() - luft > 60) {
      LOAD.alive = performance.now();
      await LADETAKT.warte(0); // v25-fluss
      luft = performance.now();
    }
  }
  LOADLOG.note('Vorlauf ' + Math.round(performance.now() - t0) + ' ms' + (offen() ? ', noch nicht fertig' : ''), true);
}
whenLoaded(() => {
  LOAD.prepStart = performance.now();
  FARBBUENDEL.start(); // farb-buendel: the many small things drawn together, before the shaders are made
  // laden: the garden of today is set up before the first picture is prepared, not after it: what is prepared is what is shown (before, the
  // finished pavilion's pictures and shadow went up first, and the garden's own followed when the loading screen was gone)
  // (natur-start: … and the view and the light of the planner, when it is what opens: modus/modus.js)
  const vorBild = () => {
    startPhase();
    if (window.MODUS && MODUS.vorher) MODUS.vorher();
  };
  prepareGPU(sayLoading, vorBild)
    .catch(e => console.warn('prepare', e))
    .then(vorlauf) // laden
    .then(() => {
      hideLoading();
      if (window.MODUS && MODUS.los) MODUS.los(); // natur-start
      softHint();
    });
});
// the browser may drop the GPU context (driver reset, too little memory): say so instead of a frozen picture; three.js rebuilds it
// V16b4: lost while loading – logged (the next visit then loads the light way); restored while loading – open at once, the frames upload what
// is missing; not restored after 15 s – say what happened and what helps
let glLost = 0;
R.domElement.addEventListener(
  'webglcontextlost',
  () => {
    if (OHNE3D.S.sturz) return; // (lost while loading: the page comes back as the simple view)
    glLost = performance.now();
    LOADLOG.err('WebGL-Kontext verloren' + (LOAD.ready ? '' : ' beim Laden'));
    const ld = $('loading');
    if (ld) {
      ld.hidden = false;
      ld.textContent = 'Die Grafik wurde vom Browser zurückgesetzt – sie wird neu aufgebaut …';
    }
    setTimeout(() => {
      const l2 = $('loading');
      if (glLost && !OHNE3D.S.sturz && R.getContext().isContextLost() && l2 && !l2.hidden) OHNE3D.zeige(); // V55
    }, 15000);
  },
  false
);
R.domElement.addEventListener(
  'webglcontextrestored',
  () => {
    if (OHNE3D.S.sturz) return;
    glLost = 0;
    // (the light of the sky and whatever else was drawn once lay on the card alone: without it the lawn stays black)
    if (LOAD.ready && OHNE3D.neu()) return;
    OHNE3D.weg(); // V55
    LOADLOG.note('Grafik wiederhergestellt', true);
    const ld = $('loading');
    if (ld && LOAD.ready) ld.hidden = true;
    else if (LOAD.finished) hideLoading();
    markDirty(true);
  },
  false
);
// V16b3: the page opens by itself only when nothing has moved for two minutes (a stuck driver) – never in the middle of a running step
// (the old fixed 90 s opened it while shaders were still compiling: every frame then waited for them and the page froze)
LOAD.alive = performance.now();
{
  const iv = setInterval(() => {
    if (LOAD.ready) {
      clearInterval(iv);
      return;
    }
    if (performance.now() - LOAD.alive > (OFFLINE ? 900000 : 120000)) {
      clearInterval(iv);
      console.warn('loading: no progress for 2 min, opening');
      hideLoading();
    }
  }, 5000);
}
window.GAME = {
  R,
  scene,
  cam,
  MAT,
  MODES,
  PHASES,
  setPhase,
  phase: () => PHASE,
  P,
  go,
  DOOR,
  toggleDoor,
  floorAt,
  setCollide,
  nearDoor,
  setMode,
  setQuality,
  audio,
  setSound,
  COL,
  WALK,
  RENDER,
  SV,
  MERGED: window.MERGED,
  setVariant,
  variant: () => VARIANT,
  perfTest,
  GEO,
  render: () => markDirty(),
  loaded: () => !!LOAD.ready,
  assetsLoaded: () => LOAD.finished,
  perf: () => ({
    tier: RENDER.tier,
    bench: RENDER.bench,
    prepMs: RENDER.prepMs,
    pr: R.getPixelRatio(),
    programs: R.info.programs.length,
  }),
  doorsAll: v => {
    for (const k of DKEYS()) setDoorNow(k, v);
  },
  setDoorNow,
  sim(f, turn, side, secs, run = 1) {
    for (let t = 0; t < secs - 1e-9; t += 0.025) physics(0.025, f, turn, side, run);
    return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), feet: +P.feet.toFixed(2), where: placeName() };
  },
  shot() {
    applyCam();
    if (window.VEG) VEG.update(cam.position); // V17g: levels of detail and view distances for this camera, as in the frame loop
    adaptExposure(0, true);
    if (DIRTY.shadow) {
      R.shadowMap.needsUpdate = true;
      DIRTY.shadow = false;
    }
    renderFrame();
  },
  film(dt, snap) {
    applyCam();
    if (window.VEG) VEG.update(cam.position);
    adaptExposure(dt, !!snap);
    if (DIRTY.shadow) {
      R.shadowMap.needsUpdate = true;
      DIRTY.shadow = false;
    }
    renderFrame();
  }, // one frame of a recorded film (test/tour.py)
  view(x, y, z, yaw, pitch, fov) {
    P.mode = 'walk';
    P.x = x;
    P.y = y;
    P.feet = z - EYE;
    sunFollow(x, y);
    P.yaw = yaw;
    P.pitch = pitch;
    document.body.dataset.mode = 'walk';
    applyCam();
    if (fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  },
  gangart, // v25-erleben: the pace the loop would take (tests)
  step(secs, f = 0, turn = 0, side = 0, run = 1) {
    for (let t = 0; t < secs - 1e-9; t += 0.025) {
      physics(0.025, f, turn, side, run);
      if (P.mode === 'walk' && !(window.VEH && VEH.cur)) cam3Update(0.025);
      adaptExposure(0.025);
      KERN.update(0.025); // zones, borrowed lights, waits – as in the frame loop (game/game.js)
      for (const fn of window.TICKS || []) fn(0.025);
    }
    return {
      x: +P.x.toFixed(2),
      y: +P.y.toFixed(2),
      feet: +P.feet.toFixed(2),
      best: window.PLAY && PLAY.best ? PLAY.best.label() : null,
    };
  },
  CAM3,
  setView3,
  MOVE: window.MOVE,
  look,
  orbit(az, el, r, tgt) {
    P.mode = 'orbit';
    P.az = az;
    P.el = el;
    P.r = r;
    if (tgt) P.tgt = tgt;
    applyCam();
  },
};
// natur-start: the last module has run, from here on the browser fetches the pictures itself
LADEBILDER.vorausEnde();
