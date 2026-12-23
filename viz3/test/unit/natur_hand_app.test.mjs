// natur-hand: the connection to the app (gg/gg_selbst.js) without a browser – „Selbst machen“ stops the film, every piece of work of the step comes
// one after the other with its card, what was sawn is on the part, the film goes on behind it; a mistake is repaired; on foot (gg/gg_mitbau.js) E
// gives the grip into these hands, once per step. The real stage, the real workplaces; page and game are stand-ins (daten/selbst_ersatz.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const ERSATZ = new URL('./daten/selbst_ersatz.mjs', import.meta.url).href,
  GG = new URL('../../src/gg/', import.meta.url).href,
  A = await import(ERSATZ);
globalThis.window = globalThis;
globalThis.addEventListener ||= () => {};
globalThis.removeEventListener ||= () => {};
A.dokument();
registerHooks({
  resolve: (s, c, next) =>
    (/\/gg_(selbst|mitbau|schau_trupp)\.js$/.test(c.parentURL || '') && (A.SPIEL2.test(s) || A.SPIEL.test(s))) ||
    /\/gg_hand\.js$/.test(s)
      ? next(ERSATZ, c)
      : next(s, c),
});
const THREE = await import('three'),
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GGSCHREIN: Q } = await import(GG + 'gg_schau_rein.js'),
  { GGSCHKERN } = await import(GG + 'gg_schau_kern.js'),
  { GGMIT } = await import(GG + 'gg_mitbau.js'),
  { GGSELBST } = await import(GG + 'gg_selbst.js'),
  { laeufer } = await import('./daten/laeufer.mjs');
const ui = { schritt() {}, geschafft() {}, auf() {}, ziel() {}, klapp() {}, weg() {} };
const it = { typ: 'laube', x: 1, y: 2 };
function buehne(art) {
  const B = GGSCHKERN.buehne(
    {
      scene: A.scene,
      geoOf: () => new THREE.BoxGeometry(0.1, 0.1, 0.1),
      mat: () => new THREE.MeshStandardMaterial(),
      figur: w => A.GGHAND.figur(w),
      schlaege: null,
      boden: () => 0,
      frei: null,
      dirty() {},
      melde: () => {},
      kamera: null,
      leute: Q.trupp(4),
    },
    GBWERK.planVon(GBBAU.build('laube', {})),
    { x: 3, y: -4, az: 200, z: 0 }
  );
  globalThis.GGSCHAU = {
    an: true,
    B,
    S: { art, host: A.seite.host, L: { it } },
    boden: () => 0,
    wechsle: a => (B.gewechselt = a),
  };
  A.EREIGNISSE.length = 0;
  return B;
}
const schritt = (B, titel) => B.W.schritte.findIndex(s => s.titel.includes(titel)),
  lauf = (s, f) => {
    for (let i = 0; i < s * 30; i++) {
      if (f && f() === false) return true;
      A.takt(1 / 30);
    }
    return false;
  },
  bisTun = () => lauf(30, () => !GGSELBST.S || GGSELBST.S.ph !== 'tun'),
  bisKarte = () => lauf(12, () => !!GGSELBST.S && GGSELBST.S.ph !== 'karte'),
  karte = () => A.seite.host.letztes.querySelector('.gsb-karte').innerHTML;

