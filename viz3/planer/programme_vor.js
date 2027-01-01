// planer: the drawing programs every garden needs are made while somebody is still on the map (docs/planer/tempo.md, „Zeichenprogramme unter Windows“).
// Windows translates a garden's programs for seconds before its first picture, and nine of the twelve it waits for are the same in every garden, letter for letter. A browser of the
// Chromium family keeps what it has translated as long as it is open, for every page – if the text is the same and the graphics context was asked for the same extensions. So a worker of
// the first page hands the texts of programme.json (tools/planer/programme.py) to the driver, the dearest first, a few at a time; the garden then finds them: 20 ms instead of 400 each.
//   PROGRAMMEVOR.bald()    begins when the page has come to rest, once; harmless to call again     PROGRAMMEVOR.stand   { los, da, gut, alle, ms, warum } (tests)
// ?ohneprogramme switches it off; ?programme=an: also without a graphics card (tests)
export const PROGRAMMEVOR = (() => {
  const S = { los: false, fertig: false, da: 0, gut: 0, alle: 0, ms: 0, warum: '' };
  // (the next two are handed to the worker as text: they use nothing from outside)
  // the list: e the extensions, z every line that occurs, p per program its two texts as pieces of z (from, how many, …) and the places of its attributes
  function lies(J) {
    const t = T => {
      const a = [];
      for (let i = 0; i < T.length; i += 2) a.push(...J.z.slice(T[i], T[i] + T[i + 1]));
      return a.join('\n');
    };
    return { E: J.e, L: J.p.map(([v, f, b]) => [t(v), t(f), b]) };
  }
  async function mache(gl, L, E, zugleich, pause) {
    const COMPLETION_STATUS = 0x91b1,
      offen = new Set();
    let i = 0,
      da = 0,
      gut = 0;
    for (const e of E) gl.getExtension(e);
    while ((i < L.length || offen.size) && !gl.isContextLost()) {
      while (i < L.length && offen.size < zugleich) {
        const [v, f, b] = L[i++],
          p = gl.createProgram();
        for (const [art, text] of [
          [gl.VERTEX_SHADER, v],
          [gl.FRAGMENT_SHADER, f],
        ]) {
          const s = gl.createShader(art);
          gl.shaderSource(s, text);
          gl.compileShader(s);
          gl.attachShader(p, s);
          gl.deleteShader(s);
        }
        for (const [platz, name] of b) gl.bindAttribLocation(p, platz, name);
        gl.linkProgram(p);
        offen.add(p);
      }
      gl.flush();
      await new Promise(r => setTimeout(r, pause));
      for (const p of offen) {
        if (gl.getProgramParameter(p, COMPLETION_STATUS) === false) continue;
        // (only a program somebody has looked at is kept for the next page)
        if (gl.getProgramParameter(p, gl.LINK_STATUS)) gut++;
        da++;
        offen.delete(p);
        gl.deleteProgram(p);
      }
    }
    return { da, gut };
  }
  // how many at a time; 0: not here. Measured on Windows with Chrome alone, so no other family of browsers; the garden of a phone and the simple view (boot/ohne_3d.js) have other texts, and
  // two cores are busy with the page itself
  function darf({ marken, mobil, finger, kerne, sparen, einfach, suche }) {
    if (!marken || mobil || finger || sparen || einfach || /[?&]ohneprogramme\b/.test(suche)) return 0;
    return kerne < 4 ? 0 : Math.min(3, 1 + Math.floor(kerne / 4));
  }
  function gemerkt() {
    try {
      return !!localStorage.getItem('gp-einfach-v1');
    } catch (e) {
      return false;
    }
  }
  function lage() {
    const n = navigator,
      u = n.userAgentData,
      c = n.connection || {};
    return {
      marken: u && u.brands && u.brands.some(b => b.brand === 'Chromium') ? u.brands : null,
      mobil: !!(u && u.mobile),
      finger: !matchMedia('(pointer: fine)').matches,
      kerne: n.hardwareConcurrency || 0,
      sparen: !!c.saveData || /2g$/.test(c.effectiveType || ''),
      einfach: gemerkt(),
      suche: location.search,
    };
  }
  const HELFER = `onmessage = async ({ data: [adresse, zugleich, immer] }) => {
    const t0 = performance.now(), ende = q => postMessage(Object.assign({ fertig: true, ms: Math.round(performance.now() - t0) }, q));
    try {
      const gl = new OffscreenCanvas(8, 8).getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
      if (!gl) return ende({ warum: 'no graphics' });
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      if (!immer && (!gl.getExtension('KHR_parallel_shader_compile') || /swiftshader|basic render|llvmpipe|softpipe|software/i.test(String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER))))) return ende({ warum: 'no graphics card' });
      const r = await fetch(adresse, { priority: 'low' });
      if (!r.ok) return ende({ warum: 'no list' });
      const { E, L } = (${lies})(await r.json());
      postMessage({ alle: L.length });
      ende(await (${mache})(gl, L, E, zugleich, 25));
      const weg = gl.getExtension('WEBGL_lose_context');
      if (weg) weg.loseContext();
    } catch (e) { ende({ warum: String(e) }); }
  };`;
  function los() {
    if (S.los) return;
    S.los = true;
    const immer = /[?&]programme=an\b/.test(location.search),
      zugleich = darf(lage()) || (immer ? 2 : 0);
    if (!zugleich) return void Object.assign(S, { fertig: true, warum: 'not here' });
    try {
      const u = URL.createObjectURL(new Blob([HELFER], { type: 'text/javascript' })),
        w = new Worker(u),
        weg = () => w.terminate(); // (whoever opens his garden now needs the cores for it)
      addEventListener('pagehide', weg, { once: true });
      w.onmessage = ({ data }) => {
        Object.assign(S, data);
        if (!S.fertig) return;
        removeEventListener('pagehide', weg);
        w.terminate();
        URL.revokeObjectURL(u);
      };
      w.onerror = e => Object.assign(S, { fertig: true, warum: String(e.message || e) });
      w.postMessage([new URL('programme.json', document.baseURI).href, zugleich, immer]);
    } catch (e) {
      Object.assign(S, { fertig: true, warum: String(e) });
    }
  }
  // (soon: whoever knows his garden opens it after two seconds)
  function bald() {
    const ruhe = () => setTimeout(() => (window.requestIdleCallback || (f => f()))(los, { timeout: 4000 }), 300);
    if (document.readyState === 'complete') ruhe();
    else addEventListener('load', ruhe, { once: true });
  }
  return { bald, los, lies, mache, darf, stand: S };
})();
if (globalThis.window) window.PROGRAMMEVOR = PROGRAMMEVOR;
