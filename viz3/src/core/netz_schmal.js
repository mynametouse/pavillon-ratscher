// ===================== V63: rows of numbers in a narrower form (NETZSCHMAL) =====================
// A net says of every corner where it is, which way it faces, which place of a picture it shows and what colour it has: eleven numbers of four bytes each. Only the first three need that
// much. A direction is told by three signed bytes (to a quarter of a degree), a colour by three bytes, a place in a picture by two numbers of two bytes; four corners then take the room of
// one and a half. Nothing here knows of graphics: core/netz_leicht.js uses it on phones, for what goes to the graphics card and for what lies in the page and waits to be seen.
//   .form(role, a, k)      how a row for the graphics card may be kept (a: Float32Array, k numbers a corner) → { n: name, k: numbers a corner, T, gl, norm, schritt: bytes a corner } or null: as it is
//   .packe(a, k, f)        the narrow row             .auf(p, k, f, n)   n numbers again (Float32Array)
//   .schlaf(a, k)          a row that only waits: two bytes a number between the lowest and the highest of each kind → { p, lo, hi, k } or null
//   .wach(s)               … → Float32Array
import * as THREE from 'three';
export const NETZSCHMAL = (() => {
  const { toHalfFloat, fromHalfFloat } = THREE.DataUtils,
    zahl = new Float32Array(1),
    bits = new Uint32Array(zahl.buffer);
  // (three cuts the last places off; half a step added, and it is the nearest one)
  const halb = v => {
    zahl[0] = v;
    bits[0] += 0x1000;
    return toHalfFloat(zahl[0]);
  };
  // (the numbers of the graphics language: BYTE, UNSIGNED_BYTE, SHORT, UNSIGNED_SHORT, HALF_FLOAT)
  const F = {
    richtung: { n: 'richtung', T: Int8Array, k: 4, mal: 127, gl: 0x1400, norm: true, schritt: 4 },
    byte: { n: 'byte', T: Uint8Array, k: 4, mal: 255, gl: 0x1401, norm: true, schritt: 4 },
    ort: { n: 'ort', T: Uint16Array, k: 2, mal: 65535, gl: 0x1403, norm: true, schritt: 4 },
    ortpm: { n: 'ortpm', T: Int16Array, k: 2, mal: 32767, gl: 0x1402, norm: true, schritt: 4 },
    halb2: { n: 'halb2', T: Uint16Array, k: 2, mal: 0, gl: 0x140b, norm: false, schritt: 4 },
    halb4: { n: 'halb4', T: Uint16Array, k: 4, mal: 0, gl: 0x140b, norm: false, schritt: 8 },
  };
  function spanne(a) {
    let lo = Infinity,
      hi = -Infinity;
    for (let i = 0; i < a.length; i++) {
      const v = a[i];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
      if (v !== v) return [-Infinity, Infinity]; // (not a number: nothing for us)
    }
    return [lo, hi];
  }
  function form(rolle, a, k) {
    if (!(a instanceof Float32Array) || !a.length || a.length % k) return null;
    const r = /^uv\d?$/.test(rolle) ? 'uv' : rolle;
    if (!(
      (r === 'normal' && k === 3) ||
      (r === 'color' && k === 3) ||
      (r === 'uv' && k === 2) ||
      (r === 'aRM' && k === 2) ||
      (r === 'karte' && k === 4)
    ))
      return null;
    const [lo, hi] = spanne(a),
      in01 = lo >= 0 && hi <= 1.00001,
      in11 = lo >= -1.00001 && hi <= 1.00001;
    if (r === 'normal') return in11 ? F.richtung : null;
    if (r === 'aRM') return in01 ? F.byte : null;
    if (r === 'color') return in01 ? F.byte : lo > -8 && hi < 8 ? F.halb4 : null;
    if (r === 'karte') return lo > -16 && hi < 16 ? F.halb4 : null;
    // (a place beyond the second repetition of a picture would be told a pixel or more beside)
    return in01 ? F.ort : in11 ? F.ortpm : lo >= -2 && hi <= 2 ? F.halb2 : null;
  }
  function packe(a, k, f) {
    const n = a.length / k,
      p = new f.T(n * f.k),
      m = f.mal,
      lo = f.T === Int8Array || f.T === Int16Array ? -m : 0;
    for (let i = 0, o = 0; i < a.length; i += k, o += f.k)
      for (let j = 0; j < k; j++) {
        const v = a[i + j];
        p[o + j] = m ? Math.max(lo, Math.min(m, Math.round(v * m))) : halb(v);
      }
    return p;
  }
  function auf(p, k, f, n) {
    const a = new Float32Array(n),
      m = f.mal;
    for (let i = 0, o = 0; i < n; i += k, o += f.k)
      for (let j = 0; j < k; j++) a[i + j] = m ? p[o + j] / m : fromHalfFloat(p[o + j]);
    return a;
  }
  // (corners farther apart than forty metres would move by more than a third of a millimetre)
  function schlaf(a, k, weit = 40) {
    if (!(a instanceof Float32Array) || !a.length || a.length % k) return null;
    const lo = new Float64Array(k).fill(Infinity),
      hi = new Float64Array(k).fill(-Infinity);
    for (let i = 0; i < a.length; i += k)
      for (let j = 0; j < k; j++) {
        const v = a[i + j];
        if (!(Math.abs(v) < 1e6)) return null;
        if (v < lo[j]) lo[j] = v;
        if (v > hi[j]) hi[j] = v;
      }
    for (let j = 0; j < k; j++) if (hi[j] - lo[j] > weit) return null;
    const p = new Uint16Array(a.length);
    for (let j = 0; j < k; j++) {
      const l = lo[j],
        m = hi[j] > l ? 65535 / (hi[j] - l) : 0;
      for (let i = j; i < a.length; i += k) p[i] = Math.round((a[i] - l) * m);
    }
    return { p, lo, hi, k };
  }
  function wach({ p, lo, hi, k }) {
    const a = new Float32Array(p.length);
    for (let j = 0; j < k; j++) {
      const l = lo[j],
        m = (hi[j] - l) / 65535;
      for (let i = j; i < a.length; i += k) a[i] = p[i] === 65535 ? hi[j] : l + p[i] * m;
    }
    return a;
  }
  return { F, form, packe, auf, schlaf, wach };
})();
