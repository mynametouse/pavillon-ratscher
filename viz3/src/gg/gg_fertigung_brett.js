// ===================== natur-fertigung 17: the board designed – size, wood, pattern, groove, edges (GGFBRETT) =====================
// Falko: „die Saftrille, die Schweizer Kante und auch das Planfräsen“. The fold „Das Brett“ of the sheet: while a slider moves, the board itself hangs in the
// picture beside the sheet, turned so that one sees what is being changed – the face for the wood and the groove, the lower edge for the bevel –, and below
// the section with its measures, the minutes at the router, the tools. What is chosen here is what the router mills. „Rüstblatt“ is one page to print.
// V27c: the router takes boards up to 600 × 400 mm (FMASS.BRETT). What is larger is never cut down in silence: a sentence says so and what helps, the board
// stays as it was until one chooses. „Einlegen“: typed measures at the fixed stop, or the radio probe – which would need a program of its own, and that is said.
//   GGFBRETT.html()          the fold's page        .klick(e) .eingabe(e)  → 'neu' (draw the page anew) | 'live' | false        .an(bool)  the board in the picture
//   GGFBRETT.ruestblatt()    the page for the printer, in a window of its own        .blatt(B, { mass })  its HTML (tests)        .S  { an, mesh … }
//   GGFBRETT.grenze({ l, b, h })   null, or why the router cannot take it and what it could: { satz, nimm: [l, b, h] } (mm)
import * as THREE from 'three';
import { cam, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { toast } from '../audio/audio.js';
import { P } from '../game/walkable.js';
import { warmUp } from '../render/render.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FBAHN } from '../fert/fert_bahn.js';
import { FFORM } from '../fert/fert_form.js';
import { FMASS } from '../fert/fert_mass.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
export const GGFBRETT = (() => {
  const { de, esc } = K,
    { round, sin, max, min, tan, PI } = Math;
  const S = {
    an: false,
    G: null,
    m: null,
    bild: null,
    key: '',
    holz: '',
    t: 0,
    blick: 'oben',
    dreh: 0,
    kipp: 0.9,
    malt: false,
    wunsch: null, // { l, b, h } that was asked for and does not go, until one chooses
  };
  const groesse = v => de(v / 10, 1),
    paar = (l, b) => `${groesse(l)} × ${groesse(b)}`;
  // ---------------------------------------------------------------- what the router can take ----------------------------------------------------------------
  const KLEIN = FBRETT.ok({ l: 1, b: 1, h: 1 }),
    GROSS = FBRETT.ok({ l: 1e4, b: 1e4, h: 1e4 });
  function grenze(W) {
    const zu = FMASS.passt(W.l, W.b),
      h = max(KLEIN.h, min(GROSS.h, W.h)),
      satz = (kurz, dann, l, b) => ({ kurz, dann, satz: `${kurz} ${dann}`, nimm: [l, b, h] });
    if (zu === 'drehen')
      return satz(
        `${paar(W.l, W.b)} cm passt nur gedreht.`,
        `Die lange Seite liegt nach hinten, dort ist Platz für ${groesse(FMASS.BRETT.l)} cm, quer für ${groesse(FMASS.BRETT.b)} cm.`,
        W.b,
        W.l
      );
    if (zu)
      return satz(
        `${paar(W.l, W.b)} cm ist zu groß für die Fräse.`,
        `Sie nimmt Bretter bis ${paar(FMASS.BRETT.l, FMASS.BRETT.b)} cm. Mehr ginge nur in zwei Lagen: eine Hälfte fräsen, verschieben, die andere fräsen. Dafür gibt es hier kein Programm.`,
        min(max(W.l, W.b), FMASS.BRETT.l),
        min(min(W.l, W.b), FMASS.BRETT.b)
      );
    if (W.l < KLEIN.l || W.b < KLEIN.b)
      return satz(
        `${paar(W.l, W.b)} cm ist zu klein.`,
        `Unter ${paar(KLEIN.l, KLEIN.b)} cm finden Anschlag und Spanner keinen Halt.`,
        max(W.l, KLEIN.l),
        max(W.b, KLEIN.b)
      );
    if (W.h !== h)
      return satz(
        `${groesse(W.h)} cm Dicke geht nicht.`,
        W.h > h
          ? `Bis ${groesse(GROSS.h)} cm fährt der Fräser sicher darüber.`
          : `Unter ${groesse(KLEIN.h)} cm stößt der Fräser für die untere Kante an die Spanner.`,
        W.l,
        W.b
      );
    return null;
  }
  // ---------------------------------------------------------------- the page ----------------------------------------------------------------
  const knopf = (k, v, t, an, extra = '') =>
    `<button type="button" class="gg-chip sm${an ? ' on' : ''}" data-br="${k}:${v}" aria-pressed="${an}">${extra}${t}</button>`;
  const regler = (k, name, v, a, b, st, wort) =>
    `<label for="ffb-${k}">${name}</label><input id="ffb-${k}" type="range" min="${a}" max="${b}" step="${st}" value="${v}" data-bs="${k}"><output data-bo="${k}">${wort}</output>`;
  // a measure one drags or types, in centimetres; the slider goes further than the machine, so that one meets the limit and reads why
  const mass = (k, name, v, a, b, st) =>
    `<label for="ffb-${k}">${name}</label><input id="ffb-${k}" type="range" min="${a}" max="${b}" step="${st}" value="${v}" data-bs="${k}"><span class="ffb-cm"><input type="number" min="1" max="300" step="0.1" inputmode="decimal" value="${v / 10}" data-bs="${k}" data-cm="1" aria-label="${name} in Zentimetern">cm</span>`;
  const WORT = {
    ra: v => v + ' mm',
    tief: v => v + ' mm',
    ecke: v => v + ' mm',
  };
  // how a cutter is called for this board: the round-nose one by its radius, the bevelling one by its angle
  const wzMass = (k, B) => (k === 'kehl' ? 'R ' + B.rr : k === 'fase' ? FBRETT.schraeg(B) + '°' : FBAHN.WZ[k].mass);
  const cutter = Q => FBAHN.werkzeuge(Q).filter(k => k !== 'taster');
  function kurz(B = K.Z.B) {
    const Q = FBAHN.programm(B, { mass: K.Z.messen }),
      W = cutter(Q).map(k => `${FBAHN.WZ[k].name} ${wzMass(k, B)}`);
    return `<b>${de(Q.maschine / 60, 0)} Minuten</b> auf der Fräse, ${de(FBAHN.meter(Q), 0)} Meter Fräsweg. Das Brett wiegt ${de(FBRETT.kilo(B), 1)} kg.<small>${W.length} Werkzeuge, sie wechselt selbst: ${W.join(', ')}.</small>`;
  }
  // too large, too small: the sentence, and what one can take instead
  function warnung() {
    const g = S.wunsch && grenze(S.wunsch);
    if (!g) return '';
    const [l, b, h] = g.nimm,
      B = K.Z.B;
    return `<div class="ff-klemmt" role="status">${K.ZEI.warn}<span><b>${g.kurz}</b> ${g.dann} Bis du wählst, bleibt es bei ${paar(B.l, B.b)} × ${groesse(B.h)} cm. <button type="button" class="ff-link" data-br="nimm:${l}x${b}x${h}">${paar(l, b)}${h === B.h ? '' : ' × ' + groesse(h)} cm nehmen</button></span></div>`;
  }
  function html() {
    const B = K.Z.B,
      V = Object.assign({}, B, S.wunsch),
      zu = !!S.wunsch,
      punkt = h => {
        const c = FBRETT.HOLZ[h].a;
        return `<i class="ffb-p" style="background:rgb(${c})"></i>`;
      };
    return `<div class="ffb"><div class="ffb-schnitt" data-bz="schnitt">${FFORM.querschnitt(B, { w: 344, h: 70 })}</div>
<p class="ffb-kurz" data-bz="kurz">${kurz(B)}</p>
<div class="gg-row">${[
      [600, 400],
      [500, 300],
      [400, 250],
      [300, 200],
    ]
      .map(([l, b]) => knopf('mass', l + 'x' + b, `${l / 10} × ${b / 10}`, !zu && B.l === l && B.b === b))
      .join('')}</div>
<div class="ff-regler">${mass('l', 'Länge', V.l, KLEIN.l, 700, 10)}${mass('b', 'Breite', V.b, KLEIN.b, 500, 10)}${mass('h', 'Dicke', V.h, KLEIN.h, GROSS.h, 1)}</div>
<div data-bz="zu">${warnung()}</div>
<h5>Holz und Muster</h5>
<div class="gg-row">${Object.entries(FBRETT.HOLZ)
      .map(([k, q]) => knopf('holz', k, q.name, B.holz === k, punkt(k)))
      .join('')}</div>
<div class="gg-row">${Object.entries(FBRETT.MUSTER)
      .map(([k, n]) => knopf('muster', k, n, B.muster === k))
      .join('')}</div>
<h5>Saftrille</h5>
<div class="gg-row">${knopf('rille', '0', 'keine', !B.rille)}${knopf('rr', '6', 'R 6', B.rille && B.rr === 6)}${knopf('rr', '8', 'R 8', B.rille && B.rr === 8)}</div>
${B.rille ? `<div class="ff-regler">${regler('ra', 'Abstand', B.ra, B.rr + 8, 45, 1, WORT.ra(B.ra))}</div>` : ''}
<h5>Kanten und Ecken</h5>
<div class="gg-row"><span class="ffb-w">oben</span>${knopf('kante', 'rund', 'rund', B.kante === 'rund')}${knopf('kante', 'fase', 'gefast', B.kante === 'fase')}${knopf('kante', 'scharf', 'gebrochen', B.kante === 'scharf')}</div>
<div class="gg-row"><span class="ffb-w">unten</span>${knopf('unten', 'schweizer', 'Schweizer Kante', B.unten === 'schweizer')}${knopf('unten', 'rund', 'rund', B.unten === 'rund')}${knopf('unten', 'fase', 'gefast', B.unten === 'fase')}</div>
${B.unten === 'schweizer' ? `<div class="gg-row"><span class="ffb-w">Winkel</span>${knopf('winkel', '45', '45°', B.winkel === 45)}${knopf('winkel', '30', '30°, flacher', B.winkel === 30)}</div>` : ''}
<div class="ff-regler">${B.unten === 'schweizer' ? regler('tief', 'Höhe der Fase', B.tief, 6, 18, 1, WORT.tief(B.tief)) : ''}${regler('ecke', 'Ecken', B.ecke, 2, 30, 1, 'R ' + B.ecke)}</div>
${B.ecke > 3 ? '<p class="gg-leise">Runde Ecken schleifst du vor dem Fräsen am Tellerschleifer. Die Fräse fährt ihnen nach, sie schneidet sie nicht.</p>' : ''}
<h5>Einlegen</h5>
<div class="gg-row">${knopf('messen', 'tippen', 'Anschlag, Maße eintippen', K.Z.messen !== 'taster')}${knopf('messen', 'taster', 'Funk-Taster misst', K.Z.messen === 'taster')}</div>
<p class="gg-leise">${EINLEGEN[K.Z.messen === 'taster' ? 'taster' : 'tippen']}</p>
<div class="gg-row"><button type="button" class="gg-btn sm" data-br="blatt:1"${zu ? ' disabled' : ''}>Rüstblatt drucken</button><button type="button" class="gg-btn sm" data-akt="fraese"${zu ? ' disabled' : ''}>So fräsen</button></div></div>`;
  }
  const EINLEGEN = {
    tippen:
      'Der Rohling liegt in der Ecke am festen Anschlag, vorn links. Du spannst ihn und tippst Länge, Breite und Dicke ein.',
    taster:
      'Die Fräse holt den Funk-Taster aus dem Magazin und tastet das Brett ringsum und oben an. Von Haus aus kann sie das nicht: Dafür braucht es ein eigenes Messprogramm, das erst noch jemand schreiben muss.',
  };
  // ---------------------------------------------------------------- what is chosen ----------------------------------------------------------------
  const BLICK = {
    rille: 'oben',
    rr: 'oben',
    ra: 'oben',
    holz: 'oben',
    muster: 'oben',
    mass: 'oben',
    l: 'oben',
    b: 'oben',
    ecke: 'oben',
    h: 'kante',
    kante: 'kante',
    unten: 'unten',
    winkel: 'unten',
    tief: 'unten',
  };
  function setze(x, k) {
    if (['l', 'b', 'h'].some(q => q in x) || S.wunsch) {
      const { l, b, h } = Object.assign({}, K.Z.B, S.wunsch, x);
      S.wunsch = grenze({ l, b, h }) ? { l, b, h } : null;
      // what does not go is not taken over, not even a little of it
      x = Object.assign({}, x, S.wunsch ? { l: K.Z.B.l, b: K.Z.B.b, h: K.Z.B.h } : { l, b, h });
    }
    K.Z.B = FBRETT.ok(Object.assign({}, K.Z.B, x));
    K.merke();
    S.blick = BLICK[k] || 'oben';
    S.ruht = 0;
    baue();
  }
  function klick(e) {
    const b = e.target.closest('[data-br]');
    if (!b) return false;
    const [k, v] = b.dataset.br.split(':');
    if (k === 'blatt') {
      ruestblatt();
      return false;
    }
    if (k === 'mass' || k === 'nimm') {
      const [l, w, h] = v.split('x').map(Number);
      S.wunsch = null;
      setze(h ? { l, b: w, h } : { l, b: w }, 'mass');
    } else if (k === 'messen') {
      K.Z.messen = v === 'taster' ? 'taster' : 'tippen';
      K.merke();
    } else if (k === 'rille') setze({ rille: false }, k);
    else if (k === 'rr') setze({ rille: true, rr: +v, rt: +v === 8 ? 6 : 5 }, k);
    else setze({ [k]: /^\d+$/.test(v) ? +v : v }, k);
    return 'neu';
  }
  function eingabe(e, wurzel) {
    const t = e.target,
      k = t.dataset && t.dataset.bs;
    if (!k) return false;
    if (t.dataset.cm) {
      // (typed: only when it is finished, or „5“ of „50“ would be five centimetres)
      if (e.type !== 'change') return 'live';
      const v = parseFloat(String(t.value).replace(',', '.'));
      if (Number.isFinite(v)) setze({ [k]: round(v * 10) }, k);
      return 'neu';
    }
    setze({ [k]: +t.value }, k);
    if (e.type === 'change') return 'neu';
    const B = K.Z.B,
      q = s => wurzel.querySelector(`[data-bz="${s}"]`),
      o = wurzel.querySelector(`[data-bo="${k}"]`);
    if (o) o.textContent = k === 'ecke' ? 'R ' + B.ecke : WORT[k](B[k]);
    const cm = wurzel.querySelector(`[data-bs="${k}"][data-cm]`);
    if (cm) cm.value = (S.wunsch || B)[k] / 10;
    if (q('zu')) q('zu').innerHTML = warnung();
    if (q('schnitt')) q('schnitt').innerHTML = FFORM.querschnitt(B, { w: 344, h: 70 });
    if (q('kurz')) q('kurz').innerHTML = kurz(B);
    return 'live';
  }
  // ---------------------------------------------------------------- the board in the picture ----------------------------------------------------------------
  function baue() {
    if (!S.an) return;
    const B = K.Z.B,
      key = JSON.stringify(B),
      holz = [B.l, B.b, B.holz, B.muster, B.leiste, B.saat].join();
    if (key === S.key) return;
    S.key = key;
    if (holz !== S.holz) {
      S.holz = holz;
      if (S.bild) S.bild.tex.dispose();
      S.bild = FSTOFF.maserung(B);
      S.malt = true;
      if (S.m) S.m.material.map = S.bild.tex;
    }
    const g = FSTOFF.geo(FFORM.netz(B));
    if (!S.m) {
      S.m = new THREE.Mesh(g, FSTOFF.holz(S.bild.tex));
      S.m.name = 'fert:entwurf';
      S.m.userData.noMerge = true;
      S.m.castShadow = S.m.receiveShadow = false;
      S.m.frustumCulled = false;
      S.G = new THREE.Group();
      S.G.name = 'fert:entwurf-halter';
      S.G.userData.noMerge = true;
      S.G.add(S.m);
      scene.add(S.G);
      warmUp(S.G);
    } else {
      S.m.geometry.dispose();
      S.m.geometry = g;
    }
    S.m.position.y = -B.h / 2000;
    markDirty(true);
  }
  function an(v) {
    v = !!v;
    if (S.an === v) return;
    S.an = v;
    if (v) {
      S.t = 0;
      S.key = '';
      baue();
    }
    if (S.G) S.G.visible = v;
    markDirty(true);
  }
  const _e = new THREE.Euler(),
    _q = new THREE.Quaternion(),
    _v = new THREE.Vector3();
  const KIPP = { oben: 0.98, kante: 0.12, unten: -0.62 };
  function takt(dt) {
    if (!S.an || !S.m) return;
    const W = stage.clientWidth || 1,
      zu = document.body.dataset.ggfraese === '1' || P.mode === 'top';
    S.G.visible = !zu;
    if (zu) return;
    if (S.malt && !S.bild.tu(4)) markDirty();
    else S.malt = false;
    S.t += dt;
    S.ruht = (S.ruht || 0) + dt;
    // left alone for a while it shows its faces by turns
    const ziel = S.ruht > 7 ? [0.98, 0.98, -0.62, 0.12][Math.floor((S.ruht - 7) / 4.5) % 4] : KIPP[S.blick],
      k = 1 - Math.exp(-dt * 3);
    S.kipp += (ziel - S.kipp) * k;
    S.dreh = 0.34 * sin(S.t * 0.4);
    // in the middle of what the sheet leaves free, as large as fits there; nearer than anything else
    const blatt = document.getElementById('ggfertigung'),
      L = blatt && blatt.offsetWidth ? blatt.offsetLeft + blatt.offsetWidth : 0,
      frei = max(200, W - L),
      hoch = tan((cam.fov * PI) / 360),
      breit = hoch * cam.aspect,
      B = K.Z.B,
      d = max(0.45, cam.near * 2.4),
      // half of the free width, seen at this distance
      mass = min(
        (2 * d * breit * (frei / W) * 0.6) / (max(B.l, 380) / 1000),
        (2 * d * hoch * 0.62) / max(0.42, (B.b / 1000) * 1.3)
      );
    _v.set(((L + frei / 2) / W) * 2 - 1, 0.06, 0);
    S.G.position
      .set(_v.x * breit * d, _v.y * hoch * d, -d)
      .applyQuaternion(cam.quaternion)
      .add(cam.position);
    _q.setFromEuler(_e.set(S.kipp, S.dreh, 0, 'XYZ'));
    S.G.quaternion.copy(cam.quaternion).multiply(_q);
    S.G.scale.setScalar(mass);
    markDirty();
  }
  KERN.tick(takt, 'gg/gg_fertigung_brett');
  // one of the lamps the game has anyway stands before it, a little below: the sun never reaches the edge that is cut under the board
  KERN.lights.borrow({
    id: 'fert-entwurf',
    n: 1,
    prio: 5,
    want: () => S.an && !!S.G && S.G.visible,
    on: () => markDirty(),
    tick: ls => {
      const l = ls[0],
        k = S.G.scale.x;
      _v.set(-0.25 * k, -0.62 * k, 0.85 * k)
        .applyQuaternion(cam.quaternion)
        .add(S.G.position);
      l.position.copy(_v);
      l.distance = 5 * k;
      l.decay = 2;
      l.color.setHex(0xfff1dc);
      // as bright on the wood whatever its size is in the world (at 1 m distance 1)
      l.intensity = 2.6 * k * k;
    },
    off: () => markDirty(),
  });
  // ---------------------------------------------------------------- one page for the shop ----------------------------------------------------------------
  // the table from above as one sees it standing before it (its front below, the left at the left): stop, clamps, board, magazine
  function tischbild(B, taster) {
    const T = FMASS.TAFEL,
      k = 250 / T.b,
      X = x => ((T.b / 2 - x) * k + 1).toFixed(1),
      Y = y => ((y + T.t / 2) * k + 1).toFixed(1),
      kasten = (x0, x1, y0, y1, art) =>
        `<rect x="${X(x1)}" y="${Y(y0)}" width="${((x1 - x0) * k).toFixed(1)}" height="${((y1 - y0) * k).toFixed(1)}" class="${art}"/>`,
      [ex, ey] = FMASS.ECKE,
      l = B.l / 1000,
      b = B.b / 1000,
      M = FMASS.MAG;
    return `<svg viewBox="0 0 252 ${(T.t * k + 18).toFixed(0)}" width="186" role="img" aria-label="So liegt das Brett: vorn links in der Ecke am Anschlag">${kasten(-T.b / 2, T.b / 2, -T.t / 2, T.t / 2, 'tisch')}${T.nuten
      .map(y => `<path class="nut" d="M1 ${Y(y)}H251"/>`)
      .join('')}${kasten(-T.b / 2, T.b / 2, M.platte[0], M.platte[1], 'mag')}${M.x
      .map(
        (x, i) =>
          `<circle cx="${X(x)}" cy="${Y(M.y)}" r="6" class="halt${belegt(B, taster).includes(i + 1) ? ' an' : ''}"/>`
      )
      .join(
        ''
      )}${kasten(ex - b, ex, ey - l, ey, 'holz rand')}${kasten(ex, ex + 0.022, ey - l * 0.72, ey - l * 0.28, 'stopp')}${kasten(ex - b * 0.72, ex - b * 0.28, ey, ey + 0.022, 'stopp')}${kasten(ex - b - 0.03, ex - b, ey - l * 0.9, ey - l * 0.72, 'spann')}${kasten(ex - b * 0.66, ex - b * 0.4, ey - l - 0.03, ey - l, 'spann')}<text x="${X(ex - b / 2)}" y="${Y(ey - l / 2)}" text-anchor="middle">Länge ${groesse(B.l)} cm</text><text x="${X(ex - b / 2)}" y="${(+Y(ey - l / 2) + 15).toFixed(1)}" text-anchor="middle">Breite ${groesse(B.b)} cm</text><text x="126" y="${(T.t * k + 14).toFixed(0)}" text-anchor="middle">vorn, hier stehst du</text></svg>`;
  }
  const plan = (B, mass) => FBAHN.programm(B, { mass });
  // the places of the magazine this board needs
  const belegt = (B, taster) => FBAHN.werkzeuge(plan(B, taster ? 'taster' : 'tippen')).map(k => FBAHN.WZ[k].nr);
  function blatt(B, { mass = K.Z.messen } = {}) {
    const taster = mass === 'taster',
      Q = plan(B, taster ? 'taster' : 'tippen'),
      R = FBRETT.roh(B),
      mm = v => de(v, 1),
      zeit = s => (s >= 59.5 ? `${de(s / 60, 1)} min` : `${round(s)} s`),
      braucht = new Set(FBAHN.werkzeuge(Q)),
      W = Q.schritte.filter(s => s.art === 'wechsel');
    const wz = FBAHN.SLOT.filter(k => k !== 'taster' || taster)
      .map(k => {
        const w = FBAHN.WZ[k],
          an = braucht.has(k);
        return `<tr${an ? '' : ' class="aus"'}><td>${w.nr}</td><td>${esc(w.name)}</td><td>${esc(wzMass(k, B)).replace(' ', '&nbsp;')}</td><td>${w.schaft}&nbsp;mm</td><td>${w.schneiden || '–'}</td><td>${w.rpm ? de(w.rpm) : '–'}</td><td>${w.rpm ? de(w.vf / 1000, 1) : '–'}</td><td>${an ? esc(w.wofuer) : 'bleibt für dieses Brett im Magazin'}</td></tr>`;
      })
      .join('');
    let nr = 0;
    const lauf = Q.schritte
      .filter(s => s.hand || s.art === 'bahn')
      .map(
        s =>
          `<tr class="${s.hand ? 'mensch' : 'bahn'}"><td>${++nr}</td><td>${esc(s.text)}${s.hand && s.tun ? `<small>${esc(s.tun)}</small>` : ''}</td><td>${s.hand ? 'du' : esc(FBAHN.WZ[s.wz].name)}</td><td>${zeit(s.t)}</td></tr>`
      )
      .join('');
    const punkte = L => `<ul>${L.map(t => `<li>${t}</li>`).join('')}</ul>`;
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Rüstblatt Stirnholzbrett</title><style>
@page{size:A4;margin:12mm 14mm}*{box-sizing:border-box}body{margin:0 auto;max-width:182mm;padding:8mm 0;font:9.6pt/1.36 system-ui,sans-serif;color:#1c1d1a}
h1{font-size:16pt;margin:0 0 1mm}h2{font-size:11pt;margin:4.5mm 0 1.2mm;break-after:avoid}p{margin:0 0 1.2mm}.k{color:#5b5d55}
.o{display:grid;grid-template-columns:1fr 1fr;gap:6mm;align-items:start}.t{grid-template-columns:48mm 1fr}svg{max-width:100%;height:auto;font:11px system-ui,sans-serif}
svg .holz{fill:#f3e7d2}svg .rand,svg .holz.rand{stroke:#1c1d1a;stroke-width:1.2;fill-opacity:1}svg path.rand:not(.holz){fill:none}svg .fuge{stroke:#c9b48f;stroke-width:.7}svg .rille{fill:none;stroke:#8a6a3a;stroke-width:.9}svg .verdeckt{fill:none;stroke:#5b5d55;stroke-width:.8;stroke-dasharray:4 3}svg .mass{fill:none;stroke:#5b5d55;stroke-width:.8}
svg .tisch{fill:#fbfbf9;stroke:#5b5d55}svg .nut{stroke:#c4c6bd;stroke-width:1.4;fill:none}svg .mag{fill:#dfe1db;stroke:#5b5d55;stroke-width:.8}svg .halt{fill:#fff;stroke:#8d8f86}svg .halt.an{fill:#1c1d1a}svg .stopp{fill:#1c1d1a}svg .spann{fill:#9a9c92}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:.75mm 2mm .75mm 0;border-bottom:.3mm solid #d9dad2;vertical-align:top}th{font-weight:600;font-size:8.6pt;color:#5b5d55}td:first-child{width:7mm}tr{break-inside:avoid}tr.aus{color:#9a9c92}tr.mensch td{font-weight:600}td small{display:block;font-weight:400;font-size:8.8pt;color:#5b5d55}
.m th{width:22mm;color:#1c1d1a;font-size:9.6pt}.m td{font-size:14pt;font-weight:700;padding:.6mm 2mm .6mm 0}.m td+td{font-size:9.6pt;font-weight:400;color:#5b5d55;vertical-align:bottom;width:auto}
ul{margin:0;padding:0;list-style:none}li{padding:.5mm 0 .5mm 6mm;position:relative}li::before{content:"";position:absolute;left:0;top:1.2mm;width:3.2mm;height:3.2mm;border:.35mm solid #1c1d1a;border-radius:.6mm}
.w{border:.4mm solid #a8591b;border-radius:2mm;padding:2mm 3.5mm;margin-top:4mm;break-inside:avoid}button{font:600 10.5pt system-ui;padding:2.2mm 5mm;border:0;border-radius:2mm;background:#1c1d1a;color:#fff;cursor:pointer}@media print{.nd{display:none}body{padding:0}}
</style></head><body><p class="nd"><button type="button" data-druck>Drucken</button></p>
<h1>Rüstblatt: Stirnholzbrett ${paar(B.l, B.b)} × ${groesse(B.h)} cm</h1>
<p class="k">${esc(FBRETT.HOLZ[B.holz].name)}, ${esc(FBRETT.MUSTER[B.muster])} · ${de(FBRETT.kilo(B), 1)} kg · ${de(Q.maschine / 60, 0)} Minuten Maschine, ${de(Q.mensch / 60, 1)} Minuten Hand</p>
<div class="o"><div>${FFORM.draufsicht(B, { w: 330 })}</div><div>${FFORM.querschnitt(B, { w: 330, h: 104 })}<p class="k">${B.rille ? `Rille R ${B.rr}, ${B.rt} mm tief, Mitte ${B.ra} mm vom Rand. ` : 'Ohne Rille. '}Ecken R ${B.ecke}. ${B.unten === 'schweizer' ? `Schweizer Kante ${B.winkel}°, ${B.tief} mm hoch.` : ''}</p></div></div>
<h2>Rohling: vorher auf Maß gesägt</h2><p><b>${mm(R.l)} × ${mm(R.b)} × ${mm(R.h)} mm</b>, rundum rechtwinklig. Länge und Breite sind schon die des fertigen Bretts, die Fräse schneidet den Rand nicht. Oben nimmt sie ${mm(R.oben)} mm ab, unten ${mm(R.unter)} mm. Erst nach einem Tag Ruhe aus der Presse sägen.${B.ecke > 3 ? ` Die Ecken vorher am Tellerschleifer auf R ${B.ecke} runden.` : ''}</p>
<h2>Einlegen</h2><div class="o t"><div>${tischbild(B, taster)}</div><div><p>Vorn links in die Ecke am Anschlag, die lange Seite nach hinten. Die Spanner drücken nur von der Seite, oben bleibt alles frei.</p>
<table class="m"><tbody>${[
      ['Länge', R.l],
      ['Breite', R.b],
      ['Dicke', R.h],
    ]
      .map(
        ([n, v]) =>
          `<tr><th>${n}</th><td>${mm(v)}&nbsp;mm</td><td>${taster ? 'zum Vergleich' : 'eintippen'}, gemessen: ____________</td></tr>`
      )
      .join('')}</tbody></table>
<p>${taster ? 'Der Funk-Taster misst das Brett ringsum und oben. <b>Dafür braucht die Fräse ein eigenes Messprogramm, von Haus aus hat sie keins.</b> Solange es fehlt: diese Maße eintippen.' : 'Mit dem Messschieber nachmessen und eintippen, was wirklich da liegt. Ein Millimeter daneben macht die Fase an zwei Seiten breiter.'}</p></div></div>
<h2>Magazin</h2><table><thead><tr><th>Platz</th><th>Werkzeug</th><th>Maß</th><th>Schaft</th><th>Schneiden</th><th>Umdr./min</th><th>m/min</th><th>Wofür</th></tr></thead><tbody>${wz}</tbody></table>
<h2>Vor dem Start</h2>${punkte([
      'Druckluft: Kompressor 9 bis 10 bar, am Wechsler 8 bar.',
      'Referenzfahrt gemacht. Not-Halt einmal gedrückt: Es steht wirklich alles. Dann wieder gelöst.',
      'Jedes Werkzeug steckt auf seinem Platz, der Kegel ist sauber. Die Länge misst die Fräse nach jedem Wechsel selbst.',
      'Kein Span unter dem Brett und keiner in der Ecke. Beide Spanner fest.',
      'Absaugung an, die Bürste liegt rundum auf dem Holz.',
      'Brille und Gehörschutz auf, keine Handschuhe, keine losen Ärmel. Die Fräse ist offen: Hände weg, solange sie läuft.',
    ])}
<h2>Ablauf</h2><table><thead><tr><th></th><th>Schritt</th><th>Wer</th><th>Zeit</th></tr></thead><tbody>${lauf}</tbody></table>
<p class="k">Dazwischen wechselt die Fräse ${W.length} Mal das Werkzeug, zusammen ${zeit(W.reduce((n, s) => n + s.t, 0))}.</p>
<p class="w">Drehzahlen und Vorschübe sind angenommene Werte für Eiche. Beim ersten Mal mit halbem Vorschub an einem Reststück fahren, und jedes neue Programm zuerst ohne Holz in der Luft.</p>
</body></html>`;
  }
  function ruestblatt() {
    const w = window.open('', '_blank');
    if (!w) {
      toast('Der Browser hat das Fenster nicht geöffnet. Bitte Fenster für diese Seite erlauben.', 4200);
      return false;
    }
    w.document.open();
    w.document.write(blatt(K.Z.B));
    w.document.close();
    // the page itself carries no script: its button is answered from here
    w.document.addEventListener(
      'click',
      e => e.target && e.target.closest && e.target.closest('[data-druck]') && w.print()
    );
    return true;
  }
  return { S, html, klick, eingabe, an, ruestblatt, blatt, grenze, kurz, takt };
})();
window.GGFBRETT = GGFBRETT;
