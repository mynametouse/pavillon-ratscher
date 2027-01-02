// ===================== echt-bauen heft: the building booklet, opened from the garden (GGHEFT) =====================
// Falko builds where there is neither power nor net: „Bauheft“ in the section „Echt bauen“ (gg/gg_schau.js) turns the plan of a building into
// a booklet of A4 pages – print, PDF, or one file for the phone. What stands in it: gbau/gb_heft.js, its pages: gb_heft_seiten.js, its
// drawings: gb_heft_bild.js (no WebGL, no shader: drawn in plain JavaScript, about 0.1 s each).
//   GGHEFT.oeffne(id)            a window with the booklet: „Drucken oder als PDF sichern“, „Als Datei sichern“ → true | false
//   GGHEFT.sichere(id)           straight into a file (what happens too when the browser blocks the window)
//   GGHEFT.machen(id, o)         → Promise { html, H } | null    o.fenster: whose frames set the pace, o.stand(i, n)
//   GGHEFT.plan(id)              the building plan the booklet is made from | null
// The window opens on the click (a browser allows it only then) and says how far the drawing is; every picture is a task of its own. The
// pace comes from the new window's frames – timers of a page in the background are slowed down to one a second.
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { KERN } from '../core/kern.js';
import { GERAET } from '../boot/geraet.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBLATT } from '../gbau/gb_blatt.js';
import { GBHEFTBILD } from '../gbau/gb_heft_bild.js';
import { GBHEFTSEITEN } from '../gbau/gb_heft_seiten.js';
export const GGHEFT = (() => {
  const S = { n: 0, fertig: 0, weg: 0, seiten: 0, bilder: 0, fotos: 0, ms: 0, msBild: 0, klein: false }; // what the last booklet cost (tests read it)
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_heft', e);
      return d;
    }
  };
  // ---------------- the plan: the one the section „Echt bauen“ shows ----------------
  function planVon(B) {
    const G = window.GGSCHAU,
      W =
        (G && G.plan ? safe(() => G.plan(B), null) : null) ||
        (window.GBWERK && window.GBWERK.planVon ? safe(() => window.GBWERK.planVon(B), null) : null) ||
        (typeof B.werk === 'function' ? safe(() => B.werk(), null) : null);
    return W && W.schritte && W.schritte.length && W.teile && W.teile.length ? W : null;
  }
  const plan = id => {
    const L = GB3D.LIVE.get(id);
    return L ? planVon(L.B) : null;
  };
  // ---------------- pictures ----------------
  // a phone has little memory beside the garden: the flat fills at half the size (the lines are vectors and stay sharp), no photographs
  const klein = () =>
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4);
  let C = null,
    C2 = null;
  function png(w, h, rgba) {
    if (!C) C = document.createElement('canvas');
    C.width = w;
    C.height = h;
    C.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0);
    if (!S.klein) return C.toDataURL('image/png');
    if (!C2) C2 = document.createElement('canvas');
    C2.width = Math.ceil(w / 2);
    C2.height = Math.ceil(h / 2);
    const q = C2.getContext('2d');
    // flat colours stay flat: no blurred edges (the lines cover them), a third of the bytes
    q.imageSmoothingEnabled = false;
    q.drawImage(C, 0, 0, C2.width, C2.height);
    return C2.toDataURL('image/png');
  }
  // everything borrowed for the drawing goes back: canvases (Safari counts their memory until they are emptied), the big arrays
  function aufraeumen() {
    for (const c of [C, C2]) if (c) c.width = c.height = 0;
    C = C2 = null;
    GBHEFTBILD.leeren();
  }
  // the building in its place, as the garden shows it: the orbit camera set for one frame and put back in the same task (as
  // gg/gg_gartenplan.js does) – for the page one takes to the building office
  function foto(id, z) {
    const G = window.GAME;
    if (!G || !G.shot || !G.R) return '';
    const alt = { mode: P.mode, tgt: P.tgt ? P.tgt.slice() : null, r: P.r, az: P.az, el: P.el };
    try {
      P.mode = 'orbit';
      P.tgt = z.tgt.slice();
      P.r = z.r;
      P.az = z.az;
      P.el = z.el;
      G.shot();
      const url = G.R.domElement.toDataURL('image/jpeg', 0.86);
      return url && url.length > 4000 ? url : '';
    } finally {
      P.mode = alt.mode;
      if (alt.tgt) P.tgt = alt.tgt;
      P.r = alt.r;
      P.az = alt.az;
      P.el = alt.el;
      markDirty(true);
    }
  }
  function fotos(id, L) {
    const it = GBAU.state.items.find(q => q.id === id);
    if (!it || !L) return [];
    const B = L.B,
      gross = Math.max(B.o.w || 1, (B.o.d || 1) + ((B.foot && B.foot.ver) || 0)),
      r = Math.max(B.facts.klein ? 5.5 : 8, Math.min(26, gross * 2.6)),
      z0 = KERN.ground ? KERN.ground(it.x, it.y) : 0,
      tgt = [it.x, it.y, (Number.isFinite(z0) ? z0 : 0) + Math.max(0.6, Math.min(1.2, (B.facts.first || 1) * 0.45))],
      A = window.GGANSICHT,
      w = A && A.richtung ? safe(() => A.richtung({ art: 'bau', id }, r), null) : null,
      az = w && Number.isFinite(w.az) ? w.az : it.az + 118,
      el = w && Number.isFinite(w.el) ? w.el : 18;
    return [
      { titel: 'Von der freiesten Seite', tgt, r, az, el },
      { titel: 'Aus der Vogelperspektive', tgt, r: r * 1.75, az: az + 32, el: 46 },
    ];
  }
  // where it stands, in words: „Am Bungalow“, „Garten bei Ratscher“
  function ort(B) {
    const an = B.o && B.o.an,
      b = an && GPLAN.site ? safe(() => (GPLAN.site().buildings || []).find(q => q.key === an), null) : null;
    return (b ? (b.g === 'f' ? 'An der ' : 'Am ') + b.name + ', ' : '') + 'Garten bei Ratscher';
  }
  // a breath: the window paints how far it is, clicks come through
  const atem = w =>
    new Promise(r => {
      let da = false;
      const f = () => {
        if (!da) {
          da = true;
          r();
        }
      };
      try {
        if (w && !w.closed) w.requestAnimationFrame(() => w.setTimeout(f, 0));
      } catch (e) {}
      setTimeout(f, w ? 1200 : 0);
    });
  // one booklet at a time: they share canvas and arrays
  let laeuft = null;
  function machen(id, o = {}) {
    const vor = laeuft || Promise.resolve(),
      jetzt = vor.catch(() => null).then(() => zeichne(id, o).finally(aufraeumen));
    laeuft = jetzt;
    return jetzt;
  }
  async function zeichne(id, o) {
    S.klein = o.klein != null ? !!o.klein : klein();
    const L = GB3D.LIVE.get(id),
      W = L && planVon(L.B);
    if (!W) return null;
    await window.BILDER?.ruhig(); // (planer: every surface has its photo)
    const t0 = performance.now(),
      w = o.fenster || null,
      k = GBAU.state.entw.cur,
      // (while the garden shows the building site the building itself is not there)
      FT = o.fotos === false || S.klein || (window.GGSCHAU && window.GGSCHAU.an) ? [] : safe(() => fotos(id, L), []),
      bilder = new Map(),
      F = [];
    let t = performance.now(),
      i = 0,
      max = 0;
    // the garden's own pictures first: they need the graphics card, the drawings do not
    for (const z of FT) {
      const url = safe(() => foto(id, z), '');
      if (url) F.push({ titel: z.titel, url });
      await atem(w);
      if (w && w.closed) return null;
    }
    const H = GBHEFTSEITEN.plane(L.B, W, {
      name: L.B.facts && L.B.facts.klein ? L.B.facts.name : W.name || L.B.facts.name,
      datum: new Date().toLocaleDateString('de-DE'),
      ort: ort(L.B),
      trupp: window.GGTRUPP ? window.GGTRUPP.wahl() : null, // natur-trupp: for as many as one has chosen
      entwurf: `Entwurf ${k}${safe(() => GBAU.draftName(k), '') ? ' „' + GBAU.draftName(k) + '“' : ''}`,
      fotos: F,
    });
    for (const a of H.bilder) {
      const b0 = performance.now();
      bilder.set(a.key, H.bild(a, png));
      max = Math.max(max, performance.now() - b0);
      i++;
      if (o.stand) o.stand(i, H.bilder.length);
      if (performance.now() - t > 50) {
        await atem(w);
        t = performance.now();
        if (w && w.closed) return null;
      }
    }
    S.ms = Math.round(performance.now() - t0);
    S.msBild = Math.round(max);
    S.bilder = bilder.size;
    S.fotos = F.length;
    S.seiten = H.seiten.length;
    return { H, bilder, html: GBHEFTSEITEN.html(H, bilder) };
  }
  // ---------------- file ----------------
  const sauber = t =>
    String(t || '')
      .replace(/[äöüÄÖÜß]/g, c => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' })[c])
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
  function laden(E, dok = document) {
    const a = dok.createElement('a'),
      url = URL.createObjectURL(new Blob([E.html], { type: 'text/html;charset=utf-8' })),
      datei = `Bauheft-${sauber(E.H.name) || 'Garten'}-${new Date().toISOString().slice(0, 10)}.html`;
    a.href = url;
    a.download = datei;
    dok.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
    return datei;
  }
  async function sichere(id) {
    if (!plan(id)) return false;
    toast('Das Bauheft wird gezeichnet …', 2500);
    const E = await machen(id);
    if (!E) return false;
    S.fertig++;
    toast('Bauheft gesichert: ' + laden(E) + ' (im Download-Ordner).', 5000);
    return true;
  }
  // ---------------- the window ----------------
  const WARTE =
    name => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bauheft – ${esc(name)}</title><style>
body{margin:0;display:grid;place-content:center;min-height:90vh;padding:24px;background:#fff;color:#141414;font:400 17px/1.5 Arial,Helvetica,sans-serif;text-align:center}h1{margin:0 0 4px;font-size:27px;letter-spacing:-.01em}p{margin:0 0 22px}.b{width:min(420px,80vw);height:12px;border:2px solid #141414;border-radius:3px;overflow:hidden;margin:0 auto 10px}.b i{display:block;width:0;height:100%;background:#f08a24}small{font-size:15px;color:#4c4a45}
</style></head><body><main><h1>${esc(name)}</h1><p>Das Bauheft wird gezeichnet.</p><div class="b"><i id="balken"></i></div><small id="stand">Einen Augenblick …</small></main></body></html>`;
  const LEISTE = n =>
    `<div class="leiste"><button type="button" class="weg" data-heft="weg">Zurück</button><button type="button" class="haupt" data-heft="druck"><span class="lang">Drucken oder als PDF sichern</span><span class="kurz">Drucken, PDF</span></button><button type="button" data-heft="datei"><span class="lang">Als Datei sichern</span><span class="kurz">Als Datei</span></button><span class="wie">${n} Seiten A4. Am besten beidseitig drucken, 100 %.</span></div>`;
  const schreib = (w, html) => {
    w.document.open();
    w.document.write(html);
    w.document.close();
  };
  function oeffne(id) {
    const L = GB3D.LIVE.get(id),
      W = L && planVon(L.B);
    if (!W) {
      toast('Für diesen Bau gibt es noch keinen Bauplan.', 3000);
      return false;
    }
    S.n++;
    const w = window.open('', '_blank');
    if (!w) {
      toast('Das Fenster wurde blockiert. Das Bauheft kommt als Datei.', 3500);
      sichere(id).catch(e => console.warn('gg_heft', e));
      return true;
    }
    safe(() => schreib(w, WARTE(W.name || L.B.facts.name)));
    (async () => {
      await atem(w);
      const E = await machen(id, {
        fenster: w,
        stand(i, n) {
          safe(() => {
            const b = w.document.getElementById('balken'),
              s = w.document.getElementById('stand');
            if (b) b.style.width = Math.round((i / n) * 100) + '%';
            if (s) s.textContent = `Bild ${i} von ${n}`;
          });
        },
      });
      if (!E || w.closed) {
        S.weg++;
        return;
      }
      const zoom = GBBLATT.zoom(GERAET.finger ? window.innerWidth : w.innerWidth);
      schreib(w, GBHEFTSEITEN.html(E.H, E.bilder, { leiste: LEISTE(E.H.seiten.length), zoom }));
      GBBLATT.passend(w);
      // the clicks are answered from here: the page itself carries no script
      w.document.addEventListener('click', e => {
        const k = e.target && e.target.closest && e.target.closest('[data-heft]');
        if (!k) return;
        if (k.dataset.heft === 'druck') w.print();
        else if (k.dataset.heft === 'weg') w.close();
        else {
          const datei = laden(E, w.document);
          k.textContent = 'Gesichert: ' + datei;
        }
      });
      S.fertig++;
    })().catch(e => {
      console.warn('gg_heft', e);
      if (window.LOADLOG) window.LOADLOG.err('Bauheft: ' + ((e && (e.stack || e.message)) || e));
      safe(() =>
        schreib(
          w,
          WARTE('Bauheft')
            .replace(
              'Das Bauheft wird gezeichnet.',
              'Das Bauheft ist nicht fertig geworden. Bitte dieses Fenster schließen und noch einmal versuchen.'
            )
            .replace('Einen Augenblick …', '')
        )
      );
      toast('Das Bauheft ist nicht fertig geworden.', 3500);
    });
    return true;
  }
  return { S, oeffne, sichere, machen, plan, planVon };
})();
window.GGHEFT = GGHEFT;
