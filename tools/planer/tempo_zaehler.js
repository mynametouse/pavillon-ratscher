// tempo_zaehler.js – put into the page before its own scripts by tempo.py (docs/planer/tempo.md): counts at the graphics' own door what the 3D garden asks for, so that
// the numbers hold on a machine without a graphics card too. window.TEMPO:
//   leer       true: the commands that cost pixels do nothing, everything the page does for them stays (counting is quick, the page's own time is not disturbed)
//   speicher() → MB of textures, render targets, buffers on the card, and the largest of them        ziele()   → { 'width×height': [calls, triangles] } since the last call
// The card calls itself what the office laptop's does (render/render.js GLINFO decides by the name), and it makes shader programs beside the page like Chrome on
// Windows (KHR_parallel_shader_compile): PROGRAMM_MS each, four at a time.
//   gewartet   programs the page looked into before they were done: a real driver lets it stand still until then
(() => {
  const P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
  if (!P) return;
  const O = Object.assign(
      {
        leer: true,
        karte:
          "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)",
        programmMs: 300,
      },
      window.TEMPO_OPT || {},
    ),
    alt = {},
    huelle = (n, f) => {
      alt[n] = P[n];
      if (alt[n]) P[n] = f;
    },
    ruf = (n, gl, a) => alt[n].apply(gl, a);
  // ---- the card
  if (O.karte)
    huelle("getParameter", function (p) {
      return p === 37446 ? O.karte : ruf("getParameter", this, [p]);
    });
  if (O.programmMs) {
    const T = new WeakMap(),
      ZU_FRUEH = new WeakSet(),
      frei = [0, 0, 0, 0],
      FERTIG = 0x91b1;
    huelle("getExtension", function (n) {
      return n === "KHR_parallel_shader_compile"
        ? { COMPLETION_STATUS_KHR: FERTIG }
        : ruf("getExtension", this, [n]);
    });
    huelle("linkProgram", function (p) {
      const t = performance.now(),
        i = frei.indexOf(Math.min(...frei));
      T.set(p, (frei[i] = Math.max(frei[i], t) + O.programmMs));
      Z.programme++;
      return ruf("linkProgram", this, [p]);
    });
    huelle("getProgramParameter", function (p, k) {
      const da = performance.now() >= (T.get(p) || 0);
      if (k === FERTIG) return da;
      if (!da && !ZU_FRUEH.has(p)) (ZU_FRUEH.add(p), Z.gewartet++);
      return ruf("getProgramParameter", this, [p, k]);
    });
  }
  // ---- what lies on the card: every texture, render target, buffer with its bytes
  const Z = (window.TEMPO = {
      leer: O.leer,
      programme: 0,
      gewartet: 0,
      aufrufe: 0,
      dreiecke: 0,
      striche: 0,
      weich: 0,
    }),
    TEX = new Map(), // texture → { L: Map(target|level → bytes), w, h, d, fmt }
    PUF = new Map(),
    RB = new Map(),
    geb = new Map(), // unit|target → texture
    bufGeb = new Map();
  let einheit = 0,
    rbGeb = null;
  const bpp = (f) =>
    ({
      0x8058: 4,
      0x8c43: 4,
      0x8051: 4,
      0x8c41: 4,
      0x881a: 8,
      0x8814: 16,
      0x881b: 8,
      0x8229: 1,
      0x822b: 2,
      0x822d: 2,
      0x822f: 4,
      0x822e: 4,
      0x8230: 8,
      0x8c3a: 4,
      0x8c3d: 4,
      0x81a5: 2,
      0x81a6: 4,
      0x88f0: 4,
      0x8cac: 4,
      0x8cad: 8,
      0x8056: 2,
      0x8057: 2,
      0x8d62: 2,
      0x8059: 4,
      0x8232: 1,
      0x8236: 4,
      0x8d8e: 4,
      0x8d7c: 4,
      0x8d70: 16,
      0x8d82: 16,
    })[f] || 4;
  const ziel = (t) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t),
    satz = (t) => {
      const x = geb.get(einheit + "|" + ziel(t));
      if (!x) return null;
      let r = TEX.get(x);
      if (!r)
        TEX.set(x, (r = { L: new Map(), w: 0, h: 0, d: 1, fmt: 0, k: 1 }));
      return r;
    },
    stufen = (r, n, fmt, w, h, d, flach) => {
      const b = bpp(fmt),
        k = r.k;
      r.L.clear();
      Object.assign(r, { w, h, d, fmt });
      for (let l = 0; l < n; l++)
        r.L.set(
          "s" + l,
          Math.max(1, w >> l) *
            Math.max(1, h >> l) *
            (flach ? d : Math.max(1, d >> l)) *
            b *
            k,
        );
    };
  huelle("activeTexture", function (u) {
    einheit = u - 0x84c0;
    return ruf("activeTexture", this, [u]);
  });
  huelle("bindTexture", function (t, x) {
    geb.set(einheit + "|" + t, x);
    return ruf("bindTexture", this, [t, x]);
  });
  huelle("deleteTexture", function (x) {
    TEX.delete(x);
    return ruf("deleteTexture", this, [x]);
  });
  huelle("texStorage2D", function (t, n, f, w, h) {
    const r = satz(t);
    if (r) {
      r.k = t === 0x8513 ? 6 : 1;
      stufen(r, n, f, w, h, 1, true);
    }
    return ruf("texStorage2D", this, arguments);
  });
  huelle("texStorage3D", function (t, n, f, w, h, d) {
    const r = satz(t);
    if (r) stufen(r, n, f, w, h, d, t === 0x8c1a);
    return ruf("texStorage3D", this, arguments);
  });
  const FMT = {
    0x1903: 1,
    0x8227: 2,
    0x1907: 3,
    0x1908: 4,
    0x1909: 1,
    0x190a: 2,
    0x1906: 1,
    0x1902: 4,
    0x84f9: 4,
  };
  huelle("texImage2D", function (t, l, f, ...a) {
    const r = satz(t);
    if (r) {
      const src = a.length < 5 ? a[2] : null,
        w = src ? src.videoWidth || src.naturalWidth || src.width || 0 : a[0],
        h = src
          ? src.videoHeight || src.naturalHeight || src.height || 0
          : a[1];
      if (l === 0) Object.assign(r, { w, h, d: 1, fmt: f });
      r.L.set(t + "|" + l, w * h * (FMT[f] || bpp(f)));
    }
    return ruf("texImage2D", this, arguments);
  });
  huelle("texImage3D", function (t, l, f, w, h, d) {
    const r = satz(t);
    if (r) {
      if (l === 0) Object.assign(r, { w, h, d, fmt: f });
      r.L.set(t + "|" + l, w * h * d * (FMT[f] || bpp(f)));
    }
    return ruf("texImage3D", this, arguments);
  });
  for (const n of ["compressedTexImage2D", "compressedTexImage3D"])
    huelle(n, function (t, l, f, w, h) {
      const r = satz(t),
        d = arguments[arguments.length - 1];
      if (r) {
        if (l === 0) Object.assign(r, { w, h, fmt: f });
        r.L.set(t + "|" + l, (d && d.byteLength) || 0);
      }
      return ruf(n, this, arguments);
    });
  huelle("generateMipmap", function (t) {
    const r = satz(t);
    if (r && ![...r.L.keys()].some((k) => String(k).startsWith("s")))
      for (const [k, b] of [...r.L])
        if (String(k).endsWith("|0")) r.L.set(k + "m", b / 3);
    return ruf("generateMipmap", this, arguments);
  });
  huelle("bindBuffer", function (t, b) {
    bufGeb.set(t, b);
    return ruf("bindBuffer", this, arguments);
  });
  huelle("bufferData", function (t, d) {
    const b = bufGeb.get(t);
    if (b) PUF.set(b, typeof d === "number" ? d : d ? d.byteLength : 0);
    return ruf("bufferData", this, arguments);
  });
  huelle("deleteBuffer", function (b) {
    PUF.delete(b);
    return ruf("deleteBuffer", this, arguments);
  });
  huelle("bindRenderbuffer", function (t, b) {
    rbGeb = b;
    return ruf("bindRenderbuffer", this, arguments);
  });
  huelle("renderbufferStorage", function (t, f, w, h) {
    if (rbGeb) RB.set(rbGeb, { b: w * h * bpp(f), w, h });
    return ruf("renderbufferStorage", this, arguments);
  });
  huelle("renderbufferStorageMultisample", function (t, n, f, w, h) {
    if (rbGeb) RB.set(rbGeb, { b: w * h * bpp(f) * Math.max(1, n), w, h });
    return ruf("renderbufferStorageMultisample", this, arguments);
  });
  huelle("deleteRenderbuffer", function (b) {
    RB.delete(b);
    return ruf("deleteRenderbuffer", this, arguments);
  });
  // render targets are textures that something is drawn into
  const ZIELTEX = new WeakSet();
  huelle("framebufferTexture2D", function (t, a, tt, x) {
    if (x) ZIELTEX.add(x);
    return ruf("framebufferTexture2D", this, arguments);
  });
  huelle("framebufferTextureLayer", function (t, a, x) {
    if (x) ZIELTEX.add(x);
    return ruf("framebufferTextureLayer", this, arguments);
  });
  // ---- what is drawn, by the size of what it is drawn into
  let VP = "",
    ZIELE = {};
  huelle("viewport", function (x, y, w, h) {
    VP = w + "×" + h;
    return ruf("viewport", this, arguments);
  });
  const zaehle = (mode, n, inst) => {
    const d =
        mode === 4
          ? (n / 3) * inst
          : mode === 5 || mode === 6
            ? Math.max(0, n - 2) * inst
            : 0,
      q = (ZIELE[VP] ??= [0, 0]);
    q[0]++;
    q[1] += d;
    Z.aufrufe++;
    Z.dreiecke += d;
  };
  const MAL = {
    drawElements: (a) => zaehle(a[0], a[1], 1),
    drawRangeElements: (a) => zaehle(a[0], a[3], 1),
    drawArrays: (a) => zaehle(a[0], a[2], 1),
    drawElementsInstanced: (a) => zaehle(a[0], a[1], a[4]),
    drawArraysInstanced: (a) => zaehle(a[0], a[2], a[3]),
  };
  for (const n in MAL)
    huelle(n, function () {
      MAL[n](arguments);
      if (!Z.leer) return ruf(n, this, arguments);
    });
  for (const n of [
    "clear",
    "clearBufferfv",
    "clearBufferfi",
    "blitFramebuffer",
  ])
    huelle(n, function () {
      if (!Z.leer) return ruf(n, this, arguments);
    });
  const mb = (b) => Math.round(b / 1e4) / 100,
    summe = (L) => L.reduce((s, x) => s + x, 0),
    gross = (r) => summe([...r.L.values()]);
  Z.texBytes = (x) => (TEX.has(x) ? gross(TEX.get(x)) : 0);
  Z.speicher = () => {
    const T = [...TEX].map(([x, r]) => ({
      b: gross(r),
      r,
      ziel: ZIELTEX.has(x),
    }));
    return {
      texturen: mb(summe(T.filter((t) => !t.ziel).map((t) => t.b))),
      nTexturen: T.filter((t) => !t.ziel && t.b).length,
      ziele: mb(
        summe(T.filter((t) => t.ziel).map((t) => t.b)) +
          summe([...RB.values()].map((r) => r.b)),
      ),
      puffer: mb(summe([...PUF.values()])),
      nPuffer: PUF.size,
      groessteZiele: T.filter((t) => t.ziel)
        .sort((a, b) => b.b - a.b)
        .slice(0, 14)
        .map((t) => [
          `${t.r.w}×${t.r.h}${t.r.d > 1 ? "×" + t.r.d : ""}`,
          mb(t.b),
        ]),
    };
  };
  // pictures the page paints itself: rectangles one by one, and how many megapixels go through a blur (it works on all that is not clipped away)
  const C2 = CanvasRenderingContext2D.prototype,
    rechteck = C2.fillRect;
  C2.fillRect = function (...a) {
    Z.striche++;
    return rechteck.apply(this, a);
  };
  for (const n of ["fill", "stroke", "drawImage"]) {
    const f = C2[n];
    C2[n] = function (...a) {
      if (this.filter && this.filter !== "none" && !this.eng)
        Z.weich += (this.canvas.width * this.canvas.height) / 1e6;
      return f.apply(this, a);
    };
  }
  const klemme = C2.clip,
    frei = C2.restore;
  C2.clip = function (...a) {
    this.eng = true;
    return klemme.apply(this, a);
  };
  C2.restore = function () {
    this.eng = false;
    return frei.call(this);
  };
  Z.ziele = () => {
    const q = ZIELE;
    ZIELE = {};
    return q;
  };
})();
