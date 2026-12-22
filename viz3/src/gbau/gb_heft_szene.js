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
        r = r ? [Math.min(r[0], g[0]), Math.max(r[1], g[1]), Math.min(r[2], g[2]), Math.max(r[3], g[3])] : g;
        RAHMEN.set(k, r);
      }
      const neu = szene(nr).filter(NEU);
      if (!szene(nr).length && amHaus) {
        const q = BI.rahmen(
          [
            ...HAUS.flatMap(e => e.p),
            { t: 'plane', m: 'boden', a: [bau[0], bau[1], yw, yw + (bau[3] - yw) * 0.55], z: 0 },
          ],
          K
        );
        return { r: q, nah: 1 };
      }
      if (!neu.length) return { r, nah: 1 };
      const q = BI.rahmen(
        neu.flatMap(e => e.p),
        K
      );
      if (!q) return { r, nah: 1 };
      r = [Math.min(r[0], q[0]), Math.max(r[1], q[1]), Math.min(r[2], q[2]), Math.max(r[3], q[3])];
      const bw = r[1] - r[0],
        bh = r[3] - r[2],
        anteil = Math.max((q[1] - q[0]) / bw, (q[3] - q[2]) / bh);
      if (anteil > 0.4) return { r, nah: 1 };
      const nah = Math.min(1.9, 0.5 / Math.max(anteil, 0.05)),
        w = bw / nah,
        h = bh / nah,
        mx = Math.min(r[1] - w / 2, Math.max(r[0] + w / 2, (q[0] + q[1]) / 2)),
        my = Math.min(r[3] - h / 2, Math.max(r[2] + h / 2, (q[2] + q[3]) / 2));
      return nah < 1.2 ? { r, nah: 1 } : { r: [mx - w / 2, mx + w / 2, my - h / 2, my + h / 2], ganz: r, nah };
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
    function ortswort(Bi, S, sperr = []) {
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
          if (sperr.some(e => q[0] > e[0] - 52 && q[0] < e[2] + 52 && q[1] > e[1] - 24 && q[1] < e[3] + 24)) return '';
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
    // helpers that are taken away in this step: their letter at the broken outline
    function weggeraeumt(Bi, S) {
      const M = new Map();
      for (const e of S) {
        const p = e.art === 'weg' && P.von.get(e.id);
        if (!p || M.has(p)) continue;
        const k = kiste(e.p),
          q = BI.punkt(Bi, [(k[0] + k[1]) / 2, (k[2] + k[3]) / 2, k[4] + (k[5] - k[4]) * 0.62]);
        M.set(p, { text: String(p.nr), fest: q, eckig: true });
      }
      return [...M.values()].slice(0, 4);
    }
    // a step that sets nothing: where the hands are at work, in a word
    const WORT = {
      messen: 'messen',
      wasserwaage: 'Wasserwaage',
      streichen: 'streichen',
      graben: 'graben',
      schaufeln: 'schaufeln',
      stampfen: 'stampfen',
      abziehen: 'abziehen',
      klopfen: 'klopfen',
      schneiden: 'schneiden',
      saegen: 'sägen',
      schrauben: 'nachziehen',
      giessen: 'Wasserprobe',
    };
    function taetigkeiten(Bi, s, S) {
      if (S.some(NEU)) return [];
      const L = [];
      for (const g of s.griffe || []) {
        if (!WORT[g.art] || !g.an) continue;
        if (L.some(q => q.art === g.art && Math.hypot(...q.an.map((v, i) => v - g.an[i])) < 0.9)) continue;
        L.push({ art: g.art, an: g.an, text: WORT[g.art], wort: true, fest: BI.punkt(Bi, g.an) });
      }
      return L.slice(0, 4);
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
        Bi = BI.zeichne(S, Object.assign(passe(R.r, w, h, 66, 54), { K, fest: true })),
        sperr = [];
      // gone near: the whole building small in the emptiest corner
      let klein = '';
      if (R.nah > 1.35) {
        const kw = 27 * PX,
          kh = 22 * PX,
          ecken = [
            [5, 5],
            [w - kw - 5, 5],
            [5, h - kh - 5],
            [w - kw - 5, h - kh - 5],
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
          BI.svg(Kl, { png, titel: 'Übersicht', fein: 0.42 }).replace(
            '<svg class="bild"',
            `<svg class="bild klein" x="${x}" y="${y}" width="${kw}" height="${kh}"`
          ) +
          `<rect x="${x}" y="${y}" width="${kw}" height="${kh}" fill="none" stroke="#141414" stroke-width="2"/>`;
        sperr.push([x, y, x + kw, y + kh]);
      }
      const wort = ortswort(Bi, S, sperr);
      sperr.push(...sperrWort(wort));
      const M = [...nummern(S), ...weggeraeumt(Bi, S), ...taetigkeiten(Bi, W.schritte[nr - 1], S)];
      return BI.svg(Bi, {
        png,
        titel: W.schritte[nr - 1].titel,
        zusatz: wort + klein,
        marken: BI.marken(Bi, M, { sperr }),
      });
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
        Bi = BI.zeichne(S, Object.assign(passe(r, w, h, 50, 40), { K, fest: true }));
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
        z +=
          strich(re - 30, oben, re + 50, oben) +
          pfeil(
            re + 38,
            g,
            re + 38,
            oben,
            de(B.facts && Math.abs(B.facts.first - k[5]) < 0.06 ? B.facts.first : k[5], 2) + ' m'
          );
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
        F = [],
        L = [];
      for (const s of W.schritte) {
        if (!/fundament|vorbereit/i.test(s.phase) && F.length) break;
        for (const id of s.setzt || []) {
          const t = W.teile.find(q => q.id === id);
          if (!t) continue;
          const k = kiste(t.p),
            f = {
              x0: k[0],
              x1: k[1],
              y0: k[2],
              y1: k[3],
              x: (k[0] + k[1]) / 2,
              y: (k[2] + k[3]) / 2,
              p: P.von.get(id),
            };
          if (k[1] - k[0] > 1.5 || k[3] - k[2] > 1.5) continue;
          if (t.hilf && /^loch/i.test(t.name)) L.push(f);
          else if (!t.hilf && RE.test(t.name) && t.lager !== 'klein' && !/rand/i.test(t.name)) F.push(f);
        }
      }
      // where a hole is dug: the hole counts, what stands in it is drawn inside
      for (const f of F) f.loch = L.find(q => f.x > q.x0 && f.x < q.x1 && f.y > q.y0 && f.y < q.y1) || null;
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
        G = F.map(f => f.loch || f), // what the measures lead to
        x0 = Math.min(X0, ...G.map(f => f.x0)),
        x1 = Math.max(-X0, ...G.map(f => f.x1)),
        y0 = Math.min(Y0, ...G.map(f => f.y0)),
        y1 = Math.max(Y0 + bd, ...G.map(f => f.y1)),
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
      const XS = eins(G.map(f => f.x)),
        YS = eins(G.map(f => f.y));
      // guide lines to the tapes on top and on the right
      for (const x of XS)
        s += `<path d="M${f1(px(x))} ${ob - 46}V${f1(py(Math.min(...G.filter(f => Math.abs(f.x - x) < 0.03).map(f => f.y))))}" stroke="#8b867b" stroke-width="1"/>`;
      for (const y of YS)
        s += `<path d="M${w - r + 40} ${f1(py(y))}H${f1(px(Math.min(...G.filter(f => Math.abs(f.y - y) < 0.03).map(f => f.x))))}" stroke="#8b867b" stroke-width="1"/>`;
      const kasten = (f, zug) =>
        `<rect x="${f1(px(f.x0))}" y="${f1(py(f.y1))}" width="${f1((f.x1 - f.x0) * m)}" height="${f1((f.y1 - f.y0) * m)}" ${zug}/>`;
      for (const f of F) {
        const g = f.loch || f;
        if (f.loch) s += kasten(f.loch, 'fill="#fff" stroke="#141414" stroke-width="1.8" stroke-dasharray="7 5"');
        s += kasten(f, 'fill="#f0a35a" stroke="#141414" stroke-width="2.6"');
        s += `<path d="M${f1(px(g.x) - 9)} ${f1(py(g.y))}h18M${f1(px(g.x))} ${f1(py(g.y) - 9)}v18" stroke="#141414" stroke-width="1.8"/>`;
      }
      // running measures, from the left edge and from the wall; close ones step back
      let letzt = -1e9,
        tief = 0;
      s += `<path d="M${f1(px(X0))} ${ob - 46}V${f1(py(Y0 + bd))}" stroke="#141414" stroke-width="1.6"/><text class="mt b" x="${f1(px(X0))}" y="${ob - 54}">0</text>`;
      letzt = px(X0);
      for (const x of XS) {
        tief = px(x) - letzt < 56 ? 1 - tief : 0;
        letzt = px(x);
        s += `<text class="mt b" x="${f1(px(x))}" y="${ob - 54 - tief * 32}">${de((x - X0) * 100, 0)}</text>`;
      }
      s += `<text class="mt" x="${w / 2}" y="22">cm von der linken Schnur bis zur Mitte ${F.some(f => f.loch) ? 'des Lochs' : 'des Fundaments'}</text>`;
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
        loch: F.some(f => f.loch),
      };
    }
    // ---------------------------------------------------------------- the wall of the house to measure ----------------------------------------------------------------
    // as one stands in the garden looking at it, with letters; → { svg, zeilen: [[letter, what, value in the plan in m]] } | null
    function messskizze(mm) {
      const wirt = o.wirt;
      if (!wirt || !Array.isArray(wirt.uk)) return null;
      const w = Math.round(mm[0] * PX),
        uk = wirt.uk.filter(e => e[1] < 8).sort((a, b) => a[0] - b[0]);
      if (uk.length < 2) return null;
      const bw = o.w || 3,
        giebel = wirt.art === 'giebel' && wirt.first,
        z = x => {
          if (giebel) return wirt.first.z - wirt.first.tan * Math.abs(x - wirt.first.x);
          let i = uk.findIndex(e => e[0] >= x);
          if (i < 0) return uk[uk.length - 1][1];
          if (!i) return uk[0][1];
          const [a, b] = [uk[i - 1], uk[i]];
          return a[1] + ((x - a[0]) / Math.max(b[0] - a[0], 1e-6)) * (b[1] - a[1]);
        },
        xa = Math.max(uk[0][0], -bw / 2 - 1.3),
        xb = Math.min(uk[uk.length - 1][0], bw / 2 + 1.3),
        top = Math.max(z(xa), z(xb), giebel ? wirt.first.z : 0) + 0.28,
        un = 20,
        m = Math.min((w - 40) / (xb - xa), (mm[1] * PX - un - 14) / top),
        h = Math.ceil(top * m + un + 14),
        px = x => w / 2 - (x - (xa + xb) / 2) * m, // seen from the garden: +x is on the left
        py = v => h - un - v * m,
        f1 = v => v.toFixed(1),
        Z = [];
      let s = '';
      const ecke = giebel && wirt.first.x > xa && wirt.first.x < xb ? [wirt.first.x] : [];
      const unten = [xa, ...ecke, xb];
      // wall, verge or eaves above it, ground
      s += `<path d="M${f1(px(xa))} ${f1(py(0))}${unten.map(x => `L${f1(px(x))} ${f1(py(z(x)))}`).join('')}L${f1(px(xb))} ${f1(py(0))}Z" style="fill:#f4f2ec" stroke="#141414" stroke-width="1.6"/>`;
      s += `<path d="M${unten.map(x => `${f1(px(x))} ${f1(py(z(x)))}`).join('L')}L${[...unten]
        .reverse()
        .map(x => `${f1(px(x))} ${f1(py(z(x) + 0.2))}`)
        .join('L')}Z" style="fill:#d9d5ca" stroke="#141414" stroke-width="2"/>`;
      s += `<path d="M0 ${f1(py(0))}H${w}" stroke="#141414" stroke-width="3"/>`;
      for (const e of (wirt.oeff || []).filter(q => q.b > xa && q.a < xb))
        s += `<rect x="${f1(px(e.b))}" y="${f1(py(e.h))}" width="${f1((e.b - e.a) * m)}" height="${f1((e.h - e.s) * m)}" fill="#fff" stroke="#141414" stroke-width="1.8"/>`;
      // where the new building will stand
      const q = bw / 2 - 0.13;
      s += `<path d="M${f1(px(-q))} ${f1(py(0))}V${f1(py(z(-q) - 0.09))}${ecke.length && Math.abs(ecke[0]) < bw / 2 ? `L${f1(px(ecke[0]))} ${f1(py(z(ecke[0]) - 0.09))}` : ''}L${f1(px(q))} ${f1(py(z(q) - 0.09))}V${f1(py(0))}" stroke="#d9741a" stroke-width="3" stroke-dasharray="13 8"/>`;
      let n = 0;
      const NR = [];
      const mass = (x0, z0, x1, z1, was, wert, wo = 0.5) => {
        const b = 'ABCDEFGHK'[n++],
          a = [px(x0), py(z0)],
          e = [px(x1), py(z1)];
        s += pfeil(a[0], a[1], e[0], e[1], '').replace(/<rect[^>]*>|<text[^>]*><\/text>|<g transform[^>]*>|<\/g>/g, '');
        NR.push(BI.blase({ text: b, x: a[0] + (e[0] - a[0]) * wo, y: a[1] + (e[1] - a[1]) * wo }, 21));
        Z.push([b, was, wert]);
      };
      const mitte = ecke.length && Math.abs(ecke[0]) < bw / 2 ? ecke[0] : 0,
        T = (wirt.oeff || []).filter(e => e.tuer && e.a < bw / 2 && e.b > -bw / 2)[0],
        xm = mitte,
        uebertuer = T && xm > T.a && xm < T.b;
      mass(
        xm,
        uebertuer ? T.h : 0,
        xm,
        z(xm),
        uebertuer ? 'Oberkante Tür bis Unterkante Dach, in der Mitte' : 'Boden bis Unterkante Dach, in der Mitte',
        z(xm) - (uebertuer ? T.h : 0)
      );
      mass(-bw / 2, 0, -bw / 2, z(-bw / 2), 'Boden bis Unterkante Dach, am einen Rand des Anbaus', z(-bw / 2));
      mass(bw / 2, 0, bw / 2, z(bw / 2), 'dasselbe am anderen Rand', z(bw / 2));
      if (T) {
        mass((T.a + T.b) / 2, 0, (T.a + T.b) / 2, T.h, 'Boden bis Oberkante Tür', T.h, 0.3);
        mass(T.a, T.s + (T.h - T.s) * 0.62, T.b, T.s + (T.h - T.s) * 0.62, 'Breite der Türöffnung', T.b - T.a);
        if (giebel)
          Z.push([null, 'Mitte der Tür bis senkrecht unter den First', Math.abs((T.a + T.b) / 2 - wirt.first.x)]);
      }
      Z.push([null, 'Dachüberstand: von der Wand waagerecht bis zur Vorderkante des Dachs', wirt.vor]);
      if (giebel)
        Z.push([
          null,
          'Neigung: 1 m waagerecht vom First weg, dort messen, wie viel das Dach gefallen ist',
          wirt.first.tan,
        ]);
      return {
        mm: h / PX,
        titel: 'Haus, vom Garten gesehen',
        svg: `<svg class="bild" viewBox="0 0 ${w} ${h}" role="img" aria-label="Messskizze der Hauswand">${s}<g class="nr">${NR.join('')}</g></svg>`,
        zeilen: Z,
      };
    }
    // the place of a building that stands free: corners, diagonals, how level the ground is – the model has it flat
    function platzskizze(mm) {
      const bw = o.w || bau[1] - bau[0],
        bd = o.d || bau[3] - bau[2];
      if (!(bw > 0.7) || !(bd > 0.7) || (B.facts && (B.facts.flaeche || B.facts.linie))) return null;
      const w = Math.round(mm[0] * PX),
        m = Math.min((w - 150) / bw, (mm[1] * PX - 130) / bd),
        h = Math.ceil(bd * m + 130),
        x0 = (w - bw * m) / 2,
        y0 = 65,
        x1 = x0 + bw * m,
        y1 = y0 + bd * m,
        E = [
          ['A', x0, y0],
          ['B', x1, y0],
          ['C', x1, y1],
          ['D', x0, y1],
        ],
        f1 = v => v.toFixed(1),
        diag = Math.hypot(bw, bd);
      let s = `<rect x="${f1(x0)}" y="${y0}" width="${f1(bw * m)}" height="${f1(bd * m)}" fill="#f4f2ec" stroke="#d9741a" stroke-width="3" stroke-dasharray="13 8"/>`;
      s += `<path d="M${f1(x0)} ${y0}L${f1(x1)} ${f1(y1)}M${f1(x1)} ${y0}L${f1(x0)} ${f1(y1)}" stroke="#6b675f" stroke-width="1.6" stroke-dasharray="6 6"/>`;
      s += pfeil(x0, y1 + 38, x1, y1 + 38, de(bw, 2) + ' m') + pfeil(x1 + 40, y1, x1 + 40, y0, de(bd, 2) + ' m');
      return {
        mm: h / PX,
        titel: 'Platz, von oben gesehen',
        svg: `<svg class="bild" viewBox="0 0 ${w} ${h}" role="img" aria-label="Skizze des Platzes">${s}<g class="nr">${E.map(([t, x, y]) => BI.blase({ text: t, x, y }, 21)).join('')}</g></svg>`,
        zeilen: [
          [null, 'A bis C, quer hinüber', diag],
          [null, 'B bis D: genauso lang, dann ist es rechtwinklig', diag],
          [null, 'Boden bei B gegen A: höher oder tiefer', 0],
          [null, 'Boden bei C gegen A', 0],
          [null, 'Boden bei D gegen A', 0],
          [null, 'Abstand zum nächsten Baum oder Bau', null],
        ],
      };
    }
    return {
      schritt,
      titel,
      ansicht,
      grundriss,
      messskizze,
      platzskizze,
      punkte,
      blick,
      szene,
      N,
      bau,
      seiten,
      amHaus,
    };
  }
  return { fuer };
})();
if (typeof window !== 'undefined') window.GBHEFTSZENE = GBHEFTSZENE;
