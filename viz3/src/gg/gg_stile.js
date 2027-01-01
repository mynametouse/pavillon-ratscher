// ===================== feat/garten-stile: styles and variants of a planned thing in the properties (GGSTILE) =====================
// Falko, 3.12.2026 („alle Vorschläge“): „Stile statt neun Reihen Schalter … ‚Mehr einstellen‘ öffnet den Rest. Varianten: sechs Fassungen
// des gewählten Baus als Bilder.“ A section of the frame's properties (GG.eigenschaften.teil, order 12, through the queue GGQ – never an
// import of the frame):
// - „Stil“: a grid of named styles, each with a small house in its colours; a click sets the style's options in one GBAU.setze, so one
//   step of the one „Rückgängig“; the style the thing has is on; changed by hand, none is („eigener Stil“). The styles are data
//   (gbau/gb_stile.js, pure).
// - „Varianten“: six pictures of the chosen thing in other styles and sizes (GBSTILE.varianten), rendered in the page one by one: the
//   variant is built from GBBAU.build with GB3D's geometry and shared materials, stands in for the thing where it stands (the thing and
//   its door leaves hidden for that moment), and the garden's own scene is drawn from the freest side (GGANSICHT.richtung) into a small
//   half-float target – the composer's own kind, so the materials' programs are the ones that exist – then through the composer's
//   output pass (tone mapping, sRGB) into an 8-bit target that is read back into a JPEG. No new light, no shadow pass (the shadow maps
//   are used as they are). A click on a picture applies that variant (one GBAU.setze). Geometries are freed after each picture, the
//   targets when the pictures close, the thing is chosen otherwise or the mode ends.
// - „Alter“: neu – vergraut – bemoost, the option o.alter (one GBAU.setze); GB3D.mat gives the thing tinted twins of its materials.
// Without the frame the same works through GGSTILE.anwenden(id, stil), .erkenne(id), .alter(id, a), .varianten(id), .bild(id, i),
// .waehle(id, i).
// Nothing runs before the mode starts: the module only registers its section.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { cam, R, scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { boardLeaf, DOORS, glassLeaf } from '../core/geo.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBSTILE } from '../gbau/gb_stile.js';
import { GBAU } from '../gbau/gb_modus.js';

