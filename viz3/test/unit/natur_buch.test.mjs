// natur-verweilen: the garden book – what stands on its pages, how they are set, how a page bends, the hands that hold it
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { GGBUCHTEXTE as T } from '../../src/gg/gg_buch_texte.js';
import { GGBUCHREIN as B } from '../../src/gg/gg_buch_rein.js';
import { GGBUCHFORM as F } from '../../src/gg/gg_buch_form.js';

// a 2D context that remembers what is written where (letters half as wide as high: a little wider than the book's typeface)
function blatt() {
  const texte = [],
    M = [[1, 0, 0, 1, 0, 0]],
    c = {
      font: '10px x',
      textAlign: 'left',
      texte,
      save: () => M.push(M.at(-1).slice()),
      restore: () => M.length > 1 && M.pop(),
      translate: (x, y) => {
        const m = M.at(-1);
        m[4] += m[0] * x + m[2] * y;
        m[5] += m[1] * x + m[3] * y;
      },
      scale: (x, y) => {
        const m = M.at(-1);
        m[0] *= x;
        m[1] *= x;
        m[2] *= y;
        m[3] *= y;
      },
      rotate: a => {
        const m = M.at(-1),
          [p, q, r, s] = m,
          co = Math.cos(a),
          si = Math.sin(a);
        m[0] = p * co + r * si;
        m[1] = q * co + s * si;
        m[2] = r * co - p * si;
        m[3] = s * co - q * si;
      },
      px: () => +c.font.match(/([\d.]+)px/)[1],
      measureText: t => ({ width: String(t).length * c.px() * 0.5 }),
      fillText(t, x, y) {
        const m = M.at(-1),
          w = c.measureText(t).width,
          l = c.textAlign === 'center' ? x - w / 2 : c.textAlign === 'right' ? x - w : x;
        texte.push({ t: String(t), x: m[0] * l + m[4], b: w * m[0], y: m[3] * y + m[5], px: c.px() * m[0] });
      },
    };
  const verlauf = { addColorStop() {} };
  return new Proxy(c, {
    get: (o, k) => (k in o ? o[k] : k.startsWith('create') ? () => verlauf : () => {}),
    set: (o, k, v) => ((o[k] = v), true),
  });
}
const DATEI = new URL('../../dist/gartenplaner/pflanzen.json', import.meta.url),
  ARTEN = existsSync(DATEI) ? JSON.parse(readFileSync(DATEI, 'utf8')).arten : [];

