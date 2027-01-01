// ===================== natur-gaeste 6: „Gäste einladen“ – a party in one's own draft (GGGAESTE) =====================
// Falko, 22.12.2026: „Gäste und Gartenfest – bis zwölf Leute kommen, nehmen deine Wege, sitzen, grillen. Du siehst, ob Platz und Wege reichen.“ and 23.12.: „stimmungsvolle
// Effekte mit Gästen oder Lichter am Abend und lustige Interaktionen, aber auch realistische Simulationen bei typischen Partys“. The button „Gäste“ of the workplace: what is
// celebrated (nine occasions, from coffee to a summer night in tents), how many come. The garden as it is planned and as it stands becomes the grid of
// gbau/gb_gaeste_netz.js, the guests drive up, walk in, live through the afternoon or the evening in a few minutes; one looks on from above, in the plan (every
// guest a dot) or stands among them. Then plain findings with a mark in the plan and, where one click helps, the click. Nothing exists before the button is
// pressed and nothing stays after „Schließen“: the clock, the date and the weather are put back.
//   GGGAESTE.lade(fest, n, { k, still }) · .mach(id) a moment now · .sprung(i) to a point of the programme · .ende() (they all go) · .gleich() (worked out to the end)
//   · .weg() · .hilf(i) · .S      KERN.scenario('gartenfest')
import * as THREE from 'three';
import { $, cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { LAGE } from '../core/gartenrahmen.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBGAESTE as R } from '../gbau/gb_gaeste_rein.js';
import { GBGANETZ as NZ } from '../gbau/gb_gaeste_netz.js';
import { GBGAORT as ORT } from '../gbau/gb_gaeste_ort.js';
import { GBGAPLATZ as PL } from '../gbau/gb_gaeste_platz.js';
import { GBGAREGELN as B } from '../gbau/gb_gaeste_regeln.js';
import { GGGAWELT as WELT } from './gg_gaeste_welt.js';
import { GGGAFIG as FIG } from './gg_gaeste_fig.js';
import { GGGATON as TON } from './gg_gaeste_ton.js';
import { GGMUSIK } from './gg_musik.js'; // v26: the one music of the garden
import { GGGADING as DING } from './gg_gaeste_dinge.js';
import { GGGASTIM as STIM } from './gg_gaeste_stimmung.js';
import { GGGASZENE as SZENE } from './gg_gaeste_szene.js';
import { GGGASPIEL as SPIEL } from './gg_gaeste_spiel.js';
import { GGGAFEN as FEN } from './gg_gaeste_fenster.js';
export const GGGAESTE = (() => {
  const S = {
    stand: '', // '' | 'laeuft' | 'fertig'
    fest: 'kaffee',
    n: 4,
    k: 1,
    immer: 0, // 0: another afternoon every time; a number: always this one (the tests)
    nachbarn: false,
    schauer: false,
    mietklo: false, // a hired toilet stands there at the next party
    F: null,
    P0: null,
    L: [], // the findings
    figs: [],
    offen: false,
    wahl: -1,
    zettel: null, // the guests the shopping list is for
    ms: 0,
    msMax: 0,
    welt: null,
    netzMs: 0,
  };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_gaeste', e);
      return d;
    }
  };
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const blickAz = PL.blickAz;
  const boden = WELT.boden;
  // ---------------------------------------------------------------- the day of the party ----------------------------------------------------------------
  // a summer party in December would be a sad thing: outside its season it moves to a day that suits it (21 June, 18 December), with weather to match
  let V0 = null, // what was before: clock, date, light, weather
    HOLE = 0;
  const wetter = () => safe(() => window.WETTER.state().preset, null);
  const schnee = () => !!safe(() => window.WETTER.state().snowCover > 0.02, false); // (it lies on the ground)
  const sued = () => !!(S.welt && S.welt.sued); // (there summer is in December)
  function tagFuer(D) {
    const e = DN.e0 + Math.floor(V0.t / 1440),
      m = ((new Date(e * 864e5).getUTCMonth() + (sued() ? 6 : 0)) % 12) + 1;
    if (D.winter ? m === 12 || m === 1 : m >= 5 && m <= 9) return e;
    return !!D.winter === sued() ? GPSONNE.naechster(e, 6, 21) : GPSONNE.naechster(e, 12, D.winter ? 18 : 21);
  }
  function setzeTag(D) {
    if (!V0) V0 = { t: CLOCK.t, e0: DN.e0, wx: wetter(), schnee: schnee() };
    if (!DN.active && window.GAME && GAME.setMode) safe(() => GAME.setMode('auto'));
    const e = tagFuer(D);
    HOLE = Math.floor(V0.t / 1440) * 1440;
    DN.e0 = e - Math.floor(V0.t / 1440);
    safe(() => window.WETTER.preset(D.winter ? 'schnee' : 'heiter'));
    if (D.winter || schnee()) safe(() => window.WETTER.snap()); // (the snow lies there already – or is gone, at a summer party in a garden that lay in the snow)
    return new Date(e * 864e5);
  }
  function tagZurueck() {
    if (!V0) return;
    DN.e0 = V0.e0;
    CLOCK.t = V0.t;
    safe(() => window.WETTER.preset(V0.wx));
    if (V0.schnee !== schnee()) safe(() => window.WETTER.snap()); // (as it lay before, without twenty seconds of melting)
    V0 = null;
    safe(() => CLOCK.ui());
    safe(() => DN.update(true));
  }
  // the sun of a day: when it is up and down, in minutes of our clocks
  const licht = d => safe(() => GPSUN.dayLight(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), {}) || {};
  const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']; // prettier-ignore
  // ---------------------------------------------------------------- the party ----------------------------------------------------------------
  // the garden with what the host puts out
  function richte(fest, n = S.n) {
    const t0 = performance.now(),
      W = WELT.lies(),
      r = PL.richte(W, fest, n, { klo: S.mietklo });
    for (const o of r.N.orte)
      if (o.steh) {
        // (somebody who looks at a thing stands in front of it if there is room)
        const q = R.nahe(r.N, o.steh[0], o.steh[1], 1.4);
        if (q) o.zuP = q;
      }
    S.netzMs = Math.round(performance.now() - t0);
    return { W, N: r.N, P0: r.P0 };
  }
  let ANF = null; // how this party began: { N, o } – to go back in it
  function lade(fest = S.fest, n = S.n, o = {}) {
    weg(true);
    S.fest = R.FESTE[fest] ? fest : 'kaffee';
    S.n = R.ZAHLEN.includes(n) ? n : Math.max(1, Math.min(12, n | 0));
    S.k = o.k || S.immer || 1 + Math.floor(Math.random() * 1e6);
    const D = R.FESTE[S.fest],
      { W, N, P0 } = richte(S.fest, S.n + (S.nachbarn ? 2 : 0));
    S.welt = W;
    S.P0 = P0;
    const tag = setzeTag(D),
      L = licht(tag);
    S.tag = tag;
    ANF = {
      N,
      o: {
        fest: S.fest,
        n: S.n,
        k: S.k,
        P0,
        nachbarn: S.nachbarn,
        schauer: S.schauer && !D.winter ? D.von + Math.min(130, ((D.bett || D.bis) - D.von) * 0.38) : 0,
        dunkel: (L.set || 21.4) * 60 + 12,
        hell: (L.rise || 5) * 60 - 20,
      },
    };
    S.stand = 'laeuft';
    S.L = [];
    S.wahl = -1;
    S.zettel = null;
    S.ms = S.msMax = 0;
    nachbarnFort(S.nachbarn);
    neuesF();
    FIG.lade(S.F.G, (i, f) => {
      S.figs[i] = f;
      warmUp(f.g, true); // (made while he is still on his way)
    });
    hook(true);
    // nothing chosen: no measures and no place finder over the party
    const G = rahmen();
    if (G) safe(() => (G.arm(null), G.waehle(null)));
    TON.stimmen(S.F.G.some(a => a.kind));
    KERN.emit('gaeste:kommen', { fest: S.fest, n: S.n });
    zeichne();
    // a look at the place, not from the plan's far height – unless one stands in the garden
    if (P.mode !== 'walk' && !o.still) safe(blickFest);
    markDirty(true);
    return true;
  }
  // the party from its beginning, in the same garden, with the same people
  function neuesF() {
    S.F = R.fest(ANF.N, ANF.o);
    CLOCK.t = HOLE + S.F.min;
    const z = (x, y) => boden(x, y);
    safe(() => STIM.auf(S.P0, S.F, z));
    safe(() => SZENE.auf(S.P0, S.F, z));
    SPIEL.an(S.F, {
      figs: () => S.figs,
      boden: z,
      P0: S.P0,
      datum: `${S.F.D.name}, ${S.tag.getUTCDate()}. ${MONAT[S.tag.getUTCMonth()]}`,
    });
  }
  function auswerten() {
    const F = S.F;
    if (!F) return;
    const T = GPLAN.site(),
      y = S.tag.getUTCFullYear();
    const H = safe(() => GPSONNE.hindernisse({ site: T, phase: window.PHASE | 0, items: GBAU.state.items, bau: it => GBAU.built(it), pflanzen: [], monat: sued() ? 12 : 6 }), []); // prettier-ignore
    const sonne = (x, yy) => {
      const p = safe(() => GPSONNE.punkt(x, yy, { y, m: sued() ? 12 : 6, d: 21 }, H, { z0: 0.8 }), null);
      return !!p && p.zeiten.some(z => z[0] <= 16 && z[1] >= 16);
    };
    // (a garden from a map knows the walls of the houses round about, the other one their middles)
    const nachbarn =
      S.welt.nachbarn ||
      ((window.SITE || {}).neigh || []).map((P1, i) => ({
        name: 'Nachbarhaus ' + (i + 1),
        x: P1.reduce((s, p) => s + p[0], 0) / P1.length,
        y: P1.reduce((s, p) => s + p[1], 0) / P1.length,
      }));
    const lampen = GBAU.state.items
      .filter(
        it =>
          /licht|latern|lampe|leuchte|fackel/.test(it.typ) ||
          (it.typ === 'ding' && ((it.o || {}).moebel || []).some(q => (GBINNEN.ding(q.d) || {}).kat === 'licht'))
      )
      .map(it => [it.x, it.y]);
    const kat = window.GBKAT;
    S.L = B.befunde(F, {
      sonne,
      nachbarn,
      lampen,
      klotyp: kat && kat.typ('vs-toilette') ? 'vs-toilette' : null,
      boden: !!window.FORMENPLAN, // the planner can shape the ground (grund/formen/)
      alle: true,
    });
    S.stand = 'fertig';
    S.wahl = -1;
    S.mehr = false;
    delete document.body.dataset.gggaeste;
    ruhe();
    KERN.emit('gaeste:fertig', { fest: S.fest, n: S.n, befunde: S.L.map(q => q.k) });
    zeichne();
    markDirty(true);
  }
  // everybody goes now
  function ende() {
    if (S.stand === 'laeuft') S.F.schluss();
  }
  // worked out to the end without waiting
  function gleich() {
    if (S.stand !== 'laeuft') return;
    S.F.wirt = null;
    R.durch(S.F);
    auswerten();
  }
  // to a point of the programme: forward at once; back means once more from the beginning
  function sprung(i) {
    const F = S.F;
    if (S.stand !== 'laeuft' || !F || !F.programm[i]) return false;
    const p = F.programm[i],
      ziel = (p.min0 ?? p.min) - 1.5;
    if (F.M && !F.M.aus && F.M.id === p.id) return true;
    if (F.min > ziel) {
      schaukelWeg();
      feuer(false);
      neuesF();
    }
    S.F.wirt = null;
    R.durch(S.F, ziel);
    S.F.E.length = 0;
    CLOCK.t = HOLE + S.F.min;
    for (const f of S.figs) if (f) f.bz = undefined;
    zeichne();
    markDirty(true);
    return true;
  }
  function mach(id) {
    if (S.stand !== 'laeuft') return false;
    const ok = SPIEL.los(id);
    zeichne();
    return ok;
  }
  // figures, things, sounds away; the findings stay
  function ruhe() {
    schaukelWeg();
    feuer(false);
    FIG.weg();
    SZENE.weg();
    STIM.weg();
    TON.weg();
    SPIEL.weg();
    DING.weg();
    S.figs = [];
    kino = false;
    GGMUSIK.still('gaeste', false);
    if (S.radio) GGMUSIK.schalte(false);
    S.radio = false;
    trocken(false);
    nachbarnFort(false);
    tagZurueck();
  }
  function weg(still) {
    if (S.F && S.stand === 'laeuft') {
      const v = V0;
      if (still) V0 = null; // (the next party begins at once: the day is put back after that one)
      ruhe();
      if (still) V0 = v;
    }
    S.figs = [];
    S.F = S.welt = S.P0 = null;
    S.L = [];
    S.stand = '';
    S.wahl = -1;
    hook(false);
    if (!still) {
      tagZurueck();
      zeichne();
    }
    markDirty(true);
  }
  // ---------------- Hubert and Ronald are among the guests: the two of every day are not to be seen meanwhile (as game/quests.js steers them) ----------------
  let NB = [];
  function nachbarnFort(an) {
    const W = (window.NPC || {}).NPCS,
      L = window.LIFE;
    for (const w of NB.splice(0)) {
      w.ctl = null;
      w.away = false;
      w.fig.g.visible = true;
      safe(() => L.force(w.name, null));
    }
    if (!an || !W) return;
    for (const w of [W.hubert, W.ronald]) {
      if (!w || !w.fig || w.keep) continue;
      safe(() => L.force(w.name, 'off'));
      w.ctl = () => {
        w.away = true;
        w.v = 0;
        w.fig.g.visible = false;
        return true;
      };
      NB.push(w);
    }
  }
  // ---------------- the shower: it pours at once; when it moves on, the clouds break and with a low sun a rainbow stands opposite it ----------------
  let nass = false,
    bogen = 0; // seconds it still stands there
  function regen(an) {
    if (an === nass) return;
    nass = an;
    bogen = an ? 0 : 30;
    safe(() => {
      if (an) window.WETTER.preset('schauer');
      window.WETTER.shower(an ? 1 : 0);
    });
  }
  function trocken(auch) {
    if (!nass && !bogen) return;
    nass = false;
    bogen = 0;
    safe(() => window.WETTER.shower(null));
    if (auch) safe(() => window.WETTER.preset('heiter'));
  }
  // ---------------- the swing swings: its ropes and seats give way to a pair of its own that hangs from the beam ----------------
  let SCHW = [];
  function schaukeln() {
    for (const s of S.F.N.sitze) {
      if (!s.pivot) continue;
      const a = s.wer === null ? null : S.F.G[s.wer],
        an = !!a && a.zust === 'schaukelt';
      s.th = 0;
      if (an) {
        if (!SCHW.some(q => q.bau === s.bau)) schaukelAn(s);
        // as wide as he has got it going, and out again before he gets off
        const L = s.pivot - s.h,
          k = Math.max(0, Math.min(1, a.t / 5, (a.tun.dauer - a.t) / 3.5));
        s.th = (a.kind ? 0.62 : 0.3) * k * k * (3 - 2 * k) * Math.sin(a.t * Math.sqrt(9.81 / L));
        s.L = L;
      }
      const q = SCHW.find(e => e.bau === s.bau),
        g = q && q.S.get(s.id);
      if (g && g.rotation.x !== s.th) g.rotation.x = s.th;
    }
  }
  function schaukelAn(s) {
    const L = GB3D.LIVE.get(s.bau);
    if (!L) return;
    const E = { bau: s.bau, weg: [], S: new Map(), G: new THREE.Group() },
      ms = GB3D.mat('stab', L.B.o),
      mm = GB3D.mat('moebel', L.B.o);
    for (const c of L.group.children)
      if (c.isMesh && c.visible && (c.material === ms || c.material === mm)) {
        c.visible = false;
        E.weg.push(c);
      }
    for (const q of S.F.N.sitze) {
      if (q.bau !== s.bau || !q.pivot) continue;
      // (the group's frame: x along the beam, y up, −z to the front)
      const g = new THREE.Group(),
        l = q.pivot - 0.5,
        teil = (geo, m) => {
          const e = new THREE.Mesh(geo, m);
          e.castShadow = e.receiveShadow = true;
          e.userData.noMerge = true;
          g.add(e);
        };
      g.position.set(q.lx, q.pivot, -q.ly);
      teil(new THREE.BoxGeometry(0.48, 0.03, 0.16).translate(0, -l - 0.015, 0), mm);
      for (const t of [-0.2, 0.2]) teil(new THREE.CylinderGeometry(0.008, 0.008, l, 5).translate(t, -l / 2, 0), ms);
      E.S.set(q.id, g);
      E.G.add(g);
    }
    L.group.add(E.G);
    SCHW.push(E);
    markDirty(true);
  }
  function schaukelWeg() {
    for (const E of SCHW) {
      for (const c of E.weg) c.visible = true;
      E.G.traverse(o => {
        if (o.isMesh) o.geometry.dispose();
      });
      if (E.G.parent) E.G.parent.remove(E.G);
    }
    SCHW = [];
  }
  // ---------------- the fire place of the plan burns from dusk on, until they have gone ----------------
  let FEUER = [];
  function feuer(an) {
    const GF = window.GGFEUER;
    if (!GF || an === FEUER.length > 0) return;
    if (!an) {
      for (const k of FEUER) {
        const q = GF.Q.get(k);
        if (q) q.rest = Math.min(q.rest, 1);
      }
      FEUER = [];
      return;
    }
    for (const it of GBAU.state.items) {
      if (it.typ !== 'feuerstelle' || !GB3D.LIVE.get(it.id)) continue;
      const k = it.id + ':0';
      safe(() => {
        if (!GF.Q.get(k))
          GF.quelle(k, { id: it.id, art: 'feuer', x: 0, y: 0, z: 0.25, flue: null, sauna: false, zuber: false, i: -1 });
        const q = GF.Q.get(k);
        if (!q.brennt) {
          q.holz = 1;
          GF.anzuenden(k);
        }
        FEUER.push(k);
      });
    }
  }
  // ---------------- a frame ----------------
  let hz = 0,
    zuPlan = 0,
    musik = '',
    kino = false;
  const KLANG = new Set(['zischen', 'zuenden', 'klotz', 'plumps', 'topf', 'klopf', 'konfetti', 'puste', 'blitz', 'zettel', 'schatz', 'rascheln', 'wespe', 'abstellen', 'klingel', 'tuer', 'klirren']); // prettier-ignore
  function hoeren(e) {
    const g = e.kind ? 'k' : e.g;
    if (e.art === 'lachen') TON.spiele('lachen-' + g, e.x, e.y, 0.9);
    else if (e.art === 'reden' || e.art === 'gruss') TON.spiele(g, e.x, e.y, e.art === 'gruss' ? 1 : 0.75);
    else if (e.art === 'beifall') TON.spiele('beifall', e.x, e.y, 1);
    else if (e.art === 'lied') TON.spiele(e.lied, e.x, e.y, 1);
    else if (e.art === 'feuer') TON.spiele('zuenden', e.x, e.y, 1);
    else if (e.art === 'tanzmusik') {
      musik = e.an ? (e.stueck === 'polonaise' ? 'polonaise' : 'tanz') : '';
    } else if (KLANG.has(e.art)) TON.spiele(e.art, e.x, e.y, 1);
  }
  function takt(dt) {
    if (S.stand !== 'laeuft' || !(dt > 0)) return;
    const F = S.F,
      t0 = performance.now(),
      war = F.M && F.M.id;
    F.takt(Math.min(dt, 0.25));
    CLOCK.t = HOLE + F.min;
    // (rain and the piano to the film by what is, not by what is told: a jump in the programme leaves that out)
    if (!!F.regen !== nass) regen(!!F.regen);
    const film = !!(F.film && F.M && F.M.id === 'film' && S.P0.leinwand);
    if (film !== kino) {
      kino = film;
      TON.klavier(film, film ? S.P0.leinwand.x : 0, film ? S.P0.leinwand.y : 0);
    }
    // (one music at a time: while the band plays, somebody sings or the film runs, the garden's music waits)
    GGMUSIK.still('gaeste', film || !!(F.M && ['staendchen', 'gitarre', 'tanz', 'polonaise'].includes(F.M.id)));
    schaukeln();
    const spaet = F.min > F.dunkel - 28 && F.min < F.hell;
    // who looks at whom: the one who speaks in one's circle, the host who speaks to him
    for (const a of F.G) {
      const f = S.figs[a.i];
      if (!f) continue;
      a.schau = null;
      if (a.zuWirt && F.wirt) a.schau = [F.wirt.x, F.wirt.y];
      else if (a.zust === 'sitzt' && a.tun && a.tun.s && !a.tun.M) {
        const q = F.G.find(b => b !== a && b.redet && b.zust === 'sitzt' && b.tun && b.tun.s && b.tun.s.gr === a.tun.s.gr); // prettier-ignore
        if (q) a.schau = [q.x, q.y];
      }
      if (f.naehe < 60 || (F.nr + a.i) % 5 === 0 || f.bz === undefined) f.bz = boden(a.x, a.y);
      f.zeige(a, f.bz, dt, F);
    }
    FIG.schatten(S.figs);
    // the lights come on at dusk; the fire place of the plan burns when the guests have lit it
    STIM.licht(spaet);
    feuer(F.feuerAn || (spaet && !F.D.feuer && F.eile === 1));
    STIM.takt(dt);
    SZENE.takt(dt, spaet);
    DING.sieh();
    // what there is to hear, to see, to read
    for (const e of F.E.splice(0)) {
      const f = e.wer !== undefined && S.figs[e.wer]; // (his face goes with what one hears)
      if (f && e.art === 'lachen') f.lacht = F.s + 1.8;
      else if (f && e.art === 'gruss') f.spricht = F.s + 0.9;
      hoeren(e);
      SZENE.los(e);
      SPIEL.horch(e);
    }
    if (bogen && (bogen -= dt) <= 0) {
      bogen = 1;
      trocken(true);
    }
    klangbild(F);
    SPIEL.takt(dt);
    TON.takt();
    // the small card: the hour and how many are there, four times a second
    hz += dt;
    if (hz > 0.25) {
      hz = 0;
      kopf();
    }
    if ((F.M && F.M.id) !== war) programmNeu();
    zuPlan += dt;
    if (P.mode === 'top' && zuPlan > 0.08) {
      zuPlan = 0;
      if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
    }
    if (P.mode !== 'walk') markDirty();
    const ms = performance.now() - t0;
    S.ms += (ms - S.ms) * 0.05;
    S.msMax = Math.max(S.msMax * 0.999, ms);
    if (F.ende) auswerten();
  }
  // what goes on for a while: a car, the fire, the grill, the band
  let kb = 0;
  function klangbild(F) {
    kb++;
    if (kb % 6) return;
    let n = 0;
    for (const A of F.autos) {
      const faehrt = !A.rad && (A.zust === 'kommt' || A.zust === 'faehrt') && n < 2;
      if (faehrt) n++;
      TON.dauer('auto' + A.nr, faehrt ? 'motor' : null, A.x, A.y, { laut: 0.16 + A.v * 0.012, rate: 0.75 + A.v * 0.085, nah: 4 }); // prettier-ignore
    }
    const f = S.P0.feuer,
      g = F.grill && F.grill.q;
    TON.dauer('feuer', F.feuerAn && f && !f.da ? 'knistern' : null, f ? f.x : 0, f ? f.y : 0, { laut: 0.5, nah: 2 });
    TON.dauer('rost', g && F.rost.length ? 'knistern' : null, g ? g.x : 0, g ? g.y : 0, {
      laut: 0.22,
      rate: 1.7,
      nah: 1.6,
    });
    const M = F.M,
      m = musik && M && (M.id === 'tanz' || M.id === 'polonaise') ? musik : '';
    const t = S.P0.tisch || { x: S.P0.m[0], y: S.P0.m[1] };
    TON.dauer('band', m || null, t.x, t.y, { laut: 0.42, nah: 5, musik: true });
    const lied = M && { staendchen: 'hoch', gitarre: 'gitarre', tanz: 'tanz', polonaise: 'polonaise' }[M.id];
    if (lied && !M.bereit) {
      M.bereit = true;
      TON.bereit(lied);
    }
  }
  KERN.tick(takt, 'gg/gg_gaeste');
  // ---------------------------------------------------------------- in the plan ----------------------------------------------------------------
  const HOOK = {
    draw(pr) {
      if (!S.F || P.mode !== 'top') return '';
      let h = '';
      const p2 = (x, y) => pr(x, y, 0.06).map(v => v.toFixed(1));
      if (S.stand === 'laeuft') {
        for (const A of S.F.autos) {
          if (A.rad || A.zust === 'fern' || A.zust === 'weg') continue;
          const [x, y] = p2(A.x, A.y),
            v = p2(A.x + Math.sin((A.az * Math.PI) / 180) * 2.2, A.y + Math.cos((A.az * Math.PI) / 180) * 2.2);
          h += `<path class="gg-gaeste-a" d="M${2 * x - v[0]} ${2 * y - v[1]}L${v[0]} ${v[1]}"/>`;
        }
        for (const a of S.F.G) {
          if (a.zust === 'draussen' || a.zust === 'weg' || a.drin) continue;
          const [x, y] = p2(a.x, a.y);
          h += `<circle class="gg-gaeste-p${a.kind ? ' kind' : ''}" cx="${x}" cy="${y}" r="${a.kind ? 4 : 5.5}"/>`;
        }
        return h;
      }
      const nr = [];
      let an = '';
      S.L.forEach((q, i) => {
        if (!q.ort || !(q.oben || S.wahl === i)) return;
        const [x, y] = p2(q.ort[0], q.ort[1]),
          e = p2(q.ort[0] + q.r, q.ort[1]),
          r = Math.max(13, Math.hypot(e[0] - x, e[1] - y));
        // (more than one finding at the same place: their numbers side by side, the chosen one on top)
        let u = +x;
        while (nr.some(n => Math.hypot(n[0] - u, n[1] - y) < 21)) u += 23;
        nr.push([u, +y]);
        const g = `<g class="gg-gaeste-m ${q.lv}${S.wahl === i ? ' an' : ''}"><circle class="r" cx="${x}" cy="${y}" r="${r.toFixed(1)}"/><circle class="n" cx="${u}" cy="${y}" r="10"/><text x="${u}" y="${(+y + 4).toFixed(1)}">${i + 1}</text></g>`;
        if (S.wahl === i) an = g;
        else h += g;
      });
      return h + an;
    },
  };
  function hook(an) {
    // (while a party is on its own keys and its window are enough: the bar of things makes room)
    if (an) document.body.dataset.gggaeste = '1';
    else delete document.body.dataset.gggaeste;
    const i = SITEPLAN.hooks.indexOf(HOOK);
    if (an && i < 0) SITEPLAN.hooks.push(HOOK);
    if (!an && i >= 0) SITEPLAN.hooks.splice(i, 1);
    if (SITEPLAN.S && SITEPLAN.S.on) safe(() => SITEPLAN.drawOverlay());
  }
  // ---------------------------------------------------------------- one click that helps ----------------------------------------------------------------
  function hilf(i) {
    const q = S.L[i],
      A = q && q.abhilfe;
    if (!A || q.erledigt) return false;
    // (a garden from a map: as it is now, with what the last click has put there and without the things of the party)
    const W = S.welt.verbinde ? WELT.lies() : S.welt,
      N = W.verbinde ? NZ.netz(W, ORT.verbinde) : S.F.N,
      G = rahmen(),
      rich = k => (W.verbinde ? (((W.achse + k) % 360) + 360) % 360 : LAGE.az(k));
    let ids = [];
    // what stands on a slope gets its level place along with it (grund/formen/formen_plan.js)
    const ebne = () => {
      const FP = window.FORMENPLAN;
      if (!FP) return;
      for (const id of ids.slice()) {
        const e = safe(() => (FP.platz(id) ? FP.eben(id) : 0), 0);
        if (e) ids.push(e);
      }
      GBAU.select(null);
    };
    const setze = () => {
      if (A.art === 'bank') {
        // three and more: a table with benches; else a garden bench, looking to where the others are
        let n = A.n;
        for (let v = 0; v < 3 && n > 0; v++) {
          const gross = n > 2,
            p = B.platzFuer(N, A.bei, gross ? 3 : 1.8, gross ? 2.6 : 1.1, gross ? 2.4 : 1.6);
          if (!p) break;
          const az = gross ? rich(90) : blickAz((R.azVon(A.bei[0] - p[0], A.bei[1] - p[1]) + 180) % 360),
            id = GBAU.add(gross ? 'sitzplatz' : 'gartenbank', p[0], p[1], { az });
          if (!id) break;
          ids.push(id);
          // (the next one not on top of it)
          for (let c = 0; c < N.zu.length; c++) {
            const m = N.mitte(c);
            if (Math.hypot(m[0] - p[0], m[1] - p[1]) < (gross ? 2.3 : 1.3)) N.zu[c] = 1;
          }
          n -= gross ? 4 : 2;
        }
      } else if (A.art === 'breiter') {
        const it = GBAU.state.items.find(e => e.id === A.id);
        if (it && it.o && it.o.f) {
          if (GBAU.setOpt(A.id, 'f', Object.assign({}, it.o.f, { b: A.b }))) ids.push(A.id);
        } else if (it && GBAU.setOpt(A.id, 'd', A.b)) ids.push(A.id);
      } else if (A.art === 'schirm' || A.art === 'tisch' || A.art === 'licht') {
        const d = A.art === 'schirm' ? 'sonnenschirm' : A.art === 'tisch' ? 'tisch-holz' : 'sturmlaterne',
          m = (GBINNEN.ding(d) || {}).mass || [0.6, 0.6, 0.6],
          o = {
            w: Math.max(0.3, Math.round((m[0] + 0.2) * 10) / 10),
            d: Math.max(0.3, Math.round((m[2] + 0.2) * 10) / 10),
            h: Math.max(0.2, Math.round(m[1] * 10) / 10),
            moebel: [{ d, x: 0, y: 0, az: 90 }],
          };
        let L;
        if (A.art === 'licht') {
          L = [];
          for (const p of A.L)
            if (L.every(q2 => Math.hypot(q2[0] - p[0], q2[1] - p[1]) > 4.5)) {
              const r = R.nahe(N, p[0], p[1], 2.2, (x, y) => N.weg[N.zelle(x, y)] < 0);
              if (r) L.push(r);
            }
          L = L.slice(0, 8);
        } else {
          const p = B.platzFuer(
            N,
            A.bei,
            A.art === 'schirm' ? 0.7 : 1.2,
            A.art === 'schirm' ? 0.7 : 1,
            A.art === 'schirm' ? 0.7 : 4
          );
          L = p ? [p] : [];
        }
        for (const p of L) {
          const id = GBAU.add('ding', p[0], p[1], { az: rich(90), o });
          if (id) ids.push(id);
        }
      } else if (A.art === 'klo' || A.art === 'grill' || A.art === 'dach') {
        const [typ, w, d, min] = { klo: [A.typ, 2, 2.4, 0], grill: ['grill', 2.6, 2.4, 1.5], dach: ['sitzpavillon', 4.4, 4.4, 2.5] }[A.art]; // prettier-ignore
        const q = NZ.platz(N, A.bei, w, d, {
            min,
            max: 24,
            az: [90, 0, 270, 180].map(rich),
            ...(N.hoch && { eben: [0.05, 0.1, 0.2] }),
          }),
          id = q && GBAU.add(typ, q.x, q.y, { az: q.az });
        if (id) ids.push(id);
      } else if (A.art === 'eben') {
        // in a steep place its edge is a wall, else a bank of grass
        const q = B.ebene(N, A.bei, A.w, A.d),
          [a, b] = q ? [q.w / 2, q.d / 2] : [0, 0],
          id = q && GBAU.add('boden-eben', q.x, q.y, { az: q.az, o: { f: { p: [[-a, -b, 1], [a, -b, 1], [a, b, 1], [-a, b, 1]], zu: true }, rand: q.fall > 0.6 ? 'mauer' : 'boeschung' }, genau: true }); // prettier-ignore
        if (id) ids.push(id);
      } else if (A.art === 'stufen') {
        const [a, b] = A.L,
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          u = [((b[0] - a[0]) / l) * (l / 2 + 0.4), ((b[1] - a[1]) / l) * (l / 2 + 0.4)],
          id = GBAU.add('boden-stufen', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { az: 90, o: { f: { p: [[-u[0], -u[1]], u], b: 1.2 }, art: 'stein', rand: 'boeschung' }, genau: true }); // prettier-ignore
        if (id) ids.push(id);
      }
      if (!['eben', 'stufen', 'breiter'].includes(A.art)) ebne();
    };
    if (A.art === 'mietklo') {
      S.mietklo = q.erledigt = true;
      toast('Bestellt. Beim nächsten Fest steht ein Häuschen am Rand.', 4200);
      zeichne();
      return [];
    }
    if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe(A.name, setze);
    else setze();
    if (!ids.length) {
      toast('Dafür ist hier kein freier Platz. Am besten selbst eine Stelle suchen.', 4200);
      return false;
    }
    q.erledigt = true;
    toast(A.name + ': erledigt. „Noch einmal“ zeigt, ob es reicht.', 4200);
    zeichne();
    return ids;
  }
  // ---------------------------------------------------------------- the window ----------------------------------------------------------------
  let el = null;
  // on a phone it makes room for what it speaks of (gg_gaeste.css): a sheet at the bottom while they are seen from above and while a finding is looked at, a few lines at the top on foot
  const lage = zuFuss =>
    S.stand === 'laeuft' ? (zuFuss ? 'fuss' : 'blatt') : S.stand === 'fertig' && (S.L[S.wahl] || {}).ort ? 'blatt' : '';
  // … and what it speaks of is seen beside it (gg_ansicht.js daneben), not behind a house or a crown
  function blickAuf(v, x, y, r, frei = true) {
    const G = rahmen();
    if (el) el.dataset.lage = lage(false);
    if (G) G.ansicht(v, { x, y, r, fokus: null, neben: el, frei });
  }
  // the party from above: its table, the grill, the fire and whoever sits round them are what is to be seen – above all the table, with room for those who stand at it
  function blickFest() {
    const { mi, tisch: t, grill, feuer } = S.P0,
      um = t ? [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(d => ({ x: t.x + d[0], y: t.y + d[1] })) : [], // prettier-ignore
      L = [t, ...um, grill, feuer, ...S.F.N.sitze].filter(q => q && Math.hypot(q.x - mi[0], q.y - mi[1]) < 8);
    blickAuf('vogel', mi[0], mi[1], 17, L.length ? L.map(q => [q.x, q.y]) : true);
  }
  const blick = () => ({ zuFuss: P.mode === 'walk', radio: GGMUSIK.an, TASTEN: SPIEL.TASTEN });
  const html = () => FEN.html(S, blick());
  function kopf() {
    if (!el || el.hidden || S.stand !== 'laeuft') return;
    const set = (k, t) => {
      const e = el.querySelector('[data-ga-' + k + ']');
      if (e && e.textContent !== t) e.textContent = t;
    };
    set('uhr', FEN.uhr(S.F.min));
    set('da', FEN.wieViele(S.F));
    set('was', FEN.was(S.F));
  }
  function programmNeu() {
    const e = el && !el.hidden && el.querySelector('[data-ga-prog]');
    if (e) e.innerHTML = FEN.programm(S.F);
  }
  function zeichne() {
    if (!el) return;
    el.hidden = !S.offen;
    if (S.offen) {
      const y = el.scrollTop;
      el.innerHTML = html();
      el.dataset.lage = lage(P.mode === 'walk');
      el.scrollTop = y;
      kopf();
    }
    if (SITEPLAN.S && SITEPLAN.S.on) safe(() => SITEPLAN.drawOverlay());
    const G = rahmen();
    if (G && G.neu) G.neu();
  }
  function make() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'gggaeste';
    el.className = 'gg-pan';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Gäste einladen');
    ($('stage') || document.body).appendChild(el);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('toggle', e => e.target.matches('.gg-gaeste-d') && (S.mehr = e.target.open), true);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ga]');
      if (!b) return;
      e.stopPropagation();
      const k = b.dataset.ga;
      if (k === 'zu') schalte(false);
      else if (k === 'fest') S.fest = b.dataset.k;
      else if (k === 'n') S.n = +b.dataset.n;
      else if (k === 'nachbarn' || k === 'schauer') S[k] = !S[k];
      else if (k === 'los') lade();
      else if (k === 'nochmal') lade(S.fest, S.n, { k: S.k });
      else if (k === 'anders') weg();
      else if (k === 'gleich') gleich();
      else if (k === 'radio') radio();
      else if (k === 'fuss') dazu();
      else if (k === 'zeig') zeig(+b.dataset.i);
      else if (k === 'hilf') hilf(+b.dataset.i);
      else if (k === 'mach') mach(b.dataset.k);
      else if (k === 'sprung') sprung(+b.dataset.i);
      else if (k === 'zettel') S.zettel = R.gaeste(S.fest, S.n, S.k, { nachbarn: S.nachbarn });
      else if (k === 'zettelzu') S.zettel = null;
      else if (k === 'kopieren') kopieren();
      if (['fest', 'n', 'radio', 'fuss', 'nachbarn', 'schauer', 'zettel', 'zettelzu'].includes(k)) {
        zeichne();
        if (k === 'zettel' || k === 'zettelzu') el.scrollTop = 0;
      }
      if (b.blur) b.blur();
    });
  }
  function kopieren() {
    const t = FEN.zettelText(S.fest, S.zettel),
      ok = () => toast('Einkaufszettel kopiert.', 2600),
      nein = () => toast('Das Kopieren hat der Browser nicht erlaubt.', 3600);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, nein);
    else nein();
  }
  // the radio on their table plays the garden's music (gg/gg_musik.js), from where it stands; what was switched on for them ends with them
  function radio() {
    S.radio = GGMUSIK.schalte();
  }
  GGMUSIK.radio('gaeste', () => {
    const t = S.stand === 'laeuft' && S.P0 && S.P0.tisch;
    return t ? { x: t.x, y: t.y, z: KERN.ground(t.x, t.y) + 0.85 } : null;
  });
  // among them: a few steps from the place, looking at it
  function dazu() {
    const G = rahmen(),
      m = S.P0 && S.P0.mi;
    if (!G || !m) return;
    if (P.mode === 'walk') return void blickFest();
    const N = S.F.N;
    let q = null;
    for (const r of [6, 5, 4, 7.5]) {
      q = R.nahe(N, m[0] + (cam.position.x - m[0] > 0 ? 1 : -1) * r * 0.7, m[1] + (-cam.position.z - m[1] > 0 ? 1 : -1) * r * 0.7, 2, (x, y) => R.gerade(N, [x, y], R.nahe(N, m[0], m[1], 3) || m) && S.F.G.every(a => Math.hypot(a.x - x, a.y - y) > 0.9), 0.4); // prettier-ignore
      if (q) break;
    }
    if (!q) q = R.nahe(N, m[0], m[1], 6, null, 0.4) || m;
    G.ansicht('fuss', { x: q[0], y: q[1], yaw: R.azVon(m[0] - q[0], m[1] - q[1]), fokus: null });
  }
  function zeig(i) {
    const q = S.L[i],
      an = S.wahl !== i,
      von = el && el.offsetHeight;
    S.wahl = an && q ? i : -1;
    zeichne();
    if (!an || !q || !q.ort) return;
    // (in the smaller window the chosen one stays in sight)
    const li = el && el.offsetHeight < von && el.querySelector('.an');
    if (li) el.scrollTop += li.getBoundingClientRect().top - el.getBoundingClientRect().top - 58;
    blickAuf('plan', q.ort[0], q.ort[1]);
  }
  function schalte(v = !S.offen) {
    if (v) make();
    S.offen = !!v;
    if (!v) weg();
    zeichne();
  }
  // a scene of the game's menu, and ?szenario=gartenfest: the garden as it is planned, friends come for the evening, and one stands among them
  async function szenario() {
    if (!GBAU.on) GBAU.enter();
    await KERN.until(() => rahmen() && safe(() => GPLAN.site().buildings.length, 0) > 0, 20).catch(() => {});
    if (!rahmen()) return void toast('Für ein Gartenfest ist das Fenster zu klein.', 3600);
    schalte(true);
    lade('grill', 8, { still: true });
    dazu();
  }
  KERN.scenario('gartenfest', { label: 'Gartenfest mit Freunden', order: 12, run: () => szenario() });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'gaeste',
        order: 32,
        html: () => FEN.IC + '<span>Gäste</span>',
        klick: () => schalte(),
        an: () => S.offen,
      });
    if (GG.taste) {
      GG.taste('escape', () => (S.stand === 'laeuft' ? false : (schalte(false), true)), {
        wenn: () => S.offen,
        fenster: 'gggaeste', // natur-menue
      });
      // on foot among them: 1 to 6 start something
      for (const [z, id] of SPIEL.TASTEN) GG.taste(z, e => (e && e.repeat ? true : (mach(id), true)), { ansicht: 'fuss', wenn: () => S.stand === 'laeuft' }); // prettier-ignore
    }
  });
  KERN.on('gg:modus', d => {
    if (!(d && d.on) && (S.offen || S.F)) schalte(false);
  });
  KERN.on('gg:ansicht', () => {
    if (S.offen && S.stand === 'laeuft') setTimeout(zeichne, 60);
  });
  // another draft: the party belongs to the garden it was in
  KERN.on('gbau:entwurf', () => {
    if (S.F) weg();
  });
  return { S, lade, ende, gleich, sprung, mach, weg, hilf, zeig, schalte, dazu, radio, richte, takt, html, WELT, FIG, TON, DING, STIM, SZENE, SPIEL, FEN }; // prettier-ignore
})();
window.GGGAESTE = GGGAESTE;
