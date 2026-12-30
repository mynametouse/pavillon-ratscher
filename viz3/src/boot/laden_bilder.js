// ===================== LADEBILDER: pictures are unpacked beside the page, not in it (natur-laden, 23.12.2026) =====================
// A texture made from an <img> is unpacked (WebP, JPEG, PNG → pixels) by the browser in the very moment it goes up to the graphics card, on the
// page's own thread: some 10 ms for 1024 × 1024 on a laptop, a few hundred of them one after another at the start. Here the next few pictures are
// unpacked ahead by the browser's helpers (createImageBitmap of the file, which the browser still has), turned over as the texture wants it; for
// the upload alone the finished pixels stand in for the <img>, then the <img> is back in its place – whoever reads or draws the picture later finds
// what it always found. Never more than VOR pictures lie unpacked at a time (4 MB each). Anything unusual – another kind of picture, a file the
// browser does not give out, an old browser – goes up as before.
export const LADEBILDER = (() => {
  const VOR = Math.max(4, Math.min(10, (navigator.hardwareConcurrency || 4) + 1));
  const S = { an: !/[?&]nobilder/.test(location.search), n: 0, nach: 0, fehler: 0, voraus: false, geholt: 0 };
  const geht = t => {
    const im = t && t.image;
    return !!(
      S.an &&
      typeof createImageBitmap === 'function' &&
      typeof HTMLImageElement === 'function' &&
      !window.EMBED_URL &&
      im instanceof HTMLImageElement &&
      im.complete &&
      im.naturalWidth > 64 &&
      /^(https?|blob):/.test(im.currentSrc || im.src || '')
    );
  };
  async function auspacken(t) {
    const im = t.image,
      r = await fetch(im.currentSrc || im.src);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const bm = await createImageBitmap(await r.blob(), {
      imageOrientation: t.flipY ? 'flipY' : 'none',
      premultiplyAlpha: t.premultiplyAlpha ? 'premultiply' : 'none',
      colorSpaceConversion: 'none',
    });
    if (bm.width !== im.naturalWidth || bm.height !== im.naturalHeight) {
      bm.close();
      throw new Error('size');
    }
    return bm;
  }
  // the textures of one round, in their order: hoch(i, up) calls up() with the unpacked picture in place
  function reihe(list) {
    const P = new Array(list.length),
      quelle = new Set();
    let k = 0;
    const voraus = i => {
      for (; k < list.length && k <= i + VOR; k++) {
        const t = list[k];
        if (!geht(t) || quelle.has(t.source)) continue; // (several textures of one picture go up once)
        quelle.add(t.source);
        P[k] = auspacken(t).catch(() => {
          S.fehler++;
          return null;
        });
      }
    };
    return async (i, up) => {
      voraus(i);
      const bm = P[i] ? await P[i] : null;
      P[i] = null;
      if (!bm) return up();
      const q = list[i].source,
        im = q.data;
      q.data = bm;
      try {
        up();
        S.n++;
      } finally {
        q.data = im;
        bm.close();
      }
    };
  }
  // textures nobody waits for: one after another in the background, each when darf() says the page has nothing better to do
  function nach(list, up, darf) {
    const hoch = reihe(list);
    let i = 0;
    S.nach = list.length;
    const weiter = async () => {
      if (i >= list.length) return;
      if (darf()) {
        const t = list[i];
        try {
          await hoch(i, () => up(t));
        } catch (e) {}
        i++;
        S.nach = list.length - i;
      }
      setTimeout(weiter, 130);
    };
    setTimeout(weiter, 3000);
  }
  // natur-start: on a first visit the pictures' files are fetched while the modules run. The browser asks for the file of an <img> only when the program takes a breath, and that is after the
  // last module, five seconds later; until then the line lay idle. A helper beside the page asks for each file as soon as its name is known, and the <img> finds it in the browser's store.
  // Eight at a time, and it goes home with the last module: what it has begun by then the <img> asks for itself, and a browser that does not see that it is the same file (Safari) loads no
  // more than those eight twice. (later visits have the files: core/assets.js says when; ?novoraus: never)
  const HOLER =
    'let n=0;const L=[],los=()=>{while(n<8&&L.length){n++;fetch(L.shift()).then(r=>r.arrayBuffer()).catch(()=>0).then(()=>{n--;los()})}};onmessage=e=>{L.push(e.data);los()}';
  let holer = null;
  function voraus(url) {
    if (!S.voraus || /^(data|blob):/.test(url)) return;
    try {
      if (!holer) holer = new Worker(URL.createObjectURL(new Blob([HOLER], { type: 'text/javascript' })));
      holer.postMessage(new URL(url, document.baseURI).href);
      S.geholt++;
    } catch (e) {
      S.voraus = false;
    }
  }
  function vorausEnde() {
    S.voraus = false;
    if (holer) holer.terminate();
    holer = null;
  }
  return { reihe, nach, geht, voraus, vorausEnde, HOLER, S };
})();
window.LADEBILDER = LADEBILDER; // tests
