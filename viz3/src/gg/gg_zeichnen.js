// ===================== natur-wege 4: free forms drawn by hand and changed by their points (GGZEICHNEN) =====================
// Falko, 22.12.2026: „die Kieswege sollen rund sein können … also Rundungen sollen integriert werden, beziehungsweise sich ergeben, auch beim Ziehen der
// Wege“. Every type with frei: 'linie' | 'flaeche' (gb_mehr_formen.js) is drawn here – nothing to register: arming it (a card of the library, GBAU.arm,
// GG.arm) starts the tool, in the plan, in the Vogelblick and on foot:
//   · mouse held down: the line follows and calms itself; let go, and it stands there – one step of „Rückgängig“. A closed form closes by itself.
//   · or click by click: every click a point, double click or Eingabe ends, Rücktaste takes the last one back, Esc gives up. (A click and then a stroke: both.)
//   · afterwards, while it is chosen: its points are handles. Drag one; drag the small dot between two of them (or the line itself): a new point;
//     Entf takes the chosen one out; Alt + click makes a corner sharp or round; the two squares at the band change its width.
//   · a way that begins or ends on another one takes hold of its middle and widens there (o.muend); one that ends near a door leads straight up to it
//     and gets a broad step there (o.tuer); Alt: nothing catches.
// For other modules:
//   GGZEICHNEN.starte(typ, o, { b, karte })   arms the type with these options (o.belag, o.rand, …; b: its width in metres) → true
//   GGZEICHNEN.fuer(id)            the free form of a planned thing: { it, T, f, zu, b, lang, punkte: [[x, y, s?] …] in site metres }, or null
//   GGZEICHNEN.setze(id, punkte, { b, o, name })   its line anew through these site points (its box and place follow), one step → true
//   GGZEICHNEN.neu(typ, punkte, o, { b })  a new thing along site points (without the mouse) → id
//   GGZEICHNEN.ruhiger(id) · .geschwungener(id)
//   GGZEICHNEN.fuehrt              true while the tool has the pointer (a free type is armed, a stroke or a point is under way)
//   GGZEICHNEN.eben                a press was its own less than 0.7 s ago (gg/gg_ansicht.js: the double click that ended a line does not walk there)
//   GGZEICHNEN.tueren              the doors a way may lead up to
//   GGZEICHNEN.faengt(e)           will this press be its own (gg/gg_griff.js asks before it takes a thing)
//   GGZEICHNEN.S                   its state (tests)
// What is drawn over the picture is one group in the layer of gg/gg_geist.js, written only when the pointer or the camera moved; while a stroke is under way
// the scene is not drawn anew at all – that is why the line sticks to the pointer also on a slow machine.
import * as THREE from 'three';
import { BASE, cam, COARSE, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { LAGE } from '../core/gartenrahmen.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { applyCam, topWelt } from '../game/camera.js';
import { cv } from '../game/input.js';
import { HUD } from '../game/hud.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBWEG } from '../gbau/gb_weg.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBSTOSS } from '../gbau/gb_linie_stoss.js'; // natur-linien
import { GBHANGBACH } from '../gbau/gb_hangbach.js'; // planer-gutachten
import { GBAU } from '../gbau/gb_modus.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGGEIST } from './gg_geist.js';
import { GGZREIN as Z } from './gg_zeichnen_rein.js';
export const GGZEICHNEN = (() => {
  const S = {
    an: false,
    typ: null, // the free type armed …
    o: {}, // … with these options (the card's, or those of the thing drawn before)
    b: 1.2, // … and this width
    karte: null,
    merk: {}, // per type: what was drawn last { o, b, karte }
    vor: null, // what starte() asked for, until the arming comes back
    strich: null, // under way: { p: points set, roh: the stroke of the hand, zieht, fang0, fang1, t, x, y }
    druck: null, // the button is down: { x, y, t, gp }
    nahm: -1e9, // when it last took a press
    nach: null, // the band that fades after a line was finished
    fangt: '', // what would take hold of the line's end now: 'tuer' | 'weg' | ''
    maus: { x: 0, y: 0, auf: false, alt: false, gp: null },
    zug: null, // a handle held: { id, wie, i, p, b, p0, b0, los, … }
    wahl: null, // the point chosen: { id, i }
    ueber: null, // what the pointer is over: { wie, i, p }
    gezeichnet: 0, // for the tests
    hinweis: '',
    sel: 0,
    ms: 0,
  };
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    de = (v, n = 1) => v.toFixed(n).replace('.', ','),
    item = id => GBAU.state.items.find(q => q.id === id) || null,
    freiTyp = typ => {
      const T = typ && GBKAT.typ(typ);
      return T && T.frei ? T : null;
    };
  const fremd = () =>
    !!(window.GGMASSE && window.GGMASSE.misst) ||
    !!(window.GGFREI && GGFREI.faengt()) ||
    !!document.body.dataset.ggschau ||
    !!(window.GGANSICHT && window.GGANSICHT.fliegt) ||
    !!(window.GGLUFT && window.GGLUFT.an && !S.typ);
  const sicht = () => (P.mode === 'top' ? 'plan' : P.mode === 'orbit' ? 'vogel' : P.mode === 'walk' ? 'fuss' : '');

  // ---------------- the ground under the pointer ----------------
  const _o = new THREE.Vector3(),
    _d = new THREE.Vector3();
  function boden(x, y, mitte) {
    let nx = 0,
      ny = 0;
    if (!mitte) {
      const r = cv.getBoundingClientRect();
      nx = ((x - r.left) / Math.max(1, r.width)) * 2 - 1;
      ny = -((y - r.top) / Math.max(1, r.height)) * 2 + 1;
    }
    cam.updateMatrixWorld();
    _o.setFromMatrixPosition(cam.matrixWorld);
    _d.set(nx, ny, 0.5).unproject(cam).sub(_o).normalize();
    const o = [_o.x, -_o.z, _o.y],
      d = [_d.x, -_d.z, _d.y];
    if (P.mode === 'top') {
      // (the plan's camera hangs high above: the level plane, then the ground's height there)
      const q = RN.ebene(o, d, 0, 1e5),
        z = q && KERN.ground ? KERN.ground(q[0], q[1]) || 0 : 0,
        w = q && Math.abs(z) > 0.02 ? RN.ebene(o, d, z, 1e5) : q;
      return w ? [w[0], w[1]] : null;
    }
    const h = RN.bodenpunkt(o, d, KERN.ground, {
      max: P.mode === 'walk' ? 40 : 900,
      st: P.mode === 'walk' ? 0.35 : 1,
    });
    return h ? [h[0], h[1]] : null;
  }
  // metres on the ground per pixel at a place of the site
  function mpp(p) {
    if (P.mode === 'top') return SITEPLAN.wpp();
    const c = cam.position,
      z = KERN.ground ? KERN.ground(p[0], p[1]) || 0 : 0;
    return (
      (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(p[0] - c.x, p[1] + c.z, z - c.y)) /
      Math.max(1, cv.clientHeight || 1)
    );
  }

  // ---------------- free forms of the plan ----------------
  function fuer(id) {
    const it = item(id),
      T = it && freiTyp(it.typ);
    if (!T) return null;
    const o = GBKAT.opts(it.typ, it.o),
      f = o.f;
    if (!f) return null;
    return {
      it,
      T,
      o,
      f,
      zu: !!f.zu,
      b: f.b,
      get lang() {
        return GBFORM.laenge(GBFORM.kurve(f.p, f.zu), f.zu);
      },
      punkte: GBFORM.welt(it, f.p),
    };
  }
  const eng = p => p.map(q => (q[2] === 1 ? [q[0], q[1], 1] : [q[0], q[1]]));
  // where a line through site points lies in a thing's frame: { x, y, o: { w, d, f } }
  const lege = (p, zu, b, az) => GBFORM.legen(eng(p), { zu, b, az });
  function setze(id, punkte, x = {}) {
    const F = fuer(id),
      r = F && lege(punkte, F.zu, x.b ?? F.b, F.it.az);
    if (!r) return false;
    return einSchritt(x.name || 'Form geändert', () =>
      GBAU.setze(id, Object.assign({ x: r.x, y: r.y }, x.o || {}, { f: r.o.f, w: r.o.w, d: r.o.d }))
    );
  }
  function neu(typ, punkte, o = {}, x = {}) {
    const T = freiTyp(typ);
    if (!T) return 0;
    if (T.bergab && KERN.ground) punkte = GBHANGBACH.bergab(punkte, KERN.ground); // planer-gutachten: water runs downhill, whichever way it was drawn
    const r = lege(punkte, T.frei === 'flaeche', x.b ?? (T.breit ? T.breit[1] : 1), GBLAGE.lies(90));
    return r ? GBAU.add(typ, r.x, r.y, { az: r.az, o: Object.assign({}, o, r.o), genau: true }) : 0;
  }
  function einSchritt(name, fn) {
    const g = rahmen();
    let r;
    if (g && g.verlauf && g.verlauf.gruppe) g.verlauf.gruppe(name, () => (r = fn()));
    else r = fn();
    return r;
  }
  function form(id, wie) {
    const F = fuer(id);
    if (!F) return false;
    const p = wie(F.punkte, F.zu);
    if (!p) return false;
    S.wahl = null;
    return setze(id, p, { name: 'Linie' });
  }
  const ruhiger = id => form(id, Z.ruhiger),
    geschwungener = id => form(id, (p, zu) => Z.geschwungener(p, zu, id));

  // ---------------- other lines that catch the hand ----------------
  let NACHB = null;
  function nachbarn(typ, ohne = 0) {
    const T = GBKAT.typ(typ);
    if (!T || T.frei !== 'linie') return [];
    if (!NACHB)
      NACHB = GBAU.state.items
        .map(it => {
          const F = freiTyp(it.typ) && GBKAT.typ(it.typ).frei === 'linie' ? fuer(it.id) : null;
          return F
            ? {
                id: it.id,
                gruppe: F.T.gruppe,
                L: GBFORM.kurve(F.punkte, false, 0.3),
                b: F.T.gruppe === 'Hecken und Zäune' ? 0 : F.b,
              }
            : null;
        })
        .filter(Boolean);
    return NACHB.filter(d => d.id !== ohne && d.gruppe === T.gruppe);
  }
  // the doors a way may lead up to: those of the buildings of today (gg/gg_ideen.js finds them, in the garden's drawing) and of the planned ones
  let TUER = null;
  function tueren(typ) {
    if (typ !== 'weg-frei') return [];
    if (TUER) return TUER;
    TUER = [];
    const dazu = (id, p, a) => {
      const l = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1;
      TUER.push({ id, p, v: [(a[0] - p[0]) / l, (a[1] - p[1]) / l] });
    };
    try {
      const q = window.GBIDEEN && GBIDEEN.quelle ? GBIDEEN.quelle().site : null,
        H = window.GPLAN && GPLAN.site ? GPLAN.site().buildings : [];
      // (GPLAN.site() names the pavilion also while there is none: the garden of today is the garage on its slab – Falko, 23.12.: „der große Pavillon ist
      // … nur zur Inspiration“. The garage's door is where it stands today, only as long as it stands there)
      const HEUTE = H.filter(b => b.key !== 'pavillon'),
        garage = !(window.PHASE | 0) && window.GARAGE && !window.GARAGE.off ? window.GARAGE.GAR.alt : null; // natur-haus2: where it stands now
      for (const d of (q && q.doors) || []) {
        const nach = d.key === 'garage' && garage ? garage.toW : LAGE.nach,
          a = nach(d.ax, d.ay);
        let p = nach(d.x, d.y);
        // (a building taken away or moved in the draft has no door here)
        if (d.key === 'garage' ? !garage : !HEUTE.some(b => GBFORM.abstand(b.foot, p[0], p[1]) > -0.9)) continue;
        for (const b of HEUTE)
          if (Math.hypot(p[0] - b.foot[0][0], p[1] - b.foot[0][1]) < 14) p = Z.vorWand(a, p, b.foot);
        dazu('heute:' + d.key, p, a);
      }
    } catch (e) {
      fehler(e);
    }
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it),
        f = B && B.foot;
      if (!f || !f.door || !f.hy) continue;
      const r = GB3D.rotOf(it),
        m = (f.door[0] + f.door[1]) / 2,
        y = f.hy + (f.ver || 0);
      dazu(it.id, GB3D.toSite(r, m, y), GB3D.toSite(r, m, y + 1));
    }
    return TUER;
  }
  // natur-linien: the walls a fence may end at (asked anew when the plan changed, as NACHB)
  let WAND = null;
  const zaunig = typ => (GBKAT.typ(typ) || {}).gruppe === 'Hecken und Zäune',
    waende = () => WAND || (WAND = GBSTOSS.haeuser(GBAU.state.items, GBAU.built));
  function fange(q, typ, ohne, frei) {
    if (frei || !q) return null;
    if (zaunig(typ)) {
      // natur-linien: a fence, a hedge, a wall takes hold of the next one or of a building's wall (gb_linie_stoss.js closes the joint)
      const m = Z.magnet(q, nachbarn(typ, ohne), clamp(mpp(q) * 12, 0.12, 0.8)),
        w = GBSTOSS.wand(q, clamp(mpp(q) * 14, 0.2, 0.8), waende());
      return w && (!m || w.w < m.w) ? w : m;
    }
    return (
      Z.tuer(q, tueren(typ), clamp(mpp(q) * 14, 0.3, 0.8)) ||
      Z.magnet(q, nachbarn(typ, ohne), clamp(mpp(q) * 12, 0.12, 0.8))
    );
  }
  const beide = (a, e) => (a ? (e ? 'beide' : 'anfang') : e ? 'ende' : 'ohne');
  // where an end took hold of the middle of another way it widens: 'ohne' | 'anfang' | 'ende' | 'beide'; before a door lies a broad step
  const muend = (a, e) => beide(a && !a.ende && !a.tuer, e && !e.ende && !e.tuer),
    anTuer = (a, e) => beide(a && a.tuer, e && e.tuer);

  // ---------------- arming ----------------
  function starte(typ, o = {}, x = {}) {
    const T = freiTyp(typ);
    if (!T) return false;
    S.vor = { typ, o: Object.assign({}, o), b: x.b, karte: x.karte || null };
    const g = rahmen();
    if (g && g.arm) g.arm('bau', typ);
    else GBAU.arm(typ);
    if (S.typ !== typ || S.vor) bereit(typ);
    if (g && g.neu) g.neu();
    return S.typ === typ;
  }
  function bereit(typ) {
    const T = freiTyp(typ);
    S.strich = S.druck = TUER = null;
    WAND = null; // natur-linien
    if (!T) {
      if (S.typ) {
        S.typ = null;
        S.karte = null;
        cursor('');
      }
      return;
    }
    const v = S.vor && S.vor.typ === typ ? S.vor : S.merk[typ] || {};
    S.vor = null;
    S.typ = typ;
    S.o = Object.assign({}, v.o || {});
    S.karte = v.karte || null;
    S.b = clamp(v.b || (T.breit ? T.breit[1] : 1), ...(T.breit ? [T.breit[0], T.breit[2]] : [0.1, 8]));
    S.wahl = S.ueber = null;
    if (GBAU.ui.sel) GBAU.select(0);
    male(true);
  }
  function legWeg() {
    S.strich = S.druck = null;
    const g = rahmen();
    if (g && g.arm) g.arm(null);
    else GBAU.arm(null);
    male(true);
  }

  // ---------------- drawing ----------------
  const zuIst = () => (GBKAT.typ(S.typ) || {}).frei === 'flaeche';
  function punktDazu(gp, alt) {
    const zu = zuIst(),
      T = S.strich || (S.strich = { p: [], roh: [], fang0: null, fang1: null });
    // back at the first point: the outline is closed, it is done
    if (zu && T.p.length > 2 && Math.hypot(gp[0] - T.p[0][0], gp[1] - T.p[0][1]) < mpp(gp) * 13) return void fertig();
    const f = zu ? null : fange(gp, S.typ, 0, alt),
      q = f ? f.p : gp;
    if (!T.p.length) T.fang0 = f;
    T.fang1 = f;
    const l = T.p[T.p.length - 1];
    if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.06) T.p.push([q[0], q[1]]);
  }
  function strichEnde(alt) {
    const T = S.strich,
      zu = zuIst();
    T.zieht = false;
    const allein = !T.p.length,
      p = Z.vonHand(T.roh, mpp(T.roh[0]), zu && allein);
    T.roh = [];
    if (!p) {
      if (allein) S.strich = null;
      return;
    }
    if (allein) {
      if (!zu) {
        T.fang0 = fange(p[0], S.typ, 0, alt);
        T.fang1 = fange(p[p.length - 1], S.typ, 0, alt);
        if (T.fang0) p[0] = T.fang0.p.slice(0, 2);
        if (T.fang1) p[p.length - 1] = T.fang1.p.slice(0, 2);
      }
      T.p = p;
      return void fertig();
    }
    T.p.push(...p.slice(1));
  }
  function fertig() {
    const T = S.strich,
      zu = zuIst(),
      typ = S.typ;
    if (!T) return false;
    // natur-flaechen: a double click in one place – the type's own finished outline stands there (another one at every place)
    const TY = GBKAT.typ(typ),
      ort = zu && T.p.length > 0 && T.p.length < 3 && TY.form ? T.p[0] : null;
    if (ort)
      T.p = GBFORM.welt(
        { x: ort[0], y: ort[1], az: GBLAGE.lies(90) },
        TY.form(TY.def, Math.round(Math.abs(ort[0] * 3 + ort[1] * 7))).p
      );
    if (T.p.length < (zu ? 3 : 2)) {
      S.strich = null;
      male(true);
      return false;
    }
    const o = Object.assign({}, S.o),
      m = muend(T.fang0, T.fang1),
      d = anTuer(T.fang0, T.fang1);
    delete o.muend;
    delete o.tuer;
    if (!zu && m !== 'ohne') o.muend = m;
    if (!zu && d !== 'ohne') {
      o.tuer = d;
      if (T.fang1 && T.fang1.tuer) T.p = Z.zurTuer(T.p, 1, T.fang1.tuer);
      if (T.fang0 && T.fang0.tuer) T.p = Z.zurTuer(T.p, 0, T.fang0.tuer);
    }
    S.strich = S.druck = null;
    nachklang();
    const t0 = performance.now(),
      id = neu(typ, T.p, o, { b: S.b });
    S.ms = Math.round(performance.now() - t0);
    if (!id) return false;
    S.gezeichnet++;
    S.merk[typ] = { o: S.o, b: S.b, karte: S.karte };
    const weiter = T.weiter || S.maus.umsch;
    if (!weiter) {
      legWeg();
      const g = rahmen();
      if (g && g.waehle) g.waehle('bau', id);
      else GBAU.select(id);
    }
    const B = GBAU.built(item(id));
    toast(
      B.facts.lang
        ? `${B.facts.name}, ${de(B.facts.lang)} m – die Punkte lassen sich ziehen.`
        : `${B.facts.name}, ${de(B.facts.grund)} m² – die Punkte lassen sich ziehen.`,
      2600
    );
    KERN.emit('gg:gesetzt', { art: 'bau', id: typ, neu: id });
    male(true);
    return true;
  }
  function zurueck() {
    const T = S.strich;
    if (!T) return false;
    T.p.pop();
    T.roh = [];
    T.zieht = false;
    if (!T.p.length) S.strich = null;
    male(true);
    return true;
  }

  // ---------------- the handles of what is chosen ----------------
  const pix = (Bd, q) => {
    const z = KERN.ground ? KERN.ground(q[0], q[1]) || 0 : 0;
    return RN.punkt(RN.szene(q[0], q[1], z + 0.05), Bd.V, Bd.P, Bd.W, Bd.H);
  };
  function gewaehlt() {
    if (S.typ || !GBAU.ui.sel) return null;
    const g = rahmen();
    if (g && (!g.sel || g.sel.art !== 'bau')) return null;
    if (P.mode !== 'top' && P.mode !== 'orbit') return null;
    return fuer(GBAU.ui.sel);
  }
  // the chosen form as it is now (or as the handle held makes it): { F, p, b, zu, K: its smooth line, G }
  function jetztForm() {
    const F = gewaehlt();
    if (!F) return null;
    const g = S.zug && S.zug.id === F.it.id ? S.zug : null,
      p = g ? g.p : F.punkte,
      zu = F.zu,
      K = GBFORM.kurve(p, zu, 0.25);
    return { F, p, b: g ? g.b : F.b, zu, K, G: GBFORM.laenge(K, zu), g };
  }
  // the two handles of the width: at the middle of the line, on both edges
  function breitGriffe(J) {
    const T = J.F.T;
    if (J.zu || !T.breit || T.breit[0] >= T.breit[2]) return [];
    const L = GBWEG.zug(J.K),
      q = L.bei(L.L * 0.5);
    return [1, -1].map(v => ({ p: [q.p[0] + (q.n[0] * v * J.b) / 2, q.p[1] + (q.n[1] * v * J.b) / 2], v }));
  }
  // what the pointer would take: { wie: 'punkt' | 'breite' | 'mitte' | 'linie', i, p } or null
  function griffBei(x, y, J = jetztForm()) {
    if (!J) return null;
    const Bd = GGGEIST.bild(),
      r = cv.getBoundingClientRect(),
      m = [x - r.left, y - r.top],
      ab = q => {
        const c = pix(Bd, q);
        return c ? Math.hypot(c[0] - m[0], c[1] - m[1]) : 1e9;
      };
    let best = null;
    const nimm = (wie, i, p, d, tol) => {
      if (d <= tol && (!best || d < best.d)) best = { wie, i, p, d };
    };
    J.p.forEach((q, i) => nimm('punkt', i, q, ab(q), 11));
    if (best) return best;
    for (const g of breitGriffe(J)) nimm('breite', g.v, g.p, ab(g.p), 9);
    if (best) return best;
    mitten(J, Bd).forEach(({ q, i }) => nimm('mitte', i, q, ab(q), 9));
    if (best) return best;
    // the line itself – where the band is wide enough in the picture that the thing can still be taken beside it
    const gp = boden(x, y),
      a = gp && Z.auf(J.p, J.zu, gp);
    if (!a) return null;
    const k = mpp(gp),
      halb = J.zu ? 1e9 : J.b / 2 / k;
    if (a.d / k <= Math.min(5, halb * 0.35)) return { wie: 'linie', i: a.i, p: a.p, d: a.d / k };
    return null;
  }
  // the small dots between the points, where there is room for them
  function mitten(J, Bd) {
    const M = Z.mitten(J.p, J.zu),
      n = J.p.length;
    return M.map((q, i) => ({ q, i })).filter(({ i }) => {
      const a = pix(Bd, J.p[i]),
        b = pix(Bd, J.p[(i + 1) % n]);
      return a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 46;
    });
  }
  function zugAb(e, h) {
    const J = jetztForm(),
      F = J.F;
    S.zug = {
      id: F.it.id,
      wie: h.wie === 'breite' ? 'breite' : 'punkt',
      i: h.wie === 'mitte' || h.wie === 'linie' ? h.i + 1 : h.i,
      p: h.wie === 'mitte' || h.wie === 'linie' ? Z.dazu(J.p, h.i, h.p) : J.p.map(q => q.slice()),
      b: F.b,
      p0: J.p,
      b0: F.b,
      dazu: h.wie === 'mitte' || h.wie === 'linie',
      los: false,
      x: e.clientX,
      y: e.clientY,
      alt: e.altKey,
      war: { x: F.it.x, y: F.it.y, o: F.it.o },
      t: 0,
      dauer: 0,
    };
  }
  function zugLauf(e) {
    const g = S.zug,
      F = fuer(g.id);
    if (!F) return void (S.zug = null);
    if (!g.los && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4) return;
    g.los = true;
    const gp = boden(e.clientX, e.clientY);
    if (!gp) return;
    if (g.wie === 'breite') {
      const a = Z.auf(g.p, F.zu, gp),
        T = F.T.breit;
      g.b = clamp(Math.round(a.d * 2 * (e.altKey ? 100 : 20)) / (e.altKey ? 100 : 20), T[0], T[2]);
    } else {
      const ende = !F.zu && (g.i === 0 || g.i === g.p.length - 1),
        f = ende ? fange(gp, F.it.typ, g.id, e.altKey) : null,
        s = g.p[g.i][2];
      g.fang = f;
      g.p[g.i] = f ? f.p.slice(0, 2) : gp;
      if (s === 1) g.p[g.i].push(1);
      if (ende) g.fangI = g.i;
    }
    folge();
  }
  // the thing itself follows the handle as often as it can be built: its place and options are written into the plan's item for the moment (nothing is
  // recorded or saved until the handle is let go)
  function folge(jetzt) {
    const g = S.zug,
      it = g && item(g.id),
      now = performance.now();
    if (!it || (!jetzt && now - g.t < Math.max(110, g.dauer * 3))) return;
    const r = lege(g.p, GBKAT.typ(it.typ).frei === 'flaeche', g.b, it.az);
    if (!r) return;
    it.x = r.x;
    it.y = r.y;
    it.o = Object.assign({}, g.war.o, r.o, { skizze: true }); // natur-flaechen: skizze – a light version while it is being drawn
    GBWEG.leicht = g.id;
    GB3D.sync(GBAU.state.items);
    g.t = performance.now();
    g.dauer = g.t - now;
    markDirty();
  }
  function zugEnde(ab) {
    const g = S.zug;
    S.zug = null;
    if (!g) return;
    // (with everything on it again: what was built light in between is not kept)
    if (GBWEG.leicht) {
      GBWEG.leicht = 0;
      GBAU.ui.built.delete(g.id);
    }
    const it = item(g.id);
    if (!it) return;
    // (as it was, then in one step as it shall be)
    it.x = g.war.x;
    it.y = g.war.y;
    it.o = g.war.o;
    if (ab || !g.los) {
      if (g.los) {
        GB3D.sync(GBAU.state.items);
        markDirty(true);
      }
      // a click on a point chooses it; with Alt it becomes a corner, or round again
      if (!ab && g.wie === 'punkt' && !g.dazu) {
        S.wahl = { id: g.id, i: g.i };
        if (g.alt) ecke();
      }
    } else {
      const x = { b: g.b, name: g.wie === 'breite' ? 'Breite' : g.dazu ? 'Neuer Punkt' : 'Punkt verschoben' };
      if (g.fangI != null) {
        // an end that took hold of another way (or let go of it) widens there (or no longer)
        const F = fuer(g.id),
          alt = F.o.muend || 'ohne',
          n = g.p.length,
          an = g.fangI === 0 ? !!(g.fang && !g.fang.ende && !g.fang.tuer) : alt === 'anfang' || alt === 'beide',
          en = g.fangI === n - 1 ? !!(g.fang && !g.fang.ende && !g.fang.tuer) : alt === 'ende' || alt === 'beide',
          m = beide(an, en),
          altT = F.o.tuer || 'ohne',
          t = beide(
            g.fangI === 0 ? g.fang && g.fang.tuer : altT === 'anfang' || altT === 'beide',
            g.fangI === n - 1 ? g.fang && g.fang.tuer : altT === 'ende' || altT === 'beide'
          );
        if (m !== alt && (F.T.wahl || []).some(w => w.k === 'muend')) x.o = { muend: m };
        if (t !== altT && (F.T.wahl || []).some(w => w.k === 'tuer')) x.o = Object.assign(x.o || {}, { tuer: t });
        if (g.fang && g.fang.tuer) {
          const hinten = g.fangI > 0;
          g.p = Z.zurTuer(g.p, hinten ? 1 : 0, g.fang.tuer);
          g.i = hinten ? g.p.length - 1 : 0;
        }
      }
      S.wahl = g.wie === 'punkt' ? { id: g.id, i: g.i } : null;
      setze(g.id, g.p, x);
    }
    if (g.los) GB3D.sync(GBAU.state.items); // (nothing changed in the end: what was built light is completed)
    neuBild();
  }
  // the chosen point: { F, i } or null
  function punkt() {
    const F = gewaehlt(),
      w = S.wahl;
    if (!F || !w || w.id !== F.it.id || w.i >= F.punkte.length) return null;
    return { F, i: w.i };
  }
  function ecke() {
    const w = punkt();
    if (!w) return false;
    setze(w.F.it.id, Z.ecke(w.F.punkte, w.i), { name: 'Ecke' });
    neuBild();
    return true;
  }
  function punktWeg() {
    const w = punkt();
    if (!w) return false;
    const p = Z.ohne(w.F.punkte, w.i, w.F.zu);
    if (!p) {
      toast(w.F.zu ? 'Drei Punkte braucht die Form mindestens.' : 'Zwei Punkte braucht die Linie mindestens.', 2200);
      return true;
    }
    S.wahl = null;
    setze(w.F.it.id, p, { name: 'Punkt entfernt' });
    neuBild();
    return true;
  }
  function punktSchieben(dx, dy) {
    const w = punkt();
    if (!w) return false;
    const v = GBLAGE.vek(dx, dy),
      p = w.F.punkte.map((q, i) => (i === w.i ? [q[0] + v[0], q[1] + v[1], ...q.slice(2)] : q));
    setze(w.F.it.id, p, { name: 'Punkt verschoben' });
    neuBild();
    return true;
  }
  function neuBild() {
    const g = rahmen();
    if (g && g.neu) g.neu();
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    male(true);
  }

  // ---------------- the pointer ----------------
  // (window, capture: before the plan, the camera and gg/gg_griff.js – what is taken here they never see)
  const aufBild = e => e.target === cv;
  // would this click into the picture catch the mouse (game/hud.js)?
  const faengtMaus = () =>
    !!(
      HUD.LOCK.want &&
      !COARSE &&
      !HUD.open &&
      !HUD.invOpen &&
      !HUD.panelOpen() &&
      HUD.LOCK.fail < 3 &&
      cv.requestPointerLock &&
      !window.FREEZE
    );
  function faengt(e) {
    if (!S.an || fremd()) return false;
    if (S.zug || S.druck) return true;
    if (!e || !aufBild(e)) return !!S.typ && !!e && P.mode === 'walk' && HUD.LOCK.on;
    if (S.typ) return e.button !== 1;
    if (e.button !== 0) return false;
    applyCam();
    return !!griffBei(e.clientX, e.clientY);
  }
  const halt = e => {
    e.stopPropagation();
    e.preventDefault();
    S.nahm = performance.now();
  };
  function merke(e) {
    S.maus.x = e.clientX;
    S.maus.y = e.clientY;
    S.maus.auf = aufBild(e);
    S.maus.alt = !!e.altKey;
    S.maus.umsch = !!e.shiftKey;
  }
  function onDown(e) {
    if (!S.an || fremd() || (e.pointerType === 'touch' && !e.isPrimary)) return;
    const fuss = P.mode === 'walk',
      fest = fuss && HUD.LOCK.on;
    if (!aufBild(e) && !fest) return;
    merke(e);
    if (S.typ) {
      if (e.button === 2) {
        // the right button: the line is done; without one the view turns as ever
        if (S.strich) {
          halt(e);
          S.kontext = performance.now();
          fertig();
        }
        return;
      }
      if (e.button !== 0) return;
      if (fuss && !fest) {
        // on foot with the mouse free: dragging looks around as ever, a click sets a point (unless this very click catches the mouse)
        S.druck = faengtMaus() ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp, geher: true };
        return;
      }
      halt(e);
      applyCam();
      const gp = boden(e.clientX, e.clientY, fest);
      if (!gp) return;
      S.maus.gp = gp;
      if (fest) {
        // on foot with the mouse caught: click by click
        klick(e, gp);
        return void male(true);
      }
      S.druck = { x: e.clientX, y: e.clientY, t: e.timeStamp, gp };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (er) {}
      return void male(true);
    }
    if (e.button !== 0 || fuss) return;
    applyCam();
    const h = griffBei(e.clientX, e.clientY);
    if (!h) return;
    halt(e);
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (er) {}
    zugAb(e, h);
    male(true);
  }
  function onMove(e) {
    if (!S.an) return;
    merke(e);
    if (S.zug) {
      e.stopPropagation();
      if (e.buttons === 0) {
        zugEnde(false);
        return void bald();
      }
      applyCam();
      zugLauf(e);
      return void bald();
    }
    if (!S.typ) {
      if (S.maus.auf && !e.buttons) bald();
      return;
    }
    if (S.druck && S.druck.geher) return void bald();
    if (S.druck) {
      e.stopPropagation();
      const d = S.druck;
      if (e.buttons === 0) return void onUp(e);
      applyCam();
      const T = S.strich;
      if (!(T && T.zieht)) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
        // the hand draws – from where it pressed, or on from the last point
        if (!S.strich) S.strich = { p: [], roh: [], fang0: null, fang1: null };
        S.strich.zieht = true;
        S.strich.roh = S.strich.p.length ? [S.strich.p[S.strich.p.length - 1].slice(0, 2), d.gp] : [d.gp];
      }
      for (const q of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) {
        const gp = boden(q.clientX || e.clientX, q.clientY || e.clientY);
        if (gp) S.strich.roh.push(gp);
      }
      const gp = boden(e.clientX, e.clientY);
      if (gp) {
        S.strich.roh.push(gp);
        S.maus.gp = gp;
      }
      return void bald();
    }
    if (S.maus.auf || (P.mode === 'walk' && HUD.LOCK.on)) bald();
  }
  function klick(e, gp) {
    const T = S.strich,
      t = performance.now();
    // the second click of a double click ends the line
    if (T && T.p.length && T.t && t - T.t < 380 && Math.hypot(e.clientX - T.x, e.clientY - T.y) < 9)
      return void fertig();
    punktDazu(gp, e.altKey);
    if (S.strich) Object.assign(S.strich, { t, x: e.clientX, y: e.clientY });
  }
  function onUp(e) {
    if (!S.an) return;
    if (S.zug) {
      e.stopPropagation();
      merke(e);
      S.zug.alt = S.zug.alt || e.altKey;
      zugEnde(e.type === 'pointercancel');
      return;
    }
    const d = S.druck;
    if (!d) return;
    if (d.geher) {
      S.druck = null;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || e.timeStamp - d.t > 700 || !S.typ) return;
      // (the game's own click would act on a door here: it is told that the pointer is up)
      halt(e);
      try {
        cv.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, bubbles: true }));
      } catch (er) {}
      merke(e);
      applyCam();
      const gp = boden(e.clientX, e.clientY);
      if (gp) klick(e, gp);
      return void male(true);
    }
    e.stopPropagation();
    S.druck = null;
    merke(e);
    if (S.typ) {
      if (S.strich && S.strich.zieht) strichEnde(e.altKey);
      else if (e.type !== 'pointercancel') klick(e, d.gp);
    }
    male(true);
  }
  function onContext(e) {
    if (S.kontext && performance.now() - S.kontext < 500) e.preventDefault();
    else if (S.typ && aufBild(e)) e.preventDefault();
  }
  const onAlt = e => {
    if (e.key !== 'Alt' && e.key !== 'Shift') return;
    if (e.key === 'Shift') S.maus.umsch = e.type === 'keydown';
    else S.maus.alt = e.type === 'keydown';
    if (S.typ || S.zug) {
      if (e.key === 'Alt') e.preventDefault();
      bald();
    }
  };
  // without the frame (old windows, tests): the same keys
  function onKey(e) {
    onAlt(e);
    if (rahmen() || !S.an || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const k = e.key;
    let ok = false;
    if (k === 'Escape') ok = esc();
    else if (k === 'Enter' && S.strich) ok = fertig() || true;
    else if (k === 'Backspace' && S.strich) ok = zurueck();
    else if ((k === 'Delete' || k === 'Backspace') && punkt()) ok = punktWeg();
    if (ok) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  function esc() {
    if (S.zug) {
      zugEnde(true);
      return true;
    }
    if (S.strich) {
      S.strich = S.druck = null;
      male(true);
      return true;
    }
    if (S.wahl && punkt()) {
      S.wahl = null;
      neuBild();
      return true;
    }
    return false;
  }

  // ---------------- over the picture ----------------
  let D = null,
    baldT = 0;
  const NS = 'http://www.w3.org/2000/svg',
    KL = ['band', 'korn', 'fugen', 'steine', 'mitte', 'zart', 'mid', 'breit', 'pkt', 'wahl', 'neu', 'fang'];
  function ebene() {
    const seite = GGGEIST.seite();
    if (D && D.g.isConnected) return D;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('data-g', 'zeichnen');
    g.innerHTML =
      KL.map(k => `<path class="gg-zei-${k}"/>`).join('') +
      '<defs><pattern id="ggzeikorn" patternUnits="userSpaceOnUse" width="1" height="1"><image width="1" height="1" preserveAspectRatio="none"/></pattern></defs>';
    seite.svg.appendChild(g);
    const el = document.createElement('div');
    el.className = 'gg-zei-schild';
    el.hidden = true;
    seite.root.appendChild(el);
    D = { g, el, last: {} };
    KL.forEach((k, i) => (D[k] = g.children[i]));
    D.muster = g.querySelector('pattern');
    D.bild = g.querySelector('image');
    D.korn.style.fill = 'url(#ggzeikorn)';
    return D;
  }
  // what is being drawn already shows what it is made of: the photo of its grain, as large and as turned as it will lie there (exact in the plan, in the
  // Vogelblick as it is at the middle of the line)  [picture, metres it covers]
  const KORN = {
    kies: ['natur/kies_col.webp', 1.1],
    splitt: ['natur/splitt_col.webp', 1],
    mulch: ['natur/mulch_col.webp', 1.2],
    'beet-frei': ['natur/mulch_col.webp', 1.2],
  };
  function korn(Bd, art, c) {
    const K = KORN[art],
      o = K && pix(Bd, c),
      x = o && pix(Bd, [c[0] + 1, c[1]]),
      y = o && pix(Bd, [c[0], c[1] + 1]);
    if (!x || !y) return false;
    const e = [x[0] - o[0], x[1] - o[1]],
      n = [y[0] - o[0], y[1] - o[1]],
      m = [e[0], e[1], -n[0], -n[1], o[0] - c[0] * e[0] - c[1] * n[0], o[1] - c[0] * e[1] - c[1] * n[1]]
        .map(v => v.toFixed(3))
        .join(' ');
    // (a picture smaller than a fingernail is only flicker)
    if (Math.hypot(...e) * K[1] < 9) return false;
    if (D.last.muster !== m + art) {
      D.last.muster = m + art;
      for (const q of [D.muster, D.bild]) {
        q.setAttribute('width', K[1]);
        q.setAttribute('height', K[1]);
      }
      if (D.last.bild !== K[0]) D.bild.setAttribute('href', BASE + (D.last.bild = K[0]));
      D.muster.setAttribute('patternTransform', `matrix(${m})`);
    }
    return true;
  }
  // let go: the band stays for the blink of an eye until the thing itself is drawn below it, then it fades
  function nachklang() {
    if (!D || !D.last.band) return;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'gg-zei-nach');
    for (const k of ['band', 'korn', 'fugen', 'steine']) if (D.last[k]) g.appendChild(D[k].cloneNode(false));
    D.g.after(g);
    const weg = () => g.remove();
    S.nach = { g, weg, t: performance.now() };
    requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add('aus')));
    setTimeout(weg, 420);
  }
  const put = (k, v) => {
    if (D.last[k] === v) return;
    D.last[k] = v;
    D[k].setAttribute('d', v);
  };
  // at most once a frame, however often the pointer moves
  function bald() {
    if (baldT) return;
    baldT = requestAnimationFrame(() => {
      baldT = 0;
      try {
        applyCam();
        male();
      } catch (e) {
        fehler(e);
      }
    });
  }
  const FUELL = {
    kies: '#d8cfbd',
    splitt: '#b4b2ad',
    mulch: '#8a6646',
    platten: '#c4b9a6',
    tritt: '#c4b9a6',
    gras: '#a9cf7c',
    bohlen: '#c79d6c',
    pflaster: '#b9b6af', // v65-dinge
    klinker: '#a9654a',
    rasengitter: '#a3b08a',
  };
  const kreise = (Bd, L, r) =>
    L.map(q => pix(Bd, q))
      .filter(Boolean)
      .map(c => `M${(c[0] - r).toFixed(1)},${c[1].toFixed(1)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`)
      .join('');
  const raute = (Bd, L, r) =>
    L.map(q => pix(Bd, q))
      .filter(Boolean)
      .map(c => {
        const [x, y] = [c[0].toFixed(1), c[1].toFixed(1)];
        return `M${x},${y - r}l${r},${r}l${-r},${r}l${-r},${-r}Z`;
      })
      .join('');
  const linie = (Bd, L, zu) => {
    const Q = L.map(q => pix(Bd, q)).filter(Boolean);
    return Q.length < 2 ? '' : 'M' + Q.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('L') + (zu ? 'Z' : '');
  };
  function male(sofort) {
    const an = S.an && (S.typ || gewaehlt()) && !fremd();
    if (!an) {
      if (D) {
        for (const k of KL) put(k, '');
        D.el.hidden = true;
      }
      cursor('');
      S.ueber = null;
      return;
    }
    if (sofort) applyCam();
    ebene();
    const Bd = GGGEIST.bild(),
      W = Object.fromEntries(KL.map(k => [k, '']));
    let schild = '',
      ort = null;
    S.fangt = '';
    if (S.typ) {
      const T = GBKAT.typ(S.typ),
        zu = T.frei === 'flaeche',
        st = S.strich,
        art = S.o.belag || (T.def && T.def.belag),
        gp = S.druck || S.maus.auf ? boden(S.maus.x, S.maus.y) : P.mode === 'walk' ? boden(0, 0, HUD.LOCK.on) : null;
      let L = null,
        p = st ? st.p.slice() : [];
      if (st && st.zieht) {
        const r = Z.ruhig(st.roh, clamp(mpp(st.roh[0]) * 5, 0.12, 0.6), false);
        if (p.length) L = [...GBFORM.kurve([...p.slice(0, -1), r[0]], false, 0.25).slice(0, -1), ...r];
        else L = r;
      } else if (gp) {
        const f = zu ? null : fange(gp, S.typ, 0, S.maus.alt),
          q = f ? f.p : gp;
        if (f) {
          W.fang = kreise(Bd, [f.p], 9);
          S.fangt = f.tuer ? 'tuer' : 'weg';
        }
        if (p.length) {
          const l = p[p.length - 1];
          if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.05) p.push([q[0], q[1]]);
          if (p.length > 1) L = GBFORM.kurve(p, zu && p.length > 2, 0.25);
        } else W.neu = kreise(Bd, [q], 5);
        ort = [S.maus.x, S.maus.y];
      } else if (p.length > 1) L = GBFORM.kurve(p, zu && p.length > 2, 0.25);
      if (st && st.zieht) {
        ort = [S.maus.x, S.maus.y];
        // where the ends would take hold
        if (!zu && !S.maus.alt)
          for (const e of [st.roh[0], st.roh[st.roh.length - 1]]) {
            const f = fange(e, S.typ, 0, false);
            if (f) W.fang += kreise(Bd, [f.p], 9);
            S.fangt = f ? (f.tuer ? 'tuer' : 'weg') : ''; // (the last one: where the hand is)
          }
      }
      if (L && L.length > 1) {
        if (zu) {
          W.band = linie(Bd, L, true);
          const A = L.length > 2 ? GBFORM.inhalt(L) : 0;
          schild = `${de(A)} m²`;
        } else {
          const B = GBFORM.band(L, S.b, { natur: T.fl ? 1 : 0, k: 7, kappe: 0.6 });
          W.band = linie(Bd, B.P, true);
          if (art === 'tritt' && T.fl) {
            W.steine = GBWEG.tritte(null, L, { b: S.b, k: 7 })
              .map(q => linie(Bd, q.P, true))
              .join('');
            W.band = '';
          }
          if (art === 'bohlen' && T.fl) {
            // board by board across the line
            const Q = GBWEG.zug(L);
            for (let s = 0.151; s < Q.L && s < 90; s += 0.151) {
              const q = Q.bei(s);
              W.fugen += linie(
                Bd,
                [
                  [q.p[0] + (q.n[0] * S.b) / 2, q.p[1] + (q.n[1] * S.b) / 2],
                  [q.p[0] - (q.n[0] * S.b) / 2, q.p[1] - (q.n[1] * S.b) / 2],
                ],
                false
              );
            }
          }
          W.mitte = linie(Bd, L, false);
          schild = `${de(GBFORM.laenge(L))} m`;
        }
        if (W.band && korn(Bd, T.id === 'beet-frei' ? T.id : art, L[L.length >> 1])) W.korn = W.band;
        D.band.style.fill = FUELL[art] || (T.zeichen && T.zeichen.fuell) || '#cfc6b4';
        D.steine.style.fill = FUELL[art] || '#c4b9a6';
      }
      if (st && !st.zieht) W.pkt = kreise(Bd, st.p, 4.5);
      S.ueber = null;
      cursor(P.mode === 'walk' ? '' : 'stift');
    } else {
      const J = jetztForm();
      if (J) {
        const g = J.g;
        // which handle is under the pointer (not while the view is turned or a thing is dragged)
        const h = g
          ? null
          : S.maus.auf && !S.druck && !(GBAU.ui.drag && GBAU.ui.drag.moved)
            ? griffBei(S.maus.x, S.maus.y, J)
            : null;
        S.ueber = h;
        W.zart = linie(Bd, J.K, J.zu);
        if (g && g.los)
          W.band = J.zu
            ? W.zart
            : linie(Bd, GBFORM.band(J.K, J.b, { natur: J.F.T.fl ? 1 : 0, k: 7, kappe: 0.6 }).P, true);
        if (g && g.los) D.band.style.fill = 'transparent';
        const spitz = J.p.filter(q => q[2] === 1),
          rund = J.p.filter(q => q[2] !== 1),
          w = g && g.wie === 'punkt' ? g.i : S.wahl && S.wahl.id === J.F.it.id ? S.wahl.i : -1;
        W.pkt = kreise(Bd, rund, 5) + raute(Bd, spitz, 6.5);
        if (w >= 0 && J.p[w]) W.wahl = J.p[w][2] === 1 ? raute(Bd, [J.p[w]], 8.5) : kreise(Bd, [J.p[w]], 7);
        if (!g) {
          W.mid = kreise(
            Bd,
            mitten(J, Bd).map(m => m.q),
            3
          );
          if (h && (h.wie === 'mitte' || h.wie === 'linie')) W.neu = kreise(Bd, [h.p], 6);
          else if (h && h.wie === 'punkt') W.neu = kreise(Bd, [h.p], 8);
        }
        const B = breitGriffe(J);
        if (B.length && J.G / mpp(B[0].p) > 70)
          W.breit = B.map(q => {
            const c = pix(Bd, q.p);
            return c ? `M${(c[0] - 4.5).toFixed(1)},${(c[1] - 4.5).toFixed(1)}h9v9h-9Z` : '';
          }).join('');
        if (g && g.fang) W.fang = kreise(Bd, [g.fang.p], 9);
        if (g && g.los) {
          ort = [S.maus.x, S.maus.y];
          schild =
            g.wie === 'breite'
              ? `${de(J.b, S.maus.alt ? 2 : 2).replace(/0$/, '')} m breit`
              : J.zu
                ? `${de(GBFORM.inhalt(J.K))} m²`
                : `${de(J.G)} m`;
        }
        cursor(g ? 'haelt' : h ? (h.wie === 'punkt' ? 'punkt' : h.wie === 'breite' ? 'breite' : 'neu') : '');
      } else cursor('');
    }
    for (const k of KL) put(k, W[k]);
    if (schild && ort) {
      const r = stage.getBoundingClientRect();
      D.el.hidden = false;
      if (D.last.schild !== schild) D.el.textContent = D.last.schild = schild;
      D.el.style.transform = `translate(${(ort[0] - r.left + 16).toFixed(0)}px,${(ort[1] - r.top + 18).toFixed(0)}px)`;
    } else D.el.hidden = true;
  }
  function cursor(k) {
    if (S.cur === k) return;
    S.cur = k;
    if (k) document.body.dataset.ggzei = k;
    else delete document.body.dataset.ggzei;
  }

  // ---------------- hints ----------------
  function hinweis() {
    let t = '';
    const F = S.typ ? null : gewaehlt();
    if (S.typ) {
      const nm = S.karte && S.karte.name ? S.karte.name : (GBKAT.typ(S.typ) || {}).name || '';
      if (P.mode === 'walk')
        t = `${nm} · Klick setzt einen Punkt · Doppelklick: fertig · Rücktaste: zurück · Q legt weg`;
      else if (S.strich && S.strich.zieht)
        t = `${nm} · loslassen: ${S.fangt === 'tuer' ? 'führt gerade auf die Tür zu' : S.fangt === 'weg' ? (zaunig(S.typ) ? 'schließt hier an' : 'mündet in den anderen Weg') : 'fertig'}`; // natur-linien
      else if (S.strich)
        t = `${nm} · Klick: Punkt · Doppelklick oder Eingabe: fertig · Rücktaste: Punkt zurück · Esc verwirft`;
      else
        t = `${nm} · ${zuIst() ? 'Doppelklick: steht fertig da · ' : ''}Maus gedrückt halten und zeichnen, oder Punkt für Punkt klicken · Esc legt weg`; // natur-flaechen
    } else if (F && !fremd()) {
      if (S.zug && S.zug.los) t = 'loslassen setzt ab · Alt: nichts fängt · Esc zurück';
      else if (punkt()) t = 'Punkt gewählt · ziehen · Entf nimmt ihn weg · Alt + Klick: Ecke spitz oder rund';
      else t = 'Punkte ziehen · an der Linie ziehen: neuer Punkt · daneben ziehen: verschieben · Entf löscht';
    }
    return t;
  }
  let hinT = 0;
  function zeigeHinweis() {
    const g = rahmen();
    if (!g || !g.hinweis) return;
    const t = hinweis();
    // (another module writes the same line: after a new selection it is written again a moment later)
    if (t === S.hinweis && !(t && hinT && performance.now() > hinT)) return;
    if (t || S.hinweis) g.hinweis(t || null);
    S.hinweis = t;
    hinT = 0;
  }

  // ---------------- every frame while the mode runs ----------------
  let kam = '';
  function takt() {
    if (!S.an) return;
    try {
      // the type armed elsewhere (a card, the quick bar), or let go
      const g = rahmen(),
        a = GBAU.ui.arm && (!g || !g.armiert || g.armiert.art === 'bau') ? GBAU.ui.arm : null,
        typ = freiTyp(a) ? a : null;
      if (typ !== S.typ) bereit(typ);
      if (S.sel !== GBAU.ui.sel) {
        S.sel = GBAU.ui.sel;
        S.wahl = null;
        hinT = performance.now() + 120;
        kam = '';
      }
      zeigeHinweis();
      if (!S.typ && !gewaehlt()) {
        if (S.cur || (D && D.last.zart)) male();
        return;
      }
      schwenke();
      // the camera moved (zoom, turning, a flight): the marks follow
      const k = [
        P.mode,
        P.tx,
        P.ty,
        P.th,
        P.az,
        P.el,
        P.r,
        P.tgt,
        P.x,
        P.y,
        P.yaw,
        P.pitch,
        stage.clientWidth,
        stage.clientHeight,
        S.sel,
        // (V65: under way in a flight the view's own numbers are those of its end already; the points stayed away until the pointer moved)
        cam.position.x.toFixed(2),
        cam.position.y.toFixed(2),
        cam.position.z.toFixed(2),
        cam.projectionMatrix.elements[8],
        cam.projectionMatrix.elements[9], // (a phone: the picture moves up over a sheet and down again)
      ].join();
      if (k !== kam) {
        kam = k;
        applyCam();
        male();
      }
      if (S.zug && S.zug.los && performance.now() - S.zug.t > 160) folge();
    } catch (e) {
      fehler(e);
    }
  }
  // a stroke under way at the edge of the plan: the plan moves on under it
  function schwenke() {
    if (!(S.strich && S.strich.zieht) || P.mode !== 'top') return;
    const r = stage.getBoundingClientRect(),
      b = document.getElementById('ggbib'),
      li = b && !b.hidden && !b.classList.contains('zu') ? b.offsetWidth + 20 : 0,
      R = 46,
      x = S.maus.x - r.left,
      y = S.maus.y - r.top,
      vx = x > r.width - R ? 1 : x < li + R ? -1 : 0,
      vy = y < R + 40 ? 1 : y > r.height - R ? -1 : 0;
    if (!vx && !vy) return;
    const k = SITEPLAN.wpp() * 7,
      s = topWelt(vx * k, vy * k);
    P.tx += s[0];
    P.ty += s[1];
    applyCam();
    const gp = boden(S.maus.x, S.maus.y);
    if (gp) S.strich.roh.push(gp);
    markDirty();
  }
  function fehler(e) {
    if (S.fehler) return;
    S.fehler = String((e && e.stack) || e);
    console.warn('GGZEICHNEN', e);
  }

  // ---------------- on and off with the mode ----------------
  const HOEREN = [
    ['pointerdown', onDown, true],
    ['pointermove', onMove, true],
    ['pointerup', onUp, true],
    ['pointercancel', onUp, true],
    ['contextmenu', onContext, true],
    ['keydown', onKey, true],
    ['keyup', onAlt, true],
  ];
  let off = null;
  function an() {
    if (S.an) return;
    S.an = true;
    for (const [t, f, o] of HOEREN) window.addEventListener(t, f, o);
    off = KERN.tick(takt, 'gg/gg_zeichnen');
  }
  function aus() {
    if (!S.an) return;
    if (S.zug) zugEnde(true);
    S.an = false;
    for (const [t, f, o] of HOEREN) window.removeEventListener(t, f, o);
    if (off) off();
    off = null;
    S.typ = S.strich = S.druck = S.zug = S.wahl = S.ueber = null;
    S.hinweis = '';
    cursor('');
    D = null;
  }
  const folgeModus = () => (GBAU.on || rahmen() ? an() : aus());
  KERN.on('gbau:modus', folgeModus);
  KERN.on('gg:modus', folgeModus);
  KERN.on('gbau:arm', d => {
    if (!S.an) return;
    const T = freiTyp(d && d.typ);
    if (T || S.typ) bereit(T ? d.typ : null);
  });
  KERN.on('gbau:geaendert', () => {
    NACHB = TUER = null;
    WAND = null; // natur-linien
    if (S.an && !S.zug) bald();
  });
  whenLoaded(folgeModus);

  // ---------------- the workplace: keys, the section „Form“, the cards ----------------
  const bild = (typ, id) => {
    try {
      return (window.GBBILD && window.GBBILD.url && window.GBBILD.url('bau', id ? typ + '-' + id : typ)) || '';
    } catch (e) {
      return '';
    }
  };
  const PREIS = new Map(),
    wahl = k => Object.assign({}, k.o, k.f ? { f: k.f } : {}),
    jeMeter = (e, lang, breit, grund) =>
      lang ? `${de(breit)} m breit · ${Math.round(e / lang)} €/m` : `${Math.round(e / Math.max(1, grund || 0))} €/m²`;
  function preisJeMeter(T, k) {
    const key = T.id + '|' + k.id;
    if (!PREIS.has(key)) {
      let t = '';
      try {
        const B = GBBAU.build(T.id, wahl(k));
        t = jeMeter(GBLISTE.summe(B).alles, B.facts.lang, B.facts.breit, B.facts.grund);
      } catch (e) {}
      PREIS.set(key, t);
    }
    return PREIS.get(key);
  }
  // v26-zusammen: … ahead, beside the page (gg_bibliothek.js vorab)
  const vorab = () =>
    GBKAT.TYPEN.filter(T => T.frei && !T.still).flatMap(T =>
      (T.karten && T.karten.length ? T.karten : [{ id: '', o: {} }]).map(k => ({
        typ: T.id,
        o: wahl(k),
        nimm: r => PREIS.has(T.id + '|' + k.id) || PREIS.set(T.id + '|' + k.id, jeMeter(...r)),
      }))
    );
  function skizze(T, k) {
    // until the picture is there: the way as a curve
    const c = FUELL[(k.o || {}).belag] || (T.zeichen && T.zeichen.fuell) || '#c9c2b2';
    return `<svg viewBox="0 0 64 44" aria-hidden="true"><rect x="2" y="3" width="60" height="38" rx="3" fill="#8fb86b"/><path d="M-2,34 C16,34 18,12 34,14 S52,30 66,20" fill="none" stroke="#6d8f52" stroke-width="12"/><path d="M-2,34 C16,34 18,12 34,14 S52,30 66,20" fill="none" stroke="${c}" stroke-width="9.5"/></svg>`;
  }
  function karten(T) {
    const an = k => () => S.typ === T.id && (k ? !!S.karte && S.karte.id === k.id : true);
    if (!T.karten || !T.karten.length)
      return [
        {
          id: T.id,
          art: 'bau',
          name: T.name,
          gruppe: T.regal || '',
          bild: bild(T.id) || skizze(T, {}),
          zeile: preisJeMeter(T, { id: '', o: {} }),
          text: T.text,
          klick: () => (S.typ === T.id ? legWeg() : starte(T.id)),
          an: an(null),
        },
      ];
    return T.karten.map(k => ({
      id: T.id + ':' + k.id,
      art: 'bau',
      name: k.name,
      gruppe: T.regal || '',
      bild: bild(T.id, k.id) || skizze(T, k),
      zeile: k.zeile || (k.ab ? 'ab ' : '') + preisJeMeter(T, k), // (planer-pruefer: a card may say itself what it costs, or „ab …“)
      text: k.text,
      klick: () =>
        S.typ === T.id && S.karte && S.karte.id === k.id
          ? legWeg()
          : starte(T.id, k.o, { b: k.f && k.f.b, karte: { id: k.id, name: k.name } }),
      an: an(k),
    }));
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    const wenn = () => S.an && (!!S.strich || !!S.zug || !!punkt());
    GG.taste('escape', () => esc(), { wenn });
    GG.taste('enter', () => (fertig(), true), { wenn: () => S.an && !!S.strich });
    GG.taste('backspace', () => zurueck(), { wenn: () => S.an && !!S.strich });
    GG.taste('z', () => zurueck(), { strg: true, wenn: () => S.an && !!S.strich });
    for (const k of ['delete', 'backspace'])
      GG.taste(k, () => punktWeg(), { wenn: () => S.an && !S.strich && !!punkt() });
    for (const [t, x, y] of [
      ['arrowup', 0, 1],
      ['arrowdown', 0, -1],
      ['arrowright', 1, 0],
      ['arrowleft', -1, 0],
    ])
      GG.taste(t, e => punktSchieben(x * (e.shiftKey ? 1 : 0.1), y * (e.shiftKey ? 1 : 0.1)), {
        wenn: () => S.an && !!punkt(),
      });
    GG.bibliothek.vorab.push(vorab);
    // free forms first on their shelves, one card per entry of karten; what comes in fixed rectangles stands below under its own heading
    for (const [id, gruppe, rest] of [
      ['flaechen', 'Flächen und Beete', 'In festen Maßen'],
      ['hecken', 'Hecken und Zäune', 'Gerade Stücke'],
      ['gelaende', 'Gelände', 'In festen Maßen'],
    ]) {
      const R = GG.regale.find(r => r.id === id);
      if (!R || !R.eintraege || R.frei) continue;
      const alt = R.eintraege;
      R.frei = true;
      R.eintraege = () => {
        const F = GBKAT.TYPEN.filter(T => T.frei && T.gruppe === gruppe && !T.still);
        if (!F.length) return alt();
        const G = F.flatMap(karten),
          // (cards of one heading stand together, whatever order their types were registered in)
          K = [...new Set(G.map(e => e.gruppe))].flatMap(g => G.filter(e => e.gruppe === g));
        return [
          ...K,
          ...alt()
            .filter(e => !freiTyp(e.id))
            .map(e => Object.assign(e, { gruppe: e.gruppe || rest })),
        ];
      };
    }
    GG.eigenschaften.teil({
      id: 'zeichnen',
      order: 13,
      fuer: s => s.art === 'bau' && !!fuer(s.id),
      html(s) {
        const F = fuer(s.id),
          br = !F.zu && F.T.breit && F.T.breit[0] < F.T.breit[2] ? F.T.breit : null,
          w = punkt(),
          knopf = (d, t, title, cls = '') =>
            `<button type="button" class="${cls}" data-zei="${d}"${title ? ` title="${title}"` : ''}>${t}</button>`;
        let h = '';
        if (br)
          h += `<div class="gb-row gb-num"><label>Breite</label><span><input type="range" data-zei-b min="${br[0]}" max="${Math.min(br[2], Math.max(F.o && F.o.last === 'auto' ? br[2] : 3, F.b))}" step="0.05" value="${F.b}" aria-label="Breite in Metern"> <output>${de(F.b, 2).replace(/0$/, '')} m</output></span></div>`;
        // v25-maschinen: a duct of sheet metal turns in elbows, there is nothing to round
        if (!F.T.eckig)
          h += `<div class="gb-row"><label>${F.zu ? 'Umriss' : 'Linie'}</label><div class="gb-chips">${knopf('ruhig', 'ruhiger', 'Glättet die Linie, weniger Punkte')}${knopf('schwung', 'geschwungener', 'Gibt der Linie mehr Schwung')}</div></div>`;
        if (w)
          h += `<div class="gb-row"><label>Punkt</label><div class="gb-chips">${F.T.eckig ? '' : knopf('ecke', w.F.punkte[w.i][2] === 1 ? 'rund' : 'spitz', 'Alt + Klick auf den Punkt')}${knopf('weg', 'Punkt weg', 'Entf')}</div></div>`;
        h += `<div class="gb-row"><div class="gb-chips">${knopf('noch', 'Noch einen zeichnen', 'Mit gleichem Belag, Rand und gleicher Breite', 'acc')}</div></div>`;
        return h;
      },
      klick(t, s) {
        const b = t.closest('[data-zei]');
        if (!b) return;
        const a = b.dataset.zei;
        if (a === 'ruhig') ruhiger(s.id);
        else if (a === 'schwung') geschwungener(s.id);
        else if (a === 'ecke') ecke();
        else if (a === 'weg') punktWeg();
        else if (a === 'noch') {
          const F = fuer(s.id),
            o = {};
          for (const e of F.T.wahl || []) if (e.k !== 'muend' && F.o[e.k] !== e.def) o[e.k] = F.o[e.k];
          if (F.T.lim.h[0] !== F.T.lim.h[1]) o.h = F.o.h;
          const k = (F.T.karten || []).find(q => Object.entries(q.o).every(([n, v]) => F.o[n] === v));
          starte(F.it.typ, o, { b: F.b, karte: k ? { id: k.id, name: k.name } : null });
        }
        neuBild();
      },
      live(t, s) {
        // the slider moves: the band follows at once, the thing as soon as it can
        if (!t.matches('[data-zei-b]')) return;
        const F = fuer(s.id),
          o = t.parentElement.querySelector('output');
        if (!F) return;
        if (!S.zug)
          S.zug = {
            id: s.id,
            wie: 'breite',
            i: 0,
            p: F.punkte,
            b: F.b,
            p0: F.punkte,
            b0: F.b,
            los: true,
            regler: true,
            war: { x: F.it.x, y: F.it.y, o: F.it.o },
            t: 0,
            dauer: 0,
          };
        S.zug.b = +t.value;
        if (o) o.textContent = de(S.zug.b, 2).replace(/0$/, '') + ' m';
        folge();
        bald();
      },
      eingabe(t, s) {
        if (!t.matches('[data-zei-b]')) return;
        const b = +t.value;
        if (S.zug) {
          S.zug.b = b;
          zugEnde(false);
        } else {
          const F = fuer(s.id);
          if (F) setze(s.id, F.punkte, { b, name: 'Breite' });
        }
      },
    });
    if (GG.hilfe && GG.hilfe.zeile)
      GG.hilfe.zeile({
        id: 'zeichnen',
        order: 14,
        ansicht: ['plan', 'vogel'],
        // (one short word: the longest of them sets the width of its column, and the window must not scroll)
        was: 'Zeichnen',
        wie: 'Wege und Beete: Maus gedrückt halten und ziehen, sie werden von selbst rund.',
        finger: 'Wege und Beete: mit dem Finger ziehen, sie werden von selbst rund.',
      });
  });
  return {
    S,
    // a press a moment ago was the tool's: the double click made of it is nobody else's (gg/gg_ansicht.js)
    get eben() {
      return performance.now() - S.nahm < 700;
    },
    get fuehrt() {
      return S.an && (!!S.typ || !!S.zug);
    },
    faengt,
    starte,
    fuer,
    setze,
    neu,
    ruhiger,
    geschwungener,
    fertig,
    legWeg,
    ecke,
    punktWeg,
    griffBei: (x, y) => (applyCam(), griffBei(x, y)),
    // the doors a way may lead up to: [{ id, p: on the wall's face, v: the way out of it }] in site metres
    get tueren() {
      return tueren('weg-frei');
    },
    // for the tests: where the handles of the chosen form stand on the page
    griffe() {
      applyCam();
      const J = jetztForm();
      if (!J) return null;
      const Bd = GGGEIST.bild(),
        r = cv.getBoundingClientRect(),
        s = q => {
          const c = pix(Bd, q);
          return c ? [c[0] + r.left, c[1] + r.top] : null;
        };
      return {
        punkte: J.p.map(s),
        mitten: mitten(J, Bd).map(m => s(m.q)),
        breite: breitGriffe(J).map(q => s(q.p)),
      };
    },
  };
})();
window.GGZEICHNEN = GGZEICHNEN;
