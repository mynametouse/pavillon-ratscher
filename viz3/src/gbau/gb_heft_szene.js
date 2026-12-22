// ===================== echt-bauen heft: what each picture of the booklet shows (GBHEFTSZENE, pure) =====================
// Between the plan (gbau/gb_heft.js) and the pencil (gbau/gb_heft_bild.js): which pieces stand at a step, from where one sees best what is
// new, how near the picture goes, the pale house behind, the numbers, the small overview when the picture went near.
//   const S = GBHEFTSZENE.fuer(B, W, P)
//   S.schritt(nr, [w, h] mm, png) → SVG     S.titel([w, h], png)     S.ansicht('vorn' | 'seite', [w, h], png)     S.grundriss([w, h])
// Pictures of the steps are asked for in their order: the view stays where it is unless another one shows clearly more.
import { GBHEFT } from './gb_heft.js';
import { GBHEFTBILD } from './gb_heft_bild.js';
export const GBHEFTSZENE = (() => {
  const { de, kiste, stand, haus } = GBHEFT,
    BI = GBHEFTBILD,
    PX = BI.PXMM;
  const NEU = e => e.art === 'neu' || e.art === 'hilfneu';
  // pieces of one kind and side turn into outlines together
  const gruppe = t => t.name.replace(/\s+\d+(\s?[a-d])?$/, '').trim() || t.name;
  function fuer(B, W, P) {
    const o = B.o || {},
      bleibt = W.teile.filter(t => !t.hilf),
      bau = kiste(bleibt.filter(t => t.lager !== 'schuett').flatMap(t => t.p)),
      HAUS = haus(B).map(e => ({ p: e.p, art: 'haus', id: e.id, gruppe: e.id, geist: !!e.geist })),
      amHaus = HAUS.length > 0,
      N = W.schritte.length;
    if (!(bau[1] > bau[0])) Object.assign(bau, kiste(bleibt.flatMap(t => t.p)));
    const yw = -(o.d || bau[3] - bau[2]) / 2,
      rand = Math.min(1.3, 0.5 + 0.18 * Math.max(bau[1] - bau[0], bau[3] - bau[2])),
      BODEN = {
        p: [
          {
            t: 'plane',
            m: 'boden',
            a: [bau[0] - rand, bau[1] + rand, amHaus ? yw : bau[2] - rand, bau[3] + rand],
            z: 0,
          },
        ],
        art: 'boden',
        id: 'boden',
        gruppe: 'boden',
      };
    // helpers that stand aside (trestles, heaps of earth) show in the step that brings them, not in all the pictures after it
    const abseits = new Map();
    const steht = t => {
      if (!t.hilf) return true;
      if (!abseits.has(t.id)) {
        const k = kiste(t.p),
          d = Math.max(bau[0] - k[1], k[0] - bau[1], bau[2] - k[3], k[2] - bau[3]);
        abseits.set(t.id, d > 0.55 || (t.lager === 'schuett' && t.m === 'erde'));
      }
      return !abseits.get(t.id);
    };
    const STAND = new Map();
    function szene(nr) {
      if (STAND.has(nr)) return STAND.get(nr);
      const S = stand(W, nr)
        .filter(e => NEU(e) || (e.art === 'weg' ? steht(e.t) || nr === 1 : steht(e.t)))
        .map(e => ({ p: e.t.p, art: e.art, id: e.id, t: e.t, gruppe: gruppe(e.t) }));
      STAND.set(nr, S);
      return S;
    }
    // ---- from where: views from the garden side at a house, from all four corners round a free one
    const AZ = amHaus ? [36, -36] : [36, -36, 144, -144],
      BLICK = new Map();
    let vor = null,
      bis = 0;
    function blick(nr) {
      for (let n = bis + 1; n <= nr; n++) {
        const S = [...HAUS, BODEN, ...szene(n).filter(e => e.art !== 'weg')];
        const v = BI.blick(S, { az: AZ, el: [24, 44], vor, lieb: { az: 36 } });
        BLICK.set(n, v);
        vor = v;
        bis = n;
      }
      return BLICK.get(nr);
    }
    // ---- how near: one scale for a phase; nearer where what is new is small
    const PHASE = new Map();
    W.schritte.forEach((s, i) => PHASE.set(s.phase, i + 1));
    const RAHMEN = new Map();
    function rahmen(nr, K) {
      const s = W.schritte[nr - 1],
        k = s.phase + '|' + K.az + '|' + K.el;
      let r = RAHMEN.get(k);
      if (!r) {
        const T = new Map();
        for (let n = nr; n <= PHASE.get(s.phase); n++) for (const e of szene(n)) if (steht(e.t)) T.set(e.id, e.t);
        const teile = [...T.values()].filter(t => t.lager !== 'schuett' || T.size < 6).flatMap(t => t.p);
        r = BI.rahmen(teile.length ? teile : bleibt.flatMap(t => t.p), K);
        // on the bare ground: at least the place itself
        const g = BI.rahmen([{ t: 'plane', m: 'boden', a: [bau[0], bau[1], bau[2], bau[3]], z: 0 }], K);
        r = [Math.min(r[0], g[0]), Math.max(r[1], g[1]), Math.min(r[2], g[2]), Math.max(r[3], g[3])];
        RAHMEN.set(k, r);
      }
      const neu = szene(nr).filter(NEU);
      if (!neu.length) return { r, nah: 1 };
      const q = BI.rahmen(
        neu.flatMap(e => e.p),
        K
      );
      r = [Math.min(r[0], q[0]), Math.max(r[1], q[1]), Math.min(r[2], q[2]), Math.max(r[3], q[3])];
      const bw = r[1] - r[0],
        bh = r[3] - r[2],
        anteil = Math.max((q[1] - q[0]) / bw, (q[3] - q[2]) / bh);
      if (anteil > 0.5) return { r, nah: 1 };
      const nah = Math.min(2.3, 0.62 / Math.max(anteil, 0.05)),
        w = bw / nah,
        h = bh / nah,
        mx = Math.min(r[1] - w / 2, Math.max(r[0] + w / 2, (q[0] + q[1]) / 2)),
        my = Math.min(r[3] - h / 2, Math.max(r[2] + h / 2, (q[2] + q[3]) / 2));
      return nah < 1.25 ? { r, nah: 1 } : { r: [mx - w / 2, mx + w / 2, my - h / 2, my + h / 2], ganz: r, nah };
    }
    const passe = (r, w, h, rx, ry) => ({
      w,
      h,
      mitte: [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2],
      mass: Math.min((w - 2 * rx) / Math.max(r[1] - r[0], 0.2), (h - 2 * ry) / Math.max(r[3] - r[2], 0.2)),
    });
    // the numbers of what is new in this step: one entry for each position
    function nummern(S) {
      const M = new Map();
      S.forEach((e, i) => {
        if (!NEU(e)) return;
        const p = P.von.get(e.id);
        if (!p) return;
        if (!M.has(p)) M.set(p, { text: String(p.nr), dinge: [], eckig: p.hilf });
        M.get(p).dinge.push(i);
      });
      return [...M.values()];
    }
    // „links“ and „rechts“ in the steps mean: standing at the house, looking into the garden – said on the ground of the first pictures
    const seiten = (() => {
      let l = 0;
      for (const t of W.teile) {
        const w = / links/.test(t.name) ? -1 : / rechts/.test(t.name) ? 1 : 0;
        if (!w || !t.p.length) continue;
        const k = kiste(t.p),
          x = (k[0] + k[1]) / 2;
        if (Math.abs(x) > 0.1) l += w * Math.sign(x);
      }
      return l > 0 ? { links: -1 } : l < 0 ? { links: 1 } : null;
    })();
    function ortswort(Bi, S) {
      if (!seiten) return '';
      const y = (bau[2] + bau[3]) / 2;
      return [
        ['links', seiten.links],
        ['rechts', -seiten.links],
      ]
        .map(([t, s]) => {
          const q = BI.punkt(Bi, [s < 0 ? bau[0] - rand * 0.6 : bau[1] + rand * 0.6, y, 0]);
          // only where the ground is free there
          if (q[0] < 60 || q[1] < 20 || q[0] > Bi.w - 60 || q[1] > Bi.h - 16) return '';
          for (let dx = -44; dx <= 44; dx += 8)
            for (let dy = -14; dy <= 10; dy += 6) {
              const k = Math.round(q[1] + dy) * Bi.w + Math.round(q[0] + dx),
                id = Bi.ID[k] || Bi.GID[k];
              if (id && S[id - 1].art !== 'boden' && S[id - 1].art !== 'haus') return '';
            }
          return `<text class="ort" x="${q[0].toFixed(0)}" y="${(q[1] + 9).toFixed(0)}">${t}</text>`;
        })
        .join('');
    }
    const sperrWort = z => {
      const L = [];
      z.replace(/x="(\d+)" y="(\d+)"/g, (_, x, y) => L.push([+x - 48, +y - 24, +x + 48, +y + 6]));
      return L;
    };
    // ---------------------------------------------------------------- a step ----------------------------------------------------------------
    function schritt(nr, mm, png) {
      const v = blick(nr),
        K = BI.kamera(v.az, v.el),
        w = Math.round(mm[0] * PX),
        h = Math.round(mm[1] * PX),
        S = [
          ...HAUS,
          BODEN,
          ...szene(nr).map(e =>
            !NEU(e) && e.art !== 'weg' && v.geist.has(e.gruppe) ? Object.assign({}, e, { geist: true }) : e
          ),
        ].map(e => (e.art === 'haus' && v.geist.has(e.gruppe) ? Object.assign({}, e, { geist: true }) : e)),
        R = rahmen(nr, K),
        Bi = BI.zeichne(S, Object.assign(passe(R.r, w, h, 66, 54), { K })),
        zusatz = ortswort(Bi, S),
        sperr = sperrWort(zusatz);
      // gone near: the whole building small in the emptiest corner
      let klein = '';
      if (R.nah > 1.6) {
        const kw = 26 * PX,
          kh = 21 * PX,
          ecken = [
            [6, 6],
            [w - kw - 6, 6],
            [6, h - kh - 6],
            [w - kw - 6, h - kh - 6],
          ].map(([x, y]) => {
            let q = 0;
            for (let j = y; j < y + kh; j += 4)
              for (let i = x; i < x + kw; i += 4) {
                const id = Bi.GID[j * w + i] || Bi.ID[j * w + i],
                  a = id ? S[id - 1].art : '';
                q += a === 'neu' || a === 'hilfneu' ? 12 : a === 'haus' ? 0.4 : a && a !== 'boden' ? 1 : 0;
              }
            return [q, x, y];
          });
        const [, x, y] = ecken.sort((a, b) => a[0] - b[0])[0],
          Kl = BI.zeichne(S, Object.assign(passe(R.ganz, kw, kh, 10, 10), { K }));
        klein =
          `<rect x="${x}" y="${y}" width="${kw}" height="${kh}" fill="#fff"/>` +
          BI.svg(Kl, { png, titel: 'Übersicht' }).replace(
            '<svg class="bild"',
            `<svg class="bild klein" x="${x}" y="${y}" width="${kw}" height="${kh}"`
          ) +
          `<rect x="${x}" y="${y}" width="${kw}" height="${kh}" fill="none" stroke="#141414" stroke-width="2"/>`;
        sperr.push([x, y, x + kw, y + kh]);
      }
      const M = BI.marken(Bi, nummern(S), { sperr });
      return BI.svg(Bi, { png, titel: W.schritte[nr - 1].titel, zusatz: zusatz + klein, marken: M });
    }
    // ---------------------------------------------------------------- the finished building ----------------------------------------------------------------
    const FERTIG = bleibt.map(t => ({ p: t.p, art: 'kraft', id: t.id, t, gruppe: gruppe(t) }));
    function titel(mm, png) {
      const w = Math.round(mm[0] * PX),
        h = Math.round(mm[1] * PX),
        S = [...HAUS, BODEN, ...FERTIG];
      // the side that shows more: panes, doors, plants rather than a plain wall
      const K = BI.kamera(36, 20),
        r = BI.rahmen(
          FERTIG.flatMap(e => e.p),
          K
        ),
        Bi = BI.zeichne(S, Object.assign(passe(r, w, h, 50, 40), { K }));
      return BI.svg(Bi, { png, titel: 'Der fertige Bau: ' + W.name });
    }
    // the example picture of „So liest du dieses Heft“
    // ---------------------------------------------------------------- front and side with measures ----------------------------------------------------------------
    const pfeil = (x0, y0, x1, y1, t, o2 = {}) => {
      const l = Math.hypot(x1 - x0, y1 - y0) || 1,
        ux = (x1 - x0) / l,
        uy = (y1 - y0) / l,
        steil = Math.abs(uy) > Math.abs(ux),
        s = 9,
        spitze = (x, y, d) =>
          `M${(x + d * ux * s - uy * s * 0.36).toFixed(1)} ${(y + d * uy * s + ux * s * 0.36).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${(x + d * ux * s + uy * s * 0.36).toFixed(1)} ${(y + d * uy * s - ux * s * 0.36).toFixed(1)}`,
        mx = (x0 + x1) / 2,
        my = (y0 + y1) / 2,
        b = (String(t).length * 15) / 2 + 6;
      return (
        `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}${spitze(x0, y0, 1)}${spitze(x1, y1, -1)}" stroke="#141414" stroke-width="1.7"/>` +
        (steil
          ? `<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(-90)"><rect x="${-b}" y="-15" width="${2 * b}" height="30" fill="#fff"/><text class="mt" x="0" y="10">${t}</text></g>`
          : `<rect x="${(mx - b).toFixed(1)}" y="${(my - 15 + (o2.dy || 0)).toFixed(1)}" width="${2 * b}" height="30" fill="#fff"/><text class="mt" x="${mx.toFixed(1)}" y="${(my + 10 + (o2.dy || 0)).toFixed(1)}">${t}</text>`)
      );
    };
    const strich = (x0, y0, x1, y1, d = '') =>
      `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="#141414" stroke-width="1"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
    function ansicht(art, mm, png) {
      const w = Math.round(mm[0] * PX),
        h = Math.round(mm[1] * PX),
        K = BI.kamera(art === 'vorn' ? 0 : 90, 0),
        // earth, gravel and plants say nothing about the size
        F = FERTIG.filter(e => e.t.lager !== 'schuett' && !/tonne|baum|kübel|strauch|pflanz(?!tisch)/i.test(e.t.name)),
        S = [...(art === 'vorn' ? HAUS.filter(e => e.id !== 'hausdach') : HAUS.filter(e => e.id !== 'hausoeff')), ...F],
        r = BI.rahmen(
          F.flatMap(e => e.p),
          K
        ),
        u = 0,
        Bi = BI.zeichne(S, Object.assign(passe([r[0], r[1], Math.min(u, r[2]), r[3]], w, h - 30, 84, 44), { K }), {}),
        pt = v => BI.punkt(Bi, v),
        g = pt([0, 0, 0])[1],
        k = kiste(F.flatMap(e => e.p));
      let z = strich(0, g, w, g);
      const oben = pt([0, 0, k[5]])[1];
      if (art === 'vorn') {
        const a = pt([-(o.w || bau[1] - bau[0]) / 2, 0, 0])[0],
          b = pt([(o.w || bau[1] - bau[0]) / 2, 0, 0])[0],
          re = Math.max(...[k[0], k[1]].map(x => pt([x, 0, 0])[0]));
        z +=
          strich(a, g + 4, a, g + 44) +
          strich(b, g + 4, b, g + 44) +
          pfeil(Math.min(a, b), g + 34, Math.max(a, b), g + 34, de(o.w || bau[1] - bau[0], 2) + ' m');
        z += strich(re - 30, oben, re + 50, oben) + pfeil(re + 38, g, re + 38, oben, de(k[5], 2) + ' m');
      } else {
        const a = pt([0, yw, 0])[0],
          b = pt([0, yw + (o.d || bau[3] - bau[2]), 0])[0];
        z +=
          strich(a, g + 4, a, g + 44) +
          strich(b, g + 4, b, g + 44) +
          pfeil(Math.min(a, b), g + 34, Math.max(a, b), g + 34, de(o.d || bau[3] - bau[2], 2) + ' m');
        // the height of the wall plates or, without them, of the posts
        const rh = W.teile.filter(t => /rähm|traufe|pfette/i.test(t.name) && !/first/i.test(t.name)),
          zr = rh.length ? kiste(rh.flatMap(t => t.p))[5] : 0;
        if (zr > 0.8 && zr < k[5] - 0.1) {
          const x = Math.max(...[k[2], k[3]].map(y => pt([0, y, 0])[0])),
            y1 = pt([0, 0, zr])[1];
          z += strich(x - 30, y1, x + 50, y1) + pfeil(x + 38, g, x + 38, y1, de(zr, 2) + ' m');
        }
      }
      return BI.svg(Bi, { png, titel: art === 'vorn' ? 'Ansicht von vorn' : 'Ansicht von der Seite', zusatz: z });
    }
    // ---------------------------------------------------------------- setting out: where every footing goes ----------------------------------------------------------------
    // all measures from one corner and from the wall: one tape, one mark after the other. Drawn as one stands at the house looking out:
    // left is left, as the steps say it
    function punkte() {
      const RE = /fundament|pfostenschuh|bodenhülse|schraubfund|stein$/i,
        F = [];
      for (const s of W.schritte) {
        if (!/fundament|vorbereit/i.test(s.phase) && F.length) break;
        for (const id of s.setzt || []) {
          const t = W.teile.find(q => q.id === id);
          if (!t || t.hilf || !RE.test(t.name) || t.lager === 'klein' || /rand/i.test(t.name)) continue;
          const k = kiste(t.p);
          if (k[1] - k[0] > 1.5 || k[3] - k[2] > 1.5) continue;
          F.push({
            x0: k[0],
            x1: k[1],
            y0: k[2],
            y1: k[3],
            x: (k[0] + k[1]) / 2,
            y: (k[2] + k[3]) / 2,
            p: P.von.get(id),
          });
        }
      }
      return F;
    }
    function grundriss(mm) {
      const F = punkte();
      if (F.length < 2) return '';
      const w = Math.round(mm[0] * PX),
        h = Math.round(mm[1] * PX),
        bw = o.w || bau[1] - bau[0],
        bd = o.d || bau[3] - bau[2],
        X0 = -bw / 2,
        Y0 = yw,
        l = 118,
        r = 150,
        un = 92,
        ob = 128,
        x0 = Math.min(X0, ...F.map(f => f.x0)),
        x1 = Math.max(-X0, ...F.map(f => f.x1)),
        y0 = Math.min(Y0, ...F.map(f => f.y0)),
        y1 = Math.max(Y0 + bd, ...F.map(f => f.y1)),
        m = Math.min((w - l - r) / (x1 - x0), (h - un - ob) / (y1 - y0)),
        ox = l + (w - l - r - (x1 - x0) * m) / 2 - x0 * m,
        oy = h - un + y0 * m,
        px = x => ox + x * m,
        py = y => oy - y * m,
        f1 = v => v.toFixed(1);
      let s = '';
      // the wall of the house
      if (amHaus)
        s += `<rect x="0" y="${f1(py(Y0))}" width="${w}" height="46" fill="url(#hh)" stroke="none"/><path d="M0 ${f1(py(Y0))}H${w}" stroke="#141414" stroke-width="3"/><rect x="${w / 2 - 70}" y="${f1(py(Y0) + 8)}" width="140" height="32" fill="#fff"/><text class="mt b" x="${w / 2}" y="${f1(py(Y0) + 34)}">Haus</text>`;
      // the outline the strings give
      s += `<rect x="${f1(px(X0))}" y="${f1(py(Y0 + bd))}" width="${f1(bw * m)}" height="${f1(bd * m)}" fill="none" stroke="#141414" stroke-width="2" stroke-dasharray="14 7"/>`;
      // the diagonals: equal when the corners are square
      const diag = Math.hypot(bw, bd);
      s += `<path d="M${f1(px(X0))} ${f1(py(Y0))}L${f1(px(X0 + bw))} ${f1(py(Y0 + bd))}M${f1(px(X0 + bw))} ${f1(py(Y0))}L${f1(px(X0))} ${f1(py(Y0 + bd))}" stroke="#8b867b" stroke-width="1.4" stroke-dasharray="4 5"/>`;
      const eins = L => {
        const A = [];
        for (const v of [...L].sort((a, b) => a - b)) if (!A.length || v - A[A.length - 1] > 0.02) A.push(v);
        return A;
      };
      const XS = eins(F.map(f => f.x)),
        YS = eins(F.map(f => f.y));
      // guide lines to the tapes on top and on the right
      for (const x of XS)
        s += `<path d="M${f1(px(x))} ${ob - 46}V${f1(py(Math.min(...F.filter(f => Math.abs(f.x - x) < 0.03).map(f => f.y))))}" stroke="#8b867b" stroke-width="1"/>`;
      for (const y of YS)
        s += `<path d="M${w - r + 40} ${f1(py(y))}H${f1(px(Math.min(...F.filter(f => Math.abs(f.y - y) < 0.03).map(f => f.x))))}" stroke="#8b867b" stroke-width="1"/>`;
      for (const f of F)
        s += `<rect x="${f1(px(f.x0))}" y="${f1(py(f.y1))}" width="${f1((f.x1 - f.x0) * m)}" height="${f1((f.y1 - f.y0) * m)}" fill="#f0a35a" stroke="#141414" stroke-width="2.6"/><path d="M${f1(px(f.x) - 8)} ${f1(py(f.y))}h16M${f1(px(f.x))} ${f1(py(f.y) - 8)}v16" stroke="#141414" stroke-width="1.6"/>`;
      // running measures, from the left edge and from the wall; close ones step back
      let letzt = -1e9,
        tief = 0;
      s += `<path d="M${f1(px(X0))} ${ob - 46}V${f1(py(Y0 + bd))}" stroke="#141414" stroke-width="1.6"/><text class="mt b" x="${f1(px(X0))}" y="${ob - 54}">0</text>`;
      letzt = px(X0);
      for (const x of XS) {
        tief = px(x) - letzt < 58 ? 1 - tief : 0;
        letzt = px(x);
        s += `<text class="mt b" x="${f1(px(x))}" y="${ob - 54 - tief * 32}">${de((x - X0) * 100, 0)}</text>`;
      }
      s += `<text class="mt" x="${w / 2}" y="22">cm von der linken Schnur bis zur Mitte des Lochs</text>`;
      let ly = 1e9;
      s += `<text class="mt b" style="text-anchor:start" x="${w - r + 48}" y="${f1(py(Y0) - 2)}">0</text>`;
      ly = py(Y0);
      for (const y of YS) {
        const yy = Math.min(py(y) + 10, ly - 30);
        ly = yy;
        s += `<text class="mt b" style="text-anchor:start" x="${w - r + 48}" y="${f1(yy)}">${de((y - Y0) * 100, 0)}</text>`;
      }
      s += `<g transform="translate(${w - 14} ${f1((py(Y0) + py(Y0 + bd)) / 2)}) rotate(-90)"><text class="mt" x="0" y="0">cm ${amHaus ? 'von der Hauswand' : 'von der hinteren Schnur'}</text></g>`;
      if (seiten && seiten.links < 0)
        s += `<g transform="translate(30 ${f1((py(Y0) + py(Y0 + bd)) / 2)}) rotate(-90)"><text class="mt b" x="0" y="0">links</text></g>`;
      const MK = F.map(f => ({
        text: String(f.p ? f.p.nr : ''),
        x: px(f.x1) + 30,
        y: py(f.y1) - 26,
        ax: px(f.x1) - 6,
        ay: py(f.y1) + 6,
      })).filter(q => q.text);
      return {
        svg: `<svg class="bild" viewBox="0 0 ${w} ${h}" role="img" aria-label="Fundamentplan mit Maßen"><defs><pattern id="hh" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V12" stroke="#8b867b" stroke-width="2.4"/></pattern></defs>${s}<g class="nr">${MK.map(q => BI.blase(q, 22)).join('')}</g></svg>`,
        diag,
        n: F.length,
      };
    }
    return { schritt, titel, ansicht, grundriss, punkte, blick, szene, N, bau, seiten, amHaus };
  }
  return { fuer };
})();
if (typeof window !== 'undefined') window.GBHEFTSZENE = GBHEFTSZENE;