test('the poems: printed before 1929, whole, set cleanly', () => {
  assert.ok(T.gedichte.length >= 10);
  const frei = {
    'Joseph von Eichendorff': 1857,
    'Eduard Mörike': 1875,
    'Johann Wolfgang von Goethe': 1832,
    'Heinrich Heine': 1856,
    'Matthias Claudius': 1815,
    'Friedrich Hebbel': 1863,
    'Theodor Storm': 1888,
    'Paul Gerhardt': 1676,
    'Rainer Maria Rilke': 1926,
    'Christian Morgenstern': 1914,
  };
  const ids = new Set();
  for (const g of T.gedichte) {
    assert.ok(!ids.has(g.id), g.id);
    ids.add(g.id);
    assert.ok(frei[g.von], `${g.von}: more than 70 years dead?`);
    assert.ok(!g.jahr || (g.jahr < 1929 && g.jahr <= frei[g.von]), `${g.titel} ${g.jahr}`);
    assert.ok(g.titel && g.zeilen.filter(Boolean).length >= 4, g.id);
    for (const z of g.zeilen) {
      assert.equal(z, z.trim());
      assert.ok(!/ {2}|["'`]|\.\.\./.test(z), `${g.id}: ${z}`);
      assert.ok(z.length < 62, z);
    }
    assert.ok(g.zeilen[0] && g.zeilen.at(-1), g.id);
    for (const m of g.mo || []) assert.ok(m >= 1 && m <= 12);
  }
  for (const m of [1, 4, 7, 10])
    assert.ok(
      T.gedichte.some(g => !g.mo || g.mo.includes(m)),
      `a poem for month ${m}`
    );
});

test('the pages: a left and a right one each, every kind once, what blooms now first', () => {
  const p = (id, name, bl, er) => ({
      id,
      name,
      art: 'Planta ' + id,
      text: 'Ein Satz. Noch einer.',
      bluete: { monate: bl },
      ernte: er && { monate: er },
    }),
    S = B.seiten({
      pflanzen: [
        { p: p('a', 'Aster', [9, 10]), n: 3 },
        { p: p('b', 'Lavendel', [6, 8]), n: 6 },
        { p: p('b', 'Lavendel', [6, 8]), n: 2 },
        { p: p('c', 'Kürbis', [7, 8], [9, 10]), n: 1 },
      ],
      baeume: ['apple', 'cherry', 'tree', 'apple'],
      monat: 6,
      jahr: 2026,
    });
  assert.equal(S.length % 2, 0);
  assert.equal(S[0].art, 'vorsatz');
  assert.equal(S[1].art, 'titel');
  const P = S.filter(s => s.art === 'pflanze').map(s => s.name);
  assert.deepEqual(P, ['Apfelbaum', 'Kirschbaum', 'Lavendel', 'Aster', 'Kürbis']);
  assert.equal(S.find(s => s.name === 'Lavendel').n, 8);
  assert.equal(S.filter(s => s.art === 'gedicht').length, T.gedichte.length);
  // the month before all else: what blooms and what can be picked in this garden now
  assert.equal(S[2].art, 'monat');
  assert.equal(S[2].name, 'Juni');
  assert.deepEqual(S[2].blueht, ['Lavendel']);
  assert.deepEqual(S[2].reif, ['Kirschbaum']);
  assert.equal(T.monate.length, 12);
  for (const q of T.monate)
    assert.ok(q.bild && q.text.length > 60 && q.text.length < 130 && !/ {2}|["'`]/.test(q.text), q.text);
  // an empty garden still has a book
  const L = B.seiten({ pflanzen: [], baeume: [], monat: 12, jahr: 2026 });
  assert.equal(L.length % 2, 0);
  assert.ok(L.length > 10);
  assert.ok(L.filter(s => s.art === 'gedicht')[0].mo.includes(12), 'in December a winter poem first');
  assert.equal(B.monate([5]), 'Mai');
  assert.equal(B.monate([5, 6]), 'Mai, Juni');
  assert.equal(B.monate([5, 6, 7, 8]), 'Mai bis August');
  assert.equal(B.monate([12, 1]), 'Dezember, Januar');
  assert.equal(B.monate(null), '');
});

test('set on paper: nothing leaves the page, nothing runs into its foot, no kind without words', () => {
  const S = B.seiten({
    pflanzen: ARTEN.map(p => ({ p, n: 2 })),
    baeume: Object.keys(T.baeume),
    monat: 5,
    jahr: 2026,
  });
  // the list takes eighteen kinds: look at all of them in turns
  const alle = S.slice();
  for (let i = 0; i < ARTEN.length; i += 18)
    alle.push(
      ...B.seiten({ pflanzen: ARTEN.slice(i, i + 18).map(p => ({ p, n: 1 })), monat: 5 }).filter(
        s => s.art === 'pflanze'
      )
    );
  let geprueft = 0;
  alle.forEach((s, i) => {
    const c = blatt();
    B.male(c, s, 744, 1056, 2 + (i % 2));
    for (const e of c.texte) {
      assert.ok(
        e.x > 30 && e.x + e.b < 720,
        `${s.name || s.titel || s.art}: „${e.t}“ ${e.x.toFixed(0)} … ${(e.x + e.b).toFixed(0)}`
      );
      assert.ok(e.y > 40 && e.y < 1024, `${s.name || s.titel || s.art}: „${e.t}“ at ${e.y.toFixed(0)}`);
      assert.ok(e.px >= 13, `${s.name || s.titel}: ${e.px} px`);
      assert.ok(!/undefined|NaN|null|\[object/.test(e.t), e.t);
    }
    if (s.art === 'monat')
      assert.ok(Math.max(...c.texte.filter(e => e.y < 1000).map(e => e.y)) < 975, 'the month keeps clear of the foot');
    if (s.art === 'pflanze') {
      geprueft++;
      assert.ok(s.text.length > 20, s.name);
      const fuss = c.texte.filter(e => e.y > 985);
      assert.ok(fuss.length <= 1, `${s.name}: ${fuss.map(e => e.t)}`);
    }
  });
  assert.ok(!ARTEN.length || geprueft >= ARTEN.length * 0.8, String(geprueft));
});

test('a page bends as paper does: its length stays, it leaves one block and lies down on the other, never through the paper', () => {
  const N = 32;
  for (const [dR, dL] of [
    [0.105, 0.02],
    [0.06, 0.06],
    [0.02, 0.105],
  ]) {
    const R = B.flaeche(dR, N),
      L = B.flaeche(dL, N).map(([x, z]) => [-x, z]),
      hoehe = (P, x) => {
        // the page's height at x (P runs outwards)
        for (let i = 1; i <= N; i++) {
          const [a, b] = [P[i - 1], P[i]];
          if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
        }
        return -Infinity;
      };
    for (const v of [0, 0.5, 1]) {
      let alt = null;
      for (let u = 0; u <= 1.0001; u += 1 / 63) {
        const k = B.wenden(u),
          P = B.bogen(k, v, dR, dL, N);
        assert.equal(P.length, N + 1);
        let l = 0;
        for (let i = 1; i <= N; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        assert.ok(Math.abs(l - 1) < 1e-9, `length ${l}`);
        for (let i = 4; i <= N; i++) {
          const [x, z] = P[i],
            h = x >= 0 ? hoehe(R, x) : hoehe(L, x);
          assert.ok(
            z > h - 0.012,
            `k ${k.toFixed(2)} v ${v} point ${i}: ${z.toFixed(3)} under the page ${h.toFixed(3)}`
          );
        }
        if (alt) {
          const s = Math.hypot(P[N][0] - alt[N][0], P[N][1] - alt[N][1]);
          assert.ok(s < 0.16, `its edge jumps ${s.toFixed(3)} in a sixtieth of a second at u ${u.toFixed(2)}`);
        }
        alt = P;
      }
      for (let i = 0; i <= N; i++) {
        const a = B.bogen(0, v, dR, dL, N)[i],
          b = B.bogen(1, v, dR, dL, N)[i];
        assert.ok(Math.hypot(a[0] - R[i][0], a[1] - R[i][1]) < 1e-9, 'it lies on the right block');
        assert.ok(Math.hypot(b[0] - L[i][0], b[1] - L[i][1]) < 1e-9, 'it lies on the left block');
      }
    }
  }
  // its time: from nothing to the whole, never back
  let a = -1;
  for (let u = 0; u <= 1; u += 0.01) {
    assert.ok(B.wenden(u) >= a);
    a = B.wenden(u);
  }
  assert.equal(B.wenden(0), 0);
  assert.ok(Math.abs(B.wenden(1) - 1) < 1e-9);
  // in the middle of its way it is bent, not a stiff board
  const M = B.bogen(0.5, 0.2, 0.06, 0.06, N),
    sehne = Math.hypot(M[N][0], M[N][1]);
  assert.ok(sehne < 0.985, `chord ${sehne}`);
});

test('the book as nets: the sheet’s two sides, covers under the paper, two hands with their thumbs on the margins', () => {
  const heil = (m, n) => {
    assert.equal(m.pos.length, m.nor.length, n);
    assert.equal((m.pos.length / 3) * 2, m.uv.length, n);
    for (const v of m.pos) assert.ok(Number.isFinite(v), n);
    for (const i of m.idx) assert.ok(i < m.pos.length / 3, n);
    for (let i = 0; i < m.nor.length; i += 3)
      assert.ok(Math.abs(Math.hypot(m.nor[i], m.nor[i + 1], m.nor[i + 2]) - 1) < 0.02, n + ' normal');
  };
  for (const r of [true, false]) {
    const s = F.seite(r, 0.07);
    heil(s, 'page');
    // the reader sees its printed side
    let z = 0;
    for (let i = 2; i < s.nor.length; i += 3) z += s.nor[i];
    assert.ok(z > 0, 'the page faces the reader');
  }
  heil(F.koerper(0.07, 0.04), 'covers');
  assert.equal(F.koerper(0.02, 0.1).pos.length, F.koerper(0.1, 0.02).pos.length);
  const n = F.blattNetz(),
    a = () => new Float32Array(n.n * 3),
    [pos, nv, nh] = [a(), a(), a()];
  for (const k of [0, 0.2, 0.5, 0.8, 1]) {
    F.blatt(k, 0.07, 0.04, pos, nv, nh);
    for (const v of pos) assert.ok(Number.isFinite(v));
    for (let i = 0; i < nv.length; i++) assert.ok(Math.abs(nv[i] + nh[i]) < 1e-6);
  }
  const H = F.haende();
  for (const m of [...H.haut, ...H.aermel]) heil(m, 'hand');
  const { w, h } = B.MASS;
  H.haut.forEach((m, s) => {
    const r = s === 0 ? 1 : -1,
      P = B.flaeche(0.06, 32);
    let auf = 0,
      drin = 0,
      schrift = 0;
    for (let i = 0; i < m.pos.length; i += 3) {
      const x = (m.pos[i] * r) / w,
        y = m.pos[i + 1],
        z = m.pos[i + 2] / w;
      if (x < 0 || x > 0.985 || Math.abs(y) > h / 2 - 0.002) continue;
      const q = P.findIndex(p => p[0] >= x),
        f = P[Math.max(0, q)][1],
        brett = x * Math.tan(B.NEIG) - 0.004 / w;
      if (z > f - 0.01) {
        auf++;
        if (x < 0.8) schrift++;
      } else if (z > brett + 0.012) drin++;
    }
    assert.ok(auf > 60, `a thumb lies on the page (${auf})`);
    assert.ok(drin < auf * 0.12, `… and not in the paper (${drin} of ${auf})`);
    assert.equal(schrift, 0, 'it leaves the text free');
  });
});
