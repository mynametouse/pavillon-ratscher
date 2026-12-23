// natur-haeuser: the buildings with a file of their own (gbau/gb_haus_*.js) – every part where it belongs, every load on something that
// carries it, doors free, a way to every seat, colliders where the walls are, a list with prices, phases and a building plan that keeps the
// laws of gb_werk.js. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { HAEUSER2, hausPreis } from '../../src/gbau/gb_mehr_haeuser.js';
import { HSTOFF } from '../../src/gbau/gb_haus_stoff.js';

const TYPEN = HAEUSER2.typen(o => o).map(t => GBKAT.typ(t.id)),
  // the plain one, the smallest, the largest, and every choice of its own at least once (all first ones, all second ones …)
  formen = T => {
    const L = [
        {},
        { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] },
        { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] },
        { innen: 'leer' },
      ],
      n = Math.max(4, ...(T.wahl || []).map(e => e.opt.length)),
      frei = k => !(T.fest || []).includes(k);
    for (let i = 0; i < n; i++) {
      const o = {};
      for (const e of T.wahl || []) o[e.k] = e.opt[i % e.opt.length].id;
      if (frei('tuer')) o.tuer = ['einfach', 'glas', 'doppel', 'doppelglas'][i % 4];
      if (frei('fenster')) o.fenster = ['keine', 'zwei', 'band', 'tief', 'eins'][i % 5];
      if (frei('wand')) o.wand = ['deckel', 'stulp', 'block'][i % 3];
      if (frei('veranda')) o.veranda = [0, 1.2, 0, 1.6][i % 4];
      if (frei('farbe')) o.farbe = GBKAT.FARBEN[(i * 2 + 1) % GBKAT.FARBEN.length].id;
      o.fund = ['punkt', 'schraub', 'platten', 'beton'][i % 4];
      if (i % 2) o.w = T.gr[i % T.gr.length][1];
      if (i % 2) o.d = T.gr[i % T.gr.length][2];
      L.push(o);
    }
    return L;
  },
  ALLE = TYPEN.flatMap(T => formen(T).map(o => [T, o, `${T.id} ${JSON.stringify(o)}`])),
  BAU = new Map(),
  bau = (T, o) => {
    const k = T.id + JSON.stringify(o);
    if (!BAU.has(k)) BAU.set(k, GBBAU.build(T.id, o));
    return BAU.get(k);
  },
  box = p => {
    if (p.t === 'box' || p.t === 'huelle' || p.t === 'stein') return p.a;
    return GBWERK.huelleVon([p]);
  };

test('the types: ids, names, sizes, own choices, prices and pictures of the finishes', () => {
  assert.ok(TYPEN.length >= 2 && TYPEN.every(Boolean));
  for (const T of TYPEN) {
    assert.ok(T.ganz && T.kind === 'haus' && T.name.length < 26 && T.text.length > 60 && T.text.length < 260, T.id);
    assert.ok(
      T.gr.length >= 2 &&
        T.gr.every(g => g[1] >= T.lim.w[0] && g[1] <= T.lim.w[1] && g[2] >= T.lim.d[0] && g[2] <= T.lim.d[1]),
      T.id + ' sizes'
    );
    for (const e of T.wahl || []) {
      assert.ok(e.opt.some(q => q.id === e.def) && T.def[e.k] === e.def, `${T.id}: ${e.k} has its default`);
      for (const q of e.opt)
        assert.equal(GBKAT.opts(T.id, { [e.k]: q.id })[e.k], q.id, `${T.id}: ${e.k} keeps ${q.id}`);
      assert.equal(GBKAT.opts(T.id, { [e.k]: 'unsinn' })[e.k], e.def);
    }
    // an option set once stays what it is when set again (the plan is saved and read back)
    for (const o of formen(T)) {
      const a = GBKAT.opts(T.id, o);
      assert.deepEqual(
        GBKAT.opts(T.id, JSON.parse(JSON.stringify(a))),
        a,
        `${T.id} ${JSON.stringify(o)}: opts of opts`
      );
    }
  }
});

