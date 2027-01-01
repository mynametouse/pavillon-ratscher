// ===================== PROGRAMME: a shader program that is still being made holds up nobody (natur-fluss, 23.12.2026) =====================
// Falko, 23.12.2026: „Natürlich muss es immer noch flüssig laufen.“ On his laptop (Windows, Direct3D) the page's 202 shader programs took 22 to 26 of the 49
// seconds until the garden was there, on the second visit as well; and whatever brought a new one later – the planner two, a finished garden eight –
// stopped the page for as long as it was made. Where the browser makes programs beside the page (KHR_parallel_shader_compile):
//   start      the loading screen waits for the programs of what the first pictures show (boot/laden_shader.js sicht), of the shadows and of the
//              passes; the others are made afterwards, a few at a time, behind the start screen and while one looks around (rest);
//   later      a thing whose program is not ready is left out of the picture instead of holding it up; when the program is there the picture is
//              drawn anew. A thing that only changed its material is drawn with the one before until then (a wall that is being painted does not vanish).
//              Its shadow as well (1.1.2027, docs/planer/tempo.md): it throws none until that program is there, and then the shadows are drawn anew. Up to
//              then a garden that was laid with a click stood still for two of them, those of the painted plants: half a second each on Windows.
// Only the pictures of the page's own loop leave anything out (render/render.js renderFrame with a kind). GAME.shot(), the first pictures, every scene
// but the garden's and all passes are complete, as before.
// Off without that extension, on software graphics (their tests count programs right after the load), on phones, offline. ?noprogramme: off.
import * as THREE from 'three';
import { cam, COARSE, OFFLINE, QS, R, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { LOAD, LOADLOG, markDirty } from '../core/assets.js';
import { LADESHADER } from '../boot/laden_shader.js';

export const PROGRAMME = (() => {
  const gl = R.getContext(),
    ext = gl.getExtension('KHR_parallel_shader_compile'),
    // prueft: a picture of the loop is being drawn; aus: the draw in hand was left out; rest: things still to be asked for behind the start screen;
    // offen: programs a picture went without; ausgelassen, alt: draws left out, drawn with the material before; langsam: the longest anyone waited (ms)
    S = {
      an: !!ext && !OFFLINE && !COARSE && !QS.has('noprogramme'),
      offen0: false, // the first view's large things are there: pictures may be drawn before the page opens
      prueft: false,
      aus: false,
      rest: 0,
      offen: 0,
      ausgelassen: 0,
      alt: 0,
      langsam: 0,
      gefragt: 0,
      fehler: '',
    };
  // the page opens when nothing is missing that fills more than this share of the first picture – a patch of 35 × 35 points of 1280 × 631. Measured: 58 of
  // the 106 programs the first view shows, of some 200 in all.
  const GROSS = 0.0015,
    GRENZE = 12000, // ms: a driver that never says „done“ is asked the old way after that
    OFFEN = new Map(); // program → when a picture first went without it
  let REST = [],
    unterwegs = [],
    buehne = null,
    ziel = null,
    ruht = () => true;
  function bereit(p) {
    if (p._pavReady === true) return true;
    if (!gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) return false;
    p._pavReady = true;
    return true;
  }
  // three asks this between making a program and looking into it (viz3/build.py, the hook in WebGLRenderer setProgram): false → not in this picture
  function warte(p, m, o, sc) {
    // (the shadow pass draws without a scene, with the depth material of each thing)
    const schatten = sc !== scene && m.isMeshDepthMaterial === true;
    if (p._pavReady === true || !S.prueft || (sc !== scene && !schatten) || bereit(p)) return true;
    if (schatten) p._pavSchatten = true;
    if (!OFFEN.has(p)) {
      OFFEN.set(p, performance.now());
      p._pavOffen = true;
      S.offen = OFFEN.size;
    }
    S.ausgelassen++;
    S.aus = true;
    return false;
  }
  function nachsehen() {
    let da = false,
      schatten = false;
    const jetzt = performance.now();
    for (const [p, t] of OFFEN) {
      if (!p.program) {
        OFFEN.delete(p); // (the thing has gone again meanwhile: kept, whoever waits for „nothing is open“ – a garden that dissolves in, render/blende.js – waited in vain from then on)
        continue;
      }
      if (!bereit(p) && jetzt - t < GRENZE) continue;
      p._pavReady = true;
      p._pavOffen = false;
      OFFEN.delete(p);
      S.langsam = Math.max(S.langsam, Math.round(jetzt - t));
      da = true;
      schatten ||= p._pavSchatten === true;
    }
    S.offen = OFFEN.size;
    if (da) markDirty(schatten);
  }
  // the programs nobody waits for: L = [object, material, geometry] each, or a function that makes its own; at most ZUGLEICH under way, asked for in small bites, hardly any while one moves
  const ZUGLEICH = Math.max(2, Math.min(4, Math.round((navigator.hardwareConcurrency || 4) / 3)));
  function rest(L, darf) {
    REST = L;
    S.rest = L.length;
    if (darf) ruht = darf;
  }
  let zuletzt = 0;
  function hinterher() {
    if (unterwegs.length) unterwegs = unterwegs.filter(p => p.program && !bereit(p));
    // (a twentieth of the time a picture takes, at least 6 ms: with one picture a second the rest would take minutes)
    const t0 = performance.now(),
      bis = ruht() ? Math.max(6, Math.min(30, 0.05 * (t0 - zuletzt))) : 1.5;
    zuletzt = t0;
    if (unterwegs.length >= (ruht() ? ZUGLEICH : 1)) return;
    if (!buehne) {
      const lampen = [];
      scene.traverseVisible(o => o.isLight && lampen.push(o));
      buehne = Object.create(scene, { traverseVisible: { value: f => lampen.forEach(f) } });
      ziel = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    }
    const alt = R.getRenderTarget();
    R.setRenderTarget(ziel);
    try {
      while (REST.length && unterwegs.length < ZUGLEICH && performance.now() - t0 < bis) {
        const x = REST.shift(),
          n0 = R.info.programs.length;
        if (typeof x === 'function')
          x(); // (altlasten: LADESHADER.dazu)
        else {
          const [o, m, g] = x;
          if (!g || !g.attributes || !g.attributes.position) continue;
          LADESHADER.uebersetze(o, m, g, buehne);
        }
        for (const p of R.info.programs.slice(n0)) {
          p.pavAnkunft = true; // (made later on purpose: a test that counts the programs of its own topic leaves it out)
          unterwegs.push(p);
          S.gefragt++;
        }
      }
    } catch (e) {
      S.fehler = String((e && e.message) || e);
      console.warn('PROGRAMME', e);
    }
    R.setRenderTarget(alt);
    S.rest = REST.length;
    if (!REST.length) {
      ziel.dispose();
      buehne = ziel = null;
      LOADLOG.note('Shader im Hintergrund fertig angefragt: ' + S.gefragt, true);
    }
  }
  if (S.an) {
    R.pavWarte = warte;
    KERN.tick(() => {
      if (OFFEN.size) nachsehen();
      if (REST.length && LOAD.ready) hinterher();
    }, 'render/programme');
  }
  function aus() {
    S.an = false;
    delete R.pavWarte;
  }
  return { S, GROSS, bereit, rest, aus };
})();
window.PROGRAMME = PROGRAMME;
