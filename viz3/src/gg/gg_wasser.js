// ===================== natur-wasser: water that runs (GGWASSER) – the reach of sprinklers over the plan, taps, pump, shower and sprinkler used on foot =====================
// Two small things around the devices of vs/vs_wasser_geraete.js:
// 1. Plan and Vogelblick: a sprinkler's true circle and the strip a drip pipe waters, as pale blue areas over the picture (one SVG, moved only when the camera
//    or the draft has changed; in the Vogelblick only while the tool „Versorgung“ is open or the thing itself is chosen).
// 2. On foot: every device with a spout (B.info.wasser.strahl = { p: where it leaves, bis: where it lands, art, r }) is an entry of the action button. The water is one
//    material for all jets (the plain transparent one, no new program), small shapes made once; nothing stands in the scene while nothing runs.
import * as THREE from 'three';
import { cam, stage } from '../core/head.js';
import { markDirty, plain } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { P } from '../game/walkable.js';
import { PLAY, SFX } from '../game/play.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GB3D } from '../gbau/gb_3d.js';
import { DN } from '../time/daynight.js';
import { CLOCK } from '../time/clock.js';
import { VSWETTER } from '../vs/vs_wetter.js';
import { VSWASSER } from '../vs/vs_wasser.js';
import { VSWTEXT } from '../vs/vs_wasser_text.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGFEUER } from './gg_feuer.js';
export const GGWASSER = (() => {
  const de = v => String(Math.round(v * 10) / 10).replace('.', ',');

  // ---------------------------------------------------------------- what gets wet, over the picture ----------------------------------------------------------------
  const NS = 'http://www.w3.org/2000/svg',
    O = { svg: null, L: [], k: '', p: '' };
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  function sammle() {
    const L = [];
    for (const it of GBAU.state.items) {
      if (it.typ !== 'vs-regner' && it.typ !== 'vs-tropf') continue;
      const o = GBKAT.opts(it.typ, it.o);
      if (it.typ === 'vs-regner') {
        const g = VSWASSER.REGNER[o.weite] || VSWASSER.REGNER[8],
          mm = g.lh / (Math.PI * g.r * g.r);
        L.push({
          id: it.id,
          m: RN.szene(it.x, it.y, boden(it.x, it.y) + 0.05),
          Q: Array.from({ length: 48 }, (_, i) => {
            const a = (i * Math.PI) / 24,
              x = it.x + g.r * Math.cos(a),
              y = it.y + g.r * Math.sin(a);
            return RN.szene(x, y, boden(x, y) + 0.05);
          }),
          text: [`${g.r} m weit`, `${de(mm)} mm in der Stunde`],
        });
      } else
        L.push({
          id: it.id,
          Q: GBFORM.welt(it, [
            [-o.w / 2 - 0.05, -o.d / 2],
            [o.w / 2 + 0.05, -o.d / 2],
            [o.w / 2 + 0.05, o.d / 2],
            [-o.w / 2 - 0.05, o.d / 2],
          ]).map(q => RN.szene(q[0], q[1], boden(q[0], q[1]) + 0.05)),
        });
    }
    return L;
  }
  function mache() {
    if (O.svg) return;
    const s = document.createElementNS(NS, 'svg');
    s.id = 'ggw-ov';
    s.setAttribute('aria-hidden', 'true');
    const c = stage.querySelector('canvas');
    if (c) c.after(s);
    else stage.prepend(s);
    O.svg = s;
  }
  let off = null;
  const gewaehlt = () => GBAU.state.sel || 0;
  function takt() {
    const plan = P.mode === 'top',
      alle = plan || !!(window.GGVS && window.GGVS.an),
      wahl = gewaehlt(),
      L =
        GBAU.on && !document.body.dataset.ggschau && (plan || P.mode === 'orbit')
          ? O.L.filter(l => alle || l.id === wahl)
          : [];
    if (!L.length) {
      if (O.svg && O.svg.style.display !== 'none') O.svg.style.display = 'none';
      O.p = '';
      return;
    }
    mache();
    if (O.svg.style.display === 'none') O.svg.style.display = '';
    cam.updateMatrixWorld();
    const V = cam.matrixWorldInverse.elements,
      M = cam.projectionMatrix.elements,
      W = stage.clientWidth || 1,
      H = stage.clientHeight || 1,
      p = V.join() + M.join() + W + ':' + H + O.k + '/' + L.length + '/' + wahl;
    if (p === O.p) return;
    O.p = p;
    O.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    O.svg.innerHTML = L.map(l => {
      const Z = RN.insBild(l.Q, V, M, W, H);
      if (Z.length < 3) return '';
      let t = '';
      if (l.text) {
        // the words where the circle is lowest on the screen, just inside its edge – and only if there is room for them
        const u = Z.reduce((a, b) => (b[1] > a[1] ? b : a)),
          br = Math.max(...Z.map(q => q[0])) - Math.min(...Z.map(q => q[0]));
        if (br > 150)
          t = l.text
            .map((s, i) => `<text x="${u[0].toFixed(1)}" y="${(u[1] - 24 + i * 14).toFixed(1)}">${s}</text>`)
            .join('');
      }
      return `<g class="${l.id === wahl ? 'an' : ''}"><path d="${RN.pfad(Z)}"/>${t}</g>`;
    }).join('');
  }
  function lies() {
    O.L = GBAU.on ? sammle() : [];
    O.k = O.L.map(l => l.id + ':' + l.Q[0].join() + l.Q[2].join()).join('|');
    if (O.L.length && !off) off = KERN.tick(takt, 'gg/gg_wasser:plan');
    if (!O.L.length && off) {
      takt();
      off();
      off = null;
    }
  }
  for (const k of ['gbau:geaendert', 'gbau:entwurf', 'gg:modus', 'gbau:modus']) KERN.on(k, () => (lies(), melde()));

  // ---------------------------------------------------------------- the jets ----------------------------------------------------------------
  let MAT = null;
  const GEO = new Map(),
    AN = new Map(); // id → { art, g: Group, t, dauer, … }
  const mat = () => MAT || (MAT = plain({ color: 0xcfe6f2, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.08 })); // prettier-ignore
  // drops drawn out by their fall: slim four-sided spindles, all in one geometry. T: [[x, y, z, length, thickness, dx, dy, dz] …] in the thing's frame
  function tropfen(T) {
    const pos = [];
    for (const [x, y, z, l, r, dx, dy, dz] of T) {
      const n = Math.hypot(dx, dy, dz) || 1,
        u = [dx / n, dy / n, dz / n],
        a = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1],
        v = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]],
        vn = Math.hypot(...v),
        e = v.map(q => (q / vn) * r),
        f = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]],
        A = [x - (u[0] * l) / 2, y - (u[1] * l) / 2, z - (u[2] * l) / 2],
        E = [x + (u[0] * l) / 2, y + (u[1] * l) / 2, z + (u[2] * l) / 2],
        R = [e, f, e.map(q => -q), f.map(q => -q)].map(q => [E[0] - u[0] * l * 0.25 + q[0], E[1] - u[1] * l * 0.25 + q[1], E[2] - u[2] * l * 0.25 + q[2]]); // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const p = R[i],
          q = R[(i + 1) % 4];
        for (const w of [A, q, p, p, q, E]) pos.push(w[0], w[2], -w[1]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  }
  const geo = (k, f) => GEO.get(k) || (GEO.set(k, f()), GEO.get(k));
  const G = 9.81,
    WINKEL = (27 * Math.PI) / 180;
  // a jet as wide as the tap's mouth: it narrows as it falls and breaks into drops at its end
  const strahl = h =>
    geo('s' + h.toFixed(2), () => {
      const p = [];
      for (let i = 0; i <= 8; i++)
        p.push(new THREE.Vector2(0.0072 * Math.pow(1 + (i / 8) * h * 6, -0.25), (-i / 8) * h));
      return new THREE.LatheGeometry(p.reverse(), 8);
    });
  const ringe = () =>
    geo('ringe', () => {
      const T = [];
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4,
          r = 0.015 + 0.035 * ((i * 0.618) % 1);
        T.push([
          r * Math.cos(a),
          r * Math.sin(a),
          0.006 + 0.022 * ((i * 0.37) % 1),
          0.012,
          0.0022,
          Math.cos(a),
          Math.sin(a),
          1.4,
        ]);
      }
      return tropfen(T);
    });
  // a rose: 38 threads of drops, one every 22 cm; the whole slides down by that much and starts again
  const STUFE = 0.22;
  const brause = (h, r) =>
    geo('b' + h.toFixed(2) + r, () => {
      const T = [],
        n = Math.max(1, Math.floor((h - STUFE) / STUFE));
      for (let i = 0; i < 38; i++) {
        const a = i * 2.39996,
          q = r * Math.sqrt((i + 0.5) / 38),
          s = (i * 0.618) % 1;
        for (let j = 0; j < n; j++) {
          const z = (j + s) * STUFE,
            w = q * (1 + z * 0.55);
          T.push([
            w * Math.cos(a),
            w * Math.sin(a),
            -z - 0.02,
            0.1 + 0.05 * z,
            0.0017,
            Math.cos(a) * 0.1,
            Math.sin(a) * 0.1,
            -1,
          ]);
        }
      }
      return tropfen(T);
    });
  // the sprinkler's throw to +x: the parabola that lands r away, its drops spreading and falling out on the way
  const wurf = (r, k) =>
    geo('w' + r + k, () => {
      const v = Math.sqrt((r * G) / Math.sin(2 * WINKEL)),
        T = [],
        n = 150;
      for (let i = 0; i < n; i++) {
        const s = Math.pow((i + ((k * 0.37 + i * 0.618) % 1)) / n, 0.8),
          x = 0.05 + s * r * 0.98,
          t = x / (v * Math.cos(WINKEL)),
          frueh = 1 - 0.35 * s * ((i * 0.77 + k * 0.31) % 1),
          z = (x * Math.tan(WINKEL) - (G * t * t) / 2) * frueh,
          y = x * 0.055 * s * (((i * 0.4142 + k * 0.7) % 1) - 0.5) * 2;
        T.push([
          x,
          y,
          Math.max(0.02 - 0.15, z),
          0.42 - 0.27 * s,
          0.0065 + 0.005 * s * ((i * 0.29) % 1),
          Math.cos(WINKEL),
          0,
          Math.sin(WINKEL) - (G * t) / v,
        ]);
      }
      return tropfen(T);
    });
  const haenge = (g, geometry, p) => {
    const m = new THREE.Mesh(geometry, mat());
    m.position.set(p[0], p[2], -p[1]);
    m.castShadow = m.receiveShadow = false;
    m.renderOrder = 4;
    m.name = 'gg-wasser';
    g.add(m);
    return m;
  };
  const ART = {
    pumpe: {
      an: 'Pumpen',
      dauer: 3.2,
      text: 'Mit jedem Hub ein guter halber Liter. Der Eimer ist in einer halben Minute voll.',
    },
    hahn: { an: 'Wasser holen', aus: 'Hahn zu', dauer: 12, text: 'Brunnenwasser zum Gießen und Waschen. Zum Trinken geht es erst durch den Filter.' }, // prettier-ignore
    uhr: { an: 'Beete wässern', aus: 'Hahn zu', dauer: 12, text: 'Die Gießuhr öffnet morgens um halb sieben, und nur, wenn der Fühler trockene Erde meldet.' }, // prettier-ignore
    regen: { an: 'Gießkanne füllen', aus: 'Hahn zu', dauer: 12, text: 'Regenwasser ist weich und so warm wie die Luft. Tomaten mögen genau das.' }, // prettier-ignore
    spuele: {
      an: 'Wasser aufdrehen',
      aus: 'Wasser zu',
      dauer: 20,
      text: 'Das Waschwasser läuft unter der Erde ins Schilfbeet.',
    },
    sonne: { an: 'Duschen', aus: 'Wasser aus', dauer: 60, text: 'Die schwarze Säule fasst 35 Liter. Nach einem Sonnentag reicht das für eine warme Dusche.' }, // prettier-ignore
    sack: { an: 'Duschen', aus: 'Wasser aus', dauer: 45, text: 'Zwanzig Liter, gut drei Minuten. Zwischendurch zudrehen, dann reicht er für zwei.' }, // prettier-ignore
    kanister: { an: 'Wasser zapfen', aus: 'Hahn zu', dauer: 6, text: 'Trinkwasser von zu Hause. Nach drei Tagen frisch füllen.' }, // prettier-ignore
    kabine: {
      an: 'Duschen',
      aus: 'Wasser aus',
      dauer: 60,
      text: 'Sieben Liter in der Minute, das Warme kommt vom Badeofen.',
    },
    sprenger: { an: 'Sprenger an', aus: 'Sprenger aus', dauer: 180, text: '' },
  };
  const spritz = l => (l.B && l.B.extra && l.B.extra.wasser && l.B.extra.wasser.strahl) || null;
  // the lever turned about its bolt: [y, z] in the thing's frame
  function hebel(m, [y, z], a) {
    m.rotation.x = a;
    m.position.set(0, z - (z * Math.cos(a) + y * Math.sin(a)), -y - (z * Math.sin(a) - y * Math.cos(a)));
  }
  const lebt = id => {
    const l = GB3D.LIVE.get(id);
    return l && spritz(l) ? l : null;
  };
  function zu(id) {
    const w = AN.get(id);
    if (!w) return;
    if (w.g.parent) w.g.parent.remove(w.g);
    if (w.lose && w.art === 'pumpe') hebel(w.lose, [0, 0], 0);
    AN.delete(id);
    markDirty();
  }
  // In the frost months what stands outdoors is shut off and empty – the same rule as the hourly reckoning (vs/vs_wasser.js rechne)
  function leer(l) {
    try {
      const m = new Date((DN.jdOf(CLOCK.t) - 2440587.5) * 864e5).getUTCMonth();
      if (VSWETTER.M[m].Tmin >= 0.5) return false;
      const N = window.GGVS && window.GGVS.graph(),
        k = N && N.knoten.get(l.it.id);
      return !(k && (k.im || (k.w && k.w.frost)));
    } catch (e) {
      return false;
    }
  }
  function auf(id) {
    const l = lebt(id);
    if (!l) return false;
    zu(id);
    if (leer(l)) {
      if (PLAY.think) PLAY.think('Im Winter ist das Wasser hier draußen abgestellt, Rohr und Hahn sind leer. Sonst sprengt der Frost sie auf.'); // prettier-ignore
      return false;
    }
    const s = spritz(l),
      a = ART[s.art],
      g = new THREE.Group(),
      w = { art: s.art, g, t: 0, h: s.p[2] - s.bis, ton: 0, L: l };
    if (s.art === 'sprenger') {
      const d = new THREE.Group();
      d.position.set(0, s.p[2], 0);
      w.d = d;
      w.w = [0, 1, 2].map(k => haenge(d, wurf(s.r, k), [0.09, 0, 0]));
      g.add(d);
    } else if (['sonne', 'kabine', 'sack'].includes(s.art)) {
      w.b = haenge(g, brause(w.h, 0.085), s.p);
      w.z0 = w.b.position.y;
    } else {
      w.s = haenge(g, strahl(w.h), s.p);
      w.r = haenge(g, ringe(), [s.p[0], s.p[1], s.bis]);
    }
    w.lose = l.group.children.find(m => m.material && m.material.name === 'vsw_lose') || null; // the lever, the head
    l.group.add(g);
    AN.set(id, w);
    if (s.art === 'pumpe') SFX.clunk();
    else SFX.click();
    const t =
      s.art === 'sprenger'
        ? `Der Kreis hat ${2 * s.r} Meter. Eine Stunde gibt ${de((VSWASSER.REGNER[s.r] || VSWASSER.REGNER[8]).lh / (Math.PI * s.r * s.r))} Millimeter, zehn sind genug für eine Woche.`
        : a.text;
    if (PLAY.think) PLAY.think(t);
    KERN.emit('gg:wasser', { id, art: s.art });
    markDirty();
    return true;
  }
  let acc = 0;
  KERN.tick(dt => {
    if (!AN.size) return;
    acc += dt;
    const ton = acc > 0.45;
    if (ton) acc = 0;
    for (const [id, w] of [...AN]) {
      const l = lebt(id),
        a = ART[w.art];
      w.t += dt;
      const o = P.mode === 'walk' && KERN.where ? KERN.where() : null;
      if (!l || l !== w.L || !w.g.parent || w.t > a.dauer || (o && Math.hypot(o[0] - l.it.x, o[1] - l.it.y) > 60)) {
        zu(id);
        continue;
      }
      if (w.d) {
        // the hammer beats it on, step by step; the throw flickers between three shapes
        const k = Math.floor(w.t / 0.16);
        w.d.rotation.y = Math.PI / 2 + k * 0.075;
        if (w.lose) w.lose.rotation.y = k * 0.075;
        w.w.forEach((m, i) => (m.visible = i === k % 3));
        if (k !== w.k)
          SFX.click && w.t - w.ton > 0.31 && ((w.ton = w.t), GGFEUER.klang('wasser', GB3D.toSite(l.r, 0, 0), 0.12));
        w.k = k;
      } else if (w.b) w.b.position.y = w.z0 - ((w.t * 3.2) % STUFE);
      else {
        // a hand pump gives water with each stroke
        const v = w.art === 'pumpe' ? Math.max(0, -Math.sin(w.t * 6)) : 1; // on the way down
        if (w.lose && spritz(l).dreh) hebel(w.lose, spritz(l).dreh, -0.32 * (1 - Math.cos(w.t * 6)));
        w.s.visible = w.r.visible = v > 0.12;
        w.s.scale.set(0.8 + v * 0.7 * (w.art === 'pumpe' ? 1.8 : 1), 1, 0.9 + 0.1 * Math.sin(w.t * 31));
        w.s.rotation.y = w.t * 9;
        w.r.rotation.y = Math.floor(w.t * 14) * 1.1;
        w.r.scale.setScalar(0.7 + 0.5 * ((w.t * 7) % 1));
      }
      if (ton && !w.d) GGFEUER.klang('wasser', GB3D.toSite(l.r, spritz(l).p[0], spritz(l).p[1]), 0.5);
    }
    markDirty();
  }, 'gg/gg_wasser');

  // ---------------------------------------------------------------- the action button ----------------------------------------------------------------
  const ACT = new Map();
  const vorGriff = () => (window.GGGRIFF && window.GGGRIFF.an && !(window.GGGRIFF.armiert && window.GGGRIFF.armiert()) ? 3 : 0); // prettier-ignore
  function melde() {
    const da = new Set();
    for (const it of GBAU.state.items) {
      const id = it.id;
      if (!/^vs-(brunnen|regentank|dusche|spuele|zapfstelle|regner|kanister)$/.test(it.typ)) continue;
      da.add(id);
      if (ACT.has(id)) continue;
      const aid = 'gg-wasser:' + id;
      ACT.set(id, aid);
      KERN.act({
        id: aid,
        r: 1.7,
        get prio() {
          return vorGriff();
        },
        label: () => {
          const l = lebt(id);
          if (!l || PLAY.seat) return null;
          const a = ART[spritz(l).art];
          return AN.has(id) ? a.aus || null : a.an;
        },
        pos: () => {
          const l = lebt(id);
          if (!l) return null;
          const s = spritz(l),
            [x, y] = GB3D.toSite(l.r, s.p[0], s.p[1] + (s.art === 'sprenger' ? 0 : 0.25));
          return [x, y, l.gz + Math.min(1.2, s.p[2])];
        },
        run: () => (AN.has(id) ? zu(id) : auf(id)),
      });
    }
    for (const [id, aid] of ACT)
      if (!da.has(id)) {
        KERN.unact(aid);
        ACT.delete(id);
        zu(id);
      }
  }
  melde();

  // ---------------------------------------------------------------- „So arbeitet es“ in the properties ----------------------------------------------------------------
  // Numbers and short sentences for the chosen device; at the filter wall also what stays in the water after its stages, and the laboratory's numbers typed
  // in once for the whole garden (kept in this browser).
  const KEY = SAVE.name('pav-vs-labor');
  let labor;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function lab() {
    if (labor === undefined)
      try {
        labor = VSWTEXT.laborOk(JSON.parse(localStorage.getItem(KEY) || 'null'));
      } catch (e) {
        labor = null;
      }
    return labor;
  }
  function setzLabor(id, text) {
    const v = parseFloat(String(text).replace(',', '.')),
      n = Object.assign({}, lab() || {});
    if (Number.isFinite(v)) n[id] = v;
    else delete n[id];
    labor = VSWTEXT.laborOk(n);
    try {
      if (labor) localStorage.setItem(KEY, JSON.stringify(labor));
      else localStorage.removeItem(KEY);
    } catch (e) {} // eslint-disable-line no-empty
  }
  const ding = s => (s && s.art === 'bau' ? GBAU.state.items.find(q => q.id === s.id) || null : null);
  function eigHtml(it, GG) {
    const T = GBKAT.typ(it.typ),
      o = GBKAT.opts(it.typ, it.o),
      w = typeof T.vs.w === 'function' ? T.vs.w(o) : T.vs.w,
      F = VSWTEXT.fakten(it.typ, o, w, lab()),
      ganz = it.typ === 'vs-filter';
    let h = `<dl class="gg-ws-f">${F.zeilen.map(z => `<div><dt>${esc(z[0])}</dt><dd>${esc(z[1])}</dd></div>`).join('')}</dl>`;
    if (F.kette)
      h =
        `<ol class="gg-ws-k">${F.kette.map(q => `<li><b>${esc(q.name)}</b> <span>${esc(q.kurz)}</span><small>${esc(q.tut)} ${esc(q.wechsel.charAt(0).toUpperCase() + q.wechsel.slice(1))}.</small></li>`).join('')}</ol>` +
        `<ul class="gg-ws-t">${F.tafel.map(q => `<li class="r${q.lv}"><span>${esc(q.name)}</span><b>${esc(q.wort)}</b></li>`).join('')}</ul>` +
        `<p class="gg-leise">Werte aus dem Labor (gelten für den ganzen Garten):</p><div class="gg-ws-l">${VSWTEXT.LABOR.map(q => `<label>${esc(q.name)}<input type="text" inputmode="decimal" data-lab="${q.id}" value="${lab() && lab()[q.id] != null ? String(lab()[q.id]).replace('.', ',') : ''}" placeholder="–"><small>${esc(q.einheit)}</small></label>`).join('')}</div>` +
        F.hinweise.map(q => `<p class="gg-ws-h lv${q.lv}"><b>${esc(q.text)}</b> ${esc(q.warum)}</p>`).join('') +
        h;
    h += F.satz.map(t => `<p class="gg-leise">${esc(t)}</p>`).join('');
    const id = 'eig:wasser' + (ganz ? '-filter' : '');
    return `<details class="gg-mehr gg-falt" data-falt="${id}"${GG.falt.offen(id) ? ' open' : ''}><summary><span class="gg-falt-n">${ganz ? 'Was die Stufen herausholen' : 'Zahlen dazu'}</span></summary>${h}</details>`;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG || !GG.eigenschaften || !GG.eigenschaften.teil) return;
    GG.eigenschaften.teil({
      id: 'wasser',
      order: 13,
      fuer: s => {
        const it = ding(s),
          T = it && GBKAT.typ(it.typ);
        return !!(T && T.vs && T.vs.gewerk === 'wasser');
      },
      html: s => eigHtml(ding(s), GG),
      eingabe: t => t.dataset.lab && setzLabor(t.dataset.lab, t.value),
    });
  });
  return { O, AN, ART, auf, zu, lies, laeuft: id => AN.has(id), labor: lab };
})();
window.GGWASSER = GGWASSER;
