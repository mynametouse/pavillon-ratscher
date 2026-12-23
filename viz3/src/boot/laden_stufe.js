// ===================== LADESTUFE: the graphics card is tested once, not at every start (natur-laden, 23.12.2026) =====================
// At the end of loading the page times a few pictures and picks the quality tier from them (render/render.js prepareGPU). The answer is the same
// every time on the same machine, but it was asked at every visit – and until it was known everything was prepared for the highest tier: the
// first picture in full size with the large shadow map, thrown away a moment later. Now the answer is kept (pav-stufe-v1) and holds from the
// first line on, as long as the graphics card, the screen's density and roughly the size of the window are the same: two weeks for „hoch“, three
// days for a lower tier (it may have been a bad moment: another program at work, the battery). A tier chosen by hand (pav-tier) stands above
// it, as before; ?stufe=neu tests again at once.
import { SAVE } from '../core/save.js';
export const LADESTUFE = (() => {
  const KEY = 'pav-stufe-v1',
    TAG = 86400e3,
    FRIST = { hoch: 14 * TAG, mittel: 3 * TAG, schnell: 3 * TAG };
  // does a kept answer hold for this machine now? (e: what was kept, h: { gl, dpr, px }, t: now)
  function gilt(e, h, t) {
    if (!e || !FRIST[e.tier] || !h.gl || e.gl !== h.gl || e.dpr !== h.dpr) return false;
    if (!(e.ms > 0) || !(e.at <= t) || t - e.at > FRIST[e.tier]) return false;
    const k = h.px / e.px;
    return k > 0.7 && k < 1.35;
  }
  // this machine: the graphics card's name, the screen's density, the window's pixels
  function hier(R) {
    let gl = '';
    try {
      const c = R.getContext(),
        d = c.getExtension('WEBGL_debug_renderer_info');
      gl = String((d && c.getParameter(d.UNMASKED_RENDERER_WEBGL)) || c.getParameter(c.RENDERER) || '');
    } catch (e) {}
    return { gl: gl.slice(0, 120), dpr: window.devicePixelRatio || 1, px: window.innerWidth * window.innerHeight };
  }
  let H = null;
  function lies(R) {
    H = hier(R);
    if (/[?&]stufe=neu/.test(location.search)) return null;
    let e = null;
    try {
      e = JSON.parse(SAVE.raw(KEY) || 'null');
    } catch (x) {}
    return gilt(e, H, Date.now()) ? { tier: e.tier, ms: e.ms } : null;
  }
  function merke(tier, ms) {
    if (!H || !H.gl || !FRIST[tier] || !(ms > 0)) return;
    try {
      SAVE.setRaw(KEY, JSON.stringify({ tier, ms: Math.max(1, Math.round(ms)), at: Date.now(), ...H }));
    } catch (e) {}
  }
  return { gilt, lies, merke, FRIST };
})();