test('every part finite, inside the footprint with its eaves, steps and drawbar; triangles turned outwards', () => {
  for (const [T, o, tag] of ALLE) {
    const B = bau(T, o),
      f = B.foot,
      R = [
        Math.min(-f.hx, f.roof[0]),
        Math.max(f.hx, f.roof[1]),
        Math.min(-f.hy, f.roof[2]),
        Math.max(f.hy + f.ver, f.roof[3]),
      ],
      vor = B.facts.vor || 1.15; // steps, a ladder, a drawbar: so far beyond
    assert.ok(B.parts.length > 60 && B.parts.length < 2600, tag + ' parts ' + B.parts.length);
    for (const p of B.parts) {
      const a = box(p);
      assert.ok(a.every(Number.isFinite), tag + ' finite ' + (p.bt || p.m));
      assert.ok(
        a[0] > R[0] - vor && a[1] < R[1] + vor && a[2] > R[2] - vor && a[3] < R[3] + vor,
        `${tag} ${p.bt} ${p.m} outside: ${a.map(v => v.toFixed(2))} of ${R}`
      );
      assert.ok(
        a[4] > -(B.facts.tief || 0.12) && a[5] < (B.facts.oben || B.facts.first + 1.4),
        `${tag} ${p.bt} height ${a[4]} … ${a[5]}`
      );
      assert.ok(p.ph >= 1 && p.ph <= 8 && p.bt, `${tag}: a part without a phase or a name ${p.m}`);
      if (!p.netz) continue;
      const { pos, nor, n } = p.netz;
      let falsch = 0;
      for (let t = 0; t < n; t++) {
        const e = [0, 1, 2].map(k => [pos[t * 9 + 3 + k] - pos[t * 9 + k], pos[t * 9 + 6 + k] - pos[t * 9 + k]]),
          g = [0, 1, 2].map(k => e[(k + 1) % 3][0] * e[(k + 2) % 3][1] - e[(k + 2) % 3][0] * e[(k + 1) % 3][1]);
        let d = 0;
        for (let i = 0; i < 9; i++) d += g[i % 3] * nor[t * 9 + i];
        if (!(d > -1e-9)) falsch++;
      }
      assert.equal(falsch, 0, `${tag} ${p.bt} ${p.m}: ${falsch} of ${n} triangles look inwards`);
    }
  }
});

test('materials: known keys only, few of them', () => {
  const S = new Set(HSTOFF.schluessel); // (bunt, glanz … among them)
  for (const [T, o, tag] of ALLE) {
    const B = bau(T, o),
      M = new Set([...B.parts, ...B.doors.flatMap(d => d.teile || [])].map(p => p.m));
    assert.ok(M.size <= 34, tag + ' ' + M.size + ' materials: ' + [...M].join());
    for (const m of M)
      if (!S.has(m))
        assert.ok(
          /^(holz|boden|schal|beton|platte|stahl|zink|glas|kies|dach_\w+|moebel|liner|ofen|ofenstein|glut|ton|erde|stamm|scheit|scheitend|stoff|teppich|tasse|lampe|tonne|reifen|laub|asche|wasser|kiesel1|kiesel2|stroh|eiche|daemmung|trim|trimw|fassV|fassH|klinker|sand|weide1|weide2|stab|stiel|kiste|blatt\w*|bl_\w+|gel_\w+|pflanze|heckelaub|heckekern|eichenlaub|eichenrinde|zitrone|orange|tomate|maschen|draht)$/.test(
            m
          ),
          tag + ': material ' + m
        );
  }
});

