// ===================== planer: the real land round the property – the aerial photo as its ground (LUFTBODEN) =====================
// Beyond the border the ground shows the photo of the state (grund/karte/luftbild.js), laid over the relief: the street, the roofs and gardens next door. The property itself stays as it is
// modelled. The program can do that already (garden/env.js GEOGU, made for the other garden's orthophoto): here the picture's fourth channel says where the photo counts – not on the property,
// not at the edge of the picture (planer/naht_karte.py). It comes by itself once the garden stands; a line at the lower edge of the page names the source and puts it away (kept: gp-umland);
// it also says what the border rests on (karte/herkunft.js), with or without a photo, and leads to all the others (quellen.js).
//   LUFTBODEN.hole() → Promise true | false        .an(true | false)        .farbe(x, y) → [r, g, b, how much it counts 0 … 255] | null beyond the picture        .zustand()
import * as THREE from 'three';
import { markDirty } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { GEOGU } from '../../garden/env.js';
import { T } from '../grund_text.js';
import { HERKUNFT } from '../karte/herkunft.js';
import { DIENSTLAGER } from '../daten/dienstlager.js';
import { LUFTBILD } from '../karte/luftbild.js';
import { stil } from '../karte/stil.js';
import { LUFTREIN } from './luftbild_rein.js';
import { QUELLENTAFEL } from './quellen.js';
import { WUCHSWELT } from './wuchs.js';
export const LUFTBODEN = (() => {
  const P = window.GRUNDSTUECK,
    K = LUFTREIN.umland(P.grenze),
    // (an invented garden lies in a public park: the photo there has nothing to do with it)
    erfunden = (P.quellen || []).some(q => /^erfunden/.test(q.von || '')),
    NAME = 'gp-umland',
    Z = { da: false, an: true, fertig: erfunden, land: '', key: 0, winter: 0 },
    esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  try {
    Z.an = localStorage.getItem(NAME) !== '0';
  } catch (e) {}
  const grenze = () => (window.GBLAGE && window.GBLAGE.garten) || P.grenze;
  let tex = null,
    laeuft = null;
  // where the photo counts: outside the border, softly, and less and less towards the edge of the picture (rows from the north, as the picture has them)
  function maske(w, h) {
    const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }),
      s = w / (K.x1 - K.x0);
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.filter = `blur(${Math.round(w * 0.03)}px)`;
    g.fillStyle = '#fff';
    g.fillRect(w * 0.07, h * 0.07, w * 0.86, h * 0.86);
    g.filter = `blur(${Math.max(1, Math.round(0.6 * s))}px)`;
    g.fillStyle = '#000';
    g.beginPath();
    grenze().forEach((q, i) => g[i ? 'lineTo' : 'moveTo']((q[0] - K.x0) * s, (K.y1 - q[1]) * s));
    g.fill();
    return g.getImageData(0, 0, w, h).data;
  }
  function decke() {
    const { data, width: w, height: h } = tex.image;
    LUFTREIN.deckt(data, maske(w, h), w, h);
    Z.key = window.GBLAGE ? window.GBLAGE.grenzeKey : 0;
    tex.needsUpdate = true;
    markDirty();
  }
  async function lege() {
    // (it is on its way since the page began: planer/laden.js has the colours of the roofs from it, dachfarbe.js. If it did not come, it is asked for once more)
    const schon = await window.GP_UMLAND;
    window.GP_UMLAND = null;
    const b = schon || (await LUFTBILD.bild({ ort: P.ort, kasten: [K.x0, K.y0, K.x1, K.y1], mProPx: K.mProPx }, { holen: DIENSTLAGER.ueber() }).catch(() => null)); // prettier-ignore
    if (!b) return false;
    const { width: w, height: h, data } = b.data;
    LUFTREIN.dunst(data);
    // (a photo of March is made a photo of June, a piece at a time: the page goes on drawing)
    // (Sicily: taken in the dry months, what is yellow there is summer)
    const kalt = (LUFTBILD.eintrag(b.land) || {}).sommer ? 0 : LUFTREIN.winter(data),
      mitte = LUFTREIN.mittel(data);
    for (let i = 0; i < w * h; i += 320000) {
      const bis = Math.min(w * h, i + 320000);
      LUFTREIN.sommer(data, kalt, i, bis);
      LUFTREIN.schatten(data, mitte, i, bis);
      await new Promise(weiter => setTimeout(weiter));
    }
    Z.winter = kalt;
    tex = new THREE.DataTexture(LUFTREIN.wende(data, w, h), w, h);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    decke();
    GEOGU.uGeoTex.value = tex;
    GEOGU.uGeoAB.value.set(1, 0);
    GEOGU.uGeoBox.value.set(-K.x0, -K.y0, 1 / (K.x1 - K.x0));
    GEOGU.uGeoGain.value = LUFTREIN.licht(data);
    Object.assign(Z, { da: true, land: b.land });
    zeige();
    LUFTBILD.tag(b.land, P.ort).then(t => t && zeile()); // (the line says when it was taken)
    return true;
  }
  const hole = () =>
    (laeuft =
      laeuft ||
      (erfunden ? Promise.resolve(false) : lege()).then(da => {
        Z.fertig = true;
        if (!da) laeuft = null; // (asked again when somebody wants it)
        zeile();
        return da;
      }));
  // stone at a place where the photo counts (grund/welt/wuchs.js: nothing grows there)
  function stein(x, y) {
    const { data, width: w, height: h } = tex.image,
      i = Math.floor(((x - K.x0) / (K.x1 - K.x0)) * w),
      j = Math.floor(((y - K.y0) / (K.y1 - K.y0)) * h);
    return i >= 0 && j >= 0 && i < w && j < h && data[(j * w + i) * 4 + 3] > 127 && LUFTREIN.stein(data, w, h, i, j);
  }
  // what grows beyond the border goes by the photo: flowers, shrubs and blades not on stone, the blades in a colour near its own (bewuchs/bw_halm.js, planer/naht_karte.py)
  function wuchs() {
    if (!tex) return;
    WUCHSWELT.foto(Z.an ? stein : null);
    const U = window.BWHALM && window.BWHALM.U;
    if (!U) return;
    U.tBwF.value = tex;
    U.uBwAB.value.set(1, 0);
    U.uBwF.value.set(-K.x0, -K.y0, 1 / (K.x1 - K.x0), Z.an ? 1 : 0);
  }
  function zeige() {
    GEOGU.uGeoOn.value = Z.da && Z.an ? 1 : 0;
    wuchs();
    markDirty(true);
    zeile();
  }
  function an(v) {
    Z.an = !!v;
    try {
      localStorage.setItem(NAME, v ? '1' : '0');
    } catch (e) {}
    if (v && !Z.da) hole();
    zeige();
  }
  const foto = () => Z.da && Z.an && LUFTBILD.quelle(Z.land, P.ort);
  QUELLENTAFEL.mehr = () => [foto()].filter(Boolean);
  // the line the other garden has for its sources (shell/panel_3d.html), along the lower edge: it lies in the margin below everything else
  function zeile() {
    const e = document.getElementById('geoattr');
    if (!e) return;
    const q = foto(),
      quellen = erfunden ? '' : QUELLENTAFEL.knopf(),
      B = window.GBLAGE && window.GBLAGE.grenzen,
      grenze = erfunden ? '' : HERKUNFT.zeile(P.quellen, { hand: !!(B && B()) }); // (put right in the 3D garden)
    e.hidden = !q && Z.an && !grenze && !quellen;
    if (e.hidden) return;
    stil('umland', STIL);
    e.innerHTML = [
      esc(grenze),
      q &&
        `${esc(T('Umgebung: {quelle}, Farben angepasst', { quelle: LUFTBILD.name(q) }))} · <a href="${esc(q.link)}" target="_blank" rel="noopener">${T('Lizenz')}</a> · <button type="button" data-umland="0">${T('ausblenden')}</button>`, // prettier-ignore
      !q && !Z.an && `<button type="button" data-umland="1">${T('Luftbild der Umgebung zeigen')}</button>`,
      quellen,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  const STIL = `body[data-gg="1"] #p-3d>#geoattr:not([hidden]){display:block;left:0;right:auto;bottom:0;width:auto;max-width:100%;padding:0 8px;border-radius:0 6px 0 0;font-size:10.5px;line-height:13px;white-space:nowrap;opacity:1;pointer-events:auto}
#geoattr :is(a,button){all:unset;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
#geoattr :is(a,button):focus-visible{outline:1px solid currentColor}`;
  document.addEventListener('click', e => {
    const k = e.target.closest && e.target.closest('#geoattr [data-umland]');
    if (k) an(k.dataset.umland === '1');
  });
  // once the garden stands; and when its border is put right the photo goes along with it
  let acc = 0;
  KERN.tick(dt => {
    if (!window.PAV_LOADED || erfunden || (acc += dt) < 0.5) return;
    acc = 0;
    if (!Z.fertig && Z.an) hole();
    else if (!Z.fertig) {
      window.GP_UMLAND = null;
      zeige(Object.assign(Z, { fertig: true })); // (put away on an earlier visit: only the way back is shown)
    }
    if (window.GBLAGE && window.GBLAGE.grenzeKey !== Z.key) {
      Z.key = window.GBLAGE.grenzeKey;
      if (tex) decke();
      if (!erfunden) zeile();
    }
  }, 'grund/luftboden');
  function farbe(x, y) {
    if (!tex) return null;
    const { data, width: w, height: h } = tex.image,
      i = Math.floor(((x - K.x0) / (K.x1 - K.x0)) * w),
      j = Math.floor(((y - K.y0) / (K.y1 - K.y0)) * h);
    return i < 0 || j < 0 || i >= w || j >= h ? null : [...data.subarray((j * w + i) * 4, (j * w + i) * 4 + 4)];
  }
  return { hole, an, farbe, zustand: () => ({ da: Z.da, an: Z.an, fertig: Z.fertig, land: Z.land, winter: Z.winter }) };
})();
window.LUFTBODEN = LUFTBODEN;