export const GGSTILE = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const item = id => (GBAU.state ? GBAU.state.items.find(q => q.id === id) : null) || null;
  const stile = it => (it ? GBSTILE.fuer(it.typ) : []);
  // a style on a planned thing: one GBAU.setze – one undo step; nothing (and no empty step) when it has the style already
  function anwenden(id, stil) {
    const it = item(id),
      S = GBSTILE.stil(stil);
    if (!it || !S || !stile(it).includes(S)) return false;
    return setze(it, GBSTILE.anwenden(it, S));
  }
  function setze(it, v) {
    const cur = GBKAT.opts(it.typ, it.o),
      ks = Object.keys(v || {});
    if (!ks.length || ks.every(k => v[k] === cur[k])) return false;
    return GBAU.setze(it.id, v);
  }
  const erkenne = id => {
    const it = item(id),
      S = it ? GBSTILE.erkenne(it) : null;
    return S ? S.id : null;
  };
  // what the section says the thing has: a style's name, the catalogue's own look, or a look of one's own
  function stand(it) {
    const S = GBSTILE.erkenne(it);
    return S
      ? { id: S.id, name: S.name, frei: false }
      : GBSTILE.katalog(it)
        ? { id: null, name: 'wie im Katalog', frei: true }
        : { id: null, name: 'eigener Stil', frei: true };
  }

  // ---------------------------------------------------------------- variants as pictures ----------------------------------------------------------------
  const W = 300,
    H = 180;
  // id: the thing the pictures are open for; bilder: picture key → JPEG data URL; S: what they cost (the feature doc quotes it)
  const VAR = { id: 0, bilder: new Map(), nr: new Map(), raf: 0, rig: null, out: null };
  const S = { bilder: 0, ms: 0, msMax: 0, msBau: 0, calls: 0, tris: 0, sets: 0 };
  const keyOf = (it, v) =>
    JSON.stringify([it.typ, it.x, it.y, it.az, GBKAT.opts(it.typ, Object.assign({}, it.o, v.vals))]);
  const nrOf = k => {
    if (!VAR.nr.has(k)) VAR.nr.set(k, VAR.nr.size + 1);
    return VAR.nr.get(k);
  };
  // made at first use: a half-float target as the composer's, an 8-bit one to read, a camera, a canvas for the JPEG
  function rig() {
    if (VAR.rig) return VAR.rig;
    // the output pass is kept for the session: its program is the composer's, and its quad's geometry is three's shared one
    if (!VAR.out) VAR.out = new OutputPass();
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    VAR.rig = {
      hdr: new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }),
      ldr: new THREE.WebGLRenderTarget(W, H),
      cam: new THREE.PerspectiveCamera(30, W / H, 0.1, 4000),
      cv,
      ctx,
      img: ctx.createImageData(W, H),
      px: new Uint8Array(W * H * 4),
    };
    return VAR.rig;
  }
  function frei() {
    if (VAR.raf) cancelAnimationFrame(VAR.raf);
    VAR.raf = 0;
    if (VAR.rig) {
      VAR.rig.hdr.dispose();
      VAR.rig.ldr.dispose();
      VAR.rig = null;
    }
    VAR.bilder.clear();
    VAR.nr.clear();
  }
  function zu() {
    VAR.id = 0;
    frei();
  }
  // a variant as a group where the thing stands: its parts merged by material (GB3D's geometry and shared materials), the doors closed
  function baue(it, vals) {
    const o = GBKAT.opts(it.typ, Object.assign({}, it.o, vals)),
      B = GBBAU.build(it.typ, o);
    if (!B) return null;
    const g = new THREE.Group(),
      geos = [],
      by = new Map();
    let tris = 0;
    // (v25-haerte: only what carries the same can be put together – of the plants at a tree house some have colours of their own, some an index; the whole
    // material was missing in the picture)
    for (const p of B.parts) {
      const q = GB3D.geoOf(p);
      if (!q) continue;
      const k = [p.m, ...Object.keys(q.attributes).sort(), q.index ? 'index' : ''].join('|');
      if (!by.has(k)) by.set(k, { m: p.m, list: [] });
      by.get(k).list.push(q);
    }
    for (const { m, list } of by.values()) {
      const geo = list.length > 1 ? BufferGeometryUtils.mergeGeometries(list, false) : list[0];
      if (list.length > 1) for (const q of list) q.dispose();
      if (!geo) continue;
      const glass = m === 'glas' || m === 'dach_glas',
        mesh = new THREE.Mesh(geo, GB3D.mat(m, B.o));
      mesh.receiveShadow = !glass;
      if (glass) mesh.renderOrder = 2;
      g.add(mesh);
      geos.push(geo);
      tris += geo.attributes.position.count / 3;
    }
    for (const d of B.doors) {
      const h = d.z1 - d.z0,
        leaf = d.glass
          ? glassLeaf(d.w, h)
          : boardLeaf(d.w, h, { mat: GB3D.mat(B.o.wand === 'deckel' ? 'fassV' : 'fassH', B.o) });
      leaf.position.set(d.x, d.z0, -d.y);
      leaf.rotation.y = d.dir < 0 ? Math.PI : 0;
      leaf.traverse(q => {
        if (q.isMesh && q.geometry) geos.push(q.geometry);
      });
      g.add(leaf);
    }
    const gz = (KERN.ground && KERN.ground(it.x, it.y)) || 0;
    g.position.copy(V(it.x, it.y, gz));
    g.rotation.y = (-(it.az - 90) * Math.PI) / 180;
    g.name = 'gg-stile-variante';
    g.updateMatrixWorld(true);
    return { g, geos, B, tris };
  }
  // one camera for all six: from the freest side of the thing, far enough for the largest variant
  function kamera(it, L) {
    const B = GBAU.built(it);
    let gr = Math.max(B.o.w, B.o.d + (B.foot.ver || 0)),
      hh = B.facts.first || 2.5;
    for (const v of L) {
      const o = GBKAT.opts(it.typ, Object.assign({}, it.o, v.vals));
      gr = Math.max(gr, o.w, o.d + (o.veranda || 0));
      hh = Math.max(hh, o.h + 1.2);
    }
    const r = Math.max(6.5, gr * 2.3 + hh * 0.6),
      fr = GBREGELN.frontDeg(it);
    let az = fr + 28,
      el = 16;
    try {
      const A = window.GGANSICHT && GGANSICHT.richtung ? GGANSICHT.richtung({ art: 'bau', id: it.id }, r) : null;
      if (A && Number.isFinite(A.az)) {
        az = A.az;
        el = Math.max(10, Math.min(30, A.el));
      }
    } catch (e) {
      console.warn('GGSTILE richtung', e);
    }
    const gz = (KERN.ground && KERN.ground(it.x, it.y)) || 0,
      tz = gz + Math.min(1.4, hh * 0.42),
      a = (az * Math.PI) / 180,
      e = (el * Math.PI) / 180;
    return {
      pos: V(it.x + Math.sin(a) * Math.cos(e) * r, it.y + Math.cos(a) * Math.cos(e) * r, tz + Math.sin(e) * r),
      tgt: V(it.x, it.y, tz),
      az,
      el,
      r,
    };
  }
  // the picture of variant v: built, swapped in for the thing, the scene drawn, read back, everything of it freed. null (planer): the photos of what it is made of are on their
  // way, dann() when they are there
  function bild(it, v, K, dann = null) {
    const t0 = performance.now(),
      X = rig(),
      bau = baue(it, v.vals);
    if (!bau) return '';
    if (dann && window.BILDER?.fehlt(bau.g)) {
      window.BILDER?.fuer(bau.g).then(dann);
      for (const q of bau.geos) q.dispose();
      return null;
    }
    const tb = performance.now() - t0,
      L = GB3D.LIVE.get(it.id),
      hid = [];
    if (L && L.group.visible) hid.push(L.group);
    if (L) for (const k of L.doors) if (DOORS[k] && DOORS[k].group.visible) hid.push(DOORS[k].group);
    // V20p: the frame's helpers in the 3D picture stay out of it – the place finder's field (gg/gg_zonen.js) and the preview (gg_geist.js)
    for (const o of scene.children) if (o.visible && (o.name === 'gg-zonen' || o.name === 'gg-geist')) hid.push(o);
    X.cam.position.copy(K.pos);
    X.cam.lookAt(K.tgt);
    X.cam.layers.mask = cam.layers.mask;
    X.cam.updateMatrixWorld(true);
    const prevRT = R.getRenderTarget(),
      ac = R.autoClear,
      su = R.shadowMap.autoUpdate,
      nu = R.shadowMap.needsUpdate,
      info = R.info.autoReset;
    let url = '';
    try {
      for (const o of hid) o.visible = false;
      scene.add(bau.g);
      R.shadowMap.autoUpdate = false;
      R.shadowMap.needsUpdate = false;
      R.info.autoReset = false;
      R.autoClear = true;
      const c0 = R.info.render.calls;
      R.setRenderTarget(X.hdr);
      R.clear();
      R.render(scene, X.cam);
      S.calls = R.info.render.calls - c0;
      VAR.out.render(R, X.ldr, X.hdr);
      R.readRenderTargetPixels(X.ldr, 0, 0, W, H, X.px);
      // GL rows run from the bottom
      const d = X.img.data,
        row = W * 4;
      for (let y = 0; y < H; y++) d.set(X.px.subarray((H - 1 - y) * row, (H - y) * row), y * row);
      X.ctx.putImageData(X.img, 0, 0);
      url = X.cv.toDataURL('image/jpeg', 0.86);
    } finally {
      scene.remove(bau.g);
      for (const o of hid) o.visible = true;
      for (const q of bau.geos) q.dispose();
      R.info.autoReset = info;
      R.autoClear = ac;
      R.setRenderTarget(prevRT);
      R.shadowMap.autoUpdate = su;
      R.shadowMap.needsUpdate = nu;
    }
    const ms = performance.now() - t0;
    S.bilder++;
    S.ms = +ms.toFixed(1);
    S.msMax = Math.max(S.msMax, S.ms);
    S.msBau = +tb.toFixed(1);
    S.tris = bau.tris;
    return url;
  }
  const liste = it => (it ? GBSTILE.varianten(it, 6) : []);
  // the next picture that is missing, one per frame; it goes straight into its place in the panel
  function plane() {
    if (VAR.raf || !VAR.id) return;
    VAR.raf = requestAnimationFrame(() => {
      VAR.raf = 0;
      try {
        naechstes();
      } catch (e) {
        console.error('GGSTILE varianten', e);
      }
    });
  }
  function naechstes() {
    const it = item(VAR.id);
    if (!it) return void zu();
    const L = liste(it),
      i = L.findIndex(v => !VAR.bilder.has(keyOf(it, v)));
    if (i < 0) return;
    if (i === 0 || !VAR.K) VAR.K = kamera(it, L);
    const k = keyOf(it, L[i]),
      url = bild(it, L[i], VAR.K, plane);
    if (url === null) return;
    VAR.bilder.set(k, url);
    const el = document.querySelector(`#ggeig [data-vk="${nrOf(k)}"]`);
    if (el && url) {
      el.classList.add('fertig');
      el.querySelector('.gg-stile-vb').innerHTML = `<img src="${url}" alt="" width="${W}" height="${H}">`;
    }
    if (L.every(v => VAR.bilder.has(keyOf(it, v)))) S.sets++;
    else plane();
  }
  // without the frame: the list, one picture now, a variant applied
  const varianten = id => liste(item(id)).map(v => ({ id: v.id, name: v.name, stil: v.stil, gr: v.gr, vals: v.vals }));
  function bildNow(id, i) {
    const it = item(id),
      L = liste(it);
    if (!it || !L[i]) return '';
    return bild(it, L[i], kamera(it, L));
  }
  function waehle(id, i) {
    const it = item(id),
      v = liste(it)[i];
    return !!v && setze(it, v.vals);
  }
  function varHtml(it) {
    const L = liste(it);
    if (!L.length) return '<p class="gg-leise gg-stile-leer">Für diesen Bau gibt es keine anderen Fassungen.</p>';
    VAR.K = null;
    let h = '<div class="gg-stile-var" role="group" aria-label="Varianten">';
    L.forEach((v, i) => {
      const k = keyOf(it, v),
        url = VAR.bilder.get(k);
      h += `<button type="button" class="gg-stile-v${url ? ' fertig' : ''}" data-var="${i}" data-vk="${nrOf(k)}" title="${esc(v.name)} – übernehmen"><span class="gg-stile-vb">${url ? `<img src="${url}" alt="" width="${W}" height="${H}">` : GBSTILE.bild(GBSTILE.muster(Object.assign({}, it, { o: Object.assign({}, it.o, v.vals) }), null), 30, 23)}</span><span class="gg-stile-vn">${esc(v.name)}</span></button>`;
    });
    h += '</div>';
    if (L.some(v => !VAR.bilder.has(keyOf(it, v)))) plane();
    return h;
  }
  // ---------------------------------------------------------------- age ----------------------------------------------------------------
  // neu – vergraut – bemoost: the option o.alter (gbau/gb_katalog.js); GB3D.mat tints the thing's materials, the pictures of the
  // variants show it too. Only where the catalogue keeps the option (a type without it shows no row).
  const altert = typ => GBKAT.opts(typ, { alter: 'grau' }).alter === 'grau';
  function alter(id, a) {
    const it = item(id);
    if (!it || !altert(it.typ) || !GBSTILE.ALTER.some(e => e.id === a)) return false;
    return setze(it, { alter: a });
  }
  function alterHtml(it) {
    if (!altert(it.typ)) return '';
    const al = GBKAT.opts(it.typ, it.o).alter || 'neu';
    return `<div class="gb-row gg-stile-alter"><label>Alter</label><div class="gb-chips" role="group" aria-label="Alter">${GBSTILE.ALTER.map(e => `<button type="button" data-alter="${e.id}" aria-pressed="${al === e.id}" title="${esc(e.text)}">${esc(e.name)}</button>`).join('')}</div></div>`;
  }
  function html(id) {
    const it = item(id),
      L = stile(it);
    if (!L.length) return '';
    if (VAR.id && VAR.id !== id) zu();
    const st = stand(it),
      auf = VAR.id === id;
    // V20p: the aged looks' programs compiled in the background while the section shows (gbau/gb_3d.js vorbereiten) – once per colour
    if (altert(it.typ)) setTimeout(() => GB3D.vorbereiten(it.typ, GBKAT.opts(it.typ, it.o)), 0);
    return (
      `<div class="gg-stile-kopf"><span class="gg-mono">Stil</span><span class="gg-stile-was${st.frei ? ' frei' : ''}">${esc(st.name)}</span><button type="button" class="gg-btn sm${auf ? ' pri' : ''}" data-stil-var aria-pressed="${auf}" title="Sechs Fassungen dieses Baus als Bilder – ein Klick übernimmt eine">Varianten</button></div>` +
      `<div class="gg-stile-grid" role="group" aria-label="Stil">` +
      L.map(
        S =>
          `<button type="button" class="gg-stile-chip${st.id === S.id ? ' on' : ''}" data-stil="${S.id}" aria-pressed="${st.id === S.id}" title="${esc(S.text)}">${GBSTILE.bild(GBSTILE.muster(it, S), 30, 23)}<span>${esc(S.name)}</span></button>`
      ).join('') +
      '</div>' +
      alterHtml(it) +
      (auf ? varHtml(it) : '')
    );
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.eigenschaften.teil({
      id: 'stile',
      order: 12,
      fuer: s => !!s && s.art === 'bau' && stile(item(s.id)).length > 0,
      // garten-klar: one line – „Stil“ and the style that is set – until it is clicked (the nine houses, the age and the variants
      // took a third of the panel at the top of every building)
      falt: { name: 'Stil', wert: s => (item(s.id) ? stand(item(s.id)).name : '') },
      html: s => html(s.id),
      klick(t, s) {
        if (!s || !t || !t.closest) return;
        const b = t.closest('button');
        if (!b) return;
        if (b.dataset.stil) anwenden(s.id, b.dataset.stil);
        else if (b.dataset.alter) alter(s.id, b.dataset.alter);
        else if ('stilVar' in b.dataset) {
          if (VAR.id === s.id) zu();
          else {
            VAR.id = s.id;
            // the pictures into view once the panel is drawn again (the frame draws on the next frame)
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                const v = document.querySelector('#ggeig .gg-stile-var');
                if (v && v.scrollIntoView) v.scrollIntoView({ block: 'nearest' });
              })
            );
          }
        } else if (b.dataset.var) waehle(s.id, +b.dataset.var);
        else return;
        GG.neu();
      },
    });
  });
  // the pictures go with the selection and with the mode
  KERN.on('gg:auswahl', d => {
    if (VAR.id && !(d && d.art === 'bau' && d.id === VAR.id)) zu();
  });
  KERN.on('gg:modus', d => {
    if (!(d && d.on)) zu();
  });
  KERN.on('gbau:modus', d => {
    if (!(d && d.on)) zu();
  });
  return {
    anwenden,
    erkenne,
    alter,
    html,
    stand: id => (item(id) ? stand(item(id)) : null),
    varianten,
    bild: bildNow,
    waehle,
    zu,
    S,
    get offen() {
      return VAR.id;
    },
    get fertig() {
      const it = item(VAR.id);
      return !!it && liste(it).every(v => VAR.bilder.has(keyOf(it, v)));
    },
    get rig() {
      return !!VAR.rig;
    },
  };
})();
window.GGSTILE = GGSTILE;
