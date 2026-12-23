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
      mass = min((2 * d * breit * (frei / W) * 0.6) / (max(B.l, 380) / 1000), (2 * d * hoch * 0.62) / max(0.42, (B.b / 1000) * 1.3));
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
  function blatt(B) {
    const Q = FBAHN.programm(B),
      R = FBRETT.roh(B),
      mm = v => de(v, 1),
      zeit = s => (s >= 60 ? `${de(s / 60, 1)} min` : `${round(s)} s`),
      SL = FBAHN.SLOT,
      braucht = new Set(Q.schritte.filter(s => s.art === 'bahn').map(s => s.wz));
    const wz = SL.map((k, i) => {
      const w = FBAHN.WZ[k];
      return `<tr${braucht.has(k) ? '' : ' class="aus"'}><td>${i + 1}</td><td>${esc(w.name)}</td><td>${(k === 'kehl' ? 'R ' + B.rr : esc(w.mass)).replace(' ', '&nbsp;')}</td><td>${w.schneiden}</td><td>${de(w.rpm)}</td><td>${de(w.vf / 1000, 1)}</td><td>${mm(w.ap)}</td><td>${braucht.has(k) ? esc(w.wofuer) : 'für dieses Brett nicht nötig'}</td></tr>`;
    }).join('');
    let nr = 0;
    const lauf = Q.schritte
      .filter(s => s.art === 'mensch' || s.art === 'bahn')
      .map(
        s =>
          `<tr class="${s.art}"><td>${++nr}</td><td>${esc(s.text)}</td><td>${s.art === 'mensch' ? 'von Hand' : esc(FBAHN.WZ[s.wz].name)}</td><td>${zeit(s.t)}</td></tr>`
      )
      .join('');
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Rüstblatt Stirnholzbrett</title><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0 auto;max-width:182mm;padding:8mm 0;font:10.5pt/1.4 system-ui,sans-serif;color:#1c1d1a}
h1{font-size:17pt;margin:0 0 1mm}h2{font-size:11.5pt;margin:6mm 0 1.5mm}p{margin:0 0 1.5mm}.k{color:#5b5d55}
.o{display:grid;grid-template-columns:1fr 1fr;gap:6mm;align-items:start}svg{max-width:100%;height:auto;font:11px system-ui,sans-serif}
svg .holz{fill:#f3e7d2}svg .rand,svg .holz.rand{stroke:#1c1d1a;stroke-width:1.2;fill-opacity:1}svg path.rand:not(.holz){fill:none}svg .fuge{stroke:#c9b48f;stroke-width:.7}svg .rille{fill:none;stroke:#8a6a3a;stroke-width:.9}svg .verdeckt{fill:none;stroke:#5b5d55;stroke-width:.8;stroke-dasharray:4 3}svg .mass{fill:none;stroke:#5b5d55;stroke-width:.8}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:1.1mm 2mm 1.1mm 0;border-bottom:.3mm solid #d9dad2;vertical-align:top}th{font-weight:600;font-size:9pt;color:#5b5d55}td:first-child{width:7mm}tr.aus{color:#9a9c92}tr.mensch td{font-weight:600}
ul{margin:0;padding:0;list-style:none}li{padding:.7mm 0 .7mm 7mm;position:relative}li::before{content:"";position:absolute;left:0;top:1.6mm;width:3.6mm;height:3.6mm;border:.35mm solid #1c1d1a;border-radius:.6mm}
.w{border:.4mm solid #a8591b;border-radius:2mm;padding:2.5mm 3.5mm;margin-top:5mm}button{font:600 10.5pt system-ui;padding:2.2mm 5mm;border:0;border-radius:2mm;background:#1c1d1a;color:#fff;cursor:pointer}@media print{.nd{display:none}body{padding:0}}
</style></head><body><p class="nd"><button type="button" data-druck>Drucken</button></p>
<h1>Rüstblatt: Stirnholzbrett ${groesse(B.l)} × ${groesse(B.b)} × ${groesse(B.h)} cm</h1>
<p class="k">${esc(FBRETT.HOLZ[B.holz].name)}, ${esc(FBRETT.MUSTER[B.muster])} · ${de(FBRETT.kilo(B), 1)} kg · ${de(Q.maschine / 60, 0)} Minuten Maschine, ${de(Q.mensch / 60, 1)} Minuten Hand</p>
<div class="o"><div>${FFORM.draufsicht(B, { w: 330 })}</div><div>${FFORM.querschnitt(B, { w: 330, h: 104 })}<p class="k">${B.rille ? `Rille R ${B.rr}, ${B.rt} mm tief, Mitte ${B.ra} mm vom Rand. ` : 'Ohne Rille. '}Ecken R ${B.ecke}. ${B.unten === 'schweizer' ? `Schweizer Kante ${B.winkel}°, ${B.tief} mm hoch.` : ''}</p></div></div>
<h2>Rohling</h2><p>${mm(R.l)} × ${mm(R.b)} × ${mm(R.h)} mm. Rundum ${mm(R.rand)} mm mehr, oben ${mm(R.oben)} mm und unten ${mm(R.unter)} mm zum Planen. Erst nach einem Tag Ruhe aus der Presse auf die Fräse.</p>
<h2>Werkzeuge im Magazin</h2><table><thead><tr><th>Platz</th><th>Werkzeug</th><th>Maß</th><th>Schneiden</th><th>Umdr./min</th><th>m/min</th><th>Zustellung mm</th><th>Wofür</th></tr></thead><tbody>${wz}</tbody></table>
<h2>Ablauf</h2><table><thead><tr><th></th><th>Schritt</th><th>Womit</th><th>Zeit</th></tr></thead><tbody>${lauf}</tbody></table>
<h2>Vor dem Start</h2><ul><li>Rohling liegt satt auf, nichts wackelt. Kein Span unter dem Brett.</li><li>Nullpunkt: Ecke am Anschlag, Oberkante Opferplatte.</li><li>Alle Werkzeuge sitzen am richtigen Platz, Längen gemessen.</li><li>Haube zu, Absaugung an, Brille und Gehörschutz auf.</li><li>Nach dem Wenden: weiche Backen, Brett umgedreht, Rille nach unten.</li></ul>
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
  return { S, html, klick, eingabe, an, ruestblatt, blatt, kurz, takt };
})();
window.GGFBRETT = GGFBRETT;