test('„Selbst machen“: the step comes piece by piece, each with its card, then the film goes on behind it', () => {
  const B = buehne('zuschauen'),
    i = schritt(B, 'Lagerh');
  B.zu(i);
  B.spiel(true);
  assert.ok(GGSELBST.starte());
  const S = GGSELBST.S;
  assert.equal(B.laeuft, false, 'the film stands');
  assert.deepEqual(
    S.L.map(a => a.art),
    ['anzeichnen', 'saegen', 'einpassen', 'waage', 'bohren', 'schrauben']
  );
  // marking and sawing at the trestles
  assert.ok(bisTun(), 'the eyes arrive: ' + S.ph);
  assert.equal(S.K.art, 'bank');
  const K = S.K,
    zeig = p => {
      const q = S.K.P.bild(p);
      S.zeig = [q[0], q[1]];
      S.K.zeiger(q[0], q[1]);
    },
    klick = () => {
      S.K.taste(true);
      A.takt(1 / 30);
      S.K.taste(false);
    };
  if (K.S.ph === 'null') lauf(1.2, () => zeig([-K.H.l, 0.03, K.top]));
  klick();
  assert.ok(lauf(8, () => K.S.ph !== 'strich'));
  lauf(1.2, () => zeig([0, 0.03, K.top + 0.003]));
  klick();
  assert.ok(lauf(4, () => K.S.ph !== 'winkel'));
  lauf(1.2, () => zeig([0, 0.03, K.top + 0.002]));
  klick();
  assert.ok(bisKarte());
  assert.ok(S.stufe[0] >= 2 && /Gut zu wissen/.test(karte()), karte());
  GGSELBST.weiter();
  assert.equal(S.K, K, 'the same timber is sawn');
  assert.equal(K.S.ph, 'ansetzen');
  // sawn beside the line: too short, a new piece of wood is taken
  S.K.S.linie -= 0.012;
  lauf(1.2, () => zeig([K.S.linie + 0.0011, 0.03, K.top]));
  klick();
  const u0 = S.K.P.zeig.slice();
  let t = 0;
  assert.ok(
    lauf(40, () => {
      t += 1 / 30;
      S.K.zeiger(u0[0], u0[1] + 0.24 * (1 - Math.cos((t / 1.2) * 2 * Math.PI)));
      return S.ph !== 'karte';
    }),
    'sawn through'
  );
  assert.equal(S.stufe[1], 0, JSON.stringify(S.erg[1]));
  assert.match(karte(), /Neues Holz nehmen/);
  const T = B.Z.TE.get(S.L[1].teil);
  assert.ok(
    T.stuecke.every(q => q.roh),
    'the wrong cut is on the part'
  );
  GGSELBST.repariere();
  assert.equal(S.L[S.k].art, 'anzeichnen', 'from the marking on');
  // left to the others up to the beam for two
  bisTun();
  while (S.L[S.k].art !== 'einpassen') GGSELBST.lass();
  assert.ok(bisTun());
  assert.equal(S.K.S.ph, 'heran', 'nothing began before the eyes were there');
  assert.ok(S.K.helfer !== undefined && S.K.helfer !== S.w, 'somebody holds the other end');
  lauf(3.8);
  assert.match(S.K.hilfe.warn, /Noch|Passt/);
  // the level, given up in the middle by Esc
  GGSELBST.lass();
  assert.ok(bisTun());
  assert.equal(S.L[S.k].art, 'waage');
  lauf(2);
  assert.ok(A.GRIFFE.has('selbst-hand') && A.GRIFFE.has('selbst-stift') && A.GRIFFE.has('selbst-saege'));
  GGSELBST.ende();
  assert.ok(lauf(4, () => GGSELBST.an));
  assert.equal(B.i, i);
  assert.ok(B.laeuft && !B.hand, 'the film goes on');
  assert.ok(B.tf > 1, 'behind what was done: ' + B.tf);
  assert.equal(A.CAMSET.fn, null);
  assert.ok(!A.scene.children.some(o => o.name === 'selbst'), 'nothing stays behind');
  assert.equal(document.body.dataset.ggselbst, undefined);
  assert.ok(A.EREIGNISSE.some(e => e[0] === 'selbst:ende'));
  B.ende();
});

test('a step without work of one’s own leads on foot, with a word', () => {
  const B = buehne('zuschauen'),
    i = B.W.schritte.findIndex((s, k) => !GGSELBST.aufgaben(B, k).length);
  assert.ok(i >= 0);
  B.zu(i);
  assert.ok(GGSELBST.starte());
  assert.equal(GGSELBST.an, false);
  assert.equal(B.gewechselt, 'selbst');
  assert.match(A.TOASTS.at(-1), /zu Fuß/);
  B.ende();
});

