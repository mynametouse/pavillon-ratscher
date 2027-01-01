// ===================== planer/ladegewicht: what stood there a moment ago is not worked out again (GBBEHALTEN) =====================
// „Rückgängig“ of a garden laid over another, „Wiederholen“, a second draft and back: the same things once more, and the page stood still for one to three seconds (1 January 2027) –
// every bed and every hedge was worked out anew, twice: for the garden and for the plan. What a build is (GBBAU.build) hangs on its type and its options only, so the plan
// (gb_modus.js built) puts away what goes and looks here first.
//   K = GBBEHALTEN.neu(mb)      keeps up to so many megabytes, the oldest goes first; 0: nothing
//   K.leg(key, B)               key: type|options. Nobody holds this build any more
//   K.nimm(key)                 → it, and it is given once: two things alike have a build each
//   K.stand                     { n, mb }
export const GBBEHALTEN = (() => {
  // (a loose thing asks for its model, what stands at the brook asks for the brook: they are not the same again for sure, and built in no time)
  const FREMD = /^(ding|ufer[^|]*)\|/;
  // (most of it are ready triangles; a plant in a list counts as a hundred bytes. A garden of a hundred things: 30 to 40 MB)
  const last = B => {
    let n = 0;
    for (const p of B.parts || [])
      for (const v of Object.values(p))
        if (Array.isArray(v)) n += v.length * (typeof v[0] === 'number' ? 8 : 100);
        else if (ArrayBuffer.isView(v)) n += v.byteLength;
        else if (v && typeof v === 'object')
          for (const w of Object.values(v)) if (ArrayBuffer.isView(w)) n += w.byteLength;
    return n / 1e6;
  };
  function neu(mb) {
    const L = []; // [key, build, megabytes], the oldest first
    let summe = 0;
    return {
      leg(key, B) {
        const g = B && mb && !FREMD.test(key) ? last(B) : Infinity;
        if (g > mb) return;
        L.push([key, B, g]);
        summe += g;
        while (summe > mb) summe -= L.shift()[2];
      },
      nimm(key) {
        const i = L.findLastIndex(q => q[0] === key);
        if (i < 0) return undefined;
        const q = L.splice(i, 1)[0];
        summe = L.length ? summe - q[2] : 0;
        return q[1];
      },
      get stand() {
        return { n: L.length, mb: Math.round(summe * 10) / 10 };
      },
    };
  }
  return { neu };
})();