test('doors: free to walk through, free to swing, floors to walk on, steps no higher than a foot lifts', () => {
  for (const [T, o, tag] of ALLE) {
    const B = bau(T, o),
      zf = B.innen.raum.zf,
      trifft = (x, y, r, z0, z1) =>
        B.cols.filter(c => {
          let lx = x,
            ly = y;
          if (c[6]) {
            const a = (c[6].w * Math.PI) / 180,
              dx = x - c[6].x,
              dy = y - c[6].y;
            lx = dx * Math.cos(a) + dy * Math.sin(a);
            ly = -dx * Math.sin(a) + dy * Math.cos(a);
          }
          const qx = Math.max(c[0], Math.min(c[1], lx)),
            qy = Math.max(c[2], Math.min(c[3], ly));
          return c[4] < z1 && c[5] > z0 + 0.01 && Math.hypot(lx - qx, ly - qy) < r - 1e-6;
        }),
      boden = (x, y, z) =>
        Math.max(
          0,
          ...B.walks
            .filter(
              w => x >= w[0] - 0.02 && x <= w[1] + 0.02 && y >= w[2] - 0.02 && y <= w[3] + 0.02 && w[4] <= z + 0.42
            )
            .map(w => w[4])
        );
    assert.ok(B.doors.length >= 1 && B.cols.every(c => c[1] > c[0] && c[3] > c[2] && c[5] > c[4]), tag);
    // walked in as a person does: from the lawn before the door (or where the way begins: facts.weg) to a step inside
    const D = B.foot.door,
      dx = (D[0] + D[1]) / 2,
      weg = B.facts.weg || [
        [dx, B.foot.hy + B.foot.ver + 1.6],
        [dx, B.foot.hy - 0.55],
      ];
    let z = 0;
    for (let i = 0; i + 1 < weg.length; i++) {
      const [a, b] = [weg[i], weg[i + 1]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05);
      for (let k = 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n,
          y = a[1] + ((b[1] - a[1]) * k) / n,
          z2 = boden(x, y, z);
        assert.ok(z2 - z <= 0.421, `${tag}: a step of ${(z2 - z).toFixed(2)} m at ${x.toFixed(2)}, ${y.toFixed(2)}`);
        z = z2;
        const C = trifft(x, y, 0.21, z + 0.42, z + 1.72);
        assert.deepEqual(
          C.map(c => c.map(v => (typeof v === 'number' ? +v.toFixed(2) : v))),
          [],
          `${tag}: something in the way at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`
        );
      }
    }
    assert.ok(Math.abs(z - zf) < 0.05, `${tag}: one ends at ${z}, the floor lies at ${zf}`);
    // the leaves: they swing outwards over what is lower than their foot, and hang where the gap is
    for (const d of B.doors) {
      assert.ok(d.w > 0.35 && d.z1 - d.z0 > (T.def.tuerMin || 1.35) && d.z0 >= zf - 0.02, tag + ' leaf ' + d.key);
      if (d.schiebt) {
        // … or they slide along the wall: the place they go to is free, a finger clear on both sides
        const a = [
            Math.min(d.x, d.x + d.schiebt) + 0.03,
            Math.max(d.x, d.x + d.schiebt) + d.w - 0.03,
            d.y - 0.014,
            d.y + 0.014,
            d.z0 + 0.03,
            d.z1 - 0.03,
          ],
          im = B.parts.filter(
            p =>
              p.t === 'box' &&
              p.a[0] < a[1] &&
              p.a[1] > a[0] &&
              p.a[2] < a[3] &&
              p.a[3] > a[2] &&
              p.a[4] < a[5] &&
              p.a[5] > a[4]
          );
        assert.deepEqual(
          im.map(p => p.bt + ' ' + p.m + ' ' + p.a.map(v => v.toFixed(2))),
          [],
          tag + ': something in the way of the sliding leaf ' + d.key
        );
        continue;
      }
      const zu = B.parts.filter(p => {
        if (p.t !== 'box') return false;
        const a = p.a;
        // the quarter the leaf sweeps, a hand's breadth clear of its hinge
        for (let k = 1; k <= 6; k++)
          for (const r of [0.35, 0.7, 0.98]) {
            const w = ((k / 6) * Math.PI) / 2,
              c = Math.cos(w) * d.dir,
              x = d.x + c * d.w * r,
              y = d.y + Math.sin(w) * d.w * r + 0.03;
            if (x > a[0] && x < a[1] && y > a[2] && y < a[3] && a[5] > d.z0 + 0.03 && a[4] < d.z1 - 0.02) return true;
          }
        return false;
      });
      assert.deepEqual(
        zu.map(p => p.bt + ' ' + p.m + ' ' + p.a.map(v => v.toFixed(2))),
        [],
        tag + ': the leaf hits something'
      );
    }
  }
});

