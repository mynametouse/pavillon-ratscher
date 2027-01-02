// ===================== planer, map: a photo that only comes in tiles (KACHELFOTO) =====================
// The photo services of the German states cut out the very piece that is wanted. Italy's (AGEA, docs/planer/karte.md, „Sizilien“) hands out tiles of 256 pixels and nothing else. Here a piece of such
// a photo has an address like any other, and who fetches it through this module gets one picture, put together from the tiles it lies on. So the store of answers (daten/dienstlager.js) keeps it as one,
// and nobody else has to know how it came about.
//   KACHELFOTO.adresse(folder of the tiles, its finest level, [w, s, e, n] in EPSG:3857, [width, height]) → address
//   await KACHELFOTO.holen(address, { signal, … }) → Response        as fetch, for every address. One of ours: a JPEG, or a PNG with holes where the photo has some. One tile that does not come: none of it
//   KACHELFOTO.ueber(net) → the same through another fetch
//   KACHELFOTO.teile(address) → { b, h, teile: [{ url, x, y }], feld: [x, y, width, height] } | null       pure: which tiles, where each lies beside the others (pixels), and the piece of that which is wanted
export const KACHELFOTO = (() => {
  const HALB = Math.PI * 6378137,
    PX = 256,
    ZEICHEN = '/?stueck=',
    { min, max, floor, ceil, log2, round } = Math;
  const adresse = (ordner, bis, kasten, [b, h]) => `${ordner}${ZEICHEN}${kasten.map(v => v.toFixed(3)).join()}&gross=${b},${h}&bis=${bis}`; // prettier-ignore

  function teile(url) {
    const i = String(url).indexOf(ZEICHEN);
    if (i < 0) return null;
    const q = new URLSearchParams(url.slice(i + 2)),
      [w, s, o, n] = q.get('stueck').split(',').map(Number),
      [b, h] = q.get('gross').split(',').map(Number),
      // (as fine as it is wanted, or a little less: nobody sees a quarter of a pixel, and a level finer is four times as many tiles)
      z = max(0, min(+q.get('bis'), ceil(log2((2 * HALB) / PX / ((o - w) / b)) - 0.35))),
      g = (2 * HALB) / 2 ** z, // metres a tile is wide
      [x0, x1] = [floor((w + HALB) / g), ceil((o + HALB) / g) - 1],
      [y0, y1] = [floor((HALB - n) / g), ceil((HALB - s) / g) - 1],
      L = [];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        L.push({ url: `${url.slice(0, i)}/${z}/${y}/${x}`, x: (x - x0) * PX, y: (y - y0) * PX });
    const p = PX / g;
    return { b, h, teile: L, breit: (x1 - x0 + 1) * PX, hoch: (y1 - y0 + 1) * PX, feld: [(w + HALB - x0 * g) * p, (HALB - n - y0 * g) * p, (o - w) * p, (n - s) * p] }; // prettier-ignore
  }

  const leinwand = (b, h) => {
    const c = new OffscreenCanvas(b, h);
    return [c, c.getContext('2d')];
  };
  async function klebe(T, netz, o) {
    // (first all tiles side by side, pixel for pixel, then the piece out of it: drawn one by one at their true size their edges would shine through)
    const [alle, g] = leinwand(T.breit, T.hoch);
    let dicht = true;
    await Promise.all(
      T.teile.map(async t => {
        const r = await netz(t.url, o);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const roh = await r.blob();
        if (!/^image\//.test(roh.type)) throw new Error('kein Bild: ' + roh.type);
        if (roh.type !== 'image/jpeg') dicht = false; // (a tile with a hole in it is a PNG)
        const bild = await createImageBitmap(roh, { colorSpaceConversion: 'none' });
        g.drawImage(bild, t.x, t.y);
        bild.close();
      })
    );
    const [stueck, s] = leinwand(T.b, T.h);
    s.imageSmoothingQuality = 'high';
    s.drawImage(alle, ...T.feld, 0, 0, T.b, T.h);
    const roh = await stueck.convertToBlob(dicht ? { type: 'image/jpeg', quality: 0.93 } : { type: 'image/png' });
    return new Response(roh, { headers: { 'content-type': roh.type } });
  }
  const ueber = netz => (url, o) => {
      const T = teile(url);
      return T ? klebe(T, netz, o) : netz(url, o);
    },
    holen = ueber((...a) => fetch(...a));
  return { adresse, teile, holen, ueber };
})();
