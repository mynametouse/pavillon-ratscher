// ===================== planer: a shelf that has been drawn stays in the browser (ENTWLAGER, pure) =====================
// Some sixteen gardens drawn for one plot are six to thirteen seconds of work for a laptop, up to a minute on a large plot or a slope, and as long as plot, wishes, plants and program stay
// the same they come out the same. So the worker that draws them (lazy/entwurf.js) puts them away, and at the next visit it hands them out instead. A store of its own, gp-plaene; nothing
// is lost when it goes (grund/ablage/ablage.js vergiss: when a garden is taken off this device).
//   await ENTWLAGER.marke(…)   → what the gardens depend on, all of it, as one short word
//   await ENTWLAGER.leg(mark, [i, n], { karten, reihe, preise })   → true: part i of n is there now (each worker puts away what it has drawn itself)
//   await ENTWLAGER.hole(mark)   → { karten, reihe, preise } from all parts, null: it is not there, or not all of it
// (packed, a shelf is 70 to 400 kB. What is packed is text: a −0 comes back as 0, and nothing that is built from it differs)
export const ENTWLAGER = (() => {
  const NAME = 'gp-plaene',
    VIELE = 8, // so many shelves: a few gardens with one or two wishes each
    ort = k => 'https://plaene.invalid/' + k,
    mark = url => url.split('/').at(-2);
  // (null: a private window, cookies blocked, a browser that cannot pack)
  async function auf() {
    try {
      return globalThis.caches && globalThis.CompressionStream ? await caches.open(NAME) : null;
    } catch (e) {
      return null;
    }
  }
  async function marke(...L) {
    const b = new TextEncoder().encode(JSON.stringify(L));
    return [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))]
      .map(z => z.toString(16).padStart(2, '0'))
      .join('');
  }
  const durch = (b, wie) => new Response(b.pipeThrough(wie));
  async function leg(k, [i, n], was) {
    const L = await auf();
    if (!L) return false;
    try {
      const b = await durch(new Blob([JSON.stringify(was)]).stream(), new CompressionStream('gzip')).arrayBuffer();
      await L.put(ort(`${k}/${i}-${n}`), new Response(b));
      const alle = (await L.keys()).map(q => q.url),
        M = [...new Set(alle.map(mark))].slice(0, -VIELE);
      for (const url of alle) if (M.includes(mark(url))) await L.delete(url);
      return true;
    } catch (e) {
      return false; // (full)
    }
  }
  async function hole(k) {
    const L = await auf();
    try {
      const T = L ? (await L.keys()).map(q => q.url).filter(url => mark(url) === k) : [],
        // (drawn twice by a different number of workers: any whole set will do)
        n = T.map(url => +url.split('-').pop()).find(n => T.filter(url => url.endsWith('-' + n)).length === n);
      if (!n) return null;
      const A = await Promise.all(
        Array.from({ length: n }, async (_, i) => durch((await L.match(ort(`${k}/${i}-${n}`))).body, new DecompressionStream('gzip')).json()) // prettier-ignore
      );
      return {
        karten: A.flatMap(q => q.karten),
        reihe: A[0].reihe,
        preise: Object.assign({}, ...A.map(q => q.preise)),
      };
    } catch (e) {
      return null;
    }
  }
  return { NAME, VIELE, marke, leg, hole };
})();
