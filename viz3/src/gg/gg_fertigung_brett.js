// ===================== natur-fertigung 17: the board designed – size, wood, pattern, groove, edges (GGFBRETT) =====================
// V43 (Falko, 25.12.2026: „… ein Brett …, was da so in der Gegend rumschwebt. Das möchte ich auch ausblenden können“): it hangs there only when asked for.
// Falko: „die Saftrille, die Schweizer Kante und auch das Planfräsen“. The fold „Das Brett“ of the sheet: while a slider moves, the board itself can hang in the
// picture beside the sheet (S.zeig, a switch in the fold), turned so that one sees what is being changed – the face for the wood and the groove, the lower edge for the bevel –, and below
// the section with its measures, the minutes at the router, the tools. What is chosen here is what the router mills. „Rüstblatt“ is one page to print.
// V27c: the router takes boards up to 600 × 400 mm (FMASS.BRETT). What is larger is never cut down in silence: a sentence says so and what helps, the board
// stays as it was until one chooses. „Einlegen“: typed measures at the fixed stop, or the radio probe – which would need a program of its own, and that is said.
//   GGFBRETT.html()          the fold's page        .klick(e) .eingabe(e)  → 'neu' (draw the page anew) | 'live' | false        .an(bool)  the board in the picture
//   GGFBRETT.ruestblatt()    the page for the printer, in a window of its own        .S  { an, mesh, wunsch … }
//   (what the router can take and the printed page: fert/fert_blatt.js)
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
import { FBLATT } from '../fert/fert_blatt.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
export const GGFBRETT = (() => {
  const { de, esc } = K,
    { round, sin, max, min, tan, PI } = Math;
  const S = {
    an: false,
    zeig: false, // V43: the board in the picture, off until one switches it on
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
  const { KLEIN, GROSS, grenze, groesse, paar } = FBLATT;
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
  const cutter = Q => FBAHN.werkzeuge(Q).filter(k => k !== 'taster');
  function kurz(B = K.Z.B) {
    const Q = FBAHN.programm(B, { mass: K.Z.messen }),
      W = cutter(Q).map(k => `${FBLATT.wzName(k, B)} ${FBLATT.wzMass(k, B)}`);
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
  // the choices all the rest hangs on, at the top of the sheet: whether it is smoked, and what is ordered on top of the plain board (how big it is: the table below)
  function wahl() {
    const B = K.Z.B,
      L = [
        ['eiche', 'Eiche'],
        ['raeucher', 'geräuchert'],
      ];
    if (!L.some(q => q[0] === B.holz)) L.push([B.holz, FBRETT.HOLZ[B.holz].name]);
    return `<div class="ff-wahl" role="group" aria-label="Welches Brett">${L.map(([k, n]) => knopf('holz', k, n, B.holz === k)).join('')}<i></i>${knopf('extra', 'rille', 'Saftrille', B.rille)}${knopf('extra', 'schweizer', 'Schweizer Kante', B.unten === 'schweizer')}</div>`;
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
<div class="gg-row">${knopf('zeig', S.zeig ? '0' : '1', S.zeig ? 'Großes Brett ausblenden' : 'Brett groß im Bild zeigen', S.zeig)}</div>
<p class="ffb-kurz" data-bz="kurz">${kurz(B)}</p>
<div class="gg-row">${FBLOCK.GROESSEN.map(g =>
      knopf('nimm', `${g.l}x${g.b}x${g.h}`, `${g.name} ${g.nenn}`, !zu && B.l === g.l && B.b === g.b && B.h === g.h)
    ).join('')}</div>
<div class="ff-regler">${mass('l', 'Länge', V.l, KLEIN.l, 700, 10)}${mass('b', 'Breite', V.b, KLEIN.b, 500, 10)}${mass('h', 'Dicke', V.h, KLEIN.h, GROSS.h, 1)}</div>
<div data-bz="zu">${warnung()}</div>
<h5>Holz und Muster</h5>
<div class="gg-row">${Object.entries(FBRETT.HOLZ)
      .map(([k, q]) => knopf('holz', k, q.name, B.holz === k, punkt(k)))
      .join('')}</div>
<div class="gg-row">${Object.entries(FBRETT.MUSTER)
      .map(([k, n]) => knopf('muster', k, n, B.muster === k))
      .join(
        ''
      )}</div>${B.muster === 'streifen' ? `<p class="gg-leise">Jede vierte Platte im Block ist ${esc(FBRETT.HOLZ[FBRETT.ZWEI[B.holz]].name)}.${B.holz === 'raeucher' ? ' Buche hat kaum Gerbsäure und bleibt beim Räuchern hell.' : ''}</p>` : ''}
<h5>Saftrille</h5>
<div class="gg-row">${knopf('rille', '0', 'keine', !B.rille)}${knopf('rr', '6', 'R 6', B.rille && B.rr === 6)}${knopf('rr', '8', 'R 8', B.rille && B.rr === 8)}</div>
${B.rille ? `<div class="ff-regler">${regler('ra', 'Abstand', B.ra, B.rr + 8, 45, 1, WORT.ra(B.ra))}</div>` : ''}
<h5>Kanten und Ecken</h5>
<div class="gg-row"><span class="ffb-w">oben</span>${knopf('kante', 'rund', 'rund', B.kante === 'rund')}${knopf('kante', 'fase', 'gefast', B.kante === 'fase')}${knopf('kante', 'scharf', 'gebrochen', B.kante === 'scharf')}</div>
<div class="gg-row"><span class="ffb-w">unten</span>${knopf('unten', 'schweizer', 'Schweizer Kante', B.unten === 'schweizer')}${knopf('unten', 'rund', 'rund', B.unten === 'rund')}${knopf('unten', 'fase', 'gefast', B.unten === 'fase')}</div>
${B.unten === 'schweizer' ? `<div class="gg-row"><span class="ffb-w">Winkel</span>${knopf('winkel', '45', '45°', B.winkel === 45)}${knopf('winkel', '30', '30°, flacher', B.winkel === 30)}</div>` : ''}
<div class="ff-regler">${B.unten === 'schweizer' ? regler('tief', 'Höhe der Fase', B.tief, 6, 18, 1, WORT.tief(B.tief)) : ''}${regler('ecke', 'Ecken', B.ecke, 2, 30, 1, 'R ' + B.ecke)}</div>
<h5>Einlegen</h5>
<div class="gg-row">${knopf('messen', 'tippen', 'Anschlag, Maße eintippen', K.Z.messen !== 'taster')}${knopf('messen', 'taster', 'Funk-Taster misst', K.Z.messen === 'taster')}</div>
<p class="gg-leise">${EINLEGEN[K.Z.messen === 'taster' ? 'taster' : 'tippen']}</p>
<div class="gg-row"><button type="button" class="gg-btn sm" data-br="blatt:1"${zu ? ' disabled' : ''}>Rüstblatt drucken</button><button type="button" class="gg-btn sm" data-akt="fraese"${zu ? ' disabled' : ''}>So fräsen</button></div></div>`;
  }
  const EINLEGEN = {
    tippen:
      'Der Rohling liegt, wie er von der Säge kommt, in der Ecke am festen Anschlag, vorn links. Du spannst ihn und tippst Länge, Breite und Dicke ein. Besäumen kann die Fräse selbst.',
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
    if (k === 'zeig') return ((S.zeig = v === '1'), 'neu');
    if (k === 'mass' || k === 'nimm') {
      const [l, w, h] = v.split('x').map(Number);
      S.wunsch = null;
      setze(h ? { l, b: w, h } : { l, b: w }, 'mass');
    } else if (k === 'messen') {
      K.Z.messen = v === 'taster' ? 'taster' : 'tippen';
      K.merke();
    } else if (k === 'extra') {
      const B = K.Z.B;
      if (v === 'rille') setze({ rille: !B.rille }, 'rille');
      else setze({ unten: B.unten === 'schweizer' ? 'fase' : 'schweizer' }, 'unten');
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
      holz = [B.l, B.b, B.holz, B.muster, B.saat].join();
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
    v = !!v && S.zeig;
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
  const ruestblatt = () => seite(FBLATT.blatt(K.Z.B, { mass: K.Z.messen }));
  function seite(html) {
    const w = window.open('', '_blank');
    if (!w) {
      toast('Der Browser hat das Fenster nicht geöffnet. Bitte Fenster für diese Seite erlauben.', 4200);
      return false;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    // the page itself carries no script: its button is answered from here
    w.document.addEventListener(
      'click',
      e => e.target && e.target.closest && e.target.closest('[data-druck]') && w.print()
    );
    return true;
  }
  return { S, html, wahl, klick, eingabe, an, ruestblatt, seite, kurz, takt };
})();
window.GGFBRETT = GGFBRETT;
