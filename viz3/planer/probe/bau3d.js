// probe: what stands on a property and around it in three dimensions (src/grund/bau/). …/planer/probe/bau3d.html?b=hang&licht=abendsonne&tag=290&az=200&el=20&weit=40
//   b: one of beispiele/   licht: tag, abendsonne, daemmerung, nacht   tag: day of the year   az, el, weit, x, y, z: where the camera stands and looks
//   nur: comma list of kinds to draw (haus, baum, …, umgebung, gelaende) – to look at one thing   schatten=0
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { T } from '../../src/grund/grund_text.js';
import { BAU } from '../../src/grund/bau/bau.js';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { BUEHNE } from '../../src/grund/bau/bau_buehne.js';
const Q = new URLSearchParams(location.search),
  zahl = (k, v) => (Q.has(k) && Number.isFinite(+Q.get(k)) ? +Q.get(k) : v),
  NAMEN = { eben: T('Ebenes Land'), hang: T('Am Hang'), 'l-form': T('Um die Ecke') },
  LICHTER = { tag: T('Tag'), abendsonne: T('Abendsonne'), daemmerung: T('Dämmerung'), nacht: T('Nacht') };
const wo = document.body.appendChild(document.createElement('div'));
wo.style.cssText = 'position:fixed;inset:0';
const S = BUEHNE.neu({ THREE, RGBELoader, wo, basis: '../../', schatten: zahl('schatten', 2048) || 16 });
if (Q.get('schatten') === '0') S.R.shadowMap.enabled = false;
const stoffe = BAU.stoffe({ THREE, basis: '../../' });
S.beiLicht(l => stoffe.zeit({ nacht: l.nacht }));
stoffe.zeit({ tag: zahl('tag', 172) });
let B = null,
  boden = null,
  P = null,
  welches = '',
  kreis = 0;
const nur = Q.get('nur') && Q.get('nur').split(',');

async function zeige(b) {
  welches = b.replace(/[^a-z-]/g, '');
  const r = GRUND.lies(await (await fetch(`../beispiele/${welches}.json`)).text());
  if (!r.paket) throw new Error(r.fehler.join(' '));
  P = r.paket;
  if (B) B.weg();
  if (boden) S.scene.remove(boden);
  const hoehe = GRUND.hoehe(P),
    paket = nur ? { ...P, bestand: P.bestand.filter(d => nur.includes(d.typ) || nur.includes(d.id)), umgebung: nur.includes('umgebung') ? P.umgebung : undefined } : P; // prettier-ignore
  const t0 = performance.now();
  B = BAU.baue(paket, { THREE, S: stoffe, hoehe, fein: Q.get('fein') !== '0' });
  if (!nur || nur.includes('gelaende')) {
    boden = BAU.gruppeAus(THREE, stoffe, BAUBODEN.gelaende(P, { hoehe, paket: P }), 'gelaende');
    S.scene.add(boden);
  }
  window.PROBE.ms = Math.round(performance.now() - t0);
  S.scene.add(B.gruppe);
  const K = [0, 1].map(i => P.grenze.map(p => p[i])),
    m = [(Math.min(...K[0]) + Math.max(...K[0])) / 2, (Math.min(...K[1]) + Math.max(...K[1])) / 2],
    halb = Math.max(...P.grenze.map(p => Math.hypot(p[0] - m[0], p[1] - m[1])));
  S.schau(halb + 14, [m[0], m[1], hoehe(m[0], m[1])]);
  S.blick({
    az: zahl('az', 205),
    el: zahl('el', 26),
    weit: zahl('weit', halb * 2.1),
    ziel: [zahl('x', m[0]), zahl('y', m[1]), zahl('z', hoehe(zahl('x', m[0]), zahl('y', m[1])) + 1.5)],
  });
  await stoffe.fertig();
  S.neu(true);
}

// ---------------- the hands: turn, push, closer ----------------
{
  const c = S.R.domElement;
  let g = null;
  c.addEventListener('pointerdown', e => {
    g = { x: e.clientX, y: e.clientY, b: { ...S.blick({}) }, schieben: e.button === 2 || e.shiftKey };
    c.setPointerCapture(e.pointerId);
    c.style.cursor = 'grabbing';
    kreis = 0;
  });
  c.addEventListener('pointerup', () => ((g = null), (c.style.cursor = 'grab')));
  c.addEventListener('pointermove', e => {
    if (!g) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (g.schieben) {
      const k = g.b.weit * 0.0014,
        a = (g.b.az * Math.PI) / 180;
      S.blick({
        ziel: [
          g.b.ziel[0] + (Math.cos(a) * dx - Math.sin(a) * dy) * k,
          g.b.ziel[1] - (Math.sin(a) * dx + Math.cos(a) * dy) * k,
          g.b.ziel[2],
        ],
      });
    } else S.blick({ az: g.b.az + dx * 0.3, el: Math.max(2, Math.min(88, g.b.el + dy * 0.25)) });
  });
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      S.blick({ weit: Math.max(3, Math.min(400, S.blick({}).weit * Math.exp(e.deltaY * 0.0012))) });
    },
    { passive: false }
  );
  addEventListener('resize', () => S.groesse());
}

// ---------------- a small bar ----------------
const leiste = document.body.appendChild(document.createElement('div'));
leiste.style.cssText =
  'position:fixed;left:12px;top:12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:calc(100vw - 24px);font:15px/1.3 system-ui,sans-serif';
const knopf = (t, f) => {
  const b = leiste.appendChild(document.createElement('button'));
  b.textContent = t;
  b.style.cssText =
    'min-height:44px;padding:0 14px;border:0;border-radius:10px;background:#fffc;color:#23301f;font:inherit;cursor:pointer';
  b.onclick = f;
  return b;
};
for (const k in NAMEN) knopf(NAMEN[k], () => zeige(k));
for (const k in LICHTER) knopf(LICHTER[k], () => S.licht(k));
knopf(T('Rundgang'), () => {
  kreis = kreis ? 0 : 1;
  const dreh = () => {
    if (!kreis) return;
    S.blick({ az: S.blick({}).az + 0.25 });
    requestAnimationFrame(dreh);
  };
  dreh();
});
const jahr = leiste.appendChild(document.createElement('input'));
Object.assign(jahr, { type: 'range', min: 1, max: 365, value: zahl('tag', 172), title: T('Tag im Jahr') });
jahr.oninput = () => (stoffe.zeit({ tag: +jahr.value }), S.neu(true));
if (Q.get('leiste') === '0') leiste.style.display = 'none';

// ---------------- for the tests ----------------
window.PROBE = {
  S,
  stoffe,
  zeige,
  THREE,
  get B() {
    return B;
  },
  bild() {
    S.male();
    const i = S.R.info;
    return { rufe: i.render.calls, dreiecke: i.render.triangles, texturen: i.memory.textures, geometrien: i.memory.geometries };
  },
};
if (Q.get('still') === '1') S.still = true;
S.groesse();
await S.licht(LICHTER[Q.get('licht')] ? Q.get('licht') : 'tag');
await zeige(NAMEN[Q.get('b')] ? Q.get('b') : 'eben');
await stoffe.fertig();
S.male();
window.PROBE_FERTIG = true;
