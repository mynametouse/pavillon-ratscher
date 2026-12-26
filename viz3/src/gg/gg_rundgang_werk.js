// ===================== natur-film 3 (V48): the film of one's own workshop (GGRUNDWERK) =====================
// The walk of gg/gg_rundgang.js with other pictures: the workshop shown in the area „Werkstatt“ (gg/gg_werkbereich.js) from the yard, then place after place with the
// people at work – „Vom Block zum Brett“ itself (gg/gg_fertigung_block.js), opened under the held picture and put to the second one wants to see –, the router, if
// the way has one (gg/gg_fertigung_fraese.js), the hall without its roof from above, the evening. Bar, voice, music, the end and „Als Film sichern“ are the walk's.
//   GGRUNDWERK.film(E, H, W)   the pictures (gg/gg_rundgang_werk_rein.js); E: GGWB.S.E, H: the hours of the day (GGRUNDREIN.stunden), W: GGRUNDGANG.lies()
//   GGRUNDWERK.ende()          whatever is still open is closed
// A picture may have a life of its own; the walk asks for: auf() it is its turn · bereit() → may it be shown? · je(t) it has lasted t seconds · halt(v) a pause ·
// raus(q) the picture q comes after it
import { cam } from '../core/head.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GARAGE } from '../garden/garage.js';
import { GGWERK } from './gg_werkstatt.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
import { GGFRAESE } from './gg_fertigung_fraese.js';
import { GGFBLOCK } from './gg_fertigung_block.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
import { GGRUNDWERKREIN as RN } from './gg_rundgang_werk_rein.js';
export const GGRUNDWERK = (() => {
  // how long what is asked for may take (s) before one goes on without the people
  let geduld = 8,
    zeit = 0;
  const seit = () => (performance.now() - zeit) / 1000;
  // the camera belongs to what plays there: the walk only asks where it is
  const _d = { x: 0, y: 0, z: 0 };
  function jetzt() {
    const p = cam.position,
      e = cam.matrixWorld.elements;
    [_d.x, _d.y, _d.z] = [-e[8], -e[9], -e[10]];
    return {
      p: [p.x, -p.z, p.y],
      b: [p.x + _d.x * 3, -(p.z + _d.z * 3), p.y + _d.y * 3],
      fov: cam.fov,
    };
  }
  // roof and walls of the halls and of the garage off, or on again
  function dach(ab) {
    GGWERK.oeffneDach('rundgang', ab ? window.GGWB.hallen() : [], true);
    GARAGE.offen(ab, ab);
  }
  const auf = (E, laden) =>
    GGFBLOCK.zeig({
      B: K.Z.B,
      wege: E.wege,
      plan: K.Z.plan || 1,
      laden: K.Z.laden,
      zahlen: K.Z.zahlen,
      tempo: K.Z.tempo,
      gut: K.Z.gut || 1,
      fraese: () => false,
      steht: () => false,
      stelle: () => false,
      lauf: false,
      gleich: true,
      koepfe: true, // (no window lies over the lower part of this picture)
      ...laden,
    });
  // one place of the board's way
  function platz(E, w, min) {
    let s = null,
      ab = 0;
    return {
      art: 'werk',
      name: w.name,
      t: w.t,
      min,
      ohneUhr: true,
      saetze: w.saetze,
      kam: jetzt,
      auf() {
        s = null;
        zeit = performance.now();
        if (GGFRAESE.S.an) GGFRAESE.zu();
        if (!GGFBLOCK.S.an && !GGFBLOCK.S.ruht) auf(E);
      },
      bereit() {
        if (!GGFBLOCK.S.an || !GGFBLOCK.S.offen) return seit() > geduld;
        if (!s) {
          // (the two come from their files: the first time that takes a moment)
          const da = GGFZWEI.WER.every(q => {
            const f = window.GGHAND && window.GGHAND.figur(q);
            return f && f.da();
          });
          if (!da && seit() < geduld) return false;
          if (!da) geduld = 0.4; // (they do not come: one waits for them only once)
          s = GGFBLOCK.S.A.schritte.find(q => q.id === w.id);
          if (!s) return true;
          ab = s.t0 + w.von * s.d;
          GGFBLOCK.S.fern = w.fern;
          GGFBLOCK.tempo(w.tempo);
          GGFBLOCK.springe(Math.max(0, ab - 0.5 * w.tempo));
          GGFBLOCK.lauf(true);
        }
        // (a run-up of half a second: hands, chips and the camera are on their way when one sees them)
        return GGFBLOCK.S.t >= ab - 0.02 || seit() > 12;
      },
      // the walk's clock leads: while a film is written the encoder now and then stops it
      je(t) {
        if (s) GGFBLOCK.S.t = ab + t * w.tempo;
        // (V49: whoever jumps ahead quickly is overtaken by the fade that closes the one before: it put the walls back)
        dach(true);
      },
      halt: v => GGFBLOCK.lauf(!v),
      raus(q) {
        if (q && q.art === 'werk') return;
        if (GGFBLOCK.S.an || GGFBLOCK.S.ruht) GGFBLOCK.zu();
      },
    };
  }
  // the router: its groove and its edge, ten times as fast
  function fraese(w, id, min) {
    let ab = 0;
    return {
      art: 'fraese',
      name: w.name,
      t: w.t,
      min,
      ohneUhr: true,
      saetze: w.saetze,
      kam: jetzt,
      auf() {
        zeit = performance.now();
        if (GGFBLOCK.S.an || GGFBLOCK.S.ruht) GGFBLOCK.zu();
        GGFRAESE.zeig(id, { B: K.Z.B, film: true });
        ab = 0;
      },
      bereit() {
        if (!GGFRAESE.S.an) return seit() > 8;
        if (!ab) {
          const L = GGFRAESE.S.prog.schritte,
            q = L.find(q => q.id === 'rille') || L.find(q => q.art === 'bahn') || L[0];
          ab = q.t + 4;
          GGFRAESE.springe(ab - 8);
          GGFRAESE.tempo(w.tempo);
          GGFRAESE.kamera('schnitt');
          GGFRAESE.lauf(true);
        }
        return GGFRAESE.S.t >= ab - 0.2 || seit() > 12;
      },
      halt: v => GGFRAESE.lauf(!v),
      raus() {
        if (GGFRAESE.S.an) GGFRAESE.zu();
      },
    };
  }
  function film(E, H, W) {
    const G = window.GGWB.mitte(),
      boden = (() => {
        const m = LAGE.nach(...G.m);
        return W.boden(m[0], m[1]);
      })(),
      // from the drawing into the garden
      kam = (art, g) => {
        const f = RN.kamera(art, g);
        return u => {
          const c = f(u);
          return {
            p: [...LAGE.nach(c.p[0], c.p[1]), boden + c.p[2]],
            b: [...LAGE.nach(c.b[0], c.b[1]), boden + c.b[2]],
            fov: c.fov,
          };
        };
      },
      // the side from which no tree and no other house stands before it
      hof = Object.assign({}, G, { az: G.az + window.GGWB.drehe([...G.m, 0.4, G.weit * 1.15, 12, G.az]) }),
      L = [
        {
          art: 'hof',
          name: '',
          t: 6.6,
          min: H.tor + 60,
          ohneUhr: true,
          saetze: [['werkstatt', 0.9]],
          kam: kam('hof', hof),
          je: () => dach(false),
        },
      ],
      oben = Object.assign({}, G, { az: G.az + window.GGWB.drehe([...G.m, 0.2, G.weit * 1.2, 54, G.az]) }),
      router = GBAU.state.items.find(it => it.typ === 'fert-fraese');
    // (which steps there are says the film itself: opened for a moment, before the first picture is seen)
    let ids = [];
    if (auf(E)) {
      ids = GGFBLOCK.S.A.schritte.map(q => q.id);
      GGFBLOCK.zu();
    }
    for (const w of RN.wahl(ids, E.wege, { fraese: !!router && E.wege['planen-o'] === 'cnc' }))
      L.push(w.id === 'fraese' ? fraese(w, router.id, H.platz) : platz(E, w, H.platz));
    L.push(
      {
        art: 'oben',
        name: 'Von oben',
        t: 6,
        min: H.oben,
        ohneUhr: true,
        saetze: [['w-rand', 0.8]],
        kam: kam('oben', oben),
        auf: () => dach(true),
        je: () => dach(true),
        raus: () => dach(false),
      },
      {
        art: 'ende',
        name: '',
        t: 7.4,
        min: H.gold,
        ohneUhr: true,
        // (their goal of 25.12.2026, as long as it is set)
        saetze: window.GGWB.merk.ziel >= 1000 ? [['w-ziel', 0.9]] : [],
        kam: kam('ende', hof),
        je: () => dach(false),
        ende: true,
      }
    );
    return L;
  }
  function ende() {
    if (GGFRAESE.S.an) GGFRAESE.zu();
    if (GGFBLOCK.S.an || GGFBLOCK.S.ruht) GGFBLOCK.zu();
    dach(false);
    if (window.GGWB) window.GGWB.dach();
  }
  return { film, ende };
})();
window.GGRUNDWERK = GGRUNDWERK;