test('on foot: E gives the grip into one’s own hands once per step, afterwards it is done and the parts lie where they lay', () => {
  const B = buehne('selbst'),
    h = B.zuOrt(B.P.heim[0].x, B.P.heim[0].y);
  Object.assign(A.P, { x: h[0], y: h[1], feet: 0, mode: 'walk' });
  GGMIT.starte({ B, L: { it }, name: 'laube' }, { schritt: schritt(B, 'Lagerh'), ui });
  A.KERN.emit('schau:start', { art: 'selbst' });
  const L = laeufer(GGMIT, B, A, Q),
    arten = [];
  let n = 0;
  for (let k = 0; k < 30000 && n < 3 && !L.fehler; k++) {
    if (!GGSELBST.an) {
      L.takt(0.05);
      continue;
    }
    const S = GGSELBST.S,
      art = S.L[0].art,
      vor = new Map([...B.Z.TE].map(([id, e]) => [id, e.z.slice()]));
    assert.ok(S.G && !arten.includes(S.G.i + art), 'not twice in a step: ' + art);
    arten.push(S.G.i + art);
    assert.ok(bisTun(), art);
    lauf(1.5);
    const fertig = GGMIT.M.J.filter(u => u.stand === 'fertig').length;
    GGSELBST.lass();
    assert.ok(lauf(4, () => GGSELBST.an));
    assert.ok(GGMIT.M.J.filter(u => u.stand === 'fertig').length > fertig, art + ' is done');
    for (const [id, z] of vor) {
      const j = B.Z.TE.get(id).z;
      if (z[0] === z[0])
        assert.ok(
          z.every((x, e) => Math.abs(x - j[e]) < 1e-9),
          `${art}: ${id} lies where it lay`
        );
    }
    n++;
  }
  assert.equal(L.fehler, null);
  assert.ok(n >= 2, n + ' grips taken over: ' + arten);
  // the switch „Geschicklichkeit“ off: the figure does it all
  globalThis.GGLEBEN = { einstellung: () => false };
  for (let k = 0; k < 4000 && !L.fehler && GGMIT.M; k++) {
    L.takt(0.05);
    assert.equal(GGSELBST.an, false);
  }
  delete globalThis.GGLEBEN;
  GGMIT.ende();
  B.ende();
});

test('what one hears: saw, drill, driver and pencil are made without a jump where the loop closes, and steered by the hand', () => {
  const PUFFER = [],
    regler = () => ({ value: 0, setTargetAtTime: v => assert.ok(Number.isFinite(v)) }),
    knoten = () => ({
      connect() {},
      start() {},
      stop() {},
      gain: regler(),
      playbackRate: regler(),
      frequency: regler(),
    }),
    ctx = {
      currentTime: 0,
      createBuffer: (n, l) => {
        const d = new Float32Array(l);
        PUFFER.push(d);
        return { getChannelData: () => d };
      },
      createBufferSource: knoten,
      createBiquadFilter: knoten,
      createGain: knoten,
    };
  A.audio.raw = () => ({ ctx, sfx: {} });
  for (const art of ['saege', 'bohrer', 'schrauber']) {
    const n = PUFFER.length,
      L = GGSELBST.U.lauf(art, [0, 0, 0]);
    L.vol(1);
    L.tempo(1.1);
    L.aus();
    assert.equal(PUFFER.length, n + 1, art + ' is made');
    const d = PUFFER.at(-1),
      laut = Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length);
    let schritt = 0;
    for (let i = 1; i < d.length; i++) schritt = Math.max(schritt, Math.abs(d[i] - d[i - 1]));
    assert.ok(d.length > 20000 && laut > 0.03 && laut < 0.45, `${art}: ${laut.toFixed(3)}`);
    assert.ok(
      Math.abs(d[0] - d.at(-1)) <= schritt,
      `${art}: a jump of ${Math.abs(d[0] - d.at(-1)).toFixed(3)} at the seam`
    );
  }
  GGSELBST.U.ton('stift', [0, 0, 0], { lang: 0.4 });
  assert.equal(PUFFER.length, 4);
  A.audio.raw = () => null;
});

