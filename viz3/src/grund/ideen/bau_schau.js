// ===================== planer: watching how a thing out of a picture comes to be (BAUSCHAU) =====================
// Falko, 1.1.2027 (F23): „… auch eine möglichkeit beim aufbau zuzuschauen soweit möglich – möglich effizient wie das bei bestehenden gebäuden der fall ist … es müssen hier ggf. keien personen sein
// die bauen … wie es stück um stück sinnvoll entsteht und warum. Außer natürlich es sind dinge die man so im ganzen kauft bzw. geliefert bekommt.“
// For what was built after a plan (id_bau.js) the workplace's own two doors open as for every planned building: „Aufbau zeigen“ with its slider (gg/gg_aufbau.js) and „Zuschauen“ with its bar,
// its card and its keys (gg/gg_schau.js, gg_schau_ui.js). Here is only what is different: the steps (bau_schritte.js, worked out beside the page with the thing itself), the pieces that come
// from their stacks (bau_film.js), and a stage without people.
//   BAUSCHAU.merke(nr, K)      K.auf: how the thing nr is put together (id_bau.js says it when it builds it for the garden)
//   BAUSCHAU.L(id)             what gg_schau.js asks of a building: { it, B, gz, W, fokus, buehne(U) → the stage } | null: it is nothing of ours
//   BAUSCHAU.html(id)          its line in the properties
//   BAUSCHAU.klein(K)          → an element: the button „Aufbau ansehen“ for the stage in the window „Ideen“ (bau_buehne.js), and what it shows
import * as THREE from 'three';
import { T } from '../grund_text.js';
import { KERN } from '../../core/kern.js';
import { plain } from '../../core/assets.js';
import { GB3D } from '../../gbau/gb_3d.js';
import { GGAUFBAU } from '../../gg/gg_aufbau.js';
import { GGINNEN } from '../../gg/gg_innen.js';
import { GGSCHBUCH } from '../../gg/gg_schau_buch.js';
import { GGSCHUI } from '../../gg/gg_schau_ui.js';
import { BAUFILM } from './bau_film.js';
import { IDFORM } from './id_form.js';
export const BAUSCHAU = (() => {
  const { max, min, sin, cos, tan, atan2, hypot, abs, sign } = Math,
    RAD = Math.PI / 180,
    AUF = new Map(), // nr → { made, art, steps, S }, bau_schritte.js film
    S = { ms: 0, filme: 0, F: null },
    SATZ = {
      kit: 'Kommt als Bausatz. Alle Teile liegen im Paket und werden der Reihe nach zusammengesetzt.',
      bought: 'Kauft man fertig. Kommt mit der Lieferung und wird nur hingestellt.',
    };
  const merke = (nr, K) => void (K && K.auf && AUF.set(nr, K.auf));
  // what of it stands in the garden as id: its steps and its body (gg_innen.js hangs it in), what stands on it, and its shade on the ground
  function ding(id) {
    const L = GB3D.LIVE.get(id);
    if (!L || L.own || L.it.typ !== 'ding') return null;
    const [t, ...drauf] = GGINNEN.dinge(id),
      f = t && t.g && IDFORM.lies(t.e.d),
      q = f && f.art === 'bau' && AUF.get(f.nr);
    return q && q.steps.length
      ? { id, L, q, d: t.e.d, g: t.g, drauf, name: (t.d && t.d.name) || L.B.facts.name }
      : null;
  }
  // the crate, the cardboard: one of each for all of them
  const STOFF = {};
  const stoff = (k, f, mach = plain) => (STOFF[k] = STOFF[k] || mach({ color: f, roughness: 0.92 }));

  // ---------------- the slider: up to this step, and nothing else ----------------
  const nebenbei = D => [...D.L.group.children.filter(c => c.userData.echt), ...D.drauf.map(t => t.g).filter(Boolean)].map(n => [n, n.visible]); // prettier-ignore
  const PH = new WeakMap();
  const phasen = q => {
    if (!PH.has(q)) PH.set(q, q.steps.map((s, i) => ({ n: i + 1, ph: i + 1, id: s.id, name: s.eigen ? s.name : T(s.name), kurz: s.eigen ? s.name : T(s.name), text: s.eigen ? s.why : T(s.why) }))); // prettier-ignore
    return PH.get(q);
  };
  GGAUFBAU.EIGEN.von = id => {
    const D = ding(id);
    if (!D || D.q.made === 'bought' || D.q.steps.length < 2) return null;
    return {
      g: D.g,
      phasen: phasen(D.q),
      auf() {
        const F = BAUFILM.neu(D.g, D.q),
          neben = nebenbei(D);
        return {
          g: D.g,
          stelle(n) {
            if (F) F.stelle(n);
            for (const [e, v] of neben) e.visible = v && n >= D.q.steps.length;
          },
          weg() {
            if (F) F.weg();
            for (const [e, v] of neben) e.visible = v;
          },
        };
      },
    };
  };

  // ---------------- the film in the garden ----------------
  const LL = new Map();
  function L(id) {
    const D = ding(id);
    if (!D) return null;
    const { it, gz } = D.L,
      alt = LL.get(id),
      so = [D.d, it.x, it.y, it.az, gz].join();
    // (the same object as long as nothing of it has changed: another one ends the film, gg_schau.js)
    if (alt && alt.so === so && alt.g === D.g) return alt.L;
    const { steps, S: teile } = D.q,
      // (the card says the name of the thing above that of the step)
      W = {
        name: D.name,
        allein: true,
        schritte: phasen(D.q).map(p => ({ titel: p.name, phase: p.name, was: p.text, ober: D.name })),
        teile,
      },
      neu = {
        it,
        gz,
        W,
        B: { parts: teile, facts: { name: D.name }, werk: () => W },
        fokus: { art: 'bau', id },
        zeig() {},
        buehne: U => buehne(U, D, W),
      };
    LL.set(id, { so, g: D.g, L: neu, n: steps.length });
    return neu;
  }
  function buehne(U, D, W) {
    const t0 = performance.now(),
      { g, q } = D,
      v = new THREE.Vector3();
    g.updateWorldMatrix(true, false);
    const M = g.matrixWorld,
      y0 = M.elements[13],
      // its own measures → the garden's: x to the east, y to the north, z up
      ort = (x, y, z) => (v.set(x, y, z).applyMatrix4(M), [v.x, -v.z, v.y]),
      boden = (x, z) => max(-1.5, min(1.5, U.boden(...ort(x, 0, z).slice(0, 2)) - y0)),
      // where there is more room beside it lies most of it
      [b, , t] = g.userData.mass,
      luft = s => {
        let n = 0;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (U.frei(...ort(s * (b / 2 + 0.6 + 0.6 * i), 0, -t / 2 - 0.8 + ((t + 1.2) * j) / 4).slice(0, 2))) n++; // prettier-ignore
        return n / 20;
      },
      [r, l] = [luft(1), luft(-1)],
      F = (S.F = BAUFILM.neu(g, { ...q, kiste: stoff('kiste', 0x96744a), karton: stoff('karton', 0xa17a50), boden, seite: l > r + 0.15 ? -1 : 1, nebenan: min(l, r) > 0.5 })), // prettier-ignore
      N = F ? F.N : 0,
      neben = nebenbei(D),
      zeigNeben = an => neben.forEach(([e, war]) => (e.visible = war && an)),
      HOERER = [],
      sag = was => HOERER.forEach(f => f(was, B));
    let schatten = 0, // (seconds since the sun's shadow was drawn anew)
      da = -1;
    const B = {
      W,
      N,
      i: 0,
      tf: 0,
      tn: 0,
      D: null,
      laeuft: false,
      folgt: true,
      tempoK: 1,
      fertig: false,
      // (nobody builds here: nothing is called out, no names over heads)
      S: { text: null },
      LEUTE: [],
      kam: null,
      kopf: (i, o) => o,
      bei: f => HOERER.push(f),
      zu(i) {
        B.i = max(0, min(N, i | 0));
        B.tf = B.tn = 0;
        B.fertig = B.i >= N;
        B.D = { dauer: B.fertig ? 1 : F.dauer[B.i], warten: 1 };
        F.zeit(B.i, 0);
        zeigNeben(B.fertig);
        da = F.da;
        schatten = 0;
        U.dirty(true);
        if (B.fertig && B.laeuft) ((B.laeuft = false), sag('spiel'));
        sag('schritt');
        return true;
      },
      vor: () => B.i < N && B.zu(B.i + 1),
      zurueck: () => B.zu(B.tf > 1.6 && !B.fertig ? B.i : B.i - 1),
      spiel(an) {
        an = an === undefined ? !B.laeuft : !!an;
        if (an && B.fertig) B.zu(0);
        if (an === B.laeuft) return an;
        B.laeuft = an;
        sag('spiel');
        U.dirty();
        return an;
      },
      tempo: k => ((B.tempoK = k), sag('tempo')),
      folge(an) {
        B.folgt = an === undefined ? !B.folgt : !!an;
        K.v.fill(0);
        sag('kamera');
        U.dirty();
        return B.folgt;
      },
      takt(dt) {
        if (B.laeuft) {
          B.tf += dt * B.tempoK;
          if (B.tf >= B.D.dauer) B.zu(B.i + 1);
          else {
            B.tn = B.tf;
            const bewegt = F.zeit(B.i, B.tf);
            schatten += dt;
            // (the shadow follows when something has come to its place, a few times a second at most)
            if (F.da !== da && schatten > 0.3) ((da = F.da), (schatten = 0), U.dirty(true));
            else if (bewegt) U.dirty();
          }
        }
        kamera(dt);
      },
      ende() {
        HOERER.length = 0;
        F.weg();
        S.F = null;
        zeigNeben(true);
        U.dirty(true);
      },
      // the camera at its place at once (tests, pictures)
      springe() {
        for (let i = 0; i < 200; i++) kamera(0.05);
      },
      F,
    };

    // ---------------- the camera: the thing and what still lies beside it, and a little nearer with every step ----------------
    const K = { v: [0, 0, 0, 0, 0, 0], t: 0, q: null },
      ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches,
      kompass = (x, z) => {
        const [o, p] = [ort(0, 0, 0), ort(x, 0, z)];
        return atan2(p[0] - o[0], p[1] - o[1]) / RAD;
      },
      um = (a, b2) => ((((b2 - a) % 360) + 540) % 360) - 180;
    // from its front, a little beside it; where something stands before it, farther round or from higher up
    function richtung() {
      const H = U.hindernis ? U.hindernis() : [],
        fest = H.filter(c => !c[6]),
        laub = H.filter(c => c[6]),
        A = F.ding,
        ecken = [0, 3].flatMap(x => [0.15, 1].flatMap(h => [2, 5].map(z => ort(A[x], A[1] + h * (A[4] - A[1]), A[z])))),
        mitte = ort((A[0] + A[3]) / 2, (A[1] + A[4]) / 2, (A[2] + A[5]) / 2),
        vorn = kompass(0, -1),
        s = sign(um(vorn, kompass(-1, 0))) || 1;
      let best = null;
      for (const [n, el] of [27, 38, 52].entries())
        for (const w of [20, 0, 40, -20, 60, -40, 80, -60, 100, -80, 125, -105, 150, -130, 180]) {
          const az = vorn + s * w,
            R = rahme(F.kasten(0), az, el),
            k = [R.tgt[0] + sin(az * RAD) * cos(el * RAD) * R.r, R.tgt[1] + cos(az * RAD) * cos(el * RAD) * R.r, R.tgt[2] + sin(el * RAD) * R.r]; // prettier-ignore
          let note = -abs(w) / 90 - 0.6 * n;
          if (GGSCHBUCH.steckt(k, H, 0.5)) note -= 9;
          for (const e of [...ecken, mitte])
            note += (GGSCHBUCH.freieSicht(k, e, fest) ? 1 : 0) + (GGSCHBUCH.freieSicht(k, e, laub) ? 0.3 : 0);
          if (!best || note > best.note + 1e-6) best = { note, az, el };
        }
      return best;
    }
    // a box of its own measures so that it fills the free part of the picture → { tgt, r }
    function rahme(Q, az, el) {
      const k = U.kamera.rand(),
        h0 = tan((U.kamera.fov / 2) * RAD),
        w = max(200, k.W - k.l - k.r),
        h = max(160, k.H - k.t - k.b),
        [tx, ty] = [(0.9 * h0 * w) / k.H, (0.86 * h0 * h) / k.H],
        [a, e] = [az * RAD, el * RAD],
        re = [-cos(a), sin(a), 0],
        ob = [-sin(a) * sin(e), -cos(a) * sin(e), cos(e)],
        zu = [sin(a) * cos(e), cos(a) * cos(e), sin(e)],
        P = [0, 3].flatMap(x => [1, 4].flatMap(y => [2, 5].map(z => ort(Q[x], Q[y], Q[z])))),
        m = ort((Q[0] + Q[3]) / 2, (Q[1] + Q[4]) / 2, (Q[2] + Q[5]) / 2),
        mal = (p, d) => p.reduce((s, c, i) => s + (c - m[i]) * d[i], 0);
      let d = 3;
      for (let n = 0; n < 4; n++) {
        d = 1.3;
        for (const p of P) d = max(d, mal(p, zu) + abs(mal(p, re)) / tx, mal(p, zu) + abs(mal(p, ob)) / ty);
        // (what is near is larger: the middle of the picture, not that of the box)
        for (const r2 of [re, ob]) {
          const X = P.map(p => mal(p, r2) / (d - mal(p, zu))),
            f = ((max(...X) + min(...X)) / 2) * d;
          for (let i = 0; i < 3; i++) m[i] += r2[i] * f;
        }
      }
      // (the free part of the picture is not its middle: panels stand on the right and below)
      const mpp = (2 * d * h0) / k.H,
        [x, y] = [((k.r - k.l) / 2) * mpp, ((k.t - k.b) / 2) * mpp];
      return { tgt: m.map((c, i) => c + re[i] * x + ob[i] * y), r: d };
    }
    function kamera(dt) {
      if (!U.kamera || !B.folgt || !F) return;
      const ist0 = U.kamera.lies();
      B.kam = B.kam || richtung();
      if (B.laeuft && !ruhig) K.t += dt;
      const el = B.kam.el,
        az = B.kam.az + sin(K.t * 0.17) * 7,
        R = rahme(F.kasten(B.i), az, el);
      if (U.kamera.durch) U.kamera.durch(R.tgt, R.r * 0.45);
      const ist = [...ist0.tgt, ist0.r, ist0.az, ist0.el],
        soll = [...R.tgt, R.r, ist0.az + um(ist0.az, az), el],
        om = 1.5;
      let still = true;
      for (let rest = min(dt, 0.25); rest > 1e-4; rest -= 0.05) {
        const h = min(0.05, rest);
        for (let i = 0; i < 6; i++) {
          K.v[i] += (om * om * (soll[i] - ist[i]) - 2 * om * K.v[i]) * h;
          ist[i] += K.v[i] * h;
        }
      }
      for (let i = 0; i < 6; i++) if (abs(ist[i] - soll[i]) > 0.004 || abs(K.v[i]) > 0.004) still = false;
      if (still && !B.laeuft) return;
      U.kamera.setze({ tgt: ist.slice(0, 3), r: ist[3], az: ist[4], el: ist[5] });
      U.dirty();
    }
    S.filme++;
    S.ms = Math.round(performance.now() - t0);
    return F ? B : null;
  }

  // ---------------- its line in the properties ----------------
  function html(id) {
    const D = ding(id);
    if (!D) return '';
    const { made, steps } = D.q,
      n = steps.length,
      k = (wort, titel) => `<div class="gg-akt"><button type="button" class="gg-btn acc" data-schau="zu" title="${GGSCHUI.esc(titel)}">${GGSCHUI.ic('spiel', 14)}${GGSCHUI.esc(wort)}</button></div>`; // prettier-ignore
    return (
      `<div class="gg-schau-ein" data-bau="${made}"><p><b>${T('So entsteht es')}</b> ${SATZ[made] ? GGSCHUI.esc(T(SATZ[made])) : n === 1 ? T('1 Schritt') : T('{n} Schritte', { n })}</p>` +
      (made === 'bought'
        ? k(T('Auspacken ansehen'), T('Sehen, wie es ankommt und an seinen Platz kommt'))
        : k(T('Zuschauen'), T('Stück für Stück, und bei jedem Schritt steht, warum er jetzt kommt'))) +
      '</div>'
    );
  }
  return { S, merke, L, html, ding, stoff };
})();
window.BAUSCHAU = BAUSCHAU;