test('furnished as one would live there: everything in the room, nothing in the stove, the way free', () => {
  for (const [T, o, tag] of ALLE) {
    const B = bau(T, o),
      I = B.innen,
      N = GBINNEN.pruefeR(I.raum, I.liste);
    assert.deepEqual(
      N.filter(n => n.lvl === 'warn').map(n => n.text + ' ' + JSON.stringify(I.liste[n.i] || {})),
      [],
      tag
    );
    assert.deepEqual(
      N.filter(n => n.k === 'luft' || n.k === 'unbekannt').map(n => n.text + ' ' + JSON.stringify(I.liste[n.i] || {})),
      [],
      tag
    );
    if (o.innen === 'leer') assert.equal(I.liste.length, 0, tag);
    else
      assert.ok(
        I.liste.length + I.raum.eingebaut.length >= (T.def.wenig || 5),
        tag + ' ' + I.liste.length + ' things, ' + I.raum.eingebaut.length + ' uses built in'
      );
    // in a round room nothing stands through the wall
    if (T.rund && I.raum.rund)
      for (const e of I.liste) {
        const d = GBINNEN.ding(e.d),
          a = (e.az * Math.PI) / 180;
        for (const s of [-1, 1])
          for (const t of [-1, 1]) {
            const lx = (s * d.mass[0]) / 2,
              ly = (t * d.mass[2]) / 2,
              x = e.x + lx * Math.sin(a) - ly * Math.cos(a),
              y = e.y + lx * Math.cos(a) + ly * Math.sin(a);
            assert.ok(
              Math.hypot(x, y) < I.raum.rund + 0.02,
              `${tag}: ${e.d} stands in the wall (${Math.hypot(x, y).toFixed(2)} of ${I.raum.rund})`
            );
          }
      }
  }
});

test('list and cost: every row has a price, timber and materials, in a sensible range', () => {
  for (const [T, o, tag] of ALLE) {
    const B = bau(T, o),
      R = GBLISTE.rows(B),
      S = GBLISTE.summe(B);
    assert.ok(R.fl.length >= 5, tag);
    for (const r of R.fl)
      assert.ok(r.m2 > 0 && GBLISTE.preis(r, B.o)[0] > 0, `${tag}: no price for „${r.kat}: ${r.bez}“`);
    assert.ok(S.alles > 300 && S.alles < 60000 && S.eigen <= S.alles, tag + ' ' + JSON.stringify(S));
    assert.ok(
      B.list.every(e => e.ph >= 1),
      tag + ': a row without a phase'
    );
  }
  assert.equal(hausPreis('nicht da'), null);
});

