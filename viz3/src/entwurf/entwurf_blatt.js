// ===================== entwurf 22: the plan one can read (ENTBLATT) =====================
// 30.12.2026, Falko's laptop (1280 × 631): the names in the plan of the window were four, five pixels high, „Bungalow“ stood there three times, and beside the narrow plan everything was empty.
// The drawing (entwurf_bild.js) is one thing, what is written on it another: the names lie over it as letters of the page, always as large as one can read, laid out anew whenever the plan
// changes its size (entwurf_namen.js). A plot that is long and narrow lies on its side where that makes it larger (ENTORTE.lage). Wheel, click, two fingers or a double tap enlarge it, one moves
// it as one moves a sheet of paper; what the pointer rests on is outlined and named, and so is what the window asks for (a sentence on its right).
//   ENTBLATT.auf(box, { zeigt(was, tipp), gross(an), steht }) → blatt
//     zeigt: the pointer rests on something, a finger tapped on it (tipp): { t, i, id, F } as ENTORTE.bei says it, null: on nothing      gross: enlarged, the whole plan again
//     steht: () → the page scrolls under the plan (a phone): the wheel is the page's then until the plan is enlarged
//   blatt.zeige(D, { zeichen, fragment })     this garden (the part one looks at stays, on the same plot)
//   blatt.marke(F, t, hin)     outlines and names these places (ENTORTE.formen), hin: brings them into sight; without F nothing is marked
//   blatt.ganz()  the whole plan again → was it enlarged?      .lupe(z, x, y)  larger, round a place of the window      .welt(x, y)  a place of the window → of the plot
//   blatt.regt   it is just being moved: whoever calculates beside it waits a moment
//   blatt.weg()   it is over      .stand  { zoom, dreh, mass: pixels a metre, namen, ohne, schrift } (tests)
import { GBFORM } from '../gbau/gb_form.js';
import { ENTBILD } from './entwurf_bild.js';
import { ENTNAMEN } from './entwurf_namen.js';
import { ENTORTE } from './entwurf_orte.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTBLATT = (() => {
  const CSS = `
.entw-plan{cursor:zoom-in;touch-action:pan-y;user-select:none;-webkit-user-select:none}.entw-plan.gross{cursor:grab;touch-action:none}.entw-plan.zieht{cursor:grabbing}.entw-plan.zeigt{cursor:crosshair}
.entw-plan>svg{pointer-events:none;overflow:visible;transform-origin:0 0}
.entb-namen{position:absolute;inset:0;pointer-events:none}
.entb-n{position:absolute;left:0;top:0;white-space:nowrap;font-weight:600;font-size:13px;line-height:1.15;color:#1b2616;text-shadow:-1.5px 0 #fffd,1.5px 0 #fffd,0 -1.5px #fffd,0 1.5px #fffd,-1px -1px #fffd,1px -1px #fffd,-1px 1px #fffd,1px 1px #fffd,0 0 4px #fff}
.entb-n.alt{font-weight:500;color:#45483f}
.entb-n.an{z-index:2;background:#22301b;color:#fff;font-weight:600;text-shadow:none;border-radius:7px;padding:3px 8px;box-shadow:0 2px 8px #0003}
.entb-punkt{position:absolute;left:-6px;top:-6px;width:12px;height:12px;border-radius:50%;background:#c4562f;border:2px solid #fff;box-shadow:0 1px 3px #0005}
.entb-mass{position:absolute;left:14px;bottom:12px;font-size:12px;color:#33402b;pointer-events:none;text-shadow:0 0 3px #fff,0 0 3px #fff}.entb-mass i{display:block;height:6px;border:solid #33402b;border-width:0 1.5px 1.5px;margin-top:1px}
.entb-nord{position:absolute;right:12px;top:12px;width:44px;height:44px;pointer-events:none}
.entb-nord i{position:absolute;left:17px;top:11px;width:10px;height:22px;background:#33402b;clip-path:polygon(50% 0,100% 100%,50% 76%,0 100%)}
.entb-nord b{position:absolute;left:12px;top:14px;width:20px;height:16px;font-size:12px;font-weight:650;line-height:16px;text-align:center;color:#33402b;text-shadow:0 0 3px #fff,0 0 3px #fff}
.entw .entb-lupe{position:absolute;right:12px;bottom:12px;padding:7px 12px;border-radius:9px;background:#fff;color:#1e251b;font-size:13px;font-weight:600;box-shadow:0 1px 5px #0003,inset 0 0 0 1px #dfe2d6}.entw .entb-lupe:hover{background:#f3f4ee}
.entw .gross .entb-lupe{background:#22301b;color:#fff;box-shadow:0 1px 5px #0004}.entw .gross .entb-lupe:hover{background:#3a4a30}
.entb-marke path{vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
@media (max-width:820px){.entb-n{font-size:12px}}`;
  const RAND = 1.6, // metres round the plot
    r2 = v => Math.round(v * 100) / 100,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    jetzt = () => performance.now(),
    LANG = [1, 2, 5, 10, 20, 50, 100];
  function auf(box, o = {}) {
    const doc = box.ownerDocument,
      win = doc.defaultView,
      T = ENTWORTE.T,
      ruhig = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion:reduce)').matches),
      S = {
        D: null,
        zeichen: {},
        dreh: 0,
        U: p => p,
        K: [0, 1, 0, 1], // the plot with its margin, in metres of the picture (x to the right, y downwards)
        W: 0,
        H: 0,
        s0: 1, // pixels a metre when all of it is seen
        v: { x: 0, y: 0, s: 1 }, // what is seen now …
        fest: { x: 0, y: 0, s: 1 }, // … and what the drawing was last drawn for: in between it is only moved and stretched
        namen: [],
        ohne: [],
        marke: null, // { F, t, bei: a place of the window }
        lauf: 0,
        uhr: 0,
      };
    box.innerHTML = `<div class="entb-namen" aria-hidden="true"></div><div class="entb-mass" aria-hidden="true"><span></span><i></i></div><div class="entb-nord" aria-hidden="true"><i></i><b>N</b></div><button type="button" class="entb-lupe" data-lupe></button>`;
    const lage = box.querySelector('.entb-namen'),
      mass = box.querySelector('.entb-mass'),
      nord = box.querySelector('.entb-nord'),
      knopf = box.querySelector('.entb-lupe');
    let svg = null,
      feder = null;
    // ---- places: of the plot → of the picture → of the window, and back
    const bild = p => {
        const u = S.U(p);
        return [u[0], -u[1]];
      },
      px = q => [(q[0] - S.v.x) * S.v.s, (q[1] - S.v.y) * S.v.s],
      gross = () => S.v.s > S.s0 * 1.02;
    function welt(cx, cy) {
      const r = box.getBoundingClientRect(),
        x = S.v.x + (cx - r.left - box.clientLeft) / S.v.s,
        y = -(S.v.y + (cy - r.top - box.clientTop) / S.v.s),
        g = (S.dreh * Math.PI) / 180;
      return [x * Math.cos(g) + y * Math.sin(g), -x * Math.sin(g) + y * Math.cos(g)];
    }
    // the sheet never leaves its frame: a side that fits stands in the middle
    function begrenzt(v) {
      const s = klemm(v.s, S.s0, S.s0 * grenze()),
        [x0, x1, y0, y1] = S.K,
        [w, h] = [S.W / s, S.H / s],
        eins = (a, b, l, q) => (b - a <= l ? (a + b - l) / 2 : klemm(q, a, b - l));
      return { s, x: eins(x0, x1, w, v.x), y: eins(y0, y1, h, v.y) };
    }
    const grenze = () => Math.max(4, 64 / S.s0);
    // ---- drawing ----
    // moving: the finished drawing is shifted and stretched, that costs nothing; at rest it is drawn anew for what is seen, and the names are laid out anew
    function male(ruht) {
      if (!svg || !S.W) return;
      const { v, fest } = S,
        k = v.s / fest.s;
      if (ruht) {
        S.fest = { ...v };
        svg.setAttribute('viewBox', [v.x, v.y, S.W / v.s, S.H / v.s].map(q => Math.round(q * 1e4) / 1e4).join(' '));
        svg.style.transform = svg.style.willChange = '';
        if (S.marke && S.marke.F.some(f => f.L)) strich(); // (a way is as broad as it is)
        namen();
      } else {
        svg.style.willChange = 'transform';
        svg.style.transform = `translate(${r2((fest.x - v.x) * v.s)}px,${r2((fest.y - v.y) * v.s)}px) scale(${k})`;
        for (const n of S.namen) setz(n);
      }
      box.classList.toggle('gross', gross());
      const w = T(gross() ? 'Ganzer Plan' : 'Größer');
      if (knopf.textContent !== w) knopf.textContent = w;
      const l = [...LANG].reverse().find(q => q * v.s <= 118) || 1;
      mass.lastElementChild.style.width = r2(l * v.s) + 'px';
      mass.firstElementChild.textContent = l + ' m';
    }
    const setz = n => {
      const [x, y] = px(n.q);
      n.el.style.transform = `translate(${r2(x)}px,${r2(y)}px)${n.punkt ? '' : ' translate(-50%,-50%)'}`;
    };
    function bewegt() {
      S.zuletzt = jetzt();
      clearTimeout(S.uhr);
      S.uhr = setTimeout(() => male(true), 140);
      if (S.bild) return;
      S.bild = requestAnimationFrame(() => {
        S.bild = 0;
        male(false);
      });
    }
    function geh(ziel, ms = 230) {
      const nr = ++S.lauf,
        a = { ...S.v },
        z = begrenzt(ziel),
        t0 = jetzt();
      if (ruhig || !ms) return void ((S.v = z), male(true));
      const schritt = () => {
        if (nr !== S.lauf || !box.isConnected) return;
        const t = klemm((jetzt() - t0) / ms, 0, 1),
          e = 1 - (1 - t) ** 3,
          s = a.s * (z.s / a.s) ** e,
          // (what stays under the hand while it grows: both ends of the way are met, in between the place moves evenly)
          f = z.s === a.s ? e : (1 / a.s - 1 / s) / (1 / a.s - 1 / z.s);
        S.v = { s, x: a.x + (z.x - a.x) * f, y: a.y + (z.y - a.y) * f };
        S.zuletzt = jetzt();
        if (t < 1) {
          male(false);
          requestAnimationFrame(schritt);
        } else {
          S.v = z;
          male(true);
        }
      };
      schritt();
    }
    // larger or smaller round a place of the window
    const um = (s, cx, cy) => {
      const r = box.getBoundingClientRect(),
        [a, b] = cx === undefined ? [S.W / 2, S.H / 2] : [cx - r.left - box.clientLeft, cy - r.top - box.clientTop],
        n = klemm(s, S.s0, S.s0 * grenze());
      return { s: n, x: S.v.x + a / S.v.s - a / n, y: S.v.y + b / S.v.s - b / n };
    };
    const lupe = (z, cx, cy) => geh(um(S.s0 * z, cx, cy));
    function ganz() {
      const war = gross();
      if (war) geh({ s: S.s0, x: 0, y: 0 });
      return war;
    }
    // how it lies and how large it is: anew when the window changes its size (turned the other way only where that is a good deal larger: one has just found one's way about)
    function messe(neu) {
      const W = box.clientWidth,
        H = box.clientHeight;
      if (!S.D || !W || !H || (!neu && W === S.W && H === S.H)) return;
      neu = neu || !S.W; // (it had no size before)
      const bd = S.D.L.site.boundary;
      S.m2 = GBFORM.inhalt(bd);
      const g = ENTORTE.lage(bd, W, H, RAND),
        rahmen = q => {
          const U = ENTNAMEN.dreher(q),
            P = bd.map(U),
            X = P.map(p => p[0]),
            Y = P.map(p => -p[1]);
          return { U, K: [Math.min(...X) - RAND, Math.max(...X) + RAND, Math.min(...Y) - RAND, Math.max(...Y) + RAND] };
        },
        mass0 = K => Math.min(W / (K[1] - K[0]), H / (K[3] - K[2])),
        alt = rahmen(S.dreh),
        nun = rahmen(g),
        z = neu ? 1 : S.v.s / S.s0,
        m = welt0(S.W / 2, S.H / 2);
      const dreht = neu || mass0(nun.K) > 1.35 * mass0(alt.K);
      Object.assign(S, dreht ? { ...nun, dreh: g } : alt, { W, H });
      S.s0 = mass0(S.K);
      const c = bild(m),
        s = S.s0 * z;
      S.v = begrenzt(neu ? { s: S.s0, x: 0, y: 0 } : { s, x: c[0] - W / 2 / s, y: c[1] - H / 2 / s });
      // (the letter stands upright at the tip of the needle)
      const w = (S.dreh * Math.PI) / 180;
      nord.firstElementChild.style.transform = `rotate(${-S.dreh}deg)`;
      nord.lastElementChild.style.transform = `translate(${r2(-19 * Math.sin(w))}px,${r2(-19 * Math.cos(w))}px)`;
      if (dreht && svg) zeichne();
      else male(true);
    }
    const welt0 = (x, y) => {
      const g = (S.dreh * Math.PI) / 180,
        a = S.v.x + x / S.v.s,
        b = -(S.v.y + y / S.v.s);
      return [a * Math.cos(g) + b * Math.sin(g), -a * Math.sin(g) + b * Math.cos(g)];
    };
    function zeichne() {
      const war = box.querySelector(':scope>svg');
      if (war) war.remove();
      box.insertAdjacentHTML('afterbegin', ENTBILD.plan(S.D, { b: 700, namen: false, umfeld: RAND, dreh: S.dreh, fragment: S.fragment })); // prettier-ignore
      svg = box.firstElementChild;
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      male(true);
      strich();
    }
    // ---- the names ----
    function breite() {
      if (!feder) {
        const f = win.getComputedStyle(lage);
        feder = doc.createElement('canvas').getContext('2d');
        feder.font = `600 100px ${f.fontFamily}`;
      }
      return t => feder.measureText(t).width / 100;
    }
    function schrift() {
      const n = doc.createElement('span');
      n.className = 'entb-n';
      n.textContent = 'x';
      lage.append(n);
      const v = parseFloat(win.getComputedStyle(n).fontSize) || 13;
      n.remove();
      return v;
    }
    function namen() {
      S.schrift = schrift();
      const { v } = S,
        gr = S.schrift / v.s,
        rand = 6 / v.s,
        feld = (a, b, w, h) => [v.x + (a + w / 2) / v.s, -(v.y + (b + h / 2) / v.s), w / 2 / v.s, h / 2 / v.s],
        // (the scale, the button, the north arrow and the hint keep their places)
        belegt = [feld(0, S.H - 40, 140, 40), feld(S.W - 120, S.H - 50, 120, 50), feld(S.W - 56, 0, 56, 56), ...(box.classList.contains('zeigt') ? [feld(0, 0, 330, 48)] : [])], // prettier-ignore
        N = ENTNAMEN.setze(S.D, {
          gr,
          rahmen: [v.x + rand, v.x + S.W / v.s - rand, -(v.y + S.H / v.s) + rand, -v.y - rand],
          dreh: S.dreh,
          zeichen: S.zeichen,
          breite: breite(),
          belegt,
          // (a picture full of words says nothing: a quarter of it at most, the rest comes with the pointer or when it is larger)
          dicht: 0.25 * Math.min(S.m2, (S.W * S.H) / v.s ** 2),
          kmin: 11 / S.schrift,
          ganz: !gross(),
        }),
        alt = new Map(S.namen.map(n => [n.k, n]));
      S.ohne = N.ohne.map(n => n.t);
      S.namen = [];
      // (the same name twice: two things)
      const mal = new Map();
      const dazu = (k0, klasse, text, q, punkt) => {
        mal.set(k0, (mal.get(k0) || 0) + 1);
        const k = k0 + '#' + mal.get(k0),
          da = alt.get(k),
          el = da ? da.el : doc.createElement(punkt ? 'i' : 'span');
        alt.delete(k);
        el.className = klasse;
        if (!punkt && el.textContent !== text) el.textContent = text;
        if (!da) lage.append(el);
        const n = { k, el, q, t: text, punkt };
        S.namen.push(n);
        setz(n);
        return n;
      };
      Object.values(S.zeichen).forEach((P, i) => (P || []).forEach((p, j) => dazu(`z${i}-${j}`, 'entb-punkt', '', bild(p), true))); // prettier-ignore
      N.forEach((n, i) => {
        const m = dazu(n.id ? n.id + '|' + n.t : 's' + i, 'entb-n' + (/^haus-/.test(n.id) ? ' alt' : ''), n.t, [n.x, -(n.y + gr * 0.33 * n.k)]); // prettier-ignore
        m.id = n.id;
        if (n.k !== 1) m.el.style.fontSize = Math.max(11, S.schrift * n.k) + 'px';
      });
      for (const n of alt.values()) n.el.remove();
      schild();
    }
    // ---- what is marked ----
    const pfad = P => 'M' + P.map(p => bild(p).map(r2).join(' ')).join('L');
    function strich() {
      if (!svg) return;
      let g = svg.querySelector('.entb-marke');
      if (g) g.remove();
      if (!S.marke) return;
      let s = '';
      for (const f of S.marke.F) {
        if (f.L) {
          const d = pfad(f.L);
          s += `<path d="${d}" fill="none" stroke="#fff" stroke-width="${r2((f.b + 0.5) * S.v.s)}" stroke-opacity=".9"/><path d="${d}" fill="none" stroke="#c4562f" stroke-width="${r2(Math.max(3, f.b * S.v.s))}" stroke-opacity=".8"/>`;
          continue;
        }
        const [x, y] = f.P ? [] : bild([f.x, f.y]),
          d = f.P
            ? [f.P, ...(f.loecher || [])].map(P => pfad(P) + 'Z').join('')
            : `M${r2(x - f.r)} ${r2(y)}a${r2(f.r)} ${r2(f.r)} 0 1 0 ${r2(2 * f.r)} 0a${r2(f.r)} ${r2(f.r)} 0 1 0 ${r2(-2 * f.r)} 0Z`;
        s += `<path d="${d}" fill="#fff" fill-opacity=".22" fill-rule="evenodd" stroke="#fff" stroke-width="7" stroke-opacity=".92"/><path d="${d}" fill="none" stroke="#c4562f" stroke-width="3"/>`;
      }
      g = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'entb-marke');
      g.innerHTML = s;
      svg.append(g);
    }
    // the box of what is marked, in metres of the picture
    const kasten = f => {
      if (f.r) {
        const [x, y] = bild([f.x, f.y]);
        return [x - f.r, x + f.r, y - f.r, y + f.r];
      }
      const Q = (f.P || f.L).map(bild),
        X = Q.map(q => q[0]),
        Y = Q.map(q => q[1]);
      return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
    };
    const sicht = K => {
      const [a, b] = px([(K[0] + K[1]) / 2, (K[2] + K[3]) / 2]);
      return a > 10 && a < S.W - 10 && b > 10 && b < S.H - 10;
    };
    // its name on a dark ground: where it stands already, or beside the pointer, or in the middle of the place
    function schild() {
      for (const n of S.namen) n.el.classList.remove('an');
      if (S.zettel) S.zettel.remove();
      S.zettel = null;
      const M = S.marke;
      if (!M || !M.t) return;
      const da = S.namen.find(n => n.id && n.id === M.id);
      if (da) return void da.el.classList.add('an');
      const el = doc.createElement('span');
      el.className = 'entb-n an';
      el.textContent = M.t;
      lage.append(el);
      const [w, h] = [el.offsetWidth / 2 + 6, el.offsetHeight / 2 + 6];
      let [x, y] = M.bei || [0, 0];
      if (M.bei) y -= 26;
      else {
        const B = M.F.map(kasten).sort((a, b) => (b[1] - b[0]) * (b[3] - b[2]) - (a[1] - a[0]) * (a[3] - a[2])),
          K = B.find(sicht) || B[0];
        if (!K) return void el.remove();
        [x, y] = px([(K[0] + K[1]) / 2, (K[2] + K[3]) / 2]);
        // (a small thing is seen under its name: the name stands above it)
        const hoch = ((K[3] - K[2]) / 2) * S.v.s;
        if (hoch < 34) y -= hoch + 16;
      }
      el.style.transform = `translate(${r2(klemm(x, w, S.W - w))}px,${r2(klemm(y, h, S.H - h))}px) translate(-50%,-50%)`;
      S.zettel = el;
    }
    function marke(F, t, hin, { id = '', bei = null } = {}) {
      const gleich = S.marke && F && id && S.marke.id === id && S.marke.F.length === F.length;
      S.marke = F && F.length ? { F, t, id, bei } : null;
      if (!gleich) strich();
      schild();
      if (!hin || !S.marke) return;
      const B = F.map(kasten);
      if (!gross() || B.some(sicht)) return;
      const K = B.sort((a, b) => (b[1] - b[0]) * (b[3] - b[2]) - (a[1] - a[0]) * (a[3] - a[2]))[0];
      geh({ s: S.v.s, x: (K[0] + K[1]) / 2 - S.W / 2 / S.v.s, y: (K[2] + K[3]) / 2 - S.H / 2 / S.v.s }, 320);
    }
    // ---- the hand: mouse, finger, two fingers ----
    const Z = new Map(); // pointer → where it is
    let start = null, // { x, y, v, weit, t } since the first one came down
      paar = null, // two fingers: { d, s, m }
      tipp = null, // the last tap
      hier = '', // what the pointer rests on
      schluck = 0; // a click that was none
    const ort = e => {
      const r = box.getBoundingClientRect();
      return [e.clientX - r.left - box.clientLeft, e.clientY - r.top - box.clientTop];
    };
    function ruht(e, istTipp) {
      if (!S.D || box.classList.contains('zeigt')) return;
      const w = ENTORTE.bei(S.D, ...welt(e.clientX, e.clientY)),
        id = w ? w.id : '';
      // (a way, a bed: its name follows the pointer; what has its name in the plan keeps it there)
      if (w) marke(w.F, w.t, false, { id, bei: istTipp && w.i >= 0 ? null : ort(e) });
      else if (hier || istTipp) marke(null);
      if (id !== hier || istTipp) {
        hier = id;
        if (o.zeigt) o.zeigt(w, !!istTipp);
      }
    }
    const fort = () => {
      if (!hier) return;
      hier = '';
      marke(null);
      if (o.zeigt) o.zeigt(null, false);
    };
    const zwei = () => {
      const [a, b] = [...Z.values()];
      return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
    };
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || e.button > 0) return;
      if (e.pointerType !== 'mouse') Z.set(e.pointerId, ort(e));
      S.lauf++;
      if (Z.size === 2) {
        const q = zwei();
        paar = { ...q, v: { ...S.v } };
        start = tipp = null;
        for (const id of Z.keys()) box.setPointerCapture(id);
        return;
      }
      if (Z.size > 2) return;
      start = { p: ort(e), v: { ...S.v }, t: jetzt(), weit: false };
    });
    box.addEventListener('pointermove', e => {
      if (Z.has(e.pointerId)) Z.set(e.pointerId, ort(e));
      if (paar && Z.size >= 2) {
        const q = zwei(),
          s = klemm((paar.v.s * q.d) / (paar.d || 1), S.s0, S.s0 * grenze());
        S.v = begrenzt({ s, x: paar.v.x + paar.m[0] / paar.v.s - q.m[0] / s, y: paar.v.y + paar.m[1] / paar.v.s - q.m[1] / s }); // prettier-ignore
        e.preventDefault();
        return bewegt();
      }
      const haelt = e.pointerType === 'mouse' ? e.buttons & 1 : Z.has(e.pointerId);
      if (start && haelt) {
        const p = ort(e),
          [a, b] = [p[0] - start.p[0], p[1] - start.p[1]];
        if (!start.weit && Math.hypot(a, b) > (e.pointerType === 'mouse' ? 4 : 9)) {
          start.weit = true;
          if (gross()) box.setPointerCapture(e.pointerId);
        }
        if (!start.weit || !gross()) return;
        box.classList.add('zieht');
        S.v = begrenzt({ s: S.v.s, x: start.v.x - a / S.v.s, y: start.v.y - b / S.v.s });
        return bewegt();
      }
      if (e.pointerType === 'mouse' && !e.target.closest('button')) ruht(e, false);
    });
    function los(e, ab) {
      const war = start,
        finger = e.pointerType !== 'mouse';
      Z.delete(e.pointerId);
      box.classList.remove('zieht');
      if (paar) {
        // (one finger stays: it goes on moving the sheet from here)
        if (Z.size === 1) start = { p: [...Z.values()][0], v: { ...S.v }, t: 0, weit: true };
        if (Z.size < 2) paar = null;
        schluck = jetzt();
        return;
      }
      start = null;
      if (!war) return;
      if (war.weit) schluck = jetzt();
      if (!finger || ab || war.weit || jetzt() - war.t > 600 || box.classList.contains('zeigt')) return;
      schluck = jetzt(); // (the click that follows a tap is this tap)
      const p = ort(e);
      if (tipp && jetzt() - tipp.t < 340 && Math.hypot(p[0] - tipp.p[0], p[1] - tipp.p[1]) < 32) {
        tipp = null;
        return gross() ? void ganz() : lupe(2.8, e.clientX, e.clientY);
      }
      tipp = { p, t: jetzt() };
      ruht(e, true);
    }
    box.addEventListener('pointerup', e => los(e, false));
    box.addEventListener('pointercancel', e => los(e, true));
    box.addEventListener('pointerleave', e => e.pointerType === 'mouse' && !(e.buttons & 1) && fort());
    box.addEventListener(
      'click',
      e => {
        if (e.target.closest('[data-lupe]')) {
          e.stopPropagation();
          if (ganz()) return;
          // (what is marked just now comes nearer, or the middle of the plan)
          const K = S.marke && kasten(S.marke.F[0]),
            r = box.getBoundingClientRect(),
            [a, b] = K ? px([(K[0] + K[1]) / 2, (K[2] + K[3]) / 2]) : [S.W / 2, S.H / 2];
          return lupe(2.4, r.left + a, r.top + b);
        }
        if (jetzt() - schluck < 500) return void e.stopPropagation();
        if (!box.classList.contains('zeigt') && !gross()) lupe(2.6, e.clientX, e.clientY);
      },
      true
    );
    box.addEventListener(
      'wheel',
      e => {
        // (the sheet is whole and the page scrolls: the wheel is the page's)
        if (!e.ctrlKey && !gross() && o.steht && o.steht()) return;
        e.preventDefault();
        S.lauf++;
        const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1),
          f = Math.exp(-klemm(d, -160, 160) * (e.ctrlKey ? 0.01 : 0.0022));
        S.v = begrenzt(um(S.v.s * f, e.clientX, e.clientY));
        bewegt();
      },
      { passive: false }
    );
    const wache = win.ResizeObserver ? new win.ResizeObserver(() => messe()) : null;
    if (wache) wache.observe(box);
    return {
      zeige(D, { zeichen = {}, fragment = 'g' } = {}) {
        const neu = !S.D || S.D.L.site.boundary !== D.L.site.boundary;
        Object.assign(S, { D, zeichen, fragment, marke: null });
        hier = '';
        if (neu) messe(true);
        if (!svg || !neu) zeichne();
      },
      marke,
      ganz,
      lupe,
      welt,
      weg() {
        clearTimeout(S.uhr);
        S.lauf++;
        if (wache) wache.disconnect();
      },
      get regt() {
        return jetzt() - (S.zuletzt || -1e4) < 260;
      },
      get stand() {
        const { dreh, ohne } = S;
        return { zoom: r2(S.v.s / S.s0), dreh, mass: r2(S.v.s), namen: S.namen.filter(n => !n.punkt).map(n => n.t), ohne, schrift: S.schrift }; // prettier-ignore
      },
    };
  }
  return { auf, CSS };
})();
