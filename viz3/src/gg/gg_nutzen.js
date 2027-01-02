// ===================== feat/garten-innen: using what stands in the planned buildings (GGNUTZEN) =====================
// Falko, 3.12.2026: „… auch was die Benutzung der Gegenstände in den jeweiligen Bauten angeht“. Every use point of a furnished building
// (gbau/gb_innen.js: the things' own `nutzen` and what is built in – the sauna's benches) becomes an entry of the action button
// (KERN.act) while its things are loaded (gg/gg_innen.js): sitting and lying through the game's own seats (PLAY.sit, as garden/garten_in.js
// does it for the buildings of today), lamps and lanterns with real light. The light: the garden buildings' one shared point light
// (garden/garten_in.js GARTEN, registered in GLAMPS like the atelier's lamps – no new light, no new shader program; it goes to the lit
// lamp in the room one stands in). KERN.lights.borrow lends the pavilion's lights only while the pavilion does not need them – within
// 60 m of it, the whole garden, it does (core/kern.js pool home()), so it cannot light a planned arbour; see the feature doc.
// A lamp on the ceiling is switched at the door and comes on by itself at dusk while someone is near (like the pavilion's); lanterns
// and oil lamps are lit by hand. In the mode on foot and in the open world alike.
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { DOORS } from '../core/geo.js';
import { PLAY, SFX } from '../game/play.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { ABEND } from '../time/abend.js'; // v26
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GGDINGE } from './gg_dinge.js';
import { GGINNEN } from './gg_innen.js';
import { GGFEUER } from './gg_feuer.js';
import { GGABEND } from './gg_dinge_abend.js'; // natur-aussen
import { GGINNENRAUM } from './gg_innen_raum.js'; // natur-innen
export const GGNUTZEN = (() => {
  const S = { acts: 0, lampen: 0, sitzt: 0, licht: 0 };
  // per building: { sig, acts: [ids], lamps: [lamp] }
  const B = new Map();
  // lamp: { key, id, i, k, n, rec (GLAMPS entry), elektrisch, an, hand: { an, nacht } | null }
  const LAMPEN = new Map();
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg/gg_nutzen', e);
      return d;
    }
  };
  // site ↔ the building's frame
  const zuLokal = (L, x, y) => {
    const r = L.r,
      dx = x - r.cx,
      dy = y - r.cy;
    return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c];
  };
  const zuWelt = (L, x, y) => GB3D.toSite(L.r, x, y);
  // a planned thing with its interior, or null: an id of another draft can stand for a thing without one (an idea laid into drafts one
  // after the other – garten-bestand V20t: GAME.step threw „reading 'raum'“ in the throttled tick and in the uses' places)
  const lebt = id => {
    const l = GB3D.LIVE.get(id);
    return l && l.B && l.B.innen && l.B.innen.raum ? l : null;
  };
  // is the walker in this building (or on its porch)
  function drin(L, x, y, z) {
    const R = L.B.innen && L.B.innen.raum;
    if (!R) return false;
    const [lx, ly] = zuLokal(L, x, y);
    if (z !== undefined && (z < L.gz - 0.5 || z > L.gz + R.zf + R.zh + 1)) return false;
    if (Math.abs(lx) <= R.hw + 0.05 && Math.abs(ly) <= R.hd + 0.05) return true;
    const V = R.veranda;
    return !!V && lx >= V[0] - 0.1 && lx <= V[1] + 0.1 && ly >= V[2] - 0.2 && ly <= V[3] + 0.2;
  }
  // (v26: the evening of all lights, time/abend.js)
  const nacht = () => ABEND.nacht;
  let ARBEIT = null; // V53: when a lamp to work by burns: gg/gg_werk_licht.js says so (thing) → true
  const name = n => {
    const d = n.d ? GBINNEN.ding(n.d) : null;
    return d ? d.name : '';
  };
  // ---------------- seats and beds ----------------
  function sitzAct(id, n, k) {
    const aid = 'gginnen:' + id + ':' + k,
      lie = n.art === 'liegen',
      L = () => lebt(id);
    KERN.act({
      id: aid,
      r: n.fest ? 1.5 : 1.2,
      get prio() {
        return -0.12 + vorGriff();
      },
      label: () => {
        if (PLAY.seat || !L() || !seite(id, n)) return null;
        // natur-verweilen: between two trees it hangs without its stand (gg/gg_verweilen_baum.js)
        return n.d ? n.label + ' · ' + ((window.GGVBAUM && window.GGVBAUM.wort(id, n)) || name(n)) : n.label;
      },
      pos: () => {
        const l = L();
        if (!l) return null;
        const [x, y] = zuWelt(l, n.x, n.y);
        return [x, y, l.gz + l.B.innen.raum.zf + n.eye - 0.6];
      },
      gest3: null,
      run: () => {
        const l = L();
        if (!l) return;
        const [x, y] = zuWelt(l, n.x, n.y),
          o = {
            x,
            y,
            eye: l.gz + l.B.innen.raum.zf + n.eye,
            yaw: (((n.yaw + l.it.az - 90) % 360) + 360) % 360,
            pitch: lie ? 10 : -4,
            kind: lie ? 'lie' : 'sit',
            leaveLabel: 'Aufstehen',
            onSit: () => {
              S.sitzt++;
              if (SFX.drop) SFX.drop();
              KERN.emit('gginnen:sitzt', { id, art: n.art, d: n.d, i: n.i });
            },
            onLeave: () => KERN.emit('gginnen:steht', { id }),
          };
        if (lie) {
          o.primary = () => {
            if (DN.canSleep && DN.canSleep()) DN.sleep();
          };
          o.primaryLabel = () => (DN.canSleep && DN.canSleep() ? 'Schlafen bis 7 Uhr' : '');
        }
        if (window.GGVERWEILEN) window.GGVERWEILEN.vor(o, { id, n }); // natur-verweilen: the hammock takes one in and swings
        PLAY.sit(o);
      },
    });
    return aid;
  }
  // in the workplace on foot gg/gg_griff.js takes planned things up with E (its action: prio 2, from up to 16 m): standing at a use, the
  // use comes first – a step farther away (out of the use's reach) E takes the thing up; while something is armed griff sets it (prio 40)
  const vorGriff = () => (window.GGGRIFF && GGGRIFF.an && !(GGGRIFF.armiert && GGGRIFF.armiert()) ? 3 : 0);
  // game time (seconds), for what moves while one uses it – the swing
  let uhr = 0;
  KERN.tick(dt => {
    uhr += dt;
  }, 'gg/gg_nutzen:uhr');
  // planer „Ideen“ (F23): is a wall of a planned house, or its closed door, between here and a place of its frame
  const dazwischen = (l, n) =>
    GBINNEN.wand(l.B, zuLokal(l, P.x, P.y), [n.x, n.y], P.feet - l.gz + 1, d => {
      const D = DOORS['gbau:' + l.it.id + ':' + d.key];
      return !!D && D.t < 0.5;
    });
  // … and nothing at all is offered through such a wall: inside a house one was asked whether the apples of the tree behind it were ripe. Asked for every offer near by (its place on
  // the site and its name: game/play.js, gg/gg_geniessen.js) and for what grows (gg/gg_ernte.js). What belongs to the house itself says so on its own (seite)
  function hinterWand(x, y, name = '') {
    const wem = (/^(?:gg[^:]*|door:gbau):(\d+)(?::|$)/.exec(name) || [])[1],
      k = Math.max(0, 1 - 0.15 / (Math.hypot(x - P.x, y - P.y) || 1)); // (what hangs on a wall is used from before it)
    for (const [id, l] of GB3D.LIVE) {
      if (!l.doors.length || String(id) === wem || !lebt(id)) continue;
      const f = l.B.foot,
        [a, b] = zuLokal(l, P.x, P.y);
      if (Math.abs(a) > f.hx + 5 || Math.abs(b) > f.hy + f.ver + 5) continue;
      const [c, d] = zuLokal(l, P.x + (x - P.x) * k, P.y + (y - P.y) * k);
      if (dazwischen(l, { x: c, y: d })) return true;
    }
    return false;
  }
  // … and before its door E is the door: a wagon has its lamp right beside it
  const vorTuer = l =>
    l.it.typ === 'ding' &&
    l.doors.some(k => {
      const d = DOORS[k],
        [x, y] = d ? [d.pos[0] - P.x, d.pos[1] - P.y] : [9, 9],
        w = (P.yaw * Math.PI) / 180;
      return Math.hypot(x, y) < 1.3 && x * Math.sin(w) + y * Math.cos(w) > 0.5 * Math.hypot(x, y);
    });
  // inside a closed building one uses what is inside, on its porch or outside what is there – not through the wall
  function seite(id, n) {
    const l = lebt(id),
      R = l && l.B.innen && l.B.innen.raum,
      p = P;
    if (l && l.it.typ === 'ding' && l.doors.length) return !dazwischen(l, n); // planer „Ideen“
    if (!R || !R.tuer || !p) return true;
    const innenPunkt = Math.abs(n.x) <= R.hw + 0.05 && Math.abs(n.y) <= R.hd + 0.05,
      [lx, ly] = zuLokal(l, p.x, p.y),
      innenIch = Math.abs(lx) <= R.hw + 0.05 && Math.abs(ly) <= R.hd + 0.05;
    return innenPunkt === innenIch;
  }
  const denke = (t, ms) => {
    if (PLAY.think) PLAY.think(t, ms);
  };
  const posOf = (id, n, z) => () => {
    const l = lebt(id);
    if (!l) return null;
    const [x, y] = zuWelt(l, n.x, n.y);
    return [x, y, l.gz + l.B.innen.raum.zf + (z === undefined ? n.z : z)];
  };
  // where the wood comes from (said in the text): the crate beside the stove, the wood store of the plan, else the shed
  function holzher(id) {
    const I = lebt(id) && lebt(id).B.innen;
    if (I && I.liste.some(e => e.d === 'holzkiste')) return 'aus der Holzkiste';
    if (window.GBAU && GBAU.state.items.some(q => q.typ === 'holzlager')) return 'vom Holzlager';
    return 'aus dem Schuppen';
  }
  // ---------------- stoves and fires: lay wood, light it, put more on; the Aufguss ----------------
  function feuerAct(id, L, n, k) {
    const key = id + ':' + k,
      R = L.B.innen.raum,
      d = n.d ? GBINNEN.ding(n.d) : null,
      // a thing (stove, fire bowl) or what is built in (the sauna's stove, the tub's stove, the fire place)
      ofen = n.art === 'ofen' || (d && d.kat === 'ofen'),
      // natur-innen: rohre – the mouth of its flue over the roof
      flue =
        n.flue ||
        (n.d && L.B.innen.rohre && L.B.innen.rohre[n.i]) ||
        (d && ofen ? [n.x, n.y, GBINNEN.huelle(L.B.innen.liste[n.i], R)[5]] : null);
    GGFEUER.quelle(key, {
      id,
      art: ofen ? 'ofen' : 'feuer',
      x: n.x,
      y: n.y,
      z: n.z,
      flue,
      sauna: (!!R.baenke || !!n.sauna) && n.fest === 'ofen', // natur-haeuser: a barrel's stove (n.sauna)
      zuber: !!n.zuber,
      strom: !!n.strom, // planer: a sauna that runs on current
      i: n.d ? n.i : -1,
    });
    const wer = d ? d.name : n.label,
      aid = 'gginnen:' + id + ':' + k;
    KERN.act({
      id: aid,
      r: n.r || 1.4,
      get prio() {
        return 0.02 + vorGriff();
      },
      label: () => {
        const z = GGFEUER.zustand(key);
        if (!z || PLAY.seat || !lebt(id) || !seite(id, n)) return null;
        if (n.strom) return (z.brennt ? 'Ofen ausschalten' : 'Ofen einschalten') + ' · ' + wer;
        return (z.brennt ? 'Holz nachlegen' : z.holz ? 'Feuer anzünden' : 'Holz einlegen') + ' · ' + wer;
      },
      pos: posOf(id, n),
      run: () => {
        const z = GGFEUER.zustand(key);
        if (!z) return;
        if (n.strom) {
          if (z.brennt) GGFEUER.loesche(key);
          else if (GGFEUER.einlegen(key) || z.holz) GGFEUER.anzuenden(key);
          denke(
            z.brennt
              ? 'Der Ofen ist aus. Die Steine bleiben noch eine Weile heiß.'
              : 'Der Saunaofen heizt. In einer guten halben Stunde hat die Kabine 80 °C.'
          );
        } else if (z.brennt) {
          GGFEUER.nachlegen(key);
          denke('Nachlegen, wenn nur noch Glut ist – zwei, drei Scheite, nicht vollstopfen.');
        } else if (z.holz) {
          GGFEUER.anzuenden(key);
          denke(
            n.zuber
              ? 'Der Zuberofen brennt. 1.500 Liter brauchen etwa drei Stunden bis 38 °C – vorher umrühren.'
              : GGFEUER.Q.get(key).sauna
                ? 'Der Saunaofen brennt. In 45 bis 60 Minuten hat die Kabine 80 °C.'
                : ofen
                  ? 'Das Feuer brennt. Von oben angezündet raucht es weniger; in einer halben Stunde ist es warm.'
                  : 'Das Feuer brennt. Funkenflug: 5 m zu Holz und Hecken, Wasser in der Nähe.'
          );
        } else {
          GGFEUER.einlegen(key);
          denke(`Holz ${holzher(id)}: trockenes Hartholz (unter 20 % Feuchte), Anzündholz und Späne obenauf.`);
        }
      },
    });
    return aid;
  }
  function aufgussAct(id, L, n, k, ofenKey) {
    const aid = 'gginnen:' + id + ':' + k,
      kuebel = () => {
        const l = lebt(id);
        return !!l && l.B.innen.liste.some(e => ['saunakuebel', 'holzeimer', 'zinkeimer'].includes(e.d));
      };
    KERN.act({
      id: aid,
      r: n.r || 1.7,
      get prio() {
        return 0.04 + vorGriff();
      },
      label: () => {
        const z = GGFEUER.zustand(ofenKey);
        if (!z || !lebt(id) || !seite(id, n)) return null;
        return `Aufguss · ${z.t} °C · ${z.rh} %`;
      },
      pos: posOf(id, n, 0.9),
      run: () => {
        const z = GGFEUER.zustand(ofenKey);
        if (!z) return;
        if (!kuebel()) return void denke('Erst einen Kübel mit Wasser und Kelle auf die untere Bank stellen.');
        if (z.t < 60) return void denke(`Noch ${z.t} °C – der Ofen muss erst heiß sein (ab etwa 70 °C).`);
        GGFEUER.aufguss(ofenKey);
        const y = GGFEUER.zustand(ofenKey);
        denke(
          `${y.t} °C · ${y.rh} % – Aufguss: wenig Wasser, eine Kelle nach der anderen; nie Öl pur auf die Steine.`,
          5000
        );
      },
    });
    return aid;
  }
  // ---------------- the tub, the swing ----------------
  function badAct(id, n, k) {
    const aid = 'gginnen:' + id + ':' + k;
    KERN.act({
      id: aid,
      r: 1.6,
      get prio() {
        return -0.05 + vorGriff();
      },
      label: () => (PLAY.seat || !lebt(id) ? null : n.label),
      pos: posOf(id, n),
      run: () => {
        const l = lebt(id);
        if (!l) return;
        const [x, y] = zuWelt(l, n.x, n.y),
          z0 = l.gz + l.B.innen.raum.zf;
        PLAY.sit({
          x,
          y,
          eye: z0 + n.eye,
          yaw: (((n.yaw + l.it.az - 90) % 360) + 360) % 360,
          pitch: -2,
          kind: 'sit',
          leaveLabel: 'Aussteigen',
          onSit: () => {
            S.sitzt++;
            KERN.emit('gginnen:sitzt', { id, art: 'baden' });
            const of = [...GGFEUER.Q.values()].find(q => q.id === id && q.zuber),
              warm = of && of.brennt;
            denke(
              warm
                ? `Das Wasser wird warm – ${n.liter || 1500} Liter. Länger als 20 Minuten am Stück wird es zu viel.`
                : `Kalt! ${n.liter || 1500} Liter Wasser – erst den Zuberofen anheizen.`
            );
          },
          onLeave: () => KERN.emit('gginnen:steht', { id }),
        });
      },
    });
    return aid;
  }
  function schaukelAct(id, n, k) {
    const aid = 'gginnen:' + id + ':' + k;
    KERN.act({
      id: aid,
      r: 1.3,
      get prio() {
        return -0.05 + vorGriff();
      },
      label: () => (PLAY.seat || !lebt(id) ? null : n.label),
      pos: posOf(id, n, n.eye - 0.6),
      run: () => {
        const l = lebt(id);
        if (!l) return;
        const z0 = l.gz + l.B.innen.raum.zf,
          seil = Math.max(0.8, (n.pivot || 2) - n.z),
          T = 2 * Math.PI * Math.sqrt(seil / 9.81),
          t0 = uhr,
          [x, y] = zuWelt(l, n.x, n.y);
        PLAY.sit({
          x,
          y,
          eye: z0 + n.eye,
          yaw: (((n.yaw + l.it.az - 90) % 360) + 360) % 360,
          pitch: 0,
          kind: 'sit',
          leaveLabel: 'Absteigen',
          // the view sways with the seat: a pendulum along the building's y, from the beam
          follow: () => {
            const ll = lebt(id);
            if (!ll) return null;
            const t = uhr - t0,
              th = ((Math.min(1, t / 3) * 28 * Math.PI) / 180) * Math.sin((2 * Math.PI * t) / T),
              ly = n.y + Math.sin(th) * (seil + 0.3),
              lz = (n.pivot || 2) - Math.cos(th) * (seil - 0.76),
              p = zuWelt(ll, n.x, ly);
            return { x: p[0], y: p[1], z: ll.gz + ll.B.innen.raum.zf + lz };
          },
          onSit: () => {
            S.sitzt++;
            KERN.emit('gginnen:sitzt', { id, art: 'schaukeln' });
          },
          onLeave: () => KERN.emit('gginnen:steht', { id }),
        });
      },
    });
    return aid;
  }
  // ---------------- water, beds, vents ----------------
  const OFFEN = new Map();
  // the lids of a cold frame
  const deckel = (l, da) => {
    const m = GB3D.mat('glas', l.B.o);
    for (const c of l.group.children) if (c.isMesh && c.material === m) c.visible = da;
  };
  // can one reach a point of a planned thing (metres of the site) from where one stands: not through the lids of a closed cold frame, not through the wall
  // of a glass house (gg/gg_ernte.js asks before it offers what is ripe there)
  function erreicht(id, x, y) {
    const l = lebt(id);
    if (!l) return true;
    if (l.it.typ === 'fruehbeet' && ![...OFFEN].some(([k, an]) => an && k.startsWith(id + ':'))) return false;
    const [lx, ly] = zuLokal(l, x, y);
    return seite(id, { x: lx, y: ly });
  }
  function tunAct(id, L, n, k) {
    const aid = 'gginnen:' + id + ':' + k,
      key = id + ':' + k;
    // (built anew while it is open – a lettuce was cut out of it: the lids stay off)
    if (n.was === 'fruehbeet' && OFFEN.get(key)) deckel(L, false);
    KERN.act({
      id: aid,
      r: 1.4,
      get prio() {
        return 0 + vorGriff();
      },
      label: () => {
        if (PLAY.seat || !lebt(id) || !seite(id, n)) return null;
        if (n.was === 'dusche') return GGFEUER.laeuft(id) ? 'Wasser aus' : 'Duschen';
        if (n.art === 'oeffnen') return OFFEN.get(key) ? 'Schließen' : n.label;
        return n.label;
      },
      pos: posOf(id, n),
      run: () => {
        const l = lebt(id);
        if (!l) return;
        if (n.was === 'dusche') {
          const an = !GGFEUER.laeuft(id);
          GGFEUER.dusche(id, n.brause, an);
          if (an) {
            const h = window.CLOCK ? (CLOCK.t % 1440) / 60 : 12;
            denke(
              h > 13 && h < 20
                ? 'Der schwarze Sack hat das Wasser in der Sonne auf etwa 35 °C gebracht.'
                : 'Morgens ist das Wasser im Sack noch kalt – nach einem Sonnentag hat es 35 °C.'
            );
          }
        } else if (n.was === 'hahn') {
          GGFEUER.klang('wasser', zuWelt(l, n.x, n.y), 2.5);
          denke('10 Liter Regenwasser in der Kanne – weich und nicht zu kalt für die Beete.');
        } else if (n.art === 'giessen') {
          GGFEUER.klang('wasser', zuWelt(l, n.x, n.y), 2);
          denke(
            n.label.startsWith('Beete')
              ? 'Tomaten lieber zweimal die Woche durchdringend gießen als jeden Tag ein bisschen – und nie über die Blätter.'
              : 'Morgens an die Wurzeln gießen, nicht über die Blätter – im Sommer 10 bis 20 Liter je m² und Woche.'
          );
        } else if (n.art === 'oeffnen') {
          const an = !OFFEN.get(key);
          OFFEN.set(key, an);
          // the cold frame's lids lifted off while it is open
          if (n.was === 'fruehbeet') deckel(l, !an);
          denke(
            an
              ? n.was === 'fruehbeet'
                ? 'Ab 20 °C in der Sonne lüften – abends wieder schließen, sonst erfrieren die Jungpflanzen.'
                : 'Tür und Fenster auf, sobald es drinnen über 25 °C hat – Tomaten mögen keine Hitze über 30 °C.'
              : 'Wieder zu – die Wärme bleibt drin.'
          );
          KERN.emit('gginnen:offen', { id, an });
          markDirty(true);
        }
      },
    });
    return aid;
  }
  // natur-aussen: what a thing does when one takes it in the hand (gg_dinge_tun.js): a pump's handle
  function dingAct(id, n, k) {
    const aid = 'gginnen:' + id + ':' + k;
    KERN.act({
      id: aid,
      r: 1.5,
      get prio() {
        return 0 + vorGriff();
      },
      label: () => (PLAY.seat || !lebt(id) || !seite(id, n) ? null : n.label),
      pos: posOf(id, n),
      run: () => {
        if (window.GGTUN && GGTUN.tue(id, n.i, n.was) && n.was === 'pumpen')
          denke('Kaltes Wasser aus dem Brunnenrohr – nach ein paar Hüben läuft es von selbst weiter in den Trog.');
      },
    });
    return aid;
  }
  // ---------------- lamps ----------------
  function lampe(id, L, n, k) {
    const d = GBINNEN.ding(n.d),
      key = 'gginnen:' + id + ':' + n.i + ':' + n.k,
      // natur-aussen: daemmer – solar, comes on at dusk; natur-haeuser: a lamp built in (n.selbst) too
      elektrisch = !!(d && (d.decke || (d.wand && d.hoch) || d.daemmer)) || !!n.selbst,
      R = L.B.innen.raum,
      // where the light comes from: just under a ceiling lamp's shade, in the glass of a lantern
      rec = {
        key,
        b: { c: [L.it.x, L.it.y], az: L.it.az },
        lx: n.x,
        ly: n.y,
        z: L.gz + R.zf + n.z,
        mat: null,
        glow: 0,
        dist: Math.max(3, (n.weite || 4) * 1.1),
        inten: (n.staerke || 1) * (elektrisch ? 3.2 : 2.4),
        color: n.farbe || 0xffd6a0,
        sw: null,
        label: d ? d.name : 'Lampe',
        room: (x, y, z) => {
          const l = lebt(id);
          // natur-aussen: a lamp outside lights whoever is near it, not only who stands in it
          if (l && l.it.typ === 'ding') return Math.hypot(x - l.it.x, y - l.it.y) < (n.weite || 4) * 1.3;
          return !!l && drin(l, x, y, z);
        },
        r: 1.3,
      };
    const lp = {
      key,
      id,
      i: n.i,
      k: n.k,
      n,
      rec,
      elektrisch,
      an: false,
      hand: null,
      verandaLampe: R.veranda && n.y > R.hd,
    };
    // natur-aussen: what stands outside or under an open roof lights up what is near it by itself (gg_dinge_abend.js) – the shared lamp is for rooms
    if (innen(id)) GLAMPS.push(rec);
    LAMPEN.set(key, lp);
    const aid = 'gginnen:' + id + ':' + k;
    if (n.d === 'ledleiste') return aid; // V53: it has a sensor, nobody switches it (gg/gg_werk_licht.js)
    KERN.act({
      id: aid,
      r: 1.3,
      get prio() {
        return 0.05 + vorGriff();
      },
      label: () => {
        const l = lebt(id);
        if (!l || PLAY.seat || !seite(id, n.schalter ? { x: n.schalter[0], y: n.schalter[1] } : n) || vorTuer(l))
          return null;
        if (elektrisch) return lp.an ? 'Licht aus' : 'Licht an';
        const nm = (d && d.zuend) || (d && d.id === 'laterne' ? 'Laterne' : 'Lampe'); // natur-aussen: zuend – what one lights
        return lp.an ? nm + ' löschen' : nm + ' anzünden';
      },
      pos: () => {
        const l = lebt(id);
        if (!l) return null;
        const p = n.schalter || [n.x, n.y, n.z],
          [x, y] = zuWelt(l, p[0], p[1]);
        return [x, y, l.gz + R.zf + (n.schalter ? p[2] : Math.min(n.z, 1.4))];
      },
      run: () => schalte(key),
    });
    return aid;
  }
  // natur-aussen: stands it in a closed house ('innen') or in the open ('')
  const innen = id => {
    const l = lebt(id);
    return l && l.it.typ !== 'ding' && l.B.innen.raum.tuer ? 'innen' : '';
  };
  function setze(lp, an) {
    if (lp.an === an) return;
    lp.an = an;
    safe(() => GARTEN.set(lp.key, an, true));
    const t = GGINNEN.dinge(lp.id).find(q => q.i === lp.i);
    if (t && t.g) GGDINGE.licht(t.g, an, innen(lp.id)); // natur-aussen: innen
    S.licht += an ? 1 : 0;
    KERN.emit('gginnen:licht', { id: lp.id, i: lp.i, an });
    markDirty(true);
  }
  // by hand: holds until day turns to night or back
  function schalte(key, an) {
    const lp = LAMPEN.get(key);
    if (!lp) return false;
    const v = an === undefined ? !lp.an : !!an;
    lp.hand = { an: v, nacht: nacht(), mal: ABEND.mal };
    setze(lp, v);
    if (SFX.click) SFX.click();
    return v;
  }
  function weg(id, ganz) {
    const E = B.get(id);
    if (!E) return;
    for (const a of E.acts) KERN.unact(a);
    if (ganz) for (const k of E.feuer) GGFEUER.weg(k);
    for (const lp of E.lamps) {
      safe(() => GARTEN.set(lp.key, false, true));
      const j = GLAMPS.indexOf(lp.rec);
      if (j >= 0) GLAMPS.splice(j, 1);
      LAMPEN.delete(lp.key);
    }
    B.delete(id);
    safe(() => GARTEN.place(true));
  }
  // the use points of one building registered anew (its list or its build changed)
  function melde(id, L) {
    const hand = new Map();
    const alt = B.get(id);
    if (alt) for (const lp of alt.lamps) hand.set(lp.i + ':' + lp.k, { an: lp.an, hand: lp.hand });
    weg(id);
    const I = L.B.innen,
      E = {
        sig: GGINNEN.ALL.get(id).sig + '|' + L.it.x + '|' + L.it.y + '|' + L.it.az,
        L,
        acts: [],
        lamps: [],
        feuer: [],
      },
      N = GBINNEN.nutzenR(I.raum, I.liste),
      sichtbar = new Set(GGINNEN.dinge(id).map(t => t.i));
    let ofenKey = null;
    N.forEach((n, k) => {
      if (n.art === 'ofen' && n.fest === 'ofen') ofenKey = id + ':' + k;
    });
    N.forEach((n, k) => {
      // a thing a phone leaves out is not used either
      if (n.d && !sichtbar.has(n.i)) return;
      if (n.art === 'sitzen' || n.art === 'liegen') E.acts.push(sitzAct(id, n, k));
      else if (n.art === 'ofen' || n.art === 'feuer') {
        E.acts.push(feuerAct(id, L, n, k));
        E.feuer.push(id + ':' + k);
      } else if (n.art === 'aufguss' && ofenKey) E.acts.push(aufgussAct(id, L, n, k, ofenKey));
      else if (n.art === 'baden') E.acts.push(badAct(id, n, k));
      else if (n.art === 'schaukeln') E.acts.push(schaukelAct(id, n, k));
      else if (n.art === 'giessen' || n.art === 'oeffnen' || (n.art === 'wasser' && (n.was || (n.liter || 0) >= 100)))
        E.acts.push(
          tunAct(
            id,
            L,
            Object.assign({}, n, {
              was: n.was || (n.d ? 'hahn' : undefined),
              label: n.label === 'Wasser' ? 'Gießkanne füllen' : n.label,
            }),
            k
          )
        );
      else if (n.art === 'tun')
        E.acts.push(dingAct(id, n, k)); // natur-aussen
      else if (n.art === 'licht') {
        E.acts.push(lampe(id, L, n, k));
        const lp = LAMPEN.get('gginnen:' + id + ':' + n.i + ':' + n.k),
          h = hand.get(n.i + ':' + n.k);
        if (h) lp.hand = h.hand;
        E.lamps.push(lp);
      }
    });
    B.set(id, E);
    S.acts = [...B.values()].reduce((s, q) => s + q.acts.length, 0);
    S.lampen = LAMPEN.size;
  }
  // ---------------- per frame (throttled) ----------------
  let acc = 0;
  KERN.tick(dt => {
    if (!GGINNEN.ALL.size && !B.size) return;
    acc += dt;
    if (acc < 0.3) return;
    acc = 0;
    for (const [id, Eg] of GGINNEN.ALL) {
      const L = lebt(id);
      if (!L) continue;
      const E = B.get(id),
        sig = Eg.sig + '|' + L.it.x + '|' + L.it.y + '|' + L.it.az;
      if (!E || E.sig !== sig || E.L !== L) melde(id, L);
    }
    for (const id of [...B.keys()]) if (!GGINNEN.ALL.has(id) || !lebt(id)) weg(id, true);
    // lamps: by hand until day and night change; a ceiling lamp by itself at dusk while someone is within 40 m
    const nt = nacht(),
      o = KERN.where ? KERN.where() : null;
    for (const lp of LAMPEN.values()) {
      const L = lebt(lp.id);
      if (!L) continue;
      lp.rec.b.c[0] = L.it.x;
      lp.rec.b.c[1] = L.it.y;
      lp.rec.b.az = L.it.az;
      lp.rec.z = L.gz + L.B.innen.raum.zf + lp.n.z;
      // (until day turns to night or back, or until the switch for all lights is used)
      if (lp.hand && (lp.hand.nacht !== nt || lp.hand.mal !== ABEND.mal)) lp.hand = null;
      const nah = !!o && Math.hypot(o[0] - L.it.x, o[1] - L.it.y) < 40,
        // natur-aussen: in the evening the lights of the garden burn, candles, lanterns and torches too (GGABEND.alle: the switch in the menu)
        // natur-innen: in a room the light one has chosen for its evenings (o.il): which lamps burn by themselves, how bright
        LI = innen(lp.id) ? GGINNENRAUM.lampe(lp, L) : null,
        want = lp.hand ? lp.hand.an : LI ? LI.an && nah : lp.n.d === 'ledleiste' && ARBEIT ? ARBEIT(L.it) : GGABEND.an && GGABEND.dran(L.it.x, L.it.y); // prettier-ignore
      if (LI) {
        const v = +((lp.n.staerke || 1) * (lp.elektrisch ? 3.2 : 2.4) * (lp.hand ? Math.max(1, LI.k) : LI.k)).toFixed(
          2
        );
        if (lp.rec.inten !== v) {
          lp.rec.inten = v;
          if (GARTEN.cur() === lp.key) safe(() => GARTEN.place(true));
        }
      }
      setze(lp, want);
      // a lamp whose thing has just loaded shows its glow
      const t = GGINNEN.dinge(lp.id).find(q => q.i === lp.i);
      if (t && t.g && !!t.g.userData.an !== lp.an) GGDINGE.licht(t.g, lp.an, innen(lp.id)); // natur-aussen: innen
    }
  }, 'gg/gg_nutzen');
  return {
    S,
    LAMPEN,
    schalte,
    nacht,
    arbeitslicht: f => (ARBEIT = f),
    // the lamps of a building: [{ key, i, an, elektrisch }]
    lampen: id =>
      [...LAMPEN.values()]
        .filter(q => q.id === id)
        .map(q => ({ key: q.key, i: q.i, an: q.an, elektrisch: q.elektrisch })),
    acts: id => (B.get(id) ? B.get(id).acts.slice() : []),
    drin: (id, x, y, z) => {
      const L = lebt(id);
      return !!L && drin(L, x, y, z);
    },
    erreicht,
    hinterWand,
  };
})();
window.GGNUTZEN = GGNUTZEN;
