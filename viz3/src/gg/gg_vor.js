// ===================== V43: the window „Vorschläge“ – each proposal to be seen in one's own garden (GGVOR) =====================
// Falko, 25.12.2026, 12:01: „Ich brauche eine Möglichkeit, deine Vorschläge umgesetzt im Spiel zu sehen.“ Before, they were lines of a table one ticked. Here a click builds one into the
// garden, the view goes there, the light fits it (an evening bench in the evening, the roof for the rain in the rain); „Heute“ shows the same place as it is, „Behalten“ takes it over, and
// whoever goes on or closes the window has his garden as it was.
//   what is shown and where: gbau/gb_vor.js, gb_vor_daten.js (pure)        lent, not changed: GBAU.probe
// They are laid on today's garden, not on the draft one works at: there they would stand in its things. What is kept goes into a draft of its own, „Vorschläge“, and the next ones are laid
// on that – so a garden grows out of them piece by piece. The draft one came from stays as it is; its letter is in the bar.
//   GGVOR.oeffne(id?)   .zu()   .zeige(id, v) → a promise   .heute(on)   .behalte() → a promise   .lass(id)   .blick(i)   .S
// Nothing runs while it is closed.
import * as THREE from 'three';
import { $, BASE, cam, scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty, plain } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { MOTION } from '../render/render.js';
import { P } from '../game/walkable.js';
import { CAM3 } from '../game/player.js';
import { toast } from '../audio/audio.js';
import { WETTER } from '../wetter/wetter.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GBUMBAU } from '../gbau/gb_umbau.js';
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
import { GBVOR } from '../gbau/gb_vor.js';
import { GBVORDAT } from '../gbau/gb_vor_daten.js';
import { GGSZENEN } from './gg_szenen.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGSTIMMUNG } from './gg_stimmung.js';
export const GGVOR = (() => {
  const { min, max } = Math,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    eur = v => (Math.round(v / 10) * 10).toLocaleString('de-DE') + '\u00a0€',
    rahmen = () => (window.GG && window.GG.on ? window.GG : null),
    luft = () => new Promise(r => setTimeout(r, 0));
  // merk: { k: the draft the kept ones are in, da: { id: { v, ids: [things], best: [keys] } }, wo: 2 (kept since today's workshop stands at the southern fence, v51) }
  const KS = SAVE.key('pav-gg-vor-v1', {
    owner: 'gg-vor',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && v.v === 1 && !!v.da && typeof v.da === 'object'),
  });
  const S = {
    an: false,
    seite: 'liste',
    id: '',
    v: '',
    grund: null, // { items, best, pflanzen, da: Map id → variant } what the proposals are laid on
    E: null, // what is shown: { K, items, best, pflanzen, schilder, strahlen, eur }
    laeuft: 0,
    blick: -1,
    licht: '', // the mood set for a proposal, vorL: what there was before
    vorL: null,
    fl: null, // a flight of the Vogelblick
    el: null,
    kam: null, // where one stood when the window opened
  };
  // ---------------------------------------------------------------- what is kept ----------------------------------------------------------------
  const leer = () => ({ v: 1, wo: 2, k: '', da: {} });
  let M = SAVE.get(KS) || leer();
  const merke = () => SAVE.set(KS, M);
  const inhalt = k => {
    const ST = GBAU.state,
      a = k === ST.entw.cur ? GBAU.geprobt || ST : ST.entw.rest[k];
    return a ? { items: a.items || [], best: a.best || {} } : null;
  };
  // v51: kept while today's workshop still stood 12 m too far towards the gate (Falko, 27.12.2026: „… dadurch plant der planer anscheinend manchmal auch die garage an der falschen stelle
  // (mittiger)“). The workshop is at the fence now; the garage beside it, what stands in it and the screen before the generator follow, once
  function nachHinten() {
    if (M.wo) return;
    M.wo = 2;
    const cur = M.k === GBAU.state.entw.cur,
      a = LAGE.an && M.k ? (cur ? GBAU.state : GBAU.state.entw.rest[M.k]) : null,
      e = M.da.garage,
      alt = e && GBVORDAT.ALT[e.v],
      zug = [];
    if (!a || !a.items) return void (M.k && merke());
    const by = new Map(a.items.map(it => [it.id, it])),
      von = id => ((M.da[id] || {}).ids || []).map(i => by.get(i)).filter(Boolean),
      um = (it, x, y, w = 0) => {
        const [X, Y] = LAGE.nach(x, y);
        zug.push([it, { x: X, y: Y, az: (((it.az + w) % 360) + 360) % 360 }]);
      };
    let garage = null;
    if (alt && a.best && a.best.garage) {
      const v = GBVORDAT.GARAGE[e.v] ? e.v : 'neben',
        neu = GBVORDAT.GARAGE[v],
        war = GBBEST.garVon(-alt[2], LAGE.nach(alt[0], alt[1])),
        g = a.best.garage;
      if (Math.hypot(g.dx - war.dx, g.dy - war.dy) < 0.4) {
        garage = Object.assign({}, g, GBBEST.garVon(-neu[2], LAGE.nach(neu[0], neu[1])));
        e.v = v;
        const w = ((neu[2] - alt[2]) * Math.PI) / 180;
        for (const it of [...von('garage'), ...von('werkraum')]) {
          const [x, y] = LAGE.zurueck(it.x, it.y),
            dx = x - alt[0],
            dy = y - alt[1];
          if (Math.hypot(dx, dy) > 4.4) continue;
          um(
            it,
            neu[0] + dx * Math.cos(w) + dy * Math.sin(w),
            neu[1] - dx * Math.sin(w) + dy * Math.cos(w),
            neu[2] - alt[2]
          );
        }
      }
    }
    for (const it of von('technik')) {
      const [x, y] = LAGE.zurueck(it.x, it.y);
      if (y < -24 && y > -31) um(it, x, y - 12);
    }
    if (garage || zug.length) {
      if (cur) {
        for (const [it, o] of zug) GBAU.versetze(it.id, o);
        if (garage) GBAU.bestand('garage', garage);
      } else {
        for (const [it, o] of zug) Object.assign(it, o);
        if (garage) a.best.garage = garage;
        GBAU.anpassen();
      }
    }
    merke();
  }
  // the draft with the kept ones, as it is now; what was taken out of it by hand is no longer kept
  function grund() {
    const a = M.k && GBAU.draftUsed(M.k) ? inhalt(M.k) : null;
    if (!a || (!a.items.length && !Object.keys(a.best).length)) {
      if (M.k) {
        M = leer();
        merke();
      }
      return { items: [], best: {}, pflanzen: [], da: new Map() };
    }
    const ids = new Set(a.items.map(it => it.id)),
      da = new Map();
    for (const [id, e] of Object.entries(M.da)) {
      if (!GBVOR.finde(id)) continue;
      if (
        (e.ids || []).some(i => ids.has(i)) ||
        (e.best || []).some(k => (k.startsWith('umbau:') ? (a.best.umbau || {})[k.slice(6)] : a.best[k]))
      )
        da.set(id, e.v); // prettier-ignore
      else delete M.da[id];
    }
    const cur = M.k === GBAU.state.entw.cur,
      pfl = cur ? (S.an && GBAU.geprobt ? S.grund && S.grund.pflanzen : GPLAN.plannedGet()) : GBAU.state.entw.rest[M.k].pfl; // prettier-ignore
    return { items: a.items, best: a.best, pflanzen: pfl || [], da };
  }
  // ---------------------------------------------------------------- a proposal, built ----------------------------------------------------------------
  // its changes to what stands today → those of a draft
  function bestVon(b, best) {
    const o = Object.assign({}, best),
      keys = [];
    if (b.garage) {
      const alt = o.garage && !o.garage.weg ? o.garage : null;
      o.garage = b.garage.m ? Object.assign(GBBEST.garVon(-b.garage.h, b.garage.m), { weg: false }, alt && alt.frei && { frei: true }) : Object.assign({}, alt || Object.assign(GBBEST.garVon(), { weg: false })); // prettier-ignore
      if (b.garage.frei) o.garage.frei = true;
      keys.push('garage');
    }
    for (const [k, [x, y, da]] of Object.entries(b.dinge || {})) {
      const r = (GBBEST.rechtecke(k, null) || [])[0];
      if (!r) continue;
      o[k] = { dx: x - r.c[0], dy: y - r.c[1], da, weg: false };
      keys.push(k);
    }
    for (const k of b.weg || []) {
      o[k] = { dx: 0, dy: 0, da: 0, weg: true };
      keys.push(k);
    }
    if (b.umbau) {
      o.umbau = Object.assign({}, o.umbau, b.umbau);
      for (const k of Object.keys(b.umbau)) keys.push('umbau:' + k);
    }
    return { best: o, keys };
  }
  // what a part costs by the planner's own list, as the bar counts it: its things, the paint for its houses
  function preisVon(t, best) {
    const R = { alles: 0, eigen: 0 };
    for (const it of t.items) {
      const s = GBLISTE.summe(GBAU.built(it));
      R.alles += s.alles;
      R.eigen += s.eigen;
    }
    for (const k of t.best)
      if (k.startsWith('umbau:')) {
        const q = GBUMBAUREIN.kosten(GBUMBAU.fakten(k.slice(6)), best.umbau[k.slice(6)]);
        R.alles += q.summe || 0;
        R.eigen += q.summe || 0;
      }
    const p = GBPROJ.pflanzSumme(t.pflanzen, GPLAN.data && GPLAN.data.db); // (V64)
    R.alles += p.eur;
    R.eigen += p.eur;
    return R;
  }
  async function baue(id, v) {
    const g = S.grund,
      n = ++S.laeuft,
      K = GBVOR.kette(id, g.da, v),
      rein = { nach: LAGE.nach, az: LAGE.az, da: Object.fromEntries(g.da) },
      E = { id, v: K.length ? K[K.length - 1][1] : '', K, best: g.best, items: [], pflanzen: [], teile: [], schilder: [], strahlen: [], fehlt: [] }; // prettier-ignore
    // (another variant of one that is kept takes its place)
    const alt = M.da[id] && M.da[id].v !== E.v ? new Set(M.da[id].ids) : null,
      basis = alt ? g.items.filter(it => !alt.has(it.id)) : g.items;
    E.basis = basis;
    for (const [q, w] of K) {
      rein.da[q] = w;
      const b = GBVOR.bestand(q, w, rein),
        r = b ? bestVon(b, E.best) : { best: E.best, keys: [] };
      E.best = r.best;
      E.teile.push({ id: q, v: w, best: r.keys, items: [] });
    }
    // the ground they are laid on, then what stands there
    GBAU.probe({ items: basis, best: E.best, pflanzen: g.pflanzen });
    const U = Object.assign({}, GGSZENEN.umfeld());
    U.geplant = (U.geplant || []).slice();
    rein.U = U;
    rein.da = Object.fromEntries(g.da);
    for (const [i, [q, w]] of K.entries()) {
      rein.da[q] = w;
      const l = GBVOR.lege(q, w, rein);
      E.teile[i].items = l.items;
      E.teile[i].pflanzen = l.pflanzen;
      for (const k of ['items', 'pflanzen', 'schilder', 'strahlen', 'fehlt']) E[k].push(...l[k]);
      await luft();
      if (n !== S.laeuft || !S.an) return null;
    }
    // made ahead in small bites, so that the page keeps breathing (a whole garden: a second or two)
    try {
      await GB3D.vorbau(E.items, luft);
    } catch (e) {
      console.warn('GGVOR', e);
    }
    if (n !== S.laeuft || !S.an) return null;
    setzeE(E);
    // (of „Alles zusammen“ all of it, else its own share: what it is built on has its own page)
    const Q = GBVOR.finde(id);
    E.eur = E.teile.reduce(
      (s, t) => {
        if (!Q.alle && t.id !== id) return s;
        const q = preisVon(t, E.best),
          z = GBVOR.finde(t.id).dazu;
        return { alles: s.alles + q.alles + (z ? z[1] : 0), eigen: s.eigen + q.eigen + (z ? z[0] : 0) };
      },
      { alles: 0, eigen: 0 }
    );
    return E;
  }
  // it stands there
  function setzeE(E) {
    let nid = 1 + max(0, ...E.basis.map(it => it.id | 0));
    for (const t of E.teile) for (const it of t.items) if (!it.id) it.id = nid++;
    GBAU.probe({ items: [...E.basis, ...E.items], best: E.best, pflanzen: [...S.grund.pflanzen, ...E.pflanzen] });
    if (E.pflanzen.length && GPLAN.setShow) {
      GPLAN.setShow(true);
      if (GPLAN.state.age < 10 && GPLAN.setAge) GPLAN.setAge(10);
    }
  }
  // ---------------------------------------------------------------- shown ----------------------------------------------------------------
  async function zeige(id, v, o = {}) {
    const Q = GBVOR.finde(id);
    if (!Q || !rahmen()) return false;
    if (!S.an) oeffne();
    if (!GBAU.geprobt) S.grund = grund(); // (worked on since something was kept)
    const w = GBVOR.variante(Q, v || (S.id === id ? S.v : S.grund.da.get(id) || '')),
      neu = S.id !== id;
    Object.assign(S, { id, v: w, seite: 'blatt', E: neu ? null : S.E });
    if (GGANSICHT.vorher) GGANSICHT.vorher(false);
    if (neu) S.blick = -1;
    S.baut = true;
    render();
    await luft();
    const E = await baue(id, w);
    if (!E) return false;
    S.E = E;
    S.baut = false;
    licht(Q.stimmung || '', Q.uhr == null ? null : Q.uhr);
    tor(E.K.some(([q]) => (GBVOR.finde(q) || {}).tor));
    zeichen(E);
    S.fz = 6;
    render();
    if (!o.bleib) blick(neu || S.blick < 0 ? 0 : S.blick, neu);
    if (rahmen()) rahmen().neu();
    return true;
  }
  // „Heute“: the same place as it is (the frame's own Vorher | Nachher: the keys V and H do the same)
  function heute(on) {
    GGANSICHT.vorher(on);
    render();
  }
  // ---------------------------------------------------------------- where one looks from ----------------------------------------------------------------
  const blicke = () => (S.id ? GBVOR.blicke(S.id, S.v, Object.assign(Object.fromEntries(S.grund.da), Object.fromEntries(S.E ? S.E.K : []))) : []); // prettier-ignore
  function blick(i) {
    const B = blicke()[i];
    if (!B || !rahmen()) return false;
    S.blick = i;
    hin(B);
    render();
    return true;
  }
  // v44: B = { v: [x, y, z, r, el, az] } | { f: [x, y, heading, pitch] } in the coordinates of the drawing, for whoever shows something in the garden
  function hin(B) {
    const G = rahmen();
    if (!G) return false;
    S.fl = null;
    if (B.v) {
      const [x, y, z, r, el, a] = B.v,
        [wx, wy] = LAGE.nach(x, y),
        Z = { tgt: [wx, wy, z], r, el, az: LAGE.az(a) };
      if (P.mode === 'orbit') {
        const d = (((Z.az - P.az + 540) % 360) + 360) % 360; // the short way round
        Z.az = P.az + d - 180;
        S.fl = { a: { tgt: P.tgt.slice(), r: P.r, el: P.el, az: P.az }, b: Z, t: 0, T: 1.25 };
      } else {
        G.ansicht('vogel', { x: wx, y: wy, sofort: true });
        Object.assign(P, { tgt: Z.tgt, r: Z.r, el: Z.el, az: Z.az });
      }
    } else {
      const [x, y, a, neig = -2] = B.f,
        [wx, wy] = LAGE.nach(x, y);
      augen(true);
      G.ansicht('fuss', { x: wx, y: wy, sofort: true });
      P.yaw = P.body = LAGE.az(a);
      P.pitch = neig;
    }
    markDirty(true);
    return true;
  }
  // on foot one looks with one's own eyes, nobody's back stands before the thing; the way one likes to see it otherwise comes back
  let sicht = null;
  function augen(on) {
    if (on === (sicht !== null)) return;
    if (on) {
      sicht = CAM3.want;
      CAM3.want = false;
    } else {
      CAM3.want = sicht;
      sicht = null;
    }
    document.body.dataset.view = CAM3.on ? '3' : '1';
    markDirty(true);
  }
  // the garage's gate stands open while one looks at what is in it (nothing of it is kept)
  let tore = null;
  function tor(on) {
    const L = (window.GPLAY || {}).leaves || [];
    if (on === (tore !== null)) return;
    if (on) {
      tore = L.map(q => q.want);
      for (const q of L) q.want = 1;
    } else {
      L.forEach((q, i) => (q.want = tore[i]));
      tore = null;
    }
  }
  const weich = t => t * t * (3 - 2 * t);
  function flug(dt) {
    const F = S.fl;
    if (!F) return;
    if (P.mode !== 'orbit') return void (S.fl = null);
    F.t = min(F.T, F.t + min(dt, 0.05));
    const k = weich(F.t / F.T),
      m = (a, b) => a + (b - a) * k;
    P.tgt = F.a.tgt.map((q, i) => m(q, F.b.tgt[i]));
    P.r = m(F.a.r, F.b.r);
    P.el = m(F.a.el, F.b.el);
    P.az = m(F.a.az, F.b.az);
    MOTION.bis = performance.now() + 120;
    markDirty();
    if (F.t >= F.T) {
      S.fl = null;
      markDirty(true);
    }
  }
  // ---------------------------------------------------------------- the light of a proposal ----------------------------------------------------------------
  function licht(k, uhr = null) {
    if (S.licht === k) return;
    if (S.licht) {
      if (S.licht === 'regen') WETTER.preset(GGSTIMMUNG.S.wetter);
      if (GGSTIMMUNG.cur) GGSTIMMUNG.zurueck();
      if (!k && S.vorL) GGSTIMMUNG.waehle(S.vorL);
    } else if (k) S.vorL = GGSTIMMUNG.cur;
    S.licht = k;
    if (!k) return;
    const m = k === 'regen' ? 'mittag' : k;
    if (GGSTIMMUNG.cur !== m) GGSTIMMUNG.waehle(m);
    if (uhr !== null) {
      CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + Math.round(uhr * 60);
      CLOCK.ui();
      if (DN.active) DN.update(true);
    }
    if (k === 'regen') {
      WETTER.preset('regen');
      WETTER.snap();
    }
  }
  // its camp fires burn when it is shown in the evening or in the snow (gg/gg_feuer.js knows a fire once its thing is there: asked for a while, S.fz)
  const LAGERFEUER = new Set(['lagerfeuer', 'feuerkorb', 'schwedenfeuer', 'feuerschale', 'kesselfeuer']);
  function feuer(dt) {
    const F = window.GGFEUER,
      E = S.E;
    if (!(S.fz > 0)) return;
    S.fz -= dt;
    if (!F || !E || !/^(abend|lampen|schnee)$/.test(S.licht)) return;
    const M = new Map(E.items.map(it => [it.id, it]));
    for (const q of F.Q.values()) {
      const it = !q.brennt && M.get(q.id);
      if (!it || it.typ !== 'ding' || !it.o.moebel || !LAGERFEUER.has(it.o.moebel[0].d)) continue;
      if (!q.holz) F.einlegen(q.key);
      F.anzuenden(q.key);
    }
  }
  // ---------------------------------------------------------------- names over places, lines on the ground ----------------------------------------------------------------
  let G3 = null,
    MATL = null,
    schilder = null;
  function zeichen(E) {
    if (G3) {
      scene.remove(G3);
      G3.traverse(m => m.geometry && m.geometry.dispose());
      G3 = null;
    }
    if (schilder) schilder.innerHTML = '';
    const L = E ? E.schilder.slice() : [];
    if (E && E.strahlen.length) {
      MATL = MATL || plain({ color: 0xffc45a, emissive: 0xffb23a, emissiveIntensity: 0.9, roughness: 1, transparent: true, opacity: 0.85, depthWrite: false }); // prettier-ignore
      G3 = new THREE.Group();
      G3.name = 'ggvor-strahlen';
      const z = (x, y) => (KERN.ground ? KERN.ground(x, y) : 0) + 0.05;
      for (const s of E.strahlen) {
        const l = Math.hypot(s.nach[0] - s.von[0], s.nach[1] - s.von[1]),
          n = 6;
        for (let i = 0; i < n; i++) {
          const f = (i + 0.5) / n,
            x = s.von[0] + (s.nach[0] - s.von[0]) * f,
            y = s.von[1] + (s.nach[1] - s.von[1]) * f,
            q = new THREE.Mesh(new THREE.BoxGeometry((l / n) * 0.62, 0.012, 0.07), MATL);
          q.position.copy(V(x, y, z(x, y)));
          q.rotation.y = Math.atan2(s.nach[1] - s.von[1], s.nach[0] - s.von[0]);
          q.userData.noMerge = true;
          G3.add(q);
        }
        L.push({ x: s.nach[0], y: s.nach[1], z: 0.9, text: s.text, klein: true });
      }
      scene.add(G3);
    }
    if (!L.length) return;
    if (!schilder) {
      schilder = document.createElement('div');
      schilder.id = 'ggvorsch';
      schilder.setAttribute('aria-hidden', 'true');
      $('p-3d').appendChild(schilder);
    }
    for (const s of L) {
      const e = document.createElement('span');
      e.textContent = s.text;
      if (s.klein) e.className = 'klein';
      e.ort = V(s.x, s.y, s.z + (KERN.ground ? KERN.ground(s.x, s.y) : 0));
      schilder.appendChild(e);
    }
  }
  const W = new THREE.Vector3();
  function schilderStellen() {
    if (!schilder || !schilder.childElementCount) return;
    const b = schilder.clientWidth,
      h = schilder.clientHeight,
      weg = !S.an || !S.E || P.mode === 'top' || document.body.dataset.ggVorher === '1';
    for (const e of schilder.children) {
      W.copy(e.ort).project(cam);
      const da = !weg && W.z < 1 && Math.abs(W.x) < 1.05 && Math.abs(W.y) < 1.05;
      e.style.visibility = da ? 'visible' : 'hidden';
      if (da) e.style.transform = `translate(${(((W.x + 1) / 2) * b).toFixed(1)}px,${(((1 - W.y) / 2) * h).toFixed(1)}px) translate(-50%,-100%)`; // prettier-ignore
    }
  }
  // ---------------------------------------------------------------- kept, or let go ----------------------------------------------------------------
  async function behalte() {
    const G = rahmen(),
      E = S.E;
    if (!G || !E || S.baut || !E.K.length) return false;
    const name = GBVOR.finde(E.id).name,
      teil = E.teile.map(t => ({ id: t.id, v: t.v, best: t.best, n: t.items.length })),
      alt = M.da[E.id] && M.da[E.id].v !== E.v ? M.da[E.id].ids.slice() : [];
    S.selbst = true;
    try {
      GBAU.probe(null);
      let ids = [];
      if (!M.k) {
        // the first one: a draft of its own, the one before keeps its letter
        const k = G.entwurf.neu('Vorschläge', { items: E.items, best: E.best, pflanzen: E.pflanzen });
        if (!k) return (await zeige(E.id, E.v, { bleib: true }), false);
        M = Object.assign(leer(), { k });
        ids = GBAU.state.items.map(it => it.id);
      } else {
        if (GBAU.state.entw.cur !== M.k) G.entwurf.zeige(M.k);
        G.verlauf.gruppe('Vorschlag: ' + name, () => {
          for (const i of alt) GBAU.remove(i);
          if (E.items.length) ids = GBAU.mehrere(add => E.items.forEach(it => add(it)));
          const neu = {};
          for (const k of new Set(E.teile.flatMap(t => t.best))) neu[k.startsWith('umbau:') ? 'umbau' : k] = E.best[k.startsWith('umbau:') ? 'umbau' : k]; // prettier-ignore
          if (Object.keys(neu).length) GBAU.bestand(neu);
          E.pflanzen.forEach((q, i) => GPLAN.add(q.id, q.x, q.y, i ? { quiet: true } : {}));
        });
      }
      let i = 0;
      for (const t of teil) {
        M.da[t.id] = { v: t.v, ids: ids.slice(i, i + t.n), best: t.best, ...(t.id === E.id ? { eur: E.eur } : {}) };
        i += t.n;
      }
      merke();
      GBAU.select(0);
    } finally {
      S.selbst = false;
    }
    S.grund = grund();
    S.E = Object.assign({}, E, { K: [], teile: [], items: [], basis: S.grund.items });
    toast(`${name}: steht jetzt im Entwurf ${M.k} „Vorschläge“.`, 3600);
    render();
    G.neu();
    return true;
  }
  // taken out again, and with it what was built on it (no house on the slab when the garage goes back there)
  function lass(id) {
    const G = rahmen();
    if (!G || !M.da[id]) return false;
    const L = [...Object.keys(M.da).filter(q => q !== id && ((GBVOR.finde(q) || {}).mit || []).includes(id)), id];
    S.selbst = true;
    try {
      GBAU.probe(null);
      if (GBAU.state.entw.cur !== M.k) G.entwurf.zeige(M.k);
      G.verlauf.gruppe('Ohne: ' + GBVOR.finde(id).name, () => {
        const da = new Set(GBAU.state.items.map(it => it.id)),
          neu = {},
          um = Object.assign({}, GBAU.state.best.umbau);
        for (const q of L) {
          const e = M.da[q];
          for (const i of e.ids || []) if (da.has(i)) GBAU.remove(i);
          for (const k of e.best || [])
            if (k.startsWith('umbau:')) {
              delete um[k.slice(6)];
              neu.umbau = Object.keys(um).length ? um : null;
            } else if (k === 'garage' && q === 'werkraum' && GBAU.state.best.garage)
              neu.garage = Object.assign({}, GBAU.state.best.garage, { frei: false }); // prettier-ignore
            else neu[k] = null;
        }
        if (Object.keys(neu).length) GBAU.bestand(neu);
      });
      for (const q of L) delete M.da[q];
      merke();
    } finally {
      S.selbst = false;
    }
    S.grund = grund();
    S.E = null;
    if (S.seite === 'blatt') zeige(S.id, S.v, { bleib: true });
    else render();
    return true;
  }
  // ---------------------------------------------------------------- the window ----------------------------------------------------------------
  const ic = (n, s) => (window.GG ? window.GG.ic(n, s) : ''),
    HAKEN = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; // prettier-ignore
  const REIHE = GBVOR.LISTE.map(q => q.id),
    bild = id => `<span class="gv-bild"><img src="${esc(BASE)}vor/${id}.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`; // prettier-ignore
  function liste() {
    const da = S.grund.da,
      n = da.size;
    const karte = q =>
      `<button type="button" class="gv-karte${q.alle ? ' gross' : ''}" data-gv="${q.id}">${bild(q.id)}<span><b>${esc(q.name)}</b><small>${da.has(q.id) ? `<i class="gv-da">${HAKEN}behalten</i>` : esc(q.kurz || '')}</small></span></button>`; // prettier-ignore
    let h = `<p class="gv-vorwort">Anklicken, und der Vorschlag steht in eurem Garten. Dein Entwurf bleibt, wie er ist.</p>`;
    for (const [k, name] of GBVOR.KAPITEL) {
      const L = GBVOR.LISTE.filter(q => q.kap === k);
      if (L.length) h += (name ? `<h5 class="gg-mono">${esc(name)}</h5>` : '') + L.map(karte).join('');
    }
    if (n) h += `<p class="gv-fuss">Behalten habt ihr ${n === 1 ? 'einen Vorschlag' : n + ' Vorschläge'}, im Entwurf ${esc(M.k)}.</p>`; // prettier-ignore
    return h;
  }
  function preis(Q) {
    const e = M.da[S.id] && M.da[S.id].v === S.v && M.da[S.id].eur ? M.da[S.id].eur : S.E && S.E.eur;
    if (Q.frei) return 'nichts';
    if (!e) return '…';
    if (e.alles < 5) return 'nichts';
    return GBLISTE.eigenes(e) && e.eigen < e.alles * 0.93
      ? `${eur(e.eigen)} bis ${eur(e.alles)}`
      : `rund ${eur(e.alles)}`;
  }
  function blatt() {
    const Q = GBVOR.finde(S.id),
      E = S.E,
      v = Q.var && Q.var.find(q => q.id === S.v),
      da = Q.alle ? Q.alle.every(([q]) => M.da[q]) : M.da[S.id] && M.da[S.id].v === S.v,
      vor = document.body.dataset.ggVorher === '1',
      B = blicke(),
      mit = E ? E.K.filter(e => e[0] !== S.id && !Q.alle) : [];
    const zeile = (n, t) => (t ? `<dt>${n}</dt><dd>${t}</dd>` : '');
    return {
      kopf: Q.name,
      innen: `<p class="gv-satz">${esc(Q.satz)}</p>
${Q.var ? `<div class="gv-var" role="group" aria-label="Ausführung">${Q.var.map(q => `<button type="button" class="gg-chip sm${q.id === S.v ? ' on' : ''}" data-gvv="${q.id}" aria-pressed="${q.id === S.v}">${esc(q.name)}</button>`).join('')}</div>${v && v.satz ? `<p class="gv-vsatz">${esc(v.satz)}</p>` : ''}` : ''}
<h5 class="gg-mono">Ansehen</h5><div class="gv-blicke" role="group" aria-label="Von wo">${B.map((b, i) => `<button type="button" class="gg-chip sm${i === S.blick ? ' on' : ''}" data-gvb="${i}" aria-pressed="${i === S.blick}">${ic(b.f ? 'fuss' : 'vogel', 13)}${esc(b.name)}</button>`).join('')}</div>
<button type="button" class="gg-btn gv-heute${vor ? ' on' : ''}" data-gva="heute" aria-pressed="${vor}" title="Dieselbe Stelle, wie sie heute ist">${ic('eye', 14)}${vor ? 'Wieder mit Vorschlag' : 'So ist es heute'}</button>
<ul class="gv-bringt">${Q.bringt.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
<dl class="gv-daten">${zeile('Kosten', S.baut && !E ? '…' : preis(Q) + (/\d/.test(preis(Q)) ? '<small>' + (Q.dazu ? `Material mit ${esc(Q.dazu[2])}` : 'Material') + ', geschätzt. Der kleine Wert gilt mit eigenem Holz und gebraucht gekauft.</small>' : ''))}${zeile('Arbeit', Q.arbeit && esc(Q.arbeit))}${zeile('Achtung', Q.acht && esc(Q.acht))}${zeile('Dazu gehört', mit.length ? mit.map(e => `<button type="button" class="gv-link" data-gv="${e[0]}">${esc(GBVOR.finde(e[0]).name)}</button>`).join(', ') : '')}</dl>`, // prettier-ignore
      fuss: `<button type="button" class="gg-sq" data-gva="vor" title="Der Vorschlag davor" aria-label="Der Vorschlag davor">${ic('left', 15)}</button><button type="button" class="gg-sq" data-gva="nach" title="Der nächste Vorschlag" aria-label="Der nächste Vorschlag">${ic('right', 15)}</button><span class="gg-sp"></span>${
        S.baut ? '<span class="gv-baut">wird aufgebaut …</span>' : da ? `<span class="gv-da">${HAKEN}behalten</span>${Q.alle ? '' : '<button type="button" class="gg-btn" data-gva="lass">Wieder weg</button>'}` : `<button type="button" class="gg-btn pri" data-gva="behalte" title="In den Entwurf „Vorschläge“ übernehmen">Behalten</button>` // prettier-ignore
      }`,
    };
  }
  function mache() {
    if (S.el) return S.el;
    const e = (S.el = document.createElement('div'));
    e.id = 'ggvor';
    e.className = 'gg-fenster gg-vor';
    e.dataset.platz = 'links';
    e.hidden = true;
    e.setAttribute('role', 'dialog');
    e.setAttribute('aria-label', 'Vorschläge');
    e.addEventListener('click', klick);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu']) e.addEventListener(k, q => q.stopPropagation(), { passive: true }); // prettier-ignore
    $('p-3d').appendChild(e);
    return e;
  }
  let HTML = '';
  function render() {
    const e = mache();
    e.hidden = !S.an;
    if (!S.an) return;
    const B = S.seite === 'blatt' && S.id ? blatt() : null,
      h = `<header>${B ? `<button type="button" class="gg-sq sm" data-gva="liste" title="Alle Vorschläge" aria-label="Alle Vorschläge">${ic('left', 13)}</button>` : ''}<b>${esc(B ? B.kopf : 'Vorschläge')}</b><button type="button" class="gg-sq sm" data-gva="zu" title="Schließen (Esc)" aria-label="Schließen">${ic('x', 13)}</button></header><div class="gg-inhalt">${B ? B.innen : liste()}</div>${B ? `<footer>${B.fuss}</footer>` : ''}`; // prettier-ignore
    if (h === HTML) return;
    const i = e.querySelector('.gg-inhalt'),
      gleich = e.dataset.seite === S.seite + S.id,
      oben = i ? i.scrollTop : 0,
      f = document.activeElement && e.contains(document.activeElement) ? document.activeElement.dataset : null,
      fk = f && Object.entries(f)[0];
    if (i && e.dataset.seite === 'liste') S.oben = oben;
    HTML = e.innerHTML = h;
    e.dataset.seite = S.seite === 'liste' ? 'liste' : S.seite + S.id;
    e.querySelector('.gg-inhalt').scrollTop = gleich ? oben : S.seite === 'liste' ? S.oben || 0 : 0;
    const q = fk && e.querySelector(`[data-${fk[0]}="${fk[1]}"]`);
    if (q) q.focus({ preventScroll: true });
  }
  function klick(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.gv) return void zeige(d.gv);
    if (d.gvv) return void zeige(S.id, d.gvv);
    if (d.gvb) return void (heuteWeg(), blick(+d.gvb));
    const a = d.gva,
      i = REIHE.indexOf(S.id);
    if (a === 'zu') zu();
    else if (a === 'liste') zurListe();
    else if (a === 'heute') heute();
    else if (a === 'behalte') behalte();
    else if (a === 'lass') lass(S.id);
    else if (a === 'vor') zeige(REIHE[(i + REIHE.length - 1) % REIHE.length]);
    else if (a === 'nach') zeige(REIHE[(i + 1) % REIHE.length]);
  }
  const heuteWeg = () => document.body.dataset.ggVorher === '1' && GGANSICHT.vorher(false);
  function zurListe() {
    S.laeuft++;
    Object.assign(S, { seite: 'liste', E: null, baut: false, fl: null });
    heuteWeg();
    zeichen(null);
    licht('');
    tor(false);
    zeigeGrund();
    render();
  }
  // the garden the proposals are laid on, without one of them
  const zeigeGrund = () => GBAU.probe({ items: S.grund.items, best: S.grund.best, pflanzen: S.grund.pflanzen });
  function oeffne(id) {
    const G = rahmen();
    if (!G) return false;
    if (!S.an) {
      S.an = true;
      S.seite = 'liste';
      S.id = '';
      G.waehle(null);
      S.grund = grund();
      if (P.mode === 'top') G.ansicht('vogel', { ganz: true });
      zeigeGrund();
      document.body.dataset.ggvor = '1';
    }
    render();
    G.neu();
    if (id) zeige(id);
    return true;
  }
  function zu() {
    if (!S.an) return false;
    S.laeuft++;
    Object.assign(S, { an: false, E: null, baut: false, fl: null });
    heuteWeg();
    zeichen(null);
    licht('');
    tor(false);
    augen(false);
    GBAU.probe(null);
    document.body.dataset.ggvor = '';
    render();
    const G = rahmen();
    if (G) G.neu();
    return true;
  }
  KERN.tick(dt => {
    flug(dt);
    if (!S.an) return;
    feuer(dt);
    schilderStellen();
  }, 'gg/gg_vor');
  // somebody takes the camera, another draft is opened, the plan was read anew, the mode ends
  window.addEventListener('pointerdown', e => S.fl && e.target.tagName === 'CANVAS' && (S.fl = null), true);
  window.addEventListener('wheel', e => S.fl && e.target.tagName === 'CANVAS' && (S.fl = null), { capture: true, passive: true }); // prettier-ignore
  for (const k of ['gbau:entwurf', 'gbau:gelesen']) KERN.on(k, () => S.an && !S.selbst && zu());
  KERN.on('gg:modus', d => d && !d.on && zu());
  KERN.on('gg:vorher', () => S.an && render());
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.melde) GG.melde({ id: 'ggvor', name: 'Vorschläge', platz: 'links', el: () => S.el, offen: () => S.an, zu });
    if (GG.taste)
      GG.taste('escape', () => (S.seite === 'blatt' ? (zurListe(), true) : zu()), {
        wenn: () => S.an,
        fenster: 'ggvor',
      });
    try {
      nachHinten();
    } catch (e) {
      console.warn('GGVOR', e);
    }
    GG.neu();
  });
  return {
    S,
    oeffne,
    zu,
    zeige,
    heute,
    blick,
    behalte,
    lass,
    hin, // v44-werk: gg/gg_werkbereich.js looks, prices and opens the gate the same way
    augen,
    tor,
    bestVon,
    preisVon,
    get an() {
      return S.an;
    },
    // (for the pictures and the tests)
    varianten: id => ((GBVOR.finde(id) || {}).var || [{ id: '' }]).map(q => q.id),
    get merk() {
      return M;
    },
  };
})();
window.GGVOR = GGVOR;
window.GBVORDAT = GBVORDAT; // V65: „Bestand darf sich ändern“ knows the good places for the garage from here (gg/gg_ideen.js umzug)
