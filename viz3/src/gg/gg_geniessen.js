// ===================== natur-geniessen 2: „Garten genießen“ – trying out the garden one plans (GGGENUSS) =====================
// Falko, 24.12.2026: „ich möchte auch eine version haben in der ich durch den garten gehen kann und alle dinge benutzen kann ohne dass ständig dies oder das
// ‚anfassen‘ stünde, sondern in dem ich einfach den garten und alles was darin ist nutzen und genießen kann ohne planung, quasi zur erprobung des geplanten gartens“
// One click at the lever of the views or the key L: from above one comes down to the gate, on foot one stays where one is, and everything of the workplace is
// gone. What is planned stands there as if it were built. E or a click uses what one stands before and looks at; one small sign says what that is – for a
// kind of thing used before only a dot. T (or T and the wheel) lets it be morning, noon, evening, night. Esc or L leads back to where one was, to the
// view, the hour and what was chosen.
// Nothing here changes the draft. What one can use is what the modules offer anyway (KERN.act); this module leaves out the planner's tools, chooses by the
// look instead of by the distance alone, and says it in two words. Uses that things lack: gg/gg_geniessen_tun.js. The rules: gg/gg_geniessen_rein.js.
//   GGGENUSS.an  .start()  .ende()  .schalte()  .zeit(id?)  .stand()  .S
//   GGGENUSS.waehle(K) → an entry or null, .klick(), .still(): asked by game/play.js   .frei(id): a use lets go of the thing at once (tests)
// While it is off nothing runs but one look per frame; while it is on the workplace's own work per frame rests (its frame, its windows, its small plan).
import * as THREE from 'three';
import { $, cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty } from '../core/assets.js';
import { BLENDE } from '../render/blende.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { ABEND } from '../time/abend.js';
import { floorAt, P } from '../game/walkable.js';
import { CAM3, setView3 } from '../game/player.js';
import { GGCAM } from '../game/camera.js';
import { PLAY } from '../game/play.js';
import { HUD } from '../game/hud.js';
import { NPCUI } from '../npc/npc.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPRULES } from '../gplan/gplan_rules.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGVTASTEN } from './gg_verweilen_tasten.js';
import { GGVERWEILEN } from './gg_verweilen.js';
import { GGSPASS } from './gg_spass.js';
import { GGRUNDREIN } from './gg_rundgang_rein.js';
import { GGRUNDGANG } from './gg_rundgang.js';
import { GGHINEIN } from './gg_hinein.js';
import { GGGENTUN } from './gg_geniessen_tun.js';
import { GGGENREIN as R } from './gg_geniessen_rein.js';
import { GGFINGER } from './gg_finger.js';
export const GGGENUSS = (() => {
  const TASTE = 'l',
    HEREIN = 7.4, // m of the way in from the lane: behind the gate and the bridge, the garden before one
    OFT = 1, // so often a kind of thing is named (Falko: „ohne dass ständig dies oder das … stünde“), then a dot says it
    TAKT = 0.09; // s between two looks at what is meant
  const S = {
    an: false,
    vor: null, // what there was before: view, place, hour, what was chosen
    uhr: 0,
    war: null, // the entry meant last
    warT: -9,
    da: null, // the sign: { id, seit, text, dot }
    x: 0,
    y: 0,
    zeit: null, // the light chosen here
    gras: 0, // one looks at the lawn before one's feet since
    tAb: 0, // T is held since
    tRad: false,
    tSoll: null,
    tRuhe: 0,
    knopfT: 0,
    fehl: '', // what the first failing use said (tests)
    tut: false, // a use is being done right now
    darf: -9, // until then what follows from it may say something
    n: { rein: 0, tun: 0, zeit: 0 },
  };
  const body = document.body,
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        if (!S.fehl) S.fehl = String((e && e.message) || e);
        console.warn('gg/gg_geniessen', e);
        return d;
      }
    },
    val = (v, ...a) => (typeof v === 'function' ? v(...a) : v),
    G = () => (window.GG && window.GG.on ? window.GG : null),
    boden = (x, y) => safe(() => KERN.ground(x, y), 0) || 0;

  // ---------------- how often a kind of thing was used, how often one came in (kept between visits) ----------------
  const KEY = 'pav-gg-genuss-v1',
    ok = v =>
      v === null ||
      (!!v &&
        v.v === 1 &&
        !!v.n &&
        typeof v.n === 'object' &&
        !Array.isArray(v.n) &&
        Object.values(v.n).every(Number.isFinite));
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Garten genießen: was schon benutzt ist', kind: 'json', def: null, check: ok });
  let N = null;
  function oft() {
    if (N) return N;
    N = {};
    const v = safe(() => SAVE.get(KEY), null);
    if (v && ok(v)) for (const [k, n] of Object.entries(v.n).slice(0, 200)) N[k] = n;
    return N;
  }
  function zaehle(k) {
    const o = oft();
    o[k] = Math.min(99, (o[k] || 0) + 1);
    merke();
  }
  const merke = () => safe(() => SAVE.set(KEY, { v: 1, n: oft() }));
  // one looks through one's own eyes here: what one stands before is not behind one's own back. V or the wheel shows the figure as everywhere; who
  // walked like that the last time comes in like that. The planner's own choice (pav-view) comes back on leaving.
  function augen(figur) {
    CAM3.want = !!figur;
    if (figur) CAM3.cur = Math.min(CAM3.cur, 1.2);
    safe(() => HUD.viewChanged(true));
    markDirty(true);
  }

  // ---------------- what stands over the picture: the sign, a quiet line, the way back ----------------
  const el = {};
  const PFEIL =
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.8 3.5 5.300 8l4.500 4.500"/></svg>';
  const SONNE =
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M12.6 9.7A5.200 5.200 0 0 1 6.300 3.400a5.200 5.200 0 1 0 6.300 6.300z"/></svg>';
  function bauen() {
    if (el.wink) return;
    const host = ($('npcpanel') && $('npcpanel').parentNode) || stage,
      mk = (tag, id, html) => {
        const e = document.createElement(tag);
        e.id = id;
        e.innerHTML = html;
        host.appendChild(e);
        return e;
      };
    el.wink = mk('div', 'gggwink', '<i></i><span></span>');
    el.wink.setAttribute('role', 'status');
    el.zeile = mk('div', 'gggzeile', '');
    el.zeile.setAttribute('role', 'status');
    el.zurueck = mk('button', 'gggzurueck', `${PFEIL}<span>Zurück zum Planen</span><kbd>Esc</kbd>`);
    el.zurueck.type = 'button';
    el.zurueck.title = 'Zurück zum Planen (Esc oder L)';
    el.zurueck.hidden = true;
    el.zurueck.addEventListener('click', e => {
      e.stopPropagation();
      el.zurueck.blur();
      ende();
    });
    // (v60) fingers have no T: what it does – evening, night, morning, and sitting the day that runs on – has a button above the way back
    if (GGFINGER.an()) {
      el.licht = mk('button', 'ggglicht', `${SONNE}<span>Anderes Licht</span>`);
      el.licht.type = 'button';
      el.licht.hidden = true;
      el.licht.addEventListener('click', e => {
        e.stopPropagation();
        el.licht.blur();
        GGFINGER.druecke('t');
      });
      // … and no Q: getting up again, putting down what one carries. The game's own second button knows the word
      el.weg = mk('button', 'gggweg', '');
      el.weg.type = 'button';
      el.weg.hidden = true;
      el.weg.addEventListener('click', e => {
        e.stopPropagation();
        el.weg.blur();
        GGFINGER.druecke('q');
      });
    }
    for (const b of [el.zurueck, el.licht, el.weg].filter(Boolean))
      for (const k of ['pointerdown', 'pointerup', 'dblclick'])
        b.addEventListener(k, e => e.stopPropagation(), { passive: true });
  }
  let zeileT = 0;
  function sage(t, ms = 4200) {
    if (!el.zeile || (t && window.GGEIN && window.GGEIN.an)) return; // (natur-einfuehrung: the lesson's card says it)
    clearTimeout(zeileT);
    if (!t) return void el.zeile.classList.remove('da');
    el.zeile.textContent = t;
    el.zeile.classList.add('da');
    if (ms) zeileT = setTimeout(() => el.zeile.classList.remove('da'), ms);
  }
  function zeigKnopf(s = 3.4) {
    S.knopfT = s;
    if (el.zurueck) el.zurueck.classList.add('da');
    if (el.licht) el.licht.classList.add('da');
  }

  // the game's own short messages („Die Sonne ist untergegangen …“) say nothing here, but for what one has just done oneself
  let tatT = 0;
  function tat(ms = 4500) {
    body.dataset.gggtat = '1';
    clearTimeout(tatT);
    tatT = setTimeout(() => (body.dataset.gggtat = ''), ms);
  }
  KERN.on('ernte:geerntet', () => {
    if (!S.an) return;
    tat(3200);
    S.darf = S.uhr + 1.5; // (what the harvest has to say about it comes a moment later)
  });
  // … and thoughts („Spatzen – immer mehrere …“) only come from what one does: a use, a throw, cooking, sitting at the table
  const still = () => S.an && (!!S.stumm || !(S.tut || S.uhr < S.darf || PLAY.seat || GGSPASS.nutzung));

  // ---------------- coming in ----------------
  const drin = (x, y) => {
    const b = safe(() => GPLAN.site().boundary, null);
    return !!b && (GPRULES.inPoly(x, y, b) || GPRULES.edgeDist(x, y, b) < 4);
  };
  // the place behind the gate, and the way one looks from there
  function eingang() {
    const W = GGRUNDGANG.lies(),
      A = GGRUNDREIN.ankommen(W, { weg: HEREIN }),
      k = A.kam(1),
      q = GGANSICHT.platz(k.p[0], k.p[1]),
      p = q && q.ok ? [q.x, q.y] : [k.p[0], k.p[1]],
      zu = (x, y) => W.koerper.some(b => b.z1 - boden(x, y) > 1.5 && GPRULES.inPoly(x, y, b.poly)),
      D = W.dinge.map(d => ({ x: d.x, y: d.y, w: d.heute ? 0.35 : 1 }));
    return { x: p[0], y: p[1], yaw: R.blick(p, R.kompass(k.p, k.b), D, zu) };
  }
  // (something else of the workplace has the screen: watching a building go up, the diary, one's own hand, a test of strength)
  const besetzt = () => ['ggschau', 'ggtb', 'ggselbst', 'gglast', 'rundgang'].some(k => !!body.dataset[k]);
  const lage = () => ({
    x: P.x,
    y: P.y,
    feet: P.feet,
    yaw: P.yaw,
    pitch: P.pitch,
    tx: P.tx,
    ty: P.ty,
    th: P.th,
    tgt: P.tgt.slice(),
    r: P.r,
    az: P.az,
    el: P.el,
  });
  function flugEnde() {
    if (!GGANSICHT.fliegt) return;
    GGANSICHT.S.fl = null;
    GGCAM.fn = null;
    body.dataset.ggFlug = '';
  }
  function start() {
    const g = G();
    if (S.an) return true;
    if (!g || HUD.open || HUD.invOpen || besetzt()) return false;
    bauen();
    if (PLAY.seat) PLAY.stand(true);
    flugEnde();
    S.vor = {
      mode: P.mode,
      P: lage(),
      t: CLOCK.t,
      e0: DN.e0,
      abend: ABEND.hand,
      sel: g.sel ? { art: g.sel.art, id: g.sel.id } : null,
      heute: GGANSICHT.vorherAn,
      lock: HUD.LOCK.on,
      figur: CAM3.want,
      wege: !!(window.GGFLAUF && window.GGFLAUF.F.wege),
    };
    // what the planner laid over the garden itself: the tape measure, the ways on the workshop's floor (sun map and place finder show from above only)
    if (window.GGMASSE && window.GGMASSE.misst) safe(() => window.GGMASSE.messen(false));
    if (S.vor.wege) safe(() => window.GGFLAUF.zeige(false));
    // the draft as it is, all of it, and nothing in the hand
    if (GGANSICHT.vorherAn) safe(() => GGANSICHT.vorher(false));
    safe(() => g.arm(null));
    safe(() => g.waehle(null));
    if (GPLAN.state && !GPLAN.state.show) safe(() => GPLAN.setShow(true));
    if (document.activeElement && document.activeElement !== body) document.activeElement.blur();
    // (a tool out of an earlier game does not hang before one's eyes; the basket and a plate are no such things)
    safe(() => PLAY.haendeFrei(true));
    S.an = true;
    S.zeit = S.war = S.da = null;
    S.n.rein++;
    body.dataset.gggenuss = '1';
    if (GGFINGER.an() && $('joy')) $('joy').classList.add('ggg-bleibt'); // (without keys one walks with the circle)
    el.zurueck.hidden = false;
    if (el.licht) el.licht.hidden = false;
    KERN.emit('gg:genuss', { an: true });
    const figur = !!oft().figur;
    if (P.mode !== 'walk' || !drin(P.x, P.y)) {
      const e = safe(eingang, null);
      augen(figur);
      safe(() => GGANSICHT.geh('fuss', e ? { x: e.x, y: e.y, yaw: e.yaw, fokus: null } : { fokus: null }));
      P.pitch = -3;
    } else if (CAM3.want !== figur) BLENDE.ueber(() => augen(figur), { ms: 500, kind: 'motion', max: 2 });
    // the mouse looks about from the first moment on (the game's own word about that says something else about Esc)
    HUD.LOCK.hinted = true;
    HUD.lockNow();
    zaehle('herein');
    const n = oft().herein;
    // what the hands need, the first time
    if (n <= 1)
      setTimeout(
        () =>
          S.an &&
          sage(
            GGFINGER.an()
              ? 'Der Kreis unten links geht, Wischen schaut sich um. Tippen benutzt, wovor du stehst.'
              : 'Mit den Pfeiltasten gehen, umsehen durch Ziehen oder mit zwei Fingern. E benutzt, wovor du stehst.',
            6200
          ),
        1500
      );
    if (n <= 2 && !GGFINGER.an())
      setTimeout(() => S.an && !S.zeit && sage('T stellt die Tageszeit, V zeigt dich von hinten.', 4600), 9500);
    // (whoever has come back a few times knows Esc: from then on it shows only when the free mouse moves; without keys it is the only way back and stays)
    if (n <= 3 || GGFINGER.an()) zeigKnopf(5.5);
    markDirty(true);
    return true;
  }

  // ---------------- back to where one was ----------------
  function ende(o = {}) {
    if (!S.an) return false;
    const V = S.vor,
      g = G();
    if (GGSPASS.nutzung) safe(() => GGSPASS.schluss());
    if (CLOCK.warp) safe(() => CLOCK.cancel());
    if (PLAY.seat) safe(() => PLAY.stand(true));
    flugEnde();
    S.an = false;
    S.vor = S.war = S.da = null;
    S.tAb = 0;
    S.tSoll = null;
    safe(() => GGGENTUN.weg());
    safe(() => PLAY.haendeFrei(false));
    if (ABEND.hand !== V.abend) safe(() => ABEND.alle(V.abend));
    el.wink.classList.remove('da');
    if (el.licht) el.licht.hidden = el.weg.hidden = true;
    el.zurueck.classList.remove('da');
    el.zurueck.hidden = true;
    sage('');
    // (the tools fade in again)
    body.dataset.gggenuss = '2';
    setTimeout(() => body.dataset.gggenuss === '2' && (body.dataset.gggenuss = ''), 700);
    if (!!oft().figur !== CAM3.want) {
      oft().figur = CAM3.want ? 1 : 0;
      merke();
    }
    if (!V.lock) safe(() => HUD.unlock());
    if (o.still || !g) setView3(V.figur, true);
    if (!o.still && g) {
      const zeit = Math.abs(CLOCK.t - V.t) > 6 || DN.e0 !== V.e0,
        // up again as one came down; over another hour, or from one place on foot to the other, the picture dissolves
        weich = zeit || V.mode === 'walk',
        zurueck = () => {
          setView3(V.figur, true);
          if (zeit) {
            DN.e0 = V.e0;
            CLOCK.t = V.t;
            safe(() => CLOCK.ui());
            safe(() => DN.update(true));
          }
          if (V.mode !== 'walk')
            safe(() => GGANSICHT.geh(V.mode === 'top' ? 'plan' : 'vogel', { fokus: null, sofort: weich }));
          // (a flight ends in the live camera: what stands here now is where it goes)
          Object.assign(P, V.P, { tgt: V.P.tgt.slice(), body: V.P.yaw, vz: 0, air: false });
          GGANSICHT.S.soll = null;
          if (V.mode === 'walk') P.feet = safe(() => floorAt(P.x, P.y, V.P.feet + 0.3), V.P.feet);
          if (V.mode === 'top' && window.SITEPLAN && window.SITEPLAN.S.on) safe(() => window.SITEPLAN.drawOverlay());
          CAM3.cur = Math.min(CAM3.cur, CAM3.d);
        };
      if (weich) BLENDE.ueber(zurueck, { ms: 700, kind: 'motion', max: 2.6 });
      else zurueck();
      if (V.heute) safe(() => GGANSICHT.vorher(true));
      if (V.sel && !V.heute && (V.sel.art !== 'bau' || GBAU.state.items.some(q => q.id === V.sel.id)))
        safe(() => g.waehle(V.sel.art, V.sel.id));
      if (V.wege) safe(() => window.GGFLAUF.zeige(true, false));
      safe(() => g.neu());
    }
    KERN.emit('gg:genuss', { an: false });
    markDirty(true);
    return true;
  }
  const schalte = () => (S.an ? ende() : start());

  // ---------------- what E and a click do: asked by game/play.js instead of its own choice ----------------
  // an entry as it is offered here: its words, its use
  const HUELLE = new WeakMap();
  const labelVon = a => {
    try {
      return a.label();
    } catch (e) {
      return null;
    }
  };
  // what is said while one uses these is the planner's advice, not what one thinks in one's garden
  const RAT = /^(gginnen:\d|gg-waerme:|gg-wasser:|garage:|tiere-)/;
  function huelle(a) {
    let h = HUELLE.get(a);
    if (h) return h;
    h = Object.create(a, {
      echt: { value: a },
      label: {
        value: () => {
          const l = labelVon(a);
          return l && R.erlaubt(a.id, l) ? R.kurz(l) : null;
        },
      },
      run: {
        value: x => {
          const l = labelVon(a);
          S.stumm = RAT.test(a.id || '');
          S.tut = true;
          S.n.tun++;
          zaehle(R.art(l));
          tat();
          try {
            a.run(x);
            // the wood is laid: it burns at once
            if (/^Holz einlegen/.test(l || '')) {
              safe(() => GGVERWEILEN.ton('streichholz', 0.32));
              a.run(x);
            }
          } finally {
            S.stumm = S.tut = false;
          }
        },
      },
    });
    HUELLE.set(a, h);
    return h;
  }
  // natur-korb (gg/gg_korb.js): the basket on the arm, a plate in the hand, and a place before one's eyes that takes it: E sets it down where nothing else is
  // meant (Q does so anyway)
  const AB = {
    id: 'genuss:ab',
    z: null,
    gest3: null,
    label: () => AB.z && AB.z.label,
    pos: () => {
      const o = window.GGKORB && window.GGKORB.S.ziel;
      return o ? [o.x, o.y, o.z + 0.3] : null;
    },
    run: () => AB.z && AB.z.run(),
  };
  const kocht = () => !!body.dataset.ggkoch; // (gg/gg_kochen.js: the kitchen offers dishes)
  const _r = new THREE.Vector3();
  function waehle(K) {
    if (S.uhr - S.warT < TAKT) return S.war;
    S.warT = S.uhr;
    if (GGANSICHT.fliegt || NPCUI.cur()) return (S.war = null);
    const z = PLAY.zweite && !PLAY.carry && !PLAY.seat ? safe(() => PLAY.zweite(), null) : null;
    AB.z = z && z.allein ? z : null;
    const L = [],
      topf = kocht() && K.find(q => q.id === 'ggkorb');
    // (with full hands one does not lay the table, lie down in the grass …; and where the basket is enough for a meal, the kitchen is there to cook it)
    for (const a of AB.z || topf ? K : K.concat(safe(() => GGGENTUN.nah(), []))) {
      const p = safe(() => val(a.pos), null);
      if (!p || !Number.isFinite(p[0])) continue;
      const r = val(a.r) || 1.6;
      if (Math.abs(p[0] - P.x) > r + 1 || Math.abs(p[1] - P.y) > r + 1) continue;
      const l = labelVon(a);
      if (!R.erlaubt(a.id, l)) continue;
      // (a building of today taken away in the draft: nothing of it is there – as in game/play.js)
      if (window.GBBEST && !/^(door:gbau:|gg|gb|linien:|genuss)/.test(a.id || '') && window.GBBEST.inWeg(p[0], p[1]))
        continue;
      if (window.GGNUTZEN && window.GGNUTZEN.hinterWand(p[0], p[1], a.id)) continue; // (nor through a wall)
      L.push({ id: a.id, p: [p[0], p[1], Number.isFinite(p[2]) ? p[2] : P.feet + 0.9], r, prio: a.prio || 0, a });
    }
    cam.getWorldDirection(_r);
    const i = R.waehle(L, {
      fuss: [P.x, P.y, P.feet],
      auge: [cam.position.x, -cam.position.z, cam.position.y],
      yaw: P.yaw,
      pitch: (Math.asin(Math.max(-1, Math.min(1, _r.y))) * 180) / Math.PI,
      war: S.war && S.war.id,
    });
    const seit = S.gras;
    S.gras = 0;
    if (i >= 0) return (S.war = huelle(L[i].a));
    if (topf || AB.z) return (S.war = huelle(topf || AB));
    // (the lawn: only for who stands and looks down at it for a while)
    const w = PLAY.seat ? null : safe(() => GGGENTUN.wiese(), null);
    if (w) S.gras = seit || S.uhr;
    return (S.war = w && S.uhr - S.gras > 0.8 ? huelle(w) : null);
  }
  function klick() {
    if (GGANSICHT.fliegt) return true;
    PLAY.primary();
    return true; // (nothing of the planner gets this click)
  }

  // ---------------- the sign: at the thing itself, one at a time ----------------
  const _v = new THREE.Vector3();
  // what Q does now, as the game says it: „Aufstehen“, „Heu ablegen“
  const zweites = () => {
    const q = $('act2');
    return q && !q.hidden ? q.textContent.split('  ·  ')[0] : '';
  };
  function wegKnopf() {
    if (!el.weg) return;
    const s = NPCUI.cur() || HUD.open || GGANSICHT.fliegt || GGSPASS.nutzung ? '' : zweites();
    if (el.weg.textContent !== s) el.weg.textContent = s;
    if (el.weg.hidden === !!s) el.weg.hidden = !s;
  }
  function wink(dt) {
    const h = PLAY.hold,
      frei = !PLAY.seat && !NPCUI.cur() && !GGANSICHT.fliegt && !HUD.open,
      best = frei ? (h ? h.a : PLAY.best) : null,
      // (what the kitchen makes of the basket stands below in small pictures, with its keys: gg/gg_kochen.js, the style in css/gg_geniessen.css)
      a = best && best.id === 'ggkorb' && kocht() ? null : best,
      text = a ? safe(() => (h ? val(a.holdLabel) : '') || a.label(), '') : '';
    let id = '',
      t = '',
      dot = false,
      taste = 'E',
      p = null;
    if (text) {
      id = a.id;
      t = text;
      dot = !h && (oft()[R.art(text)] || 0) >= OFT;
      p = safe(() => val(a.pos), null);
    } else if (frei && !h && !best && !el.weg) {
      // something in the hand: how it is put down
      const s = zweites();
      if (s && (oft()['ab:' + s] || 0) < OFT) [id, t, taste] = ['q:' + s, s, 'Q'];
    }
    const e = el.wink;
    if (!t) {
      if (S.da) e.classList.remove('da');
      S.da = null;
      return;
    }
    const key = id + '|' + t + '|' + dot;
    if (!S.da || S.da.key !== key) {
      // (turning past a thing does not light it up)
      const neu = !S.da || S.da.id !== id;
      S.da = { key, id, seit: neu ? S.uhr : S.da.seit, art: taste === 'Q' ? 'ab:' + t : '' };
      e.classList.toggle('punkt', dot);
      e.firstChild.textContent = dot ? '' : taste;
      e.lastChild.textContent = dot ? '' : t;
      e.setAttribute('aria-label', t);
      if (neu) S.x = NaN;
    }
    e.style.setProperty('--p', h ? Math.min(1, h.t / h.dur).toFixed(3) : '0');
    e.classList.toggle('laeuft', !!h);
    // where it is in the picture, kept clear of the edges; it follows softly
    const W = stage.clientWidth,
      H = stage.clientHeight;
    let x = W / 2,
      y = H * 0.7;
    if (p) {
      _v.set(p[0], (Number.isFinite(p[2]) ? p[2] : P.feet + 0.9) + 0.12, -p[1]).project(cam);
      if (_v.z < 1) {
        x = Math.max(W * 0.2, Math.min(W * 0.74, ((_v.x + 1) / 2) * W));
        y = Math.max(H * 0.24, Math.min(H * 0.78, ((1 - _v.y) / 2) * H));
      }
    }
    const k = Number.isFinite(S.x) ? 1 - Math.exp(-dt * 14) : 1;
    S.x = k === 1 ? x : S.x + (x - S.x) * k;
    S.y = k === 1 ? y : S.y + (y - S.y) * k;
    e.style.transform = `translate3d(${S.x.toFixed(1)}px,${S.y.toFixed(1)}px,0)`;
    e.classList.toggle('da', S.uhr - S.da.seit > 0.14);
  }

  // ---------------- morning, noon, evening, night ----------------
  const lichter = () => {
    const rs = safe(() => DN.riseSet(CLOCK.t, 'sun'), null) || {};
    return R.stunden(rs.up, rs.down);
  };
  function stelle(min) {
    if (CLOCK.warp) CLOCK.cancel();
    CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + min;
    safe(() => CLOCK.ui());
    safe(() => DN.update(true));
    markDirty(true);
  }
  function zeit(id) {
    if (!S.an) return null;
    const H = lichter(),
      q = (id && H.find(h => h.id === id)) || R.naechste(CLOCK.t, H);
    S.zeit = q.id;
    S.n.zeit++;
    BLENDE.ueber(() => stelle(q.min), { ms: 1300, kind: 'motion', max: 3.2 });
    sage(q.name + ', ' + R.uhr(q.min) + ' Uhr', 2600);
    return q;
  }
  // the wheel while T is held: a quarter of an hour a notch; the light follows when the wheel rests
  window.addEventListener(
    'wheel',
    e => {
      if (!S.an || !S.tAb) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      S.tRad = true;
      if (S.tSoll === null) S.tSoll = Math.round((CLOCK.t % 1440) / 15) * 15;
      S.tSoll = Math.max(0, Math.min(1425, S.tSoll + (e.deltaY < 0 ? 15 : -15)));
      S.tRuhe = 0.24;
      sage(R.uhr(S.tSoll) + ' Uhr', 2400);
    },
    { capture: true, passive: false }
  );

  // ---------------- keys: the workplace's are asleep, the walker's go on to the game ----------------
  const GEHEN = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' ', 'c', 'x', 'z', 'e', 'q', 'v', 'f', 'enter', 'capslock', 'control', 'alt', 'meta']); // prettier-ignore
  const tippt = () =>
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName);
  // a window one uses here (the harvest, a talk, a machine's) closes first
  function zuerst() {
    const er = document.getElementById('ggernte');
    if (er && !er.hidden && er.getClientRects().length && window.GGERNTE && window.GGERNTE.zeige)
      return safe(() => (window.GGERNTE.zeige(false), true), false);
    return false;
  }
  function taste(e) {
    const k = String(e.key || '').toLowerCase();
    if (tippt() || HUD.open || HUD.invOpen) return;
    const halt = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const mod = (e.ctrlKey || e.metaKey || e.altKey) && !['control', 'meta', 'alt', 'shift'].includes(k);
    if (!S.an) {
      if (k === TASTE && !mod && !e.repeat && G() && start()) halt();
      return;
    }
    if (/^f\d+$/.test(k)) return;
    if (mod) {
      // (Strg+Z and the like would change the draft unseen; what is the browser's own goes on: reload …)
      if (['z', 'y', 'd', 'c', 'x', 'v'].includes(k)) halt();
      else if (!GEHEN.has(k)) e.stopImmediatePropagation();
      return;
    }
    if (k === TASTE) {
      if (!e.repeat) ende();
      return halt();
    }
    if (k === 'escape') {
      // (a talk, a machine's window, something being used close by their own Esc)
      if (HUD.panelOpen() || GGSPASS.nutzung) return;
      if (!zuerst()) {
        if (PLAY.seat) PLAY.stand();
        else ende();
      }
      return halt();
    }
    if (k === 't') {
      if (!e.repeat) {
        S.tAb = performance.now();
        S.tRad = false;
      }
      return halt();
    }
    if (k === 'm') {
      HUD.setMenu(true);
      return halt();
    }
    if (k === 'q' && S.da && S.da.art) zaehle(S.da.art);
    // (natur-korb: 2 and 3 cook the other dishes)
    if (kocht() && /^[1-3]$/.test(k)) return;
    if (!GEHEN.has(k)) halt();
  }
  GGVTASTEN.nach = taste;
  window.addEventListener(
    'keyup',
    e => {
      if (String(e.key || '').toLowerCase() !== 't' || !S.tAb) return;
      const kurz = performance.now() - S.tAb < 900;
      S.tAb = 0;
      if (S.an && kurz && !S.tRad) zeit();
    },
    true
  );
  window.addEventListener('blur', () => (S.tAb = 0));

  // ---------------- the mouse: while it is caught Esc only lets go of it and no key arrives ----------------
  window.addEventListener(
    'pointerlockchange',
    () => {
      if (!S.an || document.pointerLockElement || !HUD.LOCK.on || HUD.LOCK.self || HUD.panelOpen() || GGSPASS.nutzung)
        return;
      // (the game's own answer to it is its menu: game/hud.js)
      HUD.LOCK.self = true;
      // (another window came to the front: one is still in the garden)
      setTimeout(() => {
        if (!S.an || document.pointerLockElement || document.hidden || !document.hasFocus()) return;
        if (!zuerst()) {
          if (PLAY.seat) PLAY.stand();
          else ende();
        }
      }, 60);
    },
    true
  );
  window.addEventListener(
    'pointermove',
    e => S.an && !document.pointerLockElement && (e.movementX || e.movementY) && zeigKnopf(),
    { capture: true, passive: true }
  );
  // up from a seat with a key or a click: the mouse looks about again
  KERN.on('ggverweilen:aus', () => {
    const u = navigator.userActivation;
    if (S.an && u && u.isActive && !PLAY.seat) setTimeout(() => S.an && !PLAY.seat && HUD.lockNow(), 0);
  });

  // ---------------- per frame ----------------
  KERN.tick(dt => {
    if (!S.an) return;
    S.uhr += dt;
    // (another way out of the garden: a scene, the plan)
    if (P.mode !== 'walk' && !GGANSICHT.fliegt) return void ende({ still: true });
    safe(() => wink(dt));
    wegKnopf();
    if (S.knopfT > 0 && !GGFINGER.an() && (S.knopfT -= dt) <= 0) el.zurueck.classList.remove('da');
    if (S.tSoll !== null && (S.tRuhe -= dt) <= 0) {
      const m = S.tSoll;
      S.tSoll = null;
      S.zeit = 'hand';
      BLENDE.ueber(() => stelle(m), { ms: 900, kind: 'motion', max: 3 });
    }
    // the one line a throw or a ride needs (gg/gg_spass.js writes it into the workplace's hint)
    const h = GGSPASS.nutzung && window.GG && window.GG.el.hin,
      z = h ? h.textContent : '';
    if (z !== S.hin) {
      S.hin = z;
      sage(z, 0);
    }
  }, 'gg/gg_geniessen');
  KERN.on('gg:modus', d => d && !d.on && S.an && ende({ still: true }));

  // ---------------- the ways in: the lever (gg/gg_rahmen.js), the key, the help, a scene ----------------
  function oeffne() {
    const g = G();
    if (g) return void start();
    // from the open world or from an address (?szenario=geniessen): the garden planner opens, and one is in the garden at once
    // (one comes in by the gate here too: the planner's own way in would be a second camera)
    GGHINEIN.S.gewaehlt = false;
    if (!GBAU.on) GBAU.enter('3d');
    let n = 0;
    const t = setInterval(() => {
      if (++n > 80 || S.an) return clearInterval(t);
      if (G() && !HUD.open && start()) clearInterval(t);
    }, 120);
  }
  KERN.scenario('geniessen', {
    label: 'Garten genießen',
    order: 12,
    run: oeffne,
  });
  (window.GGQ = window.GGQ || []).push(g => {
    if (g.hilfe && g.hilfe.zeile)
      g.hilfe.zeile({
        id: 'geniessen',
        order: 71,
        was: 'Genießen',
        wie: '<span class="gg-key">L</span> Garten genießen: hindurchgehen und alles benutzen, ohne Menüs. Noch einmal <span class="gg-key">L</span> oder <span class="gg-key">Esc</span>: zurück.',
        finger: 'Das Blatt oben: hindurchgehen und alles benutzen, ohne Menüs. Unten rechts geht es zurück.',
      });
  });
  return {
    S,
    R,
    start,
    ende,
    schalte,
    oeffne,
    zeit,
    eingang,
    waehle,
    klick,
    sage,
    // game/play.js: does this thought wait? (the planner's advice, or nobody asked)
    still,
    get an() {
      return S.an;
    },
    oft: () => Object.assign({}, oft()),
    vergiss: () => (N = {}),
    stand: () => ({
      an: S.an,
      wink: el.wink && el.wink.classList.contains('da') ? el.wink.lastChild.textContent || '•' : '',
      id: S.da ? S.da.id : '',
      zeit: S.zeit,
      n: Object.assign({}, S.n),
      fehl: S.fehl,
    }),
  };
})();
window.GGGENUSS = GGGENUSS;