test('phases: four to eight, in the order one builds, said in plain words', () => {
  for (const [T, o, tag] of ALLE) {
    const P = GBAUFBAU.phasenVon(bau(T, o));
    assert.ok(P.length >= 4 && P.length <= 8, tag + ' ' + P.length);
    assert.equal(new Set(P.map(p => p.name)).size, P.length, tag);
    for (const p of P) {
      assert.ok(
        p.name && p.kurz && p.name.length <= 26 && p.kurz.length <= 24 && !/^Schritt/.test(p.name),
        `${tag}: ${p.name}`
      );
      assert.ok(
        p.text.length >= 60 &&
          p.text.length <= 430 &&
          /[.!]$/.test(p.text) &&
          !/undefined|NaN|null|\[object| {2}/.test(p.text),
        `${tag} ${p.text.length}: ${p.text}`
      );
    }
  }
});

test('the building plan: the laws of gb_werk.js – once each, on something that stands, two for the heavy, nothing left over', () => {
  const schlecht = [];
  for (const [T, o, tag] of ALLE) {
    const B = bau(T, o),
      W = GBWERK.planVon(B);
    assert.ok(W && W.schritte.length >= (o.innen === 'leer' ? 9 : 11), tag + ' ' + (W && W.schritte.length) + ' steps');
    for (const p of GBWERK.pruefe(B, W)) schlecht.push(tag + ': ' + p);
    const N = new Set(['Vorbereiten', 'Einrichtung', 'Fertigstellen', ...GBAUFBAU.phasenVon(B).map(p => p.name)]);
    let vor = 0;
    const H = new Map(W.teile.map(t => [t.id, t]));
    assert.ok(W.teile.length <= 390, tag + ' ' + W.teile.length + ' components');
    assert.ok(
      !W.schritte.some(s => /^weiteres/.test(s.id)),
      `${tag}: parts nobody named: ${W.schritte.filter(s => /^weiteres/.test(s.id)).map(s => s.titel)}`
    );
    for (const s of W.schritte) {
      assert.ok(N.has(s.phase) && s.ph >= vor, `${tag}: ${s.id} ${s.phase}`);
      vor = s.ph;
      for (const id of s.setzt)
        for (const p of H.get(id).p)
          if (!H.get(id).hilf && !H.get(id).tuer) assert.equal(p.ph, s.ph, `${tag}: ${id} in ${s.id}`);
      for (const k of ['titel', 'was', 'achten', 'fehler', 'sicher']) {
        const t = s[k];
        if (!t) continue;
        assert.ok(
          !/\b(du|dir|dich|dein\w*)\b/i.test(t) && !/\bDIN\b|\bEN \d|statisch sicher|garantiert/.test(t),
          `${tag} ${s.id}: ${t}`
        );
        assert.ok(
          k === 'titel' ? t.length <= 48 : /[.!?]$/.test(t) && t.length <= 520,
          `${tag} ${s.id} ${k} ${t.length}: ${t}`
        );
      }
      // who sets a part holds it where it is
      for (const g of s.griffe) {
        const t = g.teil && H.get(g.teil);
        if (!t || !t.p.length || !['setzen', 'legen'].includes(g.art)) continue;
        const h = GBWERK.huelleVon(t.p);
        for (const an of [g.an, g.an2])
          if (an)
            for (let k = 0; k < 3; k++)
              assert.ok(
                an[k] > h[2 * k] - 0.35 && an[k] < h[2 * k + 1] + 0.35,
                `${tag}: ${s.id} ${t.id} held at ${an}, it is ${h.map(v => v.toFixed(2))}`
              );
      }
    }
  }
  assert.deepEqual(schlecht.slice(0, 14), [], schlecht.length + ' in all');
});

test('the adviser has a word of its own for each, and the rules every house has', () => {
  const site = {
    boundary: [
      [-30, -30],
      [30, -30],
      [30, 30],
      [-30, 30],
    ],
    buildings: [],
    paths: [],
    brook: (x, y) => Math.abs(y - 60),
    wet: 6,
  };
  for (const T of TYPEN) {
    const W = GBREGELN.check([{ id: 1, typ: T.id, x: 0, y: 0, az: 270, B: bau(T, {}) }], site, {});
    assert.ok(
      W.some(w => w.k === 'aussenbereich'),
      T.id + ' building law'
    );
    assert.ok(
      bau(T, {}).rat && bau(T, {}).rat().length >= 1 && W.filter(w => w.id === 1).length >= 1,
      T.id + ' a word of its own'
    );
    for (const w of W)
      assert.ok(
        w.text.length > 20 && w.grund.length > 20 && !/undefined|NaN/.test(w.text + w.grund),
        T.id + ' ' + w.text
      );
    if (bau(T, {}).facts.feuer)
      assert.ok(
        W.some(w => w.k === 'ofen'),
        T.id + ' its stove'
      );
  }
});
