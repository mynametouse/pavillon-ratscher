// ===================== V65 zu Fuß 2: moving things while one stands in the garden (GGZUFUSS) =====================
// Falko, 30.12.2026: „Ich finde dieses Anfassen auf dem First-Person-View etwas schwierig zu steuern … Also umstellen und alles Mögliche.“
// One takes with a click, carries by looking and walking, turns with the wheel, puts down with a click.
//   · Nothing offers itself while one walks or lets the eye wander. What one looks at for a third of a second within some six metres gets a fine outline and a
//     small plate under the crosshair: its name, and at most three keys with one word each. E stays the key for using a thing.
//   · In the hand is the thing itself, not a picture of it: it stays where it stood until one looks elsewhere or walks, then it closes up to the look. It lines
//     up with walls and neighbours, settles beside what is in its way, and turns red with one short sentence only where there is no place within a metre.
//   · Right button, Q or Esc: back to where it was. For three seconds after it was put down R, the arrows and Entf still mean it.
//   · Beds, meadows, ways, hedges, ponds: their corners cannot be reached on foot. One rises above them, drags their points, and E brings one back to the very place.
//   · The mouse free: a click chooses a thing (gg/gg_amding.js: the small bar beside it), pulling it moves it. A phone: a tap opens a plate with buttons, a finger
//     anywhere on the picture moves the thing without lying on it, two round buttons turn it.
// The rules without a picture: gg/gg_zufuss_rein.js. Setting something new (the library, the keys 1–8), staking out and the Vogelblick stay with gg/gg_griff.js; what
// is carried here stands in its S.hand, so that whoever asks GGGRIFF.armiert() hears that the hands are full.
//   GGZUFUSS.nimm({ art, id }, { allein })   .hin()   .doch()   .dreh(n, schritt)   .weg(c)   .form(c)   .zurueck()   .traegt   .da   .S
//   GGZUFUSS.sieb(list)                       which of the game's uses E may mean just now (game/play.js pick)
// Nothing per frame while one walks but one comparison; the look round is worked out ten times a second at most, while hand and feet rest, and only against
// what is planned.
import * as THREE from 'three';
import { $, cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty } from '../core/assets.js';
import { MOTION } from '../render/render.js';
import { DOOR, DKEYS, P } from '../game/walkable.js';
import { CAM3 } from '../game/player.js';
import { applyCam } from '../game/camera.js';
import { cv, joy, keys, look } from '../game/input.js';
import { PLAN } from '../pavilion/plan.js';
import { PLAY, SFX } from '../game/play.js';
import { HUD } from '../game/hud.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGGEIST } from './gg_geist.js';
import { GGFINGER } from './gg_finger.js';
import { GGGRIFF } from './gg_griff.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGGENREIN } from './gg_geniessen_rein.js';
import { GGFUSSREIN as R } from './gg_zufuss_rein.js';
import { GGFUSSHEUTE as HEU } from './gg_zufuss_heute.js'; // what stands there today
export const GGZUFUSS = (() => {
  const S = {
    an: false,
    // what the eye rests on: the pure states of R.ruht and R.angebot, what is offered now: { k, c, art, name, … } (one entry of umgebung)
    ruhe: null,
    ang: null,
    da: null,
    K: [],
    acc: 0,
    blick: null, // the look and the place of the last time asked
    schau: '', // … and what the list was worked out for
    // in the hand: see nimm()
    hand: null,
    heim: null, // a thing on its way back to where it stood
    nach: null, // put down a moment ago: { c, bis }
    form: null, // above a bed: { id, x, y, feet, yaw, pitch }
    tipp: null, // a phone: the thing whose plate with buttons is open
    druck: null, // the free mouse or a finger is down on a thing
    maus: { x: 0, y: 0, auf: false, je: false },
    gesagt: new Set(),
    n: { genommen: 0, hin: 0, doch: 0, geprueft: 0, umgeschaut: 0 },
    msUm: 0,
    fehler: '',
  };
  const rad = d => (d * Math.PI) / 180,
    G = () => (window.GG && window.GG.on ? window.GG : null),
    jetzt = () => performance.now(),
    boden = (x, y) => {
      const z = KERN.ground ? KERN.ground(x, y) : 0;
      return Number.isFinite(z) ? z : 0;
    },
    ding = id => GBAU.state.items.find(q => q.id === id) || null,
    kompass = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI,
    finger = () => GGFINGER.an(),
    key = c => (c ? c.art + ':' + c.id : '');
  // walking in the planner, and nobody else has the hands
  const zuFuss = () =>
    P.mode === 'walk' && !PLAN.on && !PLAY.seated() && !(window.GGGENUSS && window.GGGENUSS.an) && !HUD.open;
  const besetzt = () =>
    !!(window.GGMASSE && window.GGMASSE.misst) ||
    !!(window.GGANSICHT && window.GGANSICHT.fliegt) ||
    !!(window.GGFREI && window.GGFREI.faengt && window.GGFREI.faengt()) ||
    !!(window.GGZEICHNEN && window.GGZEICHNEN.fuehrt) ||
    !!(window.GGSZENEN && window.GGSZENEN.fuehrt) ||
    !!(window.GGEINR && window.GGEINR.id) ||
    !!(window.GGBEST && window.GGBEST.S && window.GGBEST.S.traegt) ||
    !!document.body.dataset.ggschau ||
    !!document.body.dataset.gggaeste ||
    document.body.dataset.gggeht === 'da' ||
    document.body.dataset.ggVorher === '1' ||
    !!GBAU.geprobt ||
    !!PLAY.hold;
  const bereit = () => S.an && zuFuss() && !besetzt() && !(GGGRIFF.armiert() && !S.hand);

  // ---------------- the look: through the crosshair, or through the free pointer or finger ----------------
  const _o = new THREE.Vector3(),
    _d = new THREE.Vector3(),
    _ray = new THREE.Raycaster();
  function strahl(px) {
    let nx = 0,
      ny = 0;
    if (px) {
      const r = cv.getBoundingClientRect();
      nx = ((px[0] - r.left) / Math.max(1, r.width)) * 2 - 1;
      ny = -((px[1] - r.top) / Math.max(1, r.height)) * 2 + 1;
    }
    cam.updateMatrixWorld();
    _o.setFromMatrixPosition(cam.matrixWorld);
    _d.set(nx, ny, 0.5).unproject(cam).sub(_o).normalize();
    return { o: [_o.x, -_o.z, _o.y], d: [_d.x, -_d.z, _d.y] };
  }
  const aufSeite = q => {
    const B = GGGEIST.bild(),
      p = RN.punkt(RN.szene(q[0], q[1], q[2] ?? boden(q[0], q[1])), B.V, B.P, B.W, B.H),
      r = p && cv.getBoundingClientRect();
    return p ? [r.left + p[0], r.top + p[1]] : null;
  };
  const freieMaus = () => !HUD.LOCK.on && !finger();

  // ---------------- what stands and lies round one ----------------
  const kat = it => (GBINNEN.ding((((it.o || {}).moebel || [])[0] || {}).d) || {}).kat || '';
  const istTisch = it => kat(it) === 'tisch' || /tisch$/.test(it.typ),
    istSitz = it =>
      kat(it) === 'sitzen' || /^(gartenbank|halbstammbank|drechselhocker|skulptursitz|schwebebank)$/.test(it.typ);
  // what kind of thing this is for the hand: { art, liegt, linie, oben: it is only changed from above }
  function wesen(it, f) {
    const T = GBKAT.typ(it.typ) || {};
    if (T.tor) return { art: 'ding', liegt: false, linie: false };
    if (f.linie || f.flaeche || T.frei) return { art: 'form', liegt: !f.linie, linie: !!f.linie, oben: true };
    if (T.anbau || T.anWand) return { art: 'haus', liegt: false, linie: false, oben: true };
    return { art: f.klein ? 'ding' : 'haus', liegt: false, linie: false };
  }
  const kasten = (it, r, z0, z1) => {
    const C = GBREGELN.corners(it, r);
    return [...C.map(c => [c[0], c[1], z0]), ...C.map(c => [c[0], c[1], z1])];
  };
  // everything planned within reach, as R.waehle wants it
  function umgebung(st, g) {
    const L = [],
      ich = [P.x, P.y],
      bei = g ? Math.hypot(g[0] - P.x, g[1] - P.y) : Infinity,
      // (over the figure's shoulder: how far the eye is behind it)
      ab = Math.max(0, (P.x - st.o[0]) * st.d[0] + (P.y - st.o[1]) * st.d[1]);
    for (const it of GBAU.state.items) {
      const Li = GB3D.LIVE.get(it.id);
      if (!Li || !Li.group.visible) continue;
      const B = GBAU.built(it);
      if (!B) continue;
      const f = B.foot,
        fa = B.facts,
        gross = Math.max(B.o.w || 0, B.o.d || 0, 2 * f.hx, 2 * f.hy),
        weit = Math.hypot(it.x - P.x, it.y - P.y);
      if (weit - gross > 9) continue;
      const w = wesen(it, fa),
        e = {
          c: { art: 'bau', id: it.id },
          k: 'bau:' + it.id,
          x: it.x,
          y: it.y,
          it,
          B,
          art: w.art,
          oben: !!w.oben,
          name: fa.name,
          gross,
        };
      if (w.art === 'form') {
        // what lies: the look must meet it; a hedge or a fence: the band it fills, its gaps as well
        const da = w.linie
          ? R.band(st.o, st.d, GBREGELN.grundriss(it, B), { boden, hoch: B.o.h || fa.first || 1, ab, weit: ab + 9 })
          : g && GBREGELN.inP(g, f.form ? GBREGELN.grundriss(it, B) : GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy]));
        if (!da) continue;
        L.push(
          Object.assign(e, {
            liegt: true,
            linie: w.linie,
            bei: w.linie ? Math.hypot(st.o[0] + st.d[0] * da - P.x, st.o[1] + st.d[1] * da - P.y) : bei,
            d: 0,
            nach: 1,
            s: { neben: 0, mitte: [0, 0], r: 9 },
          })
        );
        continue;
      }
      const r = fa.klein ? [-f.hx, f.hx, -f.hy, f.hy + f.ver] : f.roof,
        hoch = Math.max(0.3, fa.klein ? B.o.h || fa.first || 1 : fa.first || B.o.h || 1);
      if (w.art === 'haus') {
        // one is in it: its walls are everywhere, it is no thing one looks at
        if (GBREGELN.inP(ich, GBREGELN.corners(it, f.roof))) continue;
        e.schwer = 3;
        e.nach = 0.8;
      }
      e.d = Math.max(0, weit - Math.min(f.hx, f.hy));
      e.s = R.sicht(st.o, st.d, kasten(it, r, Li.gz, Li.gz + hoch));
      e.hoch = hoch;
      e.nurDrauf = w.art === 'haus';
      if (e.s) L.push(e);
    }
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          if (!e.vis || e.age === null) continue;
          const weit = Math.hypot(e.x - P.x, e.y - P.y);
          if (weit > 12) continue;
          const c = M.crown(e.p, M.sizeAt(e.p, e.age, e.seed)),
            z = boden(e.x, e.y),
            q = Math.max(0.12, c.r * 0.8),
            // (one stands under its boughs: they are everywhere, its stem is what one looks at)
            drin = Math.hypot(e.x - st.o[0], e.y - st.o[1]) < q && st.o[2] < z + c.zc + c.a,
            pts = drin
              ? []
              : [0, 1, 2, 3, 4, 5, 6, 7].map(i => [
                  e.x + Math.sin(i * 0.785) * q,
                  e.y + Math.cos(i * 0.785) * q,
                  z + c.zc,
                ]);
          pts.push([e.x, e.y, z], [e.x, e.y, z + (drin ? Math.min(c.zc, 1.4) : c.zc + c.a)]);
          L.push({
            c: { art: 'pflanze', id: e.i },
            k: 'pflanze:' + e.i,
            x: e.x,
            y: e.y,
            art: 'pflanze',
            name: M.fullName(e.p),
            fest: e.it.st === 'gepflanzt' || !!e.it.sch,
            d: Math.max(0, weit - c.r),
            gross: 2 * c.r,
            hoch: c.zc + c.a,
            schwer: c.r > 1.2 ? 2 : 0,
            nach: c.r > 1.2 ? 0.7 : R.NACH,
            nurDrauf: c.r > 1.2 && !drin,
            krone: [e.x, e.y, z + c.zc, q, c.a],
            s: R.sicht(st.o, st.d, pts),
          });
        }
    } catch (e) {}
    // … and what stands there today
    try {
      // (the free pointer: small things. A click on a house or into a crown of today catches the mouse, as everywhere on the picture – unless that one is chosen)
      const klein = freieMaus()
        ? e => (e.art !== 'haus' && e.gross < 2.6 && !e.liegt) || (S.wahl && S.wahl.k === e.k)
        : () => true;
      L.push(...HEU.nah(st, g, ab).filter(klein));
    } catch (e) {
      if (!S.fehler) S.fehler = 'heute: ' + String((e && e.stack) || e);
    }
    return L;
  }
  // where outlines overlap – a chair's back before the table, a pot among pots, a bench with one foot in a shrub – the shapes themselves say what the eye rests on:
  // seven rays close together, only against the few things they can meet, only while the eye rests. A plant is its crown
  const NETZE = new Map(),
    _r = new THREE.Ray(),
    _m = new THREE.Matrix4(),
    _p = new THREE.Vector3();
  function netze(e) {
    const g = e.gruppe || GB3D.LIVE.get(e.c.id).group,
      m = NETZE.get(e.k);
    if (m && m.g === g && m.n === g.children.length) return m;
    const L = [];
    let n = 0;
    g.traverse(o => {
      const st = Array.isArray(o.material) ? o.material[0] : o.material,
        q = o.isMesh && o.geometry;
      if (!q || !q.attributes || !q.attributes.position || (st && st.transparent && st.depthWrite === false)) return;
      L.push(o);
      n += (q.index || q.attributes.position).count * (o.isInstancedMesh ? o.count : 1);
    });
    if (NETZE.size > 40) NETZE.clear();
    // (a phone: the boxes round its parts are enough)
    const N = { g, n: g.children.length, L, ecken: n, leicht: !!(window.GERAET && window.GERAET.leicht) };
    NETZE.set(e.k, N);
    return N;
  }
  function trifft(e, weit) {
    const N = netze(e);
    let t = weit;
    for (const o of N.L) {
      if (!o.visible) continue;
      if (!e.grob) {
        _ray.far = t;
        const h = _ray.intersectObject(o, false)[0];
        if (h && h.distance < t) t = h.distance;
        continue;
      }
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      _r.copy(_ray.ray).applyMatrix4(_m.copy(o.matrixWorld).invert());
      if (_r.intersectBox(o.geometry.boundingBox, _p))
        t = Math.min(t, _p.applyMatrix4(o.matrixWorld).distanceTo(_ray.ray.origin));
    }
    return t;
  }
  function gesehen(K, st, war) {
    const L = R.knapp(K, { war, weit: finger() ? 8 : 6 });
    if (L.length < 2) return;
    const h = Math.hypot(st.d[0], st.d[1]) || 1e-6,
      re = [st.d[1] / h, -st.d[0] / h, 0],
      ob = [(-st.d[2] * st.d[0]) / h, (-st.d[2] * st.d[1]) / h, h];
    // (so many corners a look may ask one by one; beyond that the boxes round the parts of a thing are enough: a band saw has 34 of them)
    let rest = 24000;
    for (const e of L) e.blick = 0;
    for (const e of L.filter(q => !q.trifft && !q.krone).sort((p, q) => netze(p).ecken - netze(q).ecken)) {
      const N = netze(e);
      e.grob = N.leicht || N.ecken > rest;
      if (!e.grob) rest -= N.ecken;
    }
    for (const [a, b, w] of R.ring(finger() ? 0.026 : undefined)) {
      const d = [0, 1, 2].map(i => st.d[i] + re[i] * a + ob[i] * b),
        l = Math.hypot(...d);
      for (let i = 0; i < 3; i++) d[i] /= l;
      _ray.set(_o.set(st.o[0], st.o[2], -st.o[1]), _d.set(d[0], d[2], -d[1]));
      let wer = null,
        t = 12;
      for (const e of L) {
        // (a crown is half air: what stands at its edge is seen first)
        const f = e.trifft || (e.grob && e.band),
          q = f ? f(st.o, d, t) || Infinity : e.krone ? R.krone(st.o, d, e.krone) + e.krone[3] * 0.25 : trifft(e, t); // prettier-ignore
        if (q < t) [t, wer] = [q, e];
      }
      if (wer) wer.blick += w;
    }
  }
  // is there a wall between the eye and the middle of a thing? (houses of today and planned ones with walls; one stands beside a thing in the same house)
  const verdeckt = e => !!hausVor([e.x, e.y], e.it, e.heute ? e.c.id : null);
  // … → the name of the house that stands between oneself and q, or ''
  function hausVor(q, ohne, key) {
    const a = [P.x, P.y],
      kreuzt = F => {
        if (GBREGELN.inP(a, F)) return false;
        if (GBREGELN.inP(q, F)) return true;
        for (let i = 0; i < F.length; i++) {
          const c = F[i],
            d = F[(i + 1) % F.length],
            s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
          if (s(a, q, c) * s(a, q, d) < 0 && s(c, d, a) * s(c, d, q) < 0) return true;
        }
        return false;
      };
    try {
      for (const b of GPLAN.site().buildings || [])
        if (b.foot && b.key !== key && kreuzt(b.foot)) return b.name || 'Haus';
      for (const it of GBAU.state.items) {
        const B = it !== ohne && GBAU.built(it);
        if (
          B &&
          B.facts.geschlossen &&
          Math.hypot(it.x - P.x, it.y - P.y) < 14 &&
          kreuzt(GBREGELN.corners(it, GBREGELN.wallRect(B)))
        )
          return B.facts.name;
      }
    } catch (er) {}
    return '';
  }
  // → what the look (or the pointer) is on, or null. sofort: a click asks – only what stands and is met, or what is offered already
  function meint(sofort) {
    const st = strahl(freieMaus() && S.maus.auf ? [S.maus.x, S.maus.y] : null),
      g = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: 16 }),
      t0 = jetzt(),
      K = umgebung(st, g).filter(e => {
        // over the figure's shoulder: not what stands between the camera and its back
        if (e.liegt || e.d < 0.4) return true;
        return (
          Math.abs(
            R.dreh(
              freieMaus() ? kompass([P.x, P.y], [st.o[0] + st.d[0] * 9, st.o[1] + st.d[1] * 9]) : P.yaw,
              kompass([P.x, P.y], [e.x, e.y])
            )
          ) < 100
        );
      }),
      tief = (Math.asin(st.d[2]) * 180) / Math.PI,
      war = S.da ? K.findIndex(e => e.k === S.da.k) : -1;
    S.n.umgeschaut++;
    S.K = K;
    gesehen(K, st, war);
    let out = null;
    for (let L = K, w = war, i = 0; i < 6; i++) {
      const j = R.waehle(L, { war: w, tief: sofort ? 0 : tief });
      if (j < 0) break;
      const e = L[j];
      if (e.liegt || !verdeckt(e)) {
        out = e;
        break;
      }
      L = L.filter(q => q !== e);
      w = -1;
    }
    S.msUm = +(jetzt() - t0).toFixed(2);
    // (at once only what is small and lies under the crosshair: a house or a crown fills half the picture and is no aim before its line is there)
    if (out && sofort) {
      const klein = out.gross < (out.art === 'pflanze' ? 1.4 : 2.6);
      if (out.s.neben > 1 || out.liegt || out.art === 'haus' || !klein) out = null;
    }
    return out;
  }
  // (chosen with the free mouse: pressed again it is meant, however large it is)
  // what a press means: what lies right under it, else what is offered – when it is still what one looks at (a quick hand is somewhere else before the line has gone)
  function gemeint() {
    const q = meint(true),
      w = S.da || S.wahl,
      m = !q && w ? meint(false) : null;
    return q || (m && m.k === w.k ? m : null);
  }
  // the leaf of a door under the crosshair or the pointer: that is what a click means (the game opens it)
  function tuer(st) {
    _ray.set(_o.set(st.o[0], st.o[2], -st.o[1]), _d.set(st.d[0], st.d[2], -st.d[1]));
    _ray.far = 4;
    const L = DKEYS()
      .map(k => DOOR[k].group)
      .filter(q => q && q.visible);
    return _ray.intersectObjects(L, true).some(h => h.object.userData.door);
  }

  // ---------------- what E means here ----------------
  const blickPunkt = () => {
    const st = strahl(null);
    return { auge: st.o, yaw: kompass([0, 0], st.d), pitch: (Math.asin(st.d[2]) * 180) / Math.PI };
  };
  // does this use belong to the thing offered: by its name, or because it is done within the thing's outline
  function gehoert(a, e) {
    const id = String(a.id || '');
    if (
      e.c.art === 'bau' &&
      new RegExp('(^|[:.])(gbau:)?' + e.c.id + '([:.]|$)').test(id) &&
      /^(gg|door:gbau)/.test(id)
    )
      return true;
    const p = typeof a.pos === 'function' ? a.pos() : a.pos;
    if (!p) return false;
    if (e.c.art === 'pflanze') {
      const q = GPLAN.state.items[e.c.id];
      return !!q && Math.hypot(p[0] - q.x, p[1] - q.y) < 0.9;
    }
    if (e.baum) return Math.hypot(p[0] - e.x, p[1] - e.y) < 0.9;
    // (a seat of today is used from before it)
    const f = e.B.foot,
      m = e.heute ? 0.65 : 0.35;
    return GBREGELN.inP(p, GBREGELN.corners(e.it, [-f.hx - m, f.hx + m, -f.hy - m, f.hy + f.ver + m]));
  }
  function sieb(L) {
    S.weiter = 0;
    if (!S.an) return L;
    if (S.hand || S.heim) return L.filter(a => /^gg:zufuss$/.test(a.id));
    const e = S.da;
    if (!e || P.mode !== 'walk') return L;
    const eigen = L.filter(a => GGGENREIN.erlaubt(a.id, wortVon(a)) && gehoert(a, e));
    if (eigen.length) {
      S.weiter = 0.75; // m (as „Genießen“ has it: a look at the bench is enough)
      return eigen;
    }
    if (e.art === 'haus') return L;
    // looked at a chair: not the lamp at one's elbow. What one looks at as well may stay
    const s = blickPunkt();
    return L.filter(a => {
      if ((typeof a.prio === 'number' ? a.prio : a.prio || 0) >= 40) return true;
      const p = typeof a.pos === 'function' ? a.pos() : a.pos;
      return !!p && GGGENREIN.neben(p, s) <= 1.15;
    });
  }
  const wortVon = a => {
    try {
      return a.label();
    } catch (e) {
      return null;
    }
  };
  // the use of what is offered, when one is near enough: PLAY.best is one of its own then
  function nutzen(e) {
    const a = PLAY.best,
      w = a && e && a.id !== 'gg:zufuss' ? wortVon(a) : null;
    return w && GGGENREIN.erlaubt(a.id, w) && gehoert(a, e) ? GGGENREIN.kurz(w) : '';
  }

  // ---------------- over the picture ----------------
  const D = {};
  const taste = (k, w) => `<span class="gg-zf-t"><kbd>${k}</kbd>${w}</span>`;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function seite() {
    if (D.tafel && D.tafel.isConnected) return D;
    const host = ($('npcpanel') && $('npcpanel').parentNode) || stage,
      mk = (tag, cls, rolle) => {
        const e = document.createElement(tag);
        e.className = 'gg-zf ' + cls + ' vw-bleibt';
        e.hidden = true;
        if (rolle) e.setAttribute('role', rolle);
        host.appendChild(e);
        return e;
      };
    D.tafel = mk('div', 'gg-zf-tafel');
    D.zeile = mk('div', 'gg-zf-zeile', 'status');
    D.nein = mk('div', 'gg-zf-nein', 'status');
    D.unten = mk('div', 'gg-zf-unten');
    D.unten.innerHTML =
      '<button type="button" class="gg-zf-rund" data-zf="links" aria-label="Nach links drehen"><svg width="26" height="26" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.600-3.700"/><path d="M3 2.500v3h3"/></svg></button>' +
      '<button type="button" class="gg-zf-gross" data-zf="doch">Doch nicht</button><button type="button" class="gg-zf-gross pri" data-zf="hin">Hinstellen</button>' +
      '<button type="button" class="gg-zf-rund" data-zf="rechts" aria-label="Nach rechts drehen"><svg width="26" height="26" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.600-3.700"/><path d="M13 2.500v3h-3"/></svg></button>';
    D.heim = mk('button', 'gg-zf-heim');
    D.heim.type = 'button';
    D.heim.innerHTML = `Zurück zu Fuß${finger() ? '' : '<kbd>E</kbd>'}`;
    for (const e of [D.tafel, D.unten, D.heim]) {
      e.addEventListener('click', knopf);
      for (const k of ['pointerdown', 'pointerup', 'dblclick', 'contextmenu'])
        e.addEventListener(k, q => q.stopPropagation(), { passive: true });
    }
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('data-g', 'zufuss');
    g.innerHTML = '<path class="gg-zf-u"/><path class="gg-zf-r"/>';
    GGGEIST.seite().svg.appendChild(g);
    D.g = g;
    D.u = g.children[0];
    D.r = g.children[1];
    D.last = {};
    return D;
  }
  const setze = (el, k, v) => {
    if (D.last[k] === v) return;
    D.last[k] = v;
    if (k === 'html:tafel' || k === 'html:zeile' || k === 'html:nein') el.innerHTML = v;
    else if (k[0] === 'd') el.setAttribute('d', v);
    else if (k[0] === 'c') D.g.setAttribute('class', v);
    else if (k[0] === 'x') el.style.transform = v;
  };
  const zeig = (el, an) => {
    if (el && el.hidden === !!an) el.hidden = !an;
  };
  function knopf(e) {
    const b = e.target.closest('[data-zf], .gg-zf-heim');
    if (!b) return;
    e.stopPropagation();
    b.blur && b.blur();
    if (b === D.heim) return void zurueck();
    const w = b.dataset.zf,
      T = S.tipp;
    if (w === 'links' || w === 'rechts') return void dreh(w === 'links' ? -1 : 1, 15);
    if (w === 'hin') return void hin();
    if (w === 'doch') return void doch();
    S.tipp = null;
    if (!T) return;
    if (w === 'nehmen') nimm(T.c, { finger: true });
    else if (w === 'dreh') {
      wende(T.c, 90, true);
      S.tipp = T;
    } else if (w === 'weg') weg(T.c);
    else if (w === 'tun') {
      const a = PLAY.candidates().find(q => q.id === T.tun);
      if (a) PLAY.run(a);
    }
  }

  // the line of a thing: round what it is in the picture – the hull of the points its shapes really have (a chair's back, not the box round the chair)
  const PUNKTE = new Map();
  function punkte(e) {
    if (e.art === 'form') return null;
    // (a phone knows the shapes only by the boxes round them, and those of today's things lie along the compass: the box of its outline is closer)
    if (e.gruppe && window.GERAET && window.GERAET.leicht) return null;
    const L = e.gruppe ? { group: e.gruppe, B: e.B, frei: true } : e.c.art === 'bau' ? GB3D.LIVE.get(e.c.id) : null;
    if (!L) return null;
    const m = PUNKTE.get(e.k);
    if (m && m.g === L.group && m.n === L.group.children.length) return m.P;
    const P3 = [],
      inv = new THREE.Matrix4().copy(L.group.matrixWorld).invert(),
      v = new THREE.Vector3(),
      mm = new THREE.Matrix4(),
      leicht = !!(window.GERAET && window.GERAET.leicht);
    L.group.traverse(o => {
      const geo = o.isMesh && o.geometry,
        st = Array.isArray(o.material) ? o.material[0] : o.material;
      // (the soft shadow under it, a light's glow: no part of its shape)
      if (st && st.transparent && st.depthWrite === false) return;
      if (!geo || !geo.attributes || !geo.attributes.position || P3.length > 1500) return;
      mm.multiplyMatrices(inv, o.matrixWorld);
      const bb = geo.boundingBox,
        q = geo.attributes.position;
      if ((leicht && bb) || o.isInstancedMesh || !q.count) {
        if (bb)
          for (let i = 0; i < 8; i++)
            P3.push(
              v
                .set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z)
                .applyMatrix4(mm)
                .toArray()
            );
        return;
      }
      if (leicht) return;
      for (let i = 0, st = Math.max(1, Math.floor(q.count / 160)); i < q.count; i += st)
        P3.push(v.fromBufferAttribute(q, i).applyMatrix4(mm).toArray());
    });
    // (what juts far out of the thing's own outline is a rope, a light, a shadow: not its shape)
    const f = L.B.foot,
      r = Math.hypot(f.hx, f.hy + (f.ver || 0)) + 0.5,
      // (a thing of today: its shapes lie where it was built, not round a middle of their own)
      Q = L.frei ? P3 : P3.filter(p => Math.hypot(p[0], p[2]) < r && p[1] > -0.2);
    if (PUNKTE.size > 30) PUNKTE.clear();
    PUNKTE.set(e.k, { g: L.group, n: L.group.children.length, P: Q.length > 7 ? Q : null });
    return Q.length > 7 ? Q : null;
  }
  const _v = new THREE.Vector3();
  function umriss(e) {
    const Bd = GGGEIST.bild(),
      Q = punkte(e);
    if (Q) {
      const g = e.gruppe || GB3D.LIVE.get(e.c.id).group,
        W = [];
      for (const p of Q) {
        _v.fromArray(p).applyMatrix4(g.matrixWorld).project(cam);
        if (_v.z > 1) return fuss(e, Bd);
        W.push([((_v.x + 1) / 2) * Bd.W, ((1 - _v.y) / 2) * Bd.H]);
      }
      return rund(W);
    }
    // (a phone has given its shapes back to the graphics card: the box round the thing)
    const W = kante3(e, Bd);
    return W ? rund(W) : fuss(e, Bd);
  }
  // the corners of the box round what stands there, in the picture – or null (it lies, a plant, one stands in it)
  function kante3(e, Bd) {
    if (!e.it || e.art === 'form' || e.liegt || !(e.heute || GB3D.LIVE.get(e.c.id))) return null;
    const f = e.B.foot,
      fa = e.B.facts,
      z = e.heute ? boden(e.x, e.y) : GB3D.LIVE.get(e.c.id).gz,
      P3 = kasten(
        e.it,
        fa.klein ? [-f.hx, f.hx, -f.hy, f.hy + f.ver] : f.roof,
        z,
        z + Math.max(0.3, fa.klein ? e.B.o.h || fa.first || 1 : fa.first || e.B.o.h || 1)
      ),
      W = P3.map(q => RN.punkt(RN.szene(q[0], q[1], q[2]), Bd.V, Bd.P, Bd.W, Bd.H));
    return W.every(Boolean) ? W : null;
  }
  function rund(W) {
    // a hair's breadth round it
    const H = R.huelle(W),
      m = H.reduce((s, q) => [s[0] + q[0] / H.length, s[1] + q[1] / H.length], [0, 0]);
    return RN.pfad(
      H.map(q => {
        const l = Math.hypot(q[0] - m[0], q[1] - m[1]) || 1;
        return [q[0] + ((q[0] - m[0]) / l) * 4, q[1] + ((q[1] - m[1]) / l) * 4];
      })
    );
  }
  // (drawn anew when the view or the thing has moved)
  function linie(e) {
    const m = cam.matrixWorld.elements,
      k = [e.k, m[0], m[2], m[6], m[12], m[13], m[14], e.it ? e.it.x + ',' + e.it.y + ',' + e.it.az : ''].join();
    if (S.linie && S.linie.k === k) return S.linie.v;
    const v = umriss(e),
      Z = v.match(/-?[\d.]+,-?[\d.]+/g) || [];
    // (its box in the picture: the plate stands beside it)
    let box = null;
    for (const s of Z) {
      const [x, y] = s.split(',').map(Number);
      box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y];
    }
    S.linie = { k, v, box };
    return v;
  }
  // its outline on the ground (what lies, a plant, a thing one stands too close to)
  function fuss(e, Bd, o) {
    const it = e.it && Object.assign({}, e.it, o || {});
    if (!it) {
      const q = o || (e.heute ? e : GPLAN.state.items[e.c.id]);
      return q ? GGGEIST.spur(RN.kreis(q.x, q.y, Math.min(1.2, Math.max(0.25, e.gross / 2)), 28), Bd) : '';
    }
    const f = e.B.foot;
    // (V65: whoever stands in a meadow is in the middle of its line: only what is seen as a whole has one)
    if (f.form) return e.gross > 7 && !o ? '' : GGGEIST.spur(GBREGELN.grundriss(it, e.B), Bd, null);
    return GGGEIST.spur(
      GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy + f.ver]),
      Bd,
      e.B.facts.flaeche ? null : boden(it.x, it.y)
    );
  }

  // ---------------- offering ----------------
  // a table and what belongs to it: the ids that go along
  function gedeck(it, B) {
    if (!istTisch(it)) return [];
    const L = [];
    for (const q of GBAU.state.items) {
      if (q === it || Math.hypot(q.x - it.x, q.y - it.y) > 4) continue;
      const Q = GBAU.built(q);
      if (!Q || !Q.facts.klein || Q.facts.flaeche) continue;
      L.push({
        id: q.id,
        x: q.x,
        y: q.y,
        sitz: istSitz(q),
        hx: Q.foot.hx,
        hy: Q.foot.hy,
        auf: !istSitz(q) && Q.foot.hx < 0.4 && Q.foot.hy < 0.4,
      });
    }
    return R.gedeck({ x: it.x, y: it.y, hx: B.foot.hx, hy: B.foot.hy }, L);
  }
  const stuehle = ids => ids.filter(i => istSitz(ding(i) || {})).length;
  function tafel(e) {
    const g = e.it && e.art === 'ding' ? gedeck(e.it, e.B) : [],
      name = R.mitStuehlen(e.name, stuehle(g)),
      tun = (e.tun = nutzen(e)),
      T = [];
    if (tun) T.push(taste('E', esc(tun.charAt(0).toLowerCase() + tun.slice(1))));
    if (freieMaus()) T.push(taste('Klick', 'wählen'));
    else {
      if (e.fest) T.push('<span class="gg-zf-t">steht schon im Boden</span>');
      else if (!e.nurWeg) T.push(taste('Klick', wortE(e)));
      if (!e.fest && !e.nurWeg && T.length < 2 && !e.oben && e.art !== 'pflanze') T.push(taste('R', 'drehen'));
      if (!e.fest && T.length < 3 && !tun) T.push(taste('Entf', 'wegnehmen'));
    }
    return `<b>${esc(name)}</b><span class="gg-zf-ts">${T.join('')}</span>`;
  }
  // (what lies there today, a terrace, a fireplace, is not put somewhere like a chair)
  const wortE = e => (e.heute && e.liegt ? 'versetzen' : R.wort(e.art));
  // the plate with buttons of a phone
  function tafelFinger(T) {
    const e = T.e,
      B = [];
    if (T.tun) B.push(`<button type="button" class="pri" data-zf="tun">${esc(T.tunWort)}</button>`);
    if (!e.fest) {
      if (!e.nurWeg)
        B.push(
          `<button type="button"${T.tun ? '' : ' class="pri"'} data-zf="nehmen">${{ umstellen: 'Umstellen', umpflanzen: 'Umpflanzen', versetzen: 'Versetzen' }[wortE(e)] || 'Form ändern'}</button>`
        );
      if (!e.oben && !e.nurWeg && e.art !== 'pflanze') B.push('<button type="button" data-zf="dreh">Drehen</button>');
      // (its sign alone: with „Hinsetzen“ before it all four stand in one row on a small phone. Where it is all one can do, in words)
      B.push(
        e.nurWeg
          ? '<button type="button" class="pri" data-zf="weg">Wegnehmen</button>'
          : `<button type="button" class="bild" data-zf="weg" title="Wegnehmen" aria-label="Wegnehmen">${GG.ic('trash', 20)}</button>`
      );
    }
    const g = e.it && e.art === 'ding' ? gedeck(e.it, e.B) : [];
    return `<b>${esc(R.mitStuehlen(e.name, stuehle(g)))}</b><span class="gg-zf-ts">${B.join('') || 'steht schon im Boden'}</span>`;
  }
  const RUHT = 0.14; // s
  function biete(dt) {
    S.acc += dt;
    const nah = S.da || (S.ang && S.ang.k);
    if (S.acc < (nah ? 0.066 : 0.1)) return;
    const t = S.acc,
      b = S.blick,
      n = { x: P.x, y: P.y, yaw: P.yaw, pitch: P.pitch, mx: S.maus.x, my: S.maus.y };
    S.acc = 0;
    S.blick = n;
    if (!b) return;
    const v = Math.hypot(n.x - b.x, n.y - b.y) / t,
      w =
        Math.hypot(R.dreh(b.yaw, n.yaw), n.pitch - b.pitch) / t +
        (freieMaus() ? Math.hypot(n.mx - b.mx, n.my - b.my) / 14 / t : 0);
    S.ruhe = R.ruht(S.ruhe, { v, w, dt: t });
    const frei = !finger() && (!freieMaus() || (S.maus.auf && !S.druck));
    let e = S.unter || null;
    // (a moment of rest first: an eye that wanders on asks for nothing)
    if (S.ruhe.r < RUHT || !frei) e = null;
    else {
      const k = [
        n.x,
        n.y,
        n.yaw,
        n.pitch,
        HUD.LOCK.on,
        n.mx,
        n.my,
        CAM3.cur,
        GBAU.state.items.length,
        S.da ? 1 : 0,
      ].join();
      if (k !== S.schau) {
        S.schau = k;
        e = meint(false);
      }
    }
    S.unter = e;
    S.ang = R.angebot(S.ang, {
      k: e ? e.k : '',
      // (a pointer is laid on a thing on purpose: a large crown, a house need no longer than a chair)
      nach: !e ? 0 : freieMaus() && !e.liegt ? R.NACH : e.nach || R.NACH,
      still: S.ruhe.still && frei,
      dt: t,
      schon: Math.min(S.ruhe.r, RUHT + t),
    });
    const da = S.ang.da ? (e && e.k === S.ang.da ? e : S.da) : null;
    if ((da && da.k) !== (S.da && S.da.k)) markDirty();
    S.da = da;
    GGGRIFF.S.fass = da ? { c: da.c, name: da.name, p: [da.it ? da.it.x : 0, da.it ? da.it.y : 0, 0] } : null;
  }

  // ---------------- taking ----------------
  const siteDinge = () => (GPLAN.site ? GPLAN.site() : null);
  // the adviser about one thing at one place; what it stood in before is no new objection
  function frage(it, x, y, az, ids) {
    const Z = window.GGZONEN;
    S.n.geprueft++;
    if (Z && Z.stufe) return Z.stufe(it.typ, it.o, az, x, y, ids);
    const rest = [];
    for (const q of GBAU.state.items) if (!ids.includes(q.id)) rest.push(Object.assign({}, q, { B: GBAU.built(q) }));
    return RN.pruefe(
      { typ: it.typ, x, y, az, B: GBAU.built(it) },
      rest.filter(q => q.B),
      siteDinge(),
      {}
    );
  }
  // a chair does not stand in the bed, a table not in the pond (the adviser says nothing about small things in areas)
  const SITZT = it => istTisch(it) || istSitz(it) || kat(it) === 'schlafen';
  function liegtIn(it, x, y, az, ids) {
    if (!SITZT(it)) return '';
    const w = GBAU.built(it).foot,
      // nine points of its outline: a corner may touch the edge, a third of it stands in the flowers
      P9 = [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => [i * 0.85 * w.hx, j * 0.85 * w.hy])),
      F9 = P9.map(q => GBREGELN.corners({ x, y, az }, [q[0], q[0], q[1], q[1]])[0]);
    for (const q of GBAU.state.items) {
      if (ids.includes(q.id) || Math.abs(q.x - x) > 14 || Math.abs(q.y - y) > 14) continue;
      const beet = /^(beet-frei|stauden|gemuese)$/.test(q.typ),
        teich = /^(teich|wasserlauf)/.test(q.typ);
      if (!beet && !teich) continue;
      const B = GBAU.built(q),
        f = B && B.foot;
      if (!f) continue;
      const U = f.form ? GBREGELN.grundriss(q, B) : GBREGELN.corners(q, [-f.hx, f.hx, -f.hy, f.hy]);
      if (F9.filter(p => GBREGELN.inP(p, U)).length > 2) return beet ? 'steht im Beet' : 'steht im Wasser';
    }
    return '';
  }
  // where the companions of a table come to stand when it stands at (x, y) in direction az
  function mitOrt(h, q, x, y, az) {
    const a = rad(R.dreh(h.az0, az)),
      c = Math.cos(a),
      s = Math.sin(a);
    return [x + q.dx * c + q.dy * s, y - q.dx * s + q.dy * c, R.norm(q.az + az - h.az0)];
  }
  function passt(h, x, y, az = h.az) {
    if (Math.hypot(x - h.x0, y - h.y0) < 0.06 && Math.abs(R.dreh(az, h.az0)) < 1.5) return { lv: 0, text: '', k: '' };
    if (h.heu) return HEU.passt(h, x, y, az);
    if (h.c.art === 'pflanze') {
      const RU = GPLAN.RULES,
        j = GPLAN.year();
      try {
        const W = RU.check({ items: [{ id: h.pid, x, y, jahr: j, st: 'geplant' }] }, GPLAN.data.db, siteDinge(), {
            year: j,
            age: 10,
            light: false,
          }),
          a = RN.stufePflanze(W, h.name);
        return a.lv > 1 && h.k0.has(a.k) ? { lv: 1, text: '', k: '' } : a;
      } catch (e) {
        return { lv: 0, text: '', k: '' };
      }
    }
    let best = { lv: 0, text: '', k: '' };
    const pruef = (it, px, py, paz, mit) => {
      const im = liegtIn(it, px, py, paz, h.ids),
        a = im ? { lv: 2, text: im, k: im } : frage(it, px, py, paz, h.ids);
      if (a.lv > 1 && h.k0.has(a.k)) return;
      if (a.lv > best.lv) best = { lv: a.lv, text: (mit ? 'ein Stuhl: ' : '') + a.text, k: a.k };
    };
    pruef(h.it, x, y, az);
    for (const q of h.mit) {
      if (best.lv > 1) break;
      const it = ding(q.id);
      if (it && istSitz(it)) pruef(it, ...mitOrt(h, q, x, y, az), true);
    }
    return best;
  }
  // o: { allein: a table without its chairs, zeiger: [x, y] it is pulled by the free mouse, finger: by a finger }
  function nimm(c, o = {}) {
    if (!S.an || S.hand || !c) return false;
    if (S.heim) angekommen();
    const heu = HEU.von(c) ? HEU.lage(c) : null,
      l = heu || (HEU.von(c) ? null : GGGRIFF.lage(c));
    if (!l || l.nurWeg) return false;
    S.nach = S.tipp = null;
    const pf = c.art === 'pflanze' ? GPLAN.data && GPLAN.data.db && GPLAN.data.db.byId.get(l.pid) : null,
      name = heu ? heu.name : c.art === 'bau' ? l.B.facts.name : pf ? M.fullName(pf) : '';
    if (l.fest) {
      sage(`${name || 'Das'} steht schon im Boden. Im Pflanzplan lässt sich das ändern.`, 5000);
      return false;
    }
    const it = heu ? heu.it : c.art === 'bau' ? ding(c.id) : null,
      w = heu ? { art: heu.art } : it ? wesen(it, l.B.facts) : { art: 'pflanze' };
    if (w.oben) return form(c);
    const f = it ? l.B.foot : null,
      halb = it ? Math.hypot(f.hx, f.hy + (f.ver || 0)) * (w.art === 'haus' ? 1 : 0.8) : 0.3,
      mit = it && !heu && w.art === 'ding' && !o.allein ? gedeck(it, l.B).map(ding).filter(Boolean) : [],
      gz = boden(l.x, l.y),
      h = {
        c: { art: c.art, id: c.id },
        art: w.art,
        it,
        B: l.B,
        pid: l.pid || null,
        name: R.mitStuehlen(name, stuehle(mit.map(q => q.id))),
        mit: mit.map(q => ({ id: q.id, dx: q.x - l.x, dy: q.y - l.y, az: q.az, x0: q.x, y0: q.y })),
        ids: [c.id, ...mit.map(q => q.id)],
        // where it stood, where it is wanted (z), where it may stand (o), where it is seen (s)
        x0: l.x,
        y0: l.y,
        az0: l.az,
        az: l.az,
        z: [l.x, l.y],
        o: { x: l.x, y: l.y, lv: 0, text: '' },
        s: [l.x, l.y, l.az],
        ok: [l.x, l.y],
        M: R.mass(halb),
        W: { d: 0, dr: 0, t: 0 },
        los: false,
        fest: false,
        von: { yaw: P.yaw, pitch: P.pitch, x: P.x, y: P.y },
        v: [0, 0],
        zuletzt: { yaw: P.yaw, pitch: P.pitch, x: P.x, y: P.y },
        zeiger: null,
        finger: !!o.finger,
        k0: new Set(),
        gross: Math.max(0.6, halb * 2),
        heu,
      };
    // what the adviser had against its place already is no reason against the next one
    if (heu) HEU.greif(h);
    else if (it) {
      const a = frage(it, l.x, l.y, l.az, h.ids);
      if (a.lv > 1) h.k0.add(a.k);
      const im = liegtIn(it, l.x, l.y, l.az, h.ids);
      if (im) h.k0.add(im);
    }
    if (o.zeiger) {
      // pulled by the mouse: the point that was grasped stays under the pointer
      const st = strahl(o.zeiger),
        q = o.griff || RN.ebene(st.o, st.d, gz + 0.3) || [l.x, l.y];
      h.zeiger = { px: o.zeiger, z: q[2] != null && o.griff ? q[2] : gz + 0.3, dx: l.x - q[0], dy: l.y - q[1] };
    } else if (h.finger) {
      const p = aufSeite([l.x, l.y, gz]);
      h.zeiger = { px: p || [cv.clientWidth / 2, cv.clientHeight * 0.6], z: null, dx: 0, dy: 0 };
    }
    S.hand = h;
    S.da = S.ang = null;
    S.unter = null;
    GGGRIFF.S.fass = null;
    GGGRIFF.S.hand = {
      c: h.c,
      name: h.name,
      az: h.az,
      a: heu
        ? { art: c.art, id: c.id, hand: c.id }
        : c.art === 'bau'
          ? { art: 'bau', id: l.typ, o: l.o, hand: c.id }
          : { art: 'pflanze', id: l.pid, hand: c.id },
    };
    S.n.genommen++;
    // one does not bump into the place it stood at
    if (it && !heu) GB3D.traegt(h.ids);
    if (G() && G().sel) G().waehle(null);
    document.body.dataset.ggtraegt = '1';
    safe(() => SFX.pick());
    if (joy.active || keys.size) MOTION.lastMove = jetzt();
    markDirty(true);
    return true;
  }
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };

  // ---------------- carrying ----------------
  function trage(dt) {
    const h = S.hand,
      ich = [P.x, P.y],
      u = h.zuletzt;
    let tx = h.z[0],
      ty = h.z[1];
    // (a phone: walking with the circle takes it along as well)
    if (h.finger && !h.los && R.los(h.von, P)) h.los = true;
    if (h.zeiger) {
      const Z = h.zeiger,
        st = strahl(Z.px),
        q = Z.z != null ? RN.ebene(st.o, st.d, Z.z) : RN.bodenpunkt(st.o, st.d, KERN.ground, { max: 60 }),
        a = q
          ? [q[0] + Z.dx, q[1] + Z.dy]
          : [
              P.x + Math.sin(Math.atan2(st.d[0], st.d[1])) * h.M.fern,
              P.y + Math.cos(Math.atan2(st.d[0], st.d[1])) * h.M.fern,
            ],
        d = Math.hypot(a[0] - P.x, a[1] - P.y),
        soll = Math.max(h.M.nah, Math.min(Math.max(h.M.fern, Math.hypot(h.x0 - P.x, h.y0 - P.y)), d)),
        k = d > 0.01 ? soll / d : 1;
      // (a finger that only rests leaves it where it is)
      if (!h.finger || h.los) {
        tx = P.x + (a[0] - P.x) * k;
        ty = P.y + (a[1] - P.y) * k;
        if (h.finger && Math.abs(k - 1) > 1e-3) Z.px = aufSeite([tx, ty]) || Z.px;
      }
    } else {
      const st = strahl(null),
        hit = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: h.M.fern * 1.7 }),
        hd = hit ? Math.hypot(hit[0] - P.x, hit[1] - P.y) : null,
        // from over the shoulder the look meets the ground a little beside the way one faces: near one's feet that counts less
        q = hit ? Math.max(0, Math.min(1, (hd - 0.8) / 1.6)) : 0,
        az = P.yaw + (hit ? R.dreh(P.yaw, kompass(ich, hit)) * q : 0);
      h.W = R.weite(h.W.d ? h.W : { d: hd || h.M.nah, dr: Math.hypot(h.z[0] - P.x, h.z[1] - P.y), t: 0 }, hd, h.M, dt);
      const n = { yaw: P.yaw, pitch: P.pitch, x: P.x, y: P.y };
      if (!h.los && R.los(h.von, n, h.fest)) {
        h.los = true;
        h.v = [R.dreh(az, kompass(ich, h.z)), Math.hypot(h.z[0] - P.x, h.z[1] - P.y) - h.W.d];
      }
      if (h.los) {
        h.v = R.folge(h.v, Math.hypot(R.dreh(u.yaw, P.yaw), P.pitch - u.pitch), Math.hypot(P.x - u.x, P.y - u.y));
        const a = rad(az + h.v[0]),
          d = Math.max(h.M.nah, Math.min(h.M.fern + 1.5, h.W.d + h.v[1]));
        tx = P.x + Math.sin(a) * d;
        ty = P.y + Math.cos(a) * d;
      }
    }
    h.zuletzt = { yaw: P.yaw, pitch: P.pitch, x: P.x, y: P.y };
    const frei = !!S.alt,
      kq = tx.toFixed(2) + ',' + ty.toFixed(2) + ',' + h.az + ',' + frei + ',' + h.fest;
    if (kq !== h.kq) {
      h.kq = kq;
      h.z = [tx, ty];
      let w = [tx, ty];
      h.tor = null;
      if (h.heu || h.c.art === 'pflanze') w = GBLAGE.rund(tx, ty, v => Math.round(v * 20) / 20);
      else if (h.los && !h.fest) {
        const q = GGGRIFF.ort({ art: 'bau', id: h.it.typ, o: h.it.o }, tx, ty, h.az, h.c.id, frei, true);
        w = [q[0], q[1]];
        h.tor = GGGRIFF.S.torIn || null;
        h.azOrt = q[2] != null ? q[2] : null;
      }
      const az = h.azOrt != null && h.los && !h.fest ? h.azOrt : h.az;
      if (!h.w || Math.hypot(w[0] - h.w[0], w[1] - h.w[1]) > 0.004 || az !== h.wz) {
        h.w = w;
        h.wz = az;
        h.S = {};
      }
    }
    // the place it gets there: at once when it fits, else the search goes on a few milliseconds a frame. What is in the way is known at once and said at once
    if (h.S && !h.S.fertig) {
      const bis = jetzt() + 4,
        fuehrt = h.tor && h.tor.zaun;
      if (fuehrt) h.S.fertig = { x: h.w[0], y: h.w[1], lv: 0, text: '', weg: 0 };
      const r = suche(h, () => jetzt() < bis);
      h.S.t = (h.S.t || 0) + dt;
      // (a long search: a place that is right already will do for the moment, at once when the thing lags far behind the look)
      const vor = r.offen && r.vorerst,
        weg = q => Math.hypot(q.x - h.w[0], q.y - h.w[1]);
      if (vor && (h.S.t > 0.12 || weg(vor) + 0.5 < weg(h.o))) h.o = vor;
      if (!r.offen) {
        h.o = r;
        h.ok = r.lv < 2 ? [r.x, r.y] : h.ok;
        h.grund = r.lv > 1 ? R.grund(r.text) : '';
        markDirty();
      }
    }
    // why it stands beside the place one looks at (not for a hand's breadth, not in passing)
    const eng = h.S && h.S.hier && h.S.hier.lv > 1 && h.o.lv < 2 && Math.hypot(h.o.x - h.w[0], h.o.y - h.w[1]) > 0.22;
    h.eng = eng ? (h.eng || 0) + dt : 0;
    h.dort = eng && h.eng > 0.25 ? R.dort(R.grund(h.S.hier.text)) : '';
    zeigeAn(h, dt);
  }
  const suche = (h, zeit) =>
    h.S.fertig ||
    R.platz(
      h.w,
      (x, y) => {
        // (nor behind a house, where nobody sees it)
        const v = hausVor([x, y], h.it, h.heu ? h.c.id : null);
        return v ? { lv: 2, text: 'überschneidet sich mit ' + v, k: 'hinter' } : passt(h, x, y, h.wz);
      },
      h.S,
      Object.assign(
        { war: h.ok, zeit },
        // (moved by the arrows it stands where they put it)
        h.fest ? { r: 0.25 } : { r: 1.9, ich: [P.x, P.y, h.M.nah] }
      )
    );
  // the thing where it is seen: most of the way in a twelfth of a second
  function zeigeAn(h, dt, ganz) {
    const s = h.s,
      t = [h.o.x, h.o.y, h.wz != null ? h.wz : h.az],
      n = ganz ? t : [R.weich(s[0], t[0], dt), R.weich(s[1], t[1], dt), R.weichAz(s[2], t[2], dt)];
    if (Math.hypot(n[0] - t[0], n[1] - t[1]) < 0.002 && Math.abs(R.dreh(n[2], t[2])) < 0.1) n.splice(0, 3, ...t);
    if (h.pflanzeSpaeter && jetzt() - h.gepflanzt > 70) stelle(h, s[0], s[1], s[2]);
    const steht = Math.hypot(n[0] - s[0], n[1] - s[1]) < 5e-4 && Math.abs(R.dreh(n[2], s[2])) < 0.02;
    // its shadow follows a few times a second, and once more when it rests (drawing the shadows costs more than drawing the thing)
    const k = n.map(v => v.toFixed(2)).join();
    if (k !== h.schatten && (steht || jetzt() - (h.schattenT || 0) > 260)) {
      h.schatten = k;
      h.schattenT = jetzt();
      markDirty(true);
    }
    if (steht) return false;
    h.s = n;
    stelle(h, n[0], n[1], n[2]);
    MOTION.lastMove = jetzt();
    return true;
  }
  function stelle(h, x, y, az) {
    if (h.heu) {
      // (a house, a tree with all its leaves: some twenty times a second is enough for the eye)
      const t = jetzt(),
        s = t - (h.schattenH || 0) > 260;
      h.pflanzeSpaeter = t - (h.gepflanzt || 0) <= (h.art === 'ding' ? 12 : 45);
      if (!h.pflanzeSpaeter) {
        h.gepflanzt = t;
        if (s) h.schattenH = t;
        HEU.stelle(h, x, y, az, s);
        S.msHeu = +(jetzt() - t).toFixed(2);
      }
    } else if (h.c.art === 'pflanze') {
      // (the planner draws its plants together: a dozen times a second is enough for the eye, the ring on the ground goes along at once)
      const t = jetzt();
      h.pflanzeSpaeter = t - (h.gepflanzt || 0) <= 70;
      if (!h.pflanzeSpaeter) {
        h.gepflanzt = t;
        GPLAN.halte(h.c.id, x, y);
      }
    } else {
      GB3D.move(h.c.id, x, y, az);
      for (const q of h.mit) GB3D.move(q.id, ...mitOrt(h, q, x, y, az));
    }
    markDirty();
  }

  // ---------------- putting down, not after all ----------------
  const einzahl = h => (h.art === 'pflanze' ? 'Hier wächst es weiter.' : 'Steht.');
  function satzNach(h) {
    const z = finger() ? 'Der Pfeil oben nimmt es zurück.' : 'Strg+Z nimmt es zurück.',
      l = h.heu;
    if (!l || !(l.baum || l.nachbar)) return `${einzahl(h)} ${z}`;
    // (a tree of today and what is the neighbours' stand there for every draft, as from above. A grown tree: said once how it is in reality)
    const alt = l.baum && !l.strauch && l.hoch > 4 && !S.gesagt.has('altbaum');
    if (alt) S.gesagt.add('altbaum');
    return 'Steht jetzt hier, in jedem Entwurf. ' + (alt ? 'In echt pflanzt man lieber einen jungen Baum.' : z);
  }
  function hin() {
    const h = S.hand;
    if (!h) return false;
    // the search is still on: to its end now
    if (h.S && !h.S.fertig) {
      const r = suche(h);
      h.o = r;
      h.grund = r.lv > 1 ? R.grund(r.text) : '';
    }
    if (h.o.lv > 1) {
      // it says so once more, a little louder
      h.stups = jetzt();
      seite().nein.classList.remove('stups');
      void D.nein.offsetWidth;
      D.nein.classList.add('stups');
      return false;
    }
    const az = h.wz != null ? h.wz : h.az,
      x = h.o.x,
      y = h.o.y,
      bewegt = Math.hypot(x - h.x0, y - h.y0) > 0.004 || Math.abs(R.dreh(az, h.az0)) > 0.05;
    legeWeg();
    if (!bewegt) {
      steh(h);
      return true;
    }
    const tor = h.tor;
    if (h.heu) HEU.hin(h, x, y, az);
    else
      GGGRIFF.einSchritt(h.art === 'pflanze' ? 'Umpflanzen' : 'Umstellen', () => {
        if (h.c.art === 'pflanze') GPLAN.moveTo(h.c.id, x, y);
        else if (tor) GGGRIFF.torZiehe(h.c.id, tor, x, y, az);
        else {
          GBAU.setze(h.c.id, { x, y, az });
          for (const q of h.mit) {
            const [mx, my, ma] = mitOrt(h, q, x, y, az);
            if (ding(q.id)) GBAU.setze(q.id, { x: mx, y: my, az: ma });
          }
        }
      });
    if (h.it && !h.heu) GB3D.traegt(null);
    GGGRIFF.S.letzte = h.c.art === 'pflanze' ? 'pflanze' : 'bau';
    S.n.hin++;
    S.nach = { c: h.c, h, rest: 3 };
    safe(() => SFX.drop());
    sage(satzNach(h), h.heu ? 5200 : 3200, false, () => {
      const l = HEU.von(h.c) ? HEU.eintrag(h.c) : GGGRIFF.lage(h.c);
      return !!l && (Math.hypot(l.x - h.x0, l.y - h.y0) > 0.004 || Math.abs(R.dreh(l.az != null ? l.az : l.it ? l.it.az : 0, h.az0)) > 0.05); // prettier-ignore
    });
    KERN.emit('gg:abgelegt', { art: h.c.art, id: h.c.id, x, y, az });
    markDirty(true);
    return true;
  }
  // the hands are empty again (whatever becomes of the thing)
  function legeWeg() {
    const h = S.hand;
    S.hand = null;
    GGGRIFF.S.hand = null;
    document.body.dataset.ggtraegt = '';
    if (h && h.c.art === 'pflanze') GPLAN.halte(null);
    S.schau = '';
    S.acc = 0;
    male();
    markDirty(true);
  }
  // it stands where the plan has it: the group and its doors, and then what one bumps into
  function steh(h) {
    if (h.heu) return void HEU.lass(h);
    if (h.c.art !== 'bau') return;
    for (const id of h.ids) if (ding(id)) GGGRIFF.stelleZurueck(id);
    GB3D.traegt(null);
  }
  // back to where it was: it goes there by itself, quickly
  function doch(sofort) {
    const h = S.hand;
    if (!h) return false;
    S.n.doch++;
    legeWeg();
    const weit = Math.hypot(h.s[0] - h.x0, h.s[1] - h.y0);
    if (sofort || h.c.art === 'pflanze' || weit < 0.02) steh(h);
    else {
      h.o = { x: h.x0, y: h.y0, lv: 0 };
      h.wz = h.az0;
      S.heim = { h, t: 0 };
    }
    markDirty(true);
    return true;
  }
  function angekommen() {
    const q = S.heim;
    S.heim = null;
    if (q) steh(q.h);
  }

  // ---------------- turning, pushing, taking away ----------------
  // what is in the hand
  function dreh(n, step = 15) {
    const h = S.hand;
    if (!h || !h.it) return false;
    let az = RN.drehe(h.az, n, step);
    // a direction of the neighbours close by (along the wall, along the fence) is what one means
    const mz = window.GGMASSE;
    if (step === 15 && !h.heu && mz && mz.rasteWinkel)
      safe(() => {
        const r = mz.rasteWinkel(Object.assign({}, h.it, { x: h.o.x, y: h.o.y }), az, { still: true, tol: 4 });
        if (r && r.art && Number.isFinite(r.az) && Math.abs(R.dreh(az, r.az)) < 4.5) az = r.az;
      });
    h.az = GBLAGE.azRund(az);
    h.azOrt = null;
    GGGRIFF.S.hand.az = h.az;
    h.kq = '';
    markDirty();
    return true;
  }
  // the arrows: ten centimetres at a time; the thing stays there until one looks well away from it or walks on
  function rueck(k) {
    const h = S.hand,
      d = R.schub(k, P.yaw, GBLAGE.achse);
    if (!h || !d) return false;
    h.fest = true;
    h.los = false;
    h.von = { yaw: P.yaw, pitch: P.pitch, x: P.x, y: P.y };
    h.z = [h.o.x + d[0], h.o.y + d[1]];
    if (h.zeiger) h.zeiger = Object.assign(h.zeiger, { px: aufSeite(h.z) || h.zeiger.px, dx: 0, dy: 0, z: null });
    h.kq = '';
    markDirty();
    return true;
  }
  // a thing that stands (looked at, or put down a moment ago) turned or pushed in its place – with the step before it when it was put down just now
  function aendere(c, neu, name) {
    if (HEU.von(c)) return aendereHeute(c, neu);
    const it = c.art === 'bau' ? ding(c.id) : GPLAN.state.items[c.id];
    if (!it) return false;
    const N = S.nach && key(S.nach.c) === key(c) ? S.nach : null,
      l = GGGRIFF.lage(c),
      B = c.art === 'bau' ? l.B : null,
      mit = c.art === 'bau' && !(N && !N.h.mit.length) ? gedeck(it, B).map(ding).filter(Boolean) : [],
      h = {
        c,
        it: c.art === 'bau' ? it : null,
        pid: l.pid,
        name: '',
        x0: l.x,
        y0: l.y,
        az0: l.az,
        az: l.az,
        k0: new Set(),
        ids: [c.id, ...mit.map(q => q.id)],
        mit: mit.map(q => ({ id: q.id, dx: q.x - l.x, dy: q.y - l.y, az: q.az })),
      };
    if (h.it) {
      const a = frage(it, l.x, l.y, l.az, h.ids);
      if (a.lv > 1) h.k0.add(a.k);
    }
    const z = neu(l),
      r = R.platz([z.x, z.y], (x, y) => passt(h, x, y, z.az), {}, { r: name === 'Drehen' ? 0.8 : 0.001 });
    if (r.lv > 1) {
      sage(`Geht hier nicht: ${R.grund(r.text)}.`, 3000, true);
      return false;
    }
    GGGRIFF.einSchritt(name, () => {
      if (c.art === 'pflanze') GPLAN.moveTo(c.id, r.x, r.y);
      else {
        GBAU.setze(c.id, { x: r.x, y: r.y, az: z.az });
        for (const q of h.mit) {
          const [mx, my, ma] = mitOrt(h, q, r.x, r.y, z.az);
          GBAU.setze(q.id, { x: mx, y: my, az: ma });
        }
      }
    });
    const g = G();
    if (N && g && g.verlauf.verbinde) g.verlauf.verbinde();
    S.nach = { c, h: N ? N.h : h, rest: 3 };
    S.schau = '';
    markDirty(true);
    return true;
  }
  function aendereHeute(c, neu) {
    const l = HEU.lage(c),
      N = S.nach && key(S.nach.c) === key(c) ? S.nach : null;
    if (!l || l.nurWeg) return false;
    const h = { c, heu: l, it: l.it, x0: l.x, y0: l.y, az0: l.az, az: l.az, k0: new Set(), ids: [], mit: [] },
      z = neu(l);
    HEU.greif(h);
    const r = R.platz([z.x, z.y], (x, y) => passt(h, x, y, z.az), {}, { r: z.az !== l.az ? 0.8 : 0.001 });
    if (r.lv > 1) {
      sage(`Geht hier nicht: ${R.grund(r.text)}.`, 3000, true);
      return false;
    }
    if (!HEU.hin(h, r.x, r.y, z.az)) return false;
    const g = G();
    if (N && g && g.verlauf.verbinde) g.verlauf.verbinde();
    S.nach = { c, h: N ? N.h : h, rest: 3 };
    S.schau = '';
    markDirty(true);
    return true;
  }
  const wende = (c, grad, laut) => {
    if (HEU.von(c)) {
      const e = HEU.eintrag(c);
      return !!e && !!e.it && !e.nurWeg && e.art !== 'pflanze' && aendere(c, l => ({ x: l.x, y: l.y, az: R.norm(l.az + grad) }), 'Drehen') && (laut || true); // prettier-ignore
    }
    const it = c && c.art === 'bau' ? ding(c.id) : null;
    if (!it || wesen(it, GBAU.built(it).facts).oben) return false;
    return aendere(c, l => ({ x: l.x, y: l.y, az: GBLAGE.azRund(R.norm(l.az + grad)) }), 'Drehen') && (laut || true);
  };
  const schiebe = (c, k) => {
    const d = R.schub(k, P.yaw, GBLAGE.achse);
    return !!d && aendere(c, l => ({ x: l.x + d[0], y: l.y + d[1], az: l.az }), 'Rücken');
  };
  function weg(c) {
    if (HEU.von(c)) return wegHeute(c);
    const l = GGGRIFF.lage(c);
    if (!l || l.fest) return false;
    const pf = c.art === 'pflanze' ? GPLAN.data.db.byId.get(l.pid) : null,
      name = c.art === 'bau' ? l.B.facts.name : pf ? M.fullName(pf) : 'Das';
    if (S.hand) {
      const h = S.hand;
      legeWeg();
      steh(h);
    }
    if (c.art === 'bau') GBAU.remove(c.id);
    else GPLAN.remove(c.id);
    const rest = GPLAN.state.items.length;
    GGGRIFF.S.letzte = c.art;
    S.da = S.ang = S.nach = S.tipp = null;
    S.unter = null;
    GGGRIFF.S.fass = null;
    S.schau = '';
    sage(`${name} ist weg. ${finger() ? 'Der Pfeil oben holt es zurück.' : 'Strg+Z holt es zurück.'}`, 4200, false, () => (c.art === 'bau' ? !ding(c.id) : GPLAN.state.items.length === rest)); // prettier-ignore
    markDirty(true);
    return true;
  }

  // what stands there today: gone in this draft, a neighbour's thing or tree in every one
  function wegHeute(c) {
    const e = HEU.eintrag(c);
    if (!e) return false;
    if (S.hand) {
      const h = S.hand;
      legeWeg();
      steh(h);
    }
    const w = HEU.weg(c);
    if (!w) return false;
    S.da = S.ang = S.nach = S.tipp = null;
    S.unter = null;
    GGGRIFF.S.fass = null;
    S.schau = '';
    const z = finger() ? 'Der Pfeil oben holt es zurück.' : 'Strg+Z holt es zurück.';
    sage(`${e.name} ist weg${w === 'ueberall' ? ', in jedem Entwurf' : ''}. ${z}`, 4600, false, () => !HEU.gibt(c));
    markDirty(true);
    return true;
  }

  // ---------------- beds, meadows, ways, hedges, ponds: from above, and back to the very place ----------------
  function form(c) {
    const it = c && c.art === 'bau' ? ding(c.id) : null,
      g = G();
    if (!it || !GGANSICHT.geh) return false;
    const B = GBAU.built(it),
      f = B.foot,
      gross = Math.max(f.hx, f.hy) * 2,
      W = { id: c.id, x: P.x, y: P.y, feet: P.feet, yaw: P.yaw, pitch: P.pitch, lock: HUD.LOCK.on, seit: jetzt() };
    S.da = S.ang = S.tipp = S.nach = null;
    S.unter = null;
    GGGRIFF.S.fass = null;
    HUD.unlock();
    // (calm, too: the bed and its points, no windows – whoever has them shown from above has them again when one is back)
    W.nur = !!(window.GGNUR && !window.GGNUR.an);
    GGANSICHT.geh('vogel', { x: it.x, y: it.y, r: Math.max(9, gross * 1.5) });
    if (P.mode !== 'orbit') return false;
    // one keeps the direction one looked in, and sees the ground well from above: the flight ends in the view as it is now (gg/gg_ansicht.js)
    P.az = R.norm(W.yaw + 180);
    P.el = 52;
    P.r = Math.max(9, Math.min(34, gross * 1.45 + 5));
    P.tgt = [it.x, it.y, boden(it.x, it.y) + 0.4];
    S.form = W;
    if (g) g.waehle('bau', c.id);
    else GBAU.select(c.id);
    seite();
    markDirty(true);
    if (!S.gesagt.has('form')) {
      S.gesagt.add('form');
      sage(finger() ? 'Zieh an den Punkten.' : 'Zieh an den Punkten. E bringt dich zurück an deinen Platz.', 5200);
    }
    return true;
  }
  function zurueck() {
    const W = S.form;
    if (!W) return false;
    S.form = null;
    const g = G();
    if (g) g.waehle(null);
    else GBAU.select(0);
    if (W.nur === 'an' && window.GGNUR && window.GGNUR.an) window.GGNUR.setze(false);
    GGANSICHT.geh('fuss', { x: W.x, y: W.y, yaw: W.yaw, fokus: null });
    if (P.mode === 'walk') {
      P.x = W.x;
      P.y = W.y;
      P.feet = W.feet;
      P.yaw = P.body = W.yaw;
      P.pitch = W.pitch;
    }
    sage('');
    if (W.lock) safe(() => HUD.lockNow());
    markDirty(true);
    return true;
  }

  // ---------------- the quiet line at the bottom ----------------
  // gilt: does it still hold? (taken back: „Steht.“, „ist weg.“ is over)
  function sage(t, ms = 4000, rot, gilt) {
    seite();
    S.satz = t ? { t, rest: ms / 1000, rot: !!rot, gilt: gilt || null, seit: 0 } : null;
    male();
  }
  // The first times on foot: how one goes and looks round, one line where the bar full of things was (Falko, 1.1.2027, 19:20: „diese inventarartige Ansicht … braucht es nicht für diese Art von
  // Objekten“), until one has done both. Three times at most
  const FUSS = 'pav-gg-fuss-v2',
    LEHRE = { n: null, x: 0, y: 0, yaw: 0, weg: 0, dreh: 0, t: 0, an: false, genug: false },
    lehre = () => [taste('Pfeiltasten', 'gehen'), taste('Ziehen oder zwei Finger', 'umsehen'), taste('Klick', 'wählen')]; // prettier-ignore
  function lehrt(dt) {
    const Q = LEHRE;
    if (Q.n === null) Q.n = safe(() => +SAVE.get(FUSS) || 0, 9);
    // (not over a window that is open: there one reads something else)
    const an =
      !Q.genug &&
      Q.n < 3 &&
      freieMaus() &&
      !S.hand &&
      !S.satz &&
      !GGGRIFF.armiert() &&
      !PLAY.seated() &&
      !(window.GGFENSTER && window.GGFENSTER.offen().length) &&
      // (… nor over the button that switches off what is on, nor under the card with a tip)
      ['ggwerk', 'ggtipp'].every(n => (document.getElementById(n) || { hidden: true }).hidden);
    if (an && !Q.an) Object.assign(Q, { x: P.x, y: P.y, yaw: P.yaw });
    if (an !== Q.an) ((Q.an = an), male());
    if (!an) return;
    Q.t += dt;
    Q.weg += Math.min(0.5, Math.hypot(P.x - Q.x, P.y - Q.y));
    Q.dreh += Math.min(20, Math.abs(((P.yaw - Q.yaw + 540) % 360) - 180));
    Object.assign(Q, { x: P.x, y: P.y, yaw: P.yaw });
    const kann = Q.weg > 2.5 && Q.dreh > 45;
    if (!kann && Q.t < 40) return;
    Object.assign(Q, { n: kann ? 9 : Q.n + 1, an: false, genug: true });
    safe(() => SAVE.set(FUSS, Q.n));
    male();
  }
  const ZEILE = () => {
    const h = S.hand;
    if (h.zeiger && !h.finger) return [taste('Loslassen', 'hinstellen'), taste('Esc', 'doch nicht')];
    if (!h.it || h.art === 'pflanze') return [taste('Klick', 'hier pflanzen'), taste('Rechtsklick', 'doch nicht')];
    return [taste('Klick', 'hinstellen'), taste('Mausrad', 'drehen'), taste('Rechtsklick', 'doch nicht')];
  };
  function male() {
    if (!S.an && !D.tafel) return;
    const h = S.hand || (S.heim && S.heim.h),
      d = h || S.da || S.tipp || S.satz || S.form || S.wahl || LEHRE.an ? seite() : D.tafel ? D : null;
    if (!d) return;
    let u = '',
      r = '',
      kl = '';
    const an = zuFuss() || !!S.form;
    if (S.hand) {
      const Bd = GGGEIST.bild(),
        e = { it: h.it, B: h.B, c: h.c, gross: h.gross };
      r = fuss(e, Bd, { x: h.s[0], y: h.s[1], az: h.s[2] });
      kl = h.o.lv > 1 ? 'nein' : 'ja';
      if (h.o.lv > 1 || h.dort) {
        // (under it; on a phone over it: below are the circle one walks with and the buttons)
        const F = finger(),
          f = h.B && h.B.facts,
          hoch = !F ? 0 : f ? (f.klein && h.B.o.h) || f.first || 1 : 1.2,
          p = RN.punkt(RN.szene(h.s[0], h.s[1], boden(h.s[0], h.s[1]) + hoch), Bd.V, Bd.P, Bd.W, Bd.H),
          x = p ? Math.max(130, Math.min(Bd.W - 130, p[0])) : Bd.W / 2,
          y = p ? Math.max(F ? 150 : 96, Math.min(Bd.H - (F ? 290 : 150), p[1] + (F ? -56 : 26))) : Bd.H / 2 + 30;
        setze(d.nein, 'html:nein', esc(h.o.lv > 1 ? h.grund || 'hier geht es nicht' : h.dort));
        if (d.nein.classList.contains('sanft') !== h.o.lv < 2) d.nein.classList.toggle('sanft', h.o.lv < 2);
        setze(d.nein, 'x:nein', `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,0)`);
      }
    } else if (S.tipp && an) {
      u = linie(S.tipp.e);
      setze(d.tafel, 'html:tafel', tafelFinger(S.tipp));
    } else if (S.da && an && !(S.wahl && S.wahl.k === S.da.k)) {
      u = linie(S.da);
      if (!S.da.html || jetzt() - S.da.ht > 180) {
        S.da.html = tafel(S.da);
        S.da.ht = jetzt();
      }
      setze(d.tafel, 'html:tafel', S.da.html);
    } else if (S.wahl && an) {
      u = linie(S.wahl);
      kl = 'wahl';
    }
    setze(d.u, 'd:u', u);
    setze(d.r, 'd:r', r);
    setze(d.g, 'c:g', kl);
    const zeigt = an && !S.hand && (S.tipp || (S.da && !(S.wahl && S.wahl.k === S.da.k)));
    if (zeigt) {
      // under the thing (its line), so that it covers nothing of it; where there is no room over it, else under the crosshair. The free mouse: under the pointer
      const W = stage.clientWidth,
        H = stage.clientHeight,
        q = stage.getBoundingClientRect(),
        K = S.linie && S.linie.box,
        hoch = d.tafel.offsetHeight || 66,
        unten = H - (finger() ? 236 : S.satz ? 204 : 156);
      let x = W / 2,
        y = H / 2 + 30;
      if (!S.tipp && freieMaus()) {
        x = S.maus.x - q.left;
        y = S.maus.y - q.top + 26;
      } else if (K) {
        x = S.tipp ? (K[0] + K[2]) / 2 : Math.max(K[0], Math.min(K[2], W / 2));
        if (K[3] + 12 + hoch < unten) y = Math.max(H * 0.3, K[3] + 12);
        else if (K[1] - 14 - hoch > 74) y = K[1] - 14 - hoch;
        else y = unten - hoch;
      }
      const halb = (d.tafel.offsetWidth || 260) / 2 + 10;
      x = Math.max(halb, Math.min(W - halb, x));
      y = Math.max(74, Math.min(unten - hoch, y));
      // (what E does with something else close by stands in the game's own button: beside it, not on it)
      const b = !S.tipp && !S.da.tun && $('doorbtn'),
        br = b && b.getClientRects().length ? b.getBoundingClientRect() : null;
      if (br && br.width && y < br.bottom - q.top + 6 && y + hoch > br.top - q.top - 6) {
        const l = br.left - q.left - 10,
          r = br.right - q.left + 10;
        if (x + halb - 10 > l && x - halb + 10 < r)
          x = l - halb + 10 > halb ? l - halb + 10 : Math.min(W - halb, r + halb - 10);
      }
      setze(d.tafel, 'x:tafel', `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,0)`);
    }
    zeig(d.tafel, zeigt);
    if (d.tafel.classList.contains('finger') !== !!S.tipp) d.tafel.classList.toggle('finger', !!S.tipp);
    zeig(d.nein, !!S.hand && (h.o.lv > 1 || !!h.dort));
    const z =
      S.hand && !h.finger
        ? ZEILE().join('')
        : S.satz
          ? `<span>${esc(S.satz.t)}</span>`
          : LEHRE.an && an
            ? lehre().join('')
            : '';
    if (z) setze(d.zeile, 'html:zeile', z);
    zeig(d.zeile, !!z && (an || P.mode === 'orbit'));
    if (d.zeile.classList.contains('oben') !== !!S.form) d.zeile.classList.toggle('oben', !!S.form);
    zeig(d.unten, !!S.hand && h.finger);
    if (S.hand && h.finger) {
      const p = !h.it || h.art === 'pflanze';
      for (const b of d.unten.querySelectorAll('.gg-zf-rund')) b.hidden = p;
      d.unten.querySelector('.pri').classList.toggle('nein', h.o.lv > 1);
    }
    const oben = !!S.form && P.mode === 'orbit';
    zeig(d.heim, oben);
    if ((document.body.dataset.ggform === '1') !== oben) {
      if (oben) document.body.dataset.ggform = '1';
      else delete document.body.dataset.ggform;
    }
    // (the game's own button waits only while the plate says the same)
    const m = zeigt ? (S.tipp ? 'tipp' : S.da.tun ? 'da' : '') : '';
    if ((document.body.dataset.ggzf || '') !== m) document.body.dataset.ggzf = m;
  }

  // ---------------- every frame ----------------
  function takt(dt) {
    if (!S.an) return;
    try {
      const fuss = zuFuss();
      // (what was put down a moment ago, the sentence at the bottom: a slow machine gives as much time as a fast one)
      if (S.nach && (S.nach.rest -= dt) <= 0) S.nach = null;
      if (S.satz && S.satz.gilt && (S.satz.seit += dt) > 0.2) {
        S.satz.seit = 0;
        if (!safe(S.satz.gilt, false)) S.satz.rest = 0;
      }
      if (S.satz && (S.satz.rest -= dt) <= 0) {
        S.satz = null;
        male();
      }
      if (S.heim) {
        const q = S.heim;
        q.t += dt;
        if (q.t > 0.32 || !zeigeAn(q.h, dt * 1.4)) angekommen();
      }
      if (S.form && P.mode !== 'orbit') {
        S.form = null;
        male();
      } else if (S.form && S.form.nur === true && G() && G().ansichtNow() === 'vogel') {
        // (the workplace has noticed that one is above: now its windows step aside, and the bed is chosen again)
        S.form.nur = 'an';
        const id = S.form.id;
        G().waehle(null);
        window.GGNUR.setze(true);
        G().waehle('bau', id);
      }
      if (S.hand) {
        // the thing is gone (undone, another draft), another view: the hands are empty
        const h = S.hand,
          da = h.heu ? HEU.gibt(h.c) : h.c.art === 'bau' ? ding(h.c.id) === h.it : !!GPLAN.state.items[h.c.id];
        if (!da) {
          legeWeg();
          steh(h);
        } else if (!fuss) doch(true);
        else {
          applyCam();
          kante(h, dt);
          trage(dt);
        }
        return void male();
      }
      if (!fuss || besetzt() || GGGRIFF.armiert()) {
        // (nor does the line about walking: another view, a window, a card in hand)
        if (LEHRE.an) ((LEHRE.an = false), male());
        if (S.da || S.tipp || S.wahl || (S.ang && S.ang.k)) {
          S.da = S.tipp = S.wahl = S.ang = null;
          S.unter = null;
          GGGRIFF.S.fass = null;
          male();
        }
        S.blick = null;
        S.schau = '';
        // (its sentence does not go along into „Genießen“ or into the plan)
        if (S.satz && !fuss && !S.form) {
          S.satz = null;
          male();
        }
        return;
      }
      applyCam();
      HEU.warm();
      biete(dt);
      lehrt(dt);
      // what was chosen with the free mouse keeps its line
      const g = G(),
        s = g && g.sel && (g.sel.art === 'bau' || g.sel.art === 'pflanze' || HEU.von(g.sel)) && !HUD.LOCK.on ? { art: g.sel.art, id: g.sel.id } : null; // prettier-ignore
      S.wahl = s ? eintrag(s) : null;
      if (S.tipp && !eintrag(S.tipp.c)) S.tipp = null;
      if (S.da || S.tipp || S.wahl || S.satz || (D.tafel && (!D.tafel.hidden || D.last['d:u']))) male();
    } catch (e) {
      if (!S.fehler) {
        S.fehler = String((e && e.stack) || e);
        console.warn('GGZUFUSS', e);
      }
    }
  }
  // the entry of one thing by its name
  function eintrag(c) {
    if (HEU.von(c)) return HEU.eintrag(c);
    if (c.art === 'bau') {
      const it = ding(c.id),
        B = it && GBAU.built(it);
      if (!B) return null;
      const w = wesen(it, B.facts);
      return {
        c,
        k: key(c),
        it,
        B,
        art: w.art,
        oben: !!w.oben,
        liegt: w.liegt,
        name: B.facts.name,
        gross: Math.max(B.foot.hx, B.foot.hy) * 2,
      };
    }
    const it = GPLAN.state.items[c.id],
      p = it && GPLAN.data.db.byId.get(it.id);
    return p
      ? { c, k: key(c), art: 'pflanze', name: M.fullName(p), fest: it.st === 'gepflanzt' || !!it.sch, gross: 1.2 }
      : null;
  }

  // ---------------- the mouse ----------------
  const imBild = e => e.target === cv;
  function lass(e) {
    // the game does not get this click (game/input.js would open or use what lies there) – and hears that the pointer is up
    e.stopPropagation();
    try {
      cv.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, bubbles: true }));
    } catch (er) {}
  }
  function onDown(e) {
    if (!S.an || !zuFuss()) return;
    const touch = !!e.pointerType && e.pointerType !== 'mouse';
    if (touch) return fingerAb(e);
    if (HUD.LOCK.on) {
      if (S.hand) {
        e.stopPropagation();
        e.preventDefault();
        if (e.button === 0) hin();
        else if (e.button === 2) doch();
        return;
      }
      if (e.button !== 0 || !bereit()) return;
      applyCam();
      const st = strahl(null);
      if (tuer(st)) return;
      const q = gemeint();
      if (!q) return void heutiges();
      e.stopPropagation();
      e.preventDefault();
      nimm(q.c, { allein: e.shiftKey });
      return;
    }
    if (!imBild(e)) return;
    if (S.hand) {
      // (put down by letting go; a click takes it as well when it was taken with a key)
      e.stopPropagation();
      if (e.button === 2) doch();
      else if (!S.druck && e.button === 0) hin();
      return;
    }
    if (e.button !== 0 || !bereit()) return;
    if (window.GGEINR && window.GGEINR.faengt && window.GGEINR.faengt(e)) return;
    S.maus.x = e.clientX;
    S.maus.y = e.clientY;
    S.maus.auf = S.maus.je = true;
    applyCam();
    const st = strahl([e.clientX, e.clientY]);
    if (tuer(st)) return;
    const q = gemeint();
    if (!q) {
      if (G() && G().sel && !GGGRIFF.wirdFangen()) S.leer = { x: e.clientX, y: e.clientY };
      return;
    }
    // let go at once it is chosen. Pulled it moves if it was chosen before; otherwise one only looks round, whatever lies under the pointer (the same rule as in the bird's view, gg/gg_griff.js)
    const sel = GGGRIFF.gewaehlt(),
      gewaehlt = !!sel && sel.art === q.c.art && String(sel.id) === String(q.c.id);
    S.druck = { x: e.clientX, y: e.clientY, e: q, zieht: false, schaut: !gewaehlt };
    S.da = null;
    if (!gewaehlt) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (er) {}
  }
  function onMove(e) {
    if (!S.an) return;
    if (e.pointerType && e.pointerType !== 'mouse') return fingerZieht(e);
    if (HUD.LOCK.on) return;
    S.maus.auf = imBild(e) || !!S.druck;
    S.maus.x = e.clientX;
    S.maus.y = e.clientY;
    S.maus.je = true;
    const d = S.druck;
    if (!d) return;
    if (e.buttons === 0) return void onUp(e);
    if (d.schaut) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) d.zieht = true;
      return;
    }
    e.stopPropagation();
    if (!d.zieht && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) {
      d.zieht = true;
      if (d.e.oben || d.e.fest || d.e.nurWeg) return;
      applyCam();
      nimm(d.e.c, { zeiger: [d.x, d.y], allein: e.shiftKey });
    }
    if (S.hand && S.hand.zeiger) {
      S.hand.zeiger.px = [e.clientX, e.clientY];
      S.alt = !!e.altKey;
      MOTION.lastMove = jetzt();
      markDirty();
    }
  }
  function onUp(e) {
    if (!S.an) return;
    if (e.pointerType && e.pointerType !== 'mouse') return fingerAuf(e);
    const d = S.druck,
      leer = S.leer;
    S.druck = S.leer = null;
    if (!d) {
      if (leer && Math.hypot(e.clientX - leer.x, e.clientY - leer.y) < 5 && G() && G().sel) G().waehle(null);
      return;
    }
    // (one has looked round: what lay under the pointer stays as it is)
    if (d.schaut && d.zieht) return void (d.e.oben || d.e.fest || d.e.nurWeg || GGGRIFF.sagEs());
    lass(e);
    if (S.hand && S.hand.zeiger) {
      applyCam();
      trage(0.05);
      if (!hin()) {
        const g = S.hand && S.hand.grund;
        doch();
        if (g) sage(`Zurück an seinen Platz: ${g}.`, 3600, true);
      }
      return;
    }
    if (d.zieht) return void (d.e.oben && form(d.e.c)); // (given up under way with Esc: nothing is chosen)
    GGGRIFF.waehle(d.e.c);
    markDirty();
    // (the first times: what one does with it now)
    if (d.schaut && !d.e.oben && !d.e.fest && !d.e.nurWeg && (S.gewaehltN = (S.gewaehltN || 0) + 1) < 3) {
      const k = d.e.k;
      sage('Jetzt ziehen: Es kommt mit. R dreht, Entf nimmt es weg.', 6000, false, () => !!S.wahl && S.wahl.k === k);
    }
  }
  // the browser took the pointer away (a gesture of its own, another window): what was pulled goes back. (Not the one lass() sends to the game.)
  function onCancel(e) {
    if (!S.an || !e.isTrusted) return;
    S.finger = S.druck = null;
    if (S.hand && S.hand.zeiger && !S.hand.finger) doch();
  }
  function onWheel(e) {
    if (!S.an || !S.hand || e.ctrlKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const dl =
        (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) *
        (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1),
      t = jetzt();
    if (t - (S.radT || 0) > 300) S.rad = 0;
    S.radT = t;
    S.rad = (S.rad || 0) + dl;
    const n = Math.trunc(S.rad / 50);
    if (n) {
      S.rad -= n * 50;
      dreh(Math.sign(n), e.shiftKey ? 5 : 15);
    }
  }
  // something of today farther away than one's hand reaches, or the house one stands in: the mouse is told once, a finger always (a tap is never answered with silence)
  function heutiges(px) {
    const B = window.GGBEST;
    if (!B || !B.getroffen || !HEU.an()) return false;
    const r = cv.getBoundingClientRect(),
      q = safe(() => B.getroffen({ clientX: px ? px[0] : r.left + r.width / 2, clientY: px ? px[1] : r.top + r.height / 2 }), null), // prettier-ignore
      e = q && q.art !== 'baum' ? HEU.eintrag(q) : null;
    if (!e || (e.nachbar && !px)) return false;
    // (near enough: a moment later it offers itself)
    if (!px && S.K.some(k => k.k === e.k)) return false;
    const drin = e.art === 'haus' && hausInnen(e),
      was = 'fern:' + q.art;
    if (!px && (drin || S.gesagt.has(was))) return false;
    S.gesagt.add(was);
    const w = e.nurWeg ? 'wegnehmen' : wortE(e);
    sage(
      drin ? `${e.name}: Von draußen lässt sich das ${w}.` : `${e.name}: Geh näher heran, dann lässt sich das ${w}.`,
      4600
    );
    return true;
  }
  const hausInnen = e =>
    (e.raeume || []).some(r => GBREGELN.inP([P.x, P.y], GBREGELN.corners({ x: r.c[0], y: r.c[1], az: r.az }, [-r.hx, r.hx, -r.hy, r.hy]))); // prettier-ignore

  // ---------------- a phone ----------------
  function fingerAb(e) {
    if (!GGFINGER.tippt(e) || !imBild(e)) return;
    if (S.hand) {
      // anywhere on the picture: the thing goes with the finger, it does not lie under it
      e.stopPropagation();
      S.finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (er) {}
      return;
    }
    S.finger = { tipp: true, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
  }
  function fingerZieht(e) {
    const f = S.finger,
      h = S.hand;
    if (!f || f.tipp || f.id !== e.pointerId || !h || !h.zeiger) return;
    e.stopPropagation();
    const r = cv.getBoundingClientRect(),
      px = h.zeiger.px;
    h.los = true;
    h.fest = false;
    px[0] = Math.max(r.left + r.width * 0.08, Math.min(r.right - r.width * 0.08, px[0] + (e.clientX - f.x)));
    px[1] = Math.max(r.top + 90, Math.min(r.bottom - 60, px[1] + (e.clientY - f.y)));
    f.x = e.clientX;
    f.y = e.clientY;
    MOTION.lastMove = jetzt();
    markDirty();
  }
  // held at the edge of the picture the view turns along (a phone's picture is narrow)
  function kante(h, dt) {
    if (!h.finger || !S.finger || S.finger.tipp) return;
    const r = cv.getBoundingClientRect(),
      u = (h.zeiger.px[0] - r.left) / Math.max(1, r.width),
      k = u < 0.16 ? (u - 0.16) / 0.08 : u > 0.84 ? (u - 0.84) / 0.08 : 0;
    if (k) look(Math.max(-1, Math.min(1, k)) * 46 * dt, 0);
  }
  function fingerAuf(e) {
    const f = S.finger;
    S.finger = null;
    if (!f || f.id !== e.pointerId) return;
    if (!f.tipp) return void e.stopPropagation();
    if (!bereit() || GGFINGER.mehr || Math.hypot(e.clientX - f.x, e.clientY - f.y) > 9 || e.timeStamp - f.t > 600)
      return;
    applyCam();
    const st = strahl([e.clientX, e.clientY]);
    if (tuer(st)) return;
    // the finger is broader than the pointer: what lies counts at once, it was meant
    const da = S.da;
    S.da = null;
    const m = [S.maus.x, S.maus.y, S.maus.auf],
      q = tippAuf([e.clientX, e.clientY]);
    [S.maus.x, S.maus.y, S.maus.auf] = m;
    S.da = da;
    if (!q) {
      if (S.tipp) {
        S.tipp = null;
        lass(e);
        male();
      } else if (heutiges([e.clientX, e.clientY])) lass(e);
      return;
    }
    lass(e);
    if (S.tipp && S.tipp.c.art === q.c.art && S.tipp.c.id === q.c.id) S.tipp = null;
    else {
      const a = nutzbar(q);
      S.tipp = { c: q.c, e: q, tun: a ? a.id : null, tunWort: a ? GGGENREIN.kurz(wortVon(a)) : '' };
    }
    male();
  }
  function tippAuf(px) {
    const st = strahl(px),
      g = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: 16 }),
      K = umgebung(st, g);
    gesehen(K, st);
    for (let L = K, i = 0; i < 6; i++) {
      const j = R.waehle(L, { tief: -60, weit: 8 });
      if (j < 0) return null;
      if (L[j].liegt || !verdeckt(L[j])) return L[j];
      L = L.filter((q, k) => k !== j);
    }
    return null;
  }
  // what one can do with it from where one stands
  function nutzbar(e) {
    let best = null,
      bd = 1e9;
    for (const a of PLAY.candidates()) {
      const w = wortVon(a);
      if (!w || !GGGENREIN.erlaubt(a.id, w) || !gehoert(a, e)) continue;
      const p = typeof a.pos === 'function' ? a.pos() : a.pos,
        d = Math.hypot(p[0] - P.x, p[1] - P.y);
      if (d < (typeof a.r === 'function' ? a.r() : a.r) + 1.2 && d < bd) [best, bd] = [a, d];
    }
    return best;
  }

  // ---------------- keys ----------------
  // what they mean now: the thing in the hand, the one put down a moment ago, the one looked at, the one chosen with the free mouse
  // which thing a key means: what one looks at; for the arrows (nur) and while one looks at nothing else what was put down a moment ago
  const ziel = nur => {
    if (S.nach && (nur || !S.da)) return S.nach.c;
    if (S.da) return S.da.c;
    if (S.tipp) return S.tipp.c;
    const g = G(),
      s = g && g.sel;
    return s && !HUD.LOCK.on && (s.art === 'bau' || s.art === 'pflanze' || HEU.von(s))
      ? { art: s.art, id: s.id }
      : null;
  };
  function tasteAn(e) {
    const k = String(e.key || '').toLowerCase();
    if (k === 'e' && S.form && P.mode === 'orbit') return e.repeat || zurueck();
    if (!zuFuss()) return false;
    if (S.hand) {
      if (k === 'r') return e.repeat || dreh(1, e.shiftKey ? 15 : 90);
      if (k === 'q' || k === 'escape') return doch();
      if (k === 'e' || k === 'enter') return e.repeat || (hin(), true);
      if (k === 'delete' || k === 'backspace') return weg(S.hand.c);
      if (/^arrow/.test(k)) return rueck(k);
      return false;
    }
    if (!bereit()) return false;
    const c = ziel(/^arrow/.test(k));
    if (k === 'escape') {
      if (S.tipp) return ((S.tipp = null), male(), true);
      const g = G();
      if (g && g.sel && !HUD.LOCK.on) return (g.waehle(null), true);
      return false;
    }
    if (!c) return false;
    if (k === 'r') return e.repeat || wende(c, e.shiftKey ? 15 : 90, true) || true;
    if (k === 'delete' || k === 'backspace') return !e.repeat && weg(c);
    // (the arrows walk. Only where the mouse is caught, and W A S D do that, they push what was put down a moment ago or chosen)
    if (/^arrow/.test(k) && HUD.LOCK.on && (S.nach || !S.da)) return schiebe(c, k) || true;
    return false;
  }
  const TASTEN = [
    'e',
    'enter',
    'r',
    'q',
    'escape',
    'delete',
    'backspace',
    'arrowup',
    'arrowdown',
    'arrowleft',
    'arrowright',
  ];
  function onKey(e) {
    if (e.key === 'Alt' && S.hand) {
      // with something in the hand Alt lets it stand free (nothing catches it); the mouse stays caught – there is nothing to click now
      e.preventDefault();
      e.stopImmediatePropagation();
      S.alt = true;
      S.hand.kq = '';
      return;
    }
    if (S.rahmen && G()) return; // (the frame hands its keys over: GG.taste)
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement || {}).tagName) || e.ctrlKey || e.metaKey)
      return;
    if (TASTEN.includes(String(e.key).toLowerCase()) && tasteAn(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  function onKeyUp(e) {
    if (e.key !== 'Alt' || !S.alt) return;
    e.preventDefault();
    S.alt = false;
    if (S.hand) S.hand.kq = '';
  }
  // Esc lets go of the caught mouse before the page hears the key: the thing goes back (another window in front: it stays in the hand)
  function onLock() {
    if (S.an && S.hand && !S.hand.zeiger && !document.pointerLockElement && document.hasFocus()) doch();
    const g = G();
    if (S.an && document.pointerLockElement && g && g.sel && P.mode === 'walk') g.waehle(null);
  }

  // ---------------- the mode starts and ends ----------------
  const HOEREN = [
    [window, 'pointerdown', onDown, true],
    [window, 'pointermove', onMove, true],
    [window, 'pointerup', onUp, true],
    [window, 'pointercancel', onCancel, true],
    [window, 'wheel', onWheel, { capture: true, passive: false }],
    [window, 'contextmenu', e => (S.hand || S.heim) && e.preventDefault(), true],
    [window, 'keydown', onKey, true],
    [window, 'keyup', onKeyUp, true],
    [document, 'pointerlockchange', onLock, false],
  ];
  let off = null;
  function an() {
    if (S.an) return;
    S.an = true;
    for (const [z, t, f, o] of HOEREN) z.addEventListener(t, f, o);
    off = KERN.tick(takt, 'gg/gg_zufuss');
  }
  function aus() {
    if (!S.an) return;
    if (S.hand) doch(true);
    if (S.heim) angekommen();
    S.an = false;
    for (const [z, t, f, o] of HOEREN) z.removeEventListener(t, f, o);
    if (off) off();
    off = null;
    S.ruhe = S.ang = S.da = S.nach = S.form = S.tipp = S.druck = S.satz = S.wahl = S.unter = S.blick = null;
    S.schau = '';
    PUNKTE.clear();
    for (const k of ['tafel', 'zeile', 'nein', 'unten', 'heim', 'g']) if (D[k]) D[k].remove();
    for (const k of Object.keys(D)) delete D[k];
    document.body.dataset.ggzf = document.body.dataset.ggtraegt = '';
    delete document.body.dataset.ggform;
  }
  const folge = () => (GGGRIFF.an ? an() : aus());
  // (after gg/gg_griff.js, whose handlers of the same events came first)
  KERN.on('gbau:modus', folge);
  KERN.on('gg:modus', folge);
  KERN.on('gbau:geaendert', () => ((S.schau = ''), PUNKTE.clear()));
  (window.GGQ = window.GGQ || []).push(g => {
    S.rahmen = true;
    for (const k of TASTEN) g.taste(k, e => !!tasteAn(e), { wenn: () => S.an });
    if (g.hilfe && g.hilfe.zeile) {
      const T = t => `<span class="gg-key">${t}</span>`;
      g.hilfe.zeile({
        id: 'verschieben-fuss',
        order: 20,
        ansicht: ['fuss'],
        was: 'Umstellen',
        wie: 'Erst anklicken, dann ziehen: Es kommt mit. Loslassen stellt es hin, Esc legt es zurück.',
        finger: 'Tipp auf ein Ding, dann „Umstellen“: Zieh irgendwo auf dem Bild, es wandert mit.',
      });
      g.hilfe.zeile({
        id: 'fein-fuss',
        order: 21,
        ansicht: ['fuss'],
        was: 'Drehen, weg',
        wie: `${T('R')} dreht, was du angeklickt hast oder worauf du zeigst, ${T('Entf')} nimmt es weg.`,
        finger: '',
      });
    }
  });
  return {
    S,
    nimm,
    hin,
    doch,
    dreh,
    rueck,
    weg,
    wende: (c, g) => wende(c, g, true),
    form,
    zurueck,
    sieb,
    meint,
    male,
    get an() {
      return S.an;
    },
    get traegt() {
      return !!S.hand;
    },
    // how much farther than usual E reaches just now (game/play.js pick)
    get weiter() {
      return S.weiter || 0;
    },
    get da() {
      return S.da ? { art: S.da.c.art, id: S.da.c.id, name: S.da.name, was: S.da.art } : null;
    },
  };
})();
window.GGZUFUSS = GGZUFUSS;