test('of oneself one sees the arms only: cut clean, closed, the body still throws its shadow', async () => {
  const { GGSARME: S } = await import(GG + 'gg_selbst_arme.js');
  // an arm along x: a shoulder at 0, an elbow at 0.27, a wrist at 0.54, with a trunk to the left of it
  const bone = (name, x) => Object.assign(new THREE.Bone(), { name: 'Bip01_L_' + name }).translateX(x),
    schulter = bone('UpperArm', 0),
    elle = bone('Forearm', 0.27),
    hand = bone('Hand', 0.27),
    rumpf = Object.assign(new THREE.Bone(), { name: 'Bip01_Spine' });
  rumpf.add(schulter);
  schulter.add(elle);
  elle.add(hand);
  const B = [rumpf, schulter, elle, hand],
    rohr = new THREE.CylinderGeometry(0.05, 0.05, 0.84, 14, 21)
      .rotateZ(-Math.PI / 2)
      .translate(0.24, 0, 0)
      .toNonIndexed(),
    P = rohr.attributes.position,
    si = [],
    sw = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      j = x < 0 ? 0 : x < 0.27 ? 1 : x < 0.54 ? 2 : 3;
    si.push(j, Math.max(0, j - 1), 0, 0);
    sw.push(0.8, 0.2, 0, 0);
  }
  // the garden's people carry colours at their corners, and their material reads them: a net without them is drawn black
  const farbe = Float32Array.from({ length: P.count * 3 }, (_, i) => 0.4 + 0.2 * (i % 3) + 0.1 * P.getX((i / 3) | 0));
  rohr.setAttribute('color', new THREE.BufferAttribute(farbe, 3));
  rohr.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4));
  rohr.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(sw), 4));
  const g = new THREE.Group(),
    netz = new THREE.SkinnedMesh(rohr, new THREE.MeshStandardMaterial());
  g.add(rumpf, netz);
  g.updateMatrixWorld(true);
  netz.bind(new THREE.Skeleton(B));
  for (const [W, x0] of [
    [S.LANG, 0.27 * S.LANG.ab],
    [S.KURZ, 0.27 + 0.27 * S.KURZ.ab],
  ]) {
    const O = S.schneide(rohr, netz.skeleton, netz.bindMatrix, 'L', W),
      n0 = O.pos.length;
    assert.ok(O.rand.length >= 14, 'cut all round: ' + O.rand.length);
    for (const e of O.rand.flat()) assert.ok(Math.abs(e.p.x - x0) < 1e-6 && e.sw[0] === 1, 'one plane, one bone');
    S.kuppe(O);
    let links = 9;
    for (let i = 0; i < O.pos.length; i += 3) links = Math.min(links, O.pos[i]);
    assert.ok(O.pos.length > n0 && links < x0 - 0.03 && links > x0 - 0.06, `closed round behind the cut: ${links}`);
    // closed: every edge is used once in each direction
    const K = new Map(),
      k = i =>
        O.pos
          .slice(i, i + 3)
          .map(v => Math.round(v * 1e5))
          .join();
    for (let i = 0; i < O.pos.length; i += 9)
      for (let e = 0; e < 3; e++) {
        const a = k(i + e * 3),
          b = k(i + ((e + 1) % 3) * 3);
        if (a === b) continue;
        K.set(a + '|' + b, (K.get(a + '|' + b) || 0) + 1);
      }
    const offen = [...K.keys()].filter(q => !K.has(q.split('|').reverse().join('|')));
    assert.equal(offen.length, 0, offen.length + ' open edges, e.g. ' + offen[0]);
    // the bones before the cut pull no more
    const vorn = new Set(W === S.LANG ? [1, 2, 3] : [2, 3]);
    assert.ok(O.si.every((b, i) => vorn.has(b) || O.sw[i] === 0));
  }
  // the figure: only arms, then the whole person again
  const F = { name: 'Probe', da: () => true, rig: { g } },
    alt = netz.onBeforeRender,
    arme = () => g.children.filter(o => /^selbst:arm/.test(o.name) && o.visible).length;
  S.zeige(F, true, new THREE.Vector3(0.3, 2, 0));
  assert.equal(arme(), 1);
  netz.onBeforeRender(null, null, null, rohr);
  assert.equal(rohr.drawRange.count, 0, 'the body is not drawn');
  netz.onAfterRender(null, null, null, rohr);
  assert.equal(rohr.drawRange.count, Infinity, '… but its shadow is');
  const arm = g.children.find(o => o.visible && /^selbst:arm/.test(o.name)).geometry,
    lang = arm.attributes.position.count;
  for (const [k, a] of Object.entries(rohr.attributes)) {
    const b = arm.attributes[k];
    assert.ok(b && b.count === lang && b.itemSize === a.itemSize, `the arm has every attribute of the body: ${k}`);
  }
  for (let i = 0; i < lang; i++)
    for (let c = 0; c < 3; c++) {
      const w = arm.attributes.color.array[i * 3 + c];
      assert.ok(w > 0.4 + 0.2 * c && w < 0.5 + 0.2 * c, `the colour runs on, at the cut and round the end: ${w}`);
    }
  S.zeige(F, true, new THREE.Vector3(0.15, 0.12, 0));
  const kurz = g.children.find(o => o.visible && /^selbst:arm/.test(o.name)).geometry.attributes.position.count;
  assert.ok(arme() === 1 && kurz < lang, 'too near to the eyes: it ends below the elbow');
  S.zeige(F, false);
  assert.equal(arme(), 0);
  assert.equal(netz.onBeforeRender, alt);
});
