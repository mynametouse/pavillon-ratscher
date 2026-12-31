// planer: the garden's files come while somebody is still on the map (docs/planer/tempo.md). The 3D garden waits for some 18 MB before its first picture; whoever looks at his border and
// at what was found meanwhile gives them the time. Here they are only put into the browser's cache: the program, then what every garden needs (vorrat.txt → vorrat.json, bauen3d.py), two
// at a time and behind everything the map asks for. Not where somebody counts his megabytes (data saver, a very slow line).
// Of a picture that is there in a lighter version it fetches the one the garden will ask for on this device (leicht.js): others would be fetched for nothing.
//   VORHOLEN.los()      begins, once; harmless to call again          VORHOLEN.stand      { los, alle, da, fehlt, was: the addresses } (tests)
import { leicht } from './leicht.js';
export const VORHOLEN = (() => {
  const S = { los: false, alle: 0, da: 0, fehlt: 0, was: [] };
  const sparsam = () => {
    const c = navigator.connection || {};
    return !!c.saveData || /2g$/.test(c.effectiveType || '');
  };
  // (read to its end and thrown away, piece by piece: what is wanted is the copy in the cache, not twelve megabytes in the memory of a phone)
  async function hole(u) {
    try {
      const r = await fetch(u, { priority: 'low', credentials: 'same-origin' });
      if (!r.ok) throw Error(r.status);
      const l = r.body && r.body.getReader();
      if (!l) return void (await r.arrayBuffer());
      while (!(await l.read()).done);
      S.da++;
    } catch (e) {
      S.fehlt++;
    }
  }
  async function los() {
    if (S.los || sparsam()) return;
    S.los = true;
    try {
      const wo = new URL('vorrat.json', document.baseURI),
        lies = u => fetch(new URL(u, wo), { priority: 'low' }).then(r => r.json()),
        [V, D] = await Promise.all([lies('vorrat.json'), lies('leicht/liste.json').catch(() => ({}))]),
        B = leicht(D);
      await B.bereit;
      // (a line for one kind of device only: [path, 'laptop' | 'handy']; the ground of a phone takes the smallest there is, core/detail.js)
      const L = V.filter(p => typeof p === 'string' || (p[1] === 'handy') === B.klein)
        .map(p => (typeof p === 'string' ? p : p[0]))
        .map(p => new URL(B.fuer(p, B.klein ? 2 : 0) || p, wo).href);
      S.was = [...L];
      S.alle = L.length;
      const reihe = async () => {
        while (L.length) await hole(L.shift());
      };
      await Promise.all([reihe(), reihe()]);
    } catch (e) {
      // (without it the garden loads as it always did)
    }
  }
  return { los, stand: S };
})();
