// ===================== planer: what the federal soil map says of a place (BODENKARTE; pure but for the request) =====================
// The soil map 1 : 200,000 covers the whole country, towns as well, and says of every unit in one line of code which soils it is made of, the most common first:
//   „05A ABn, GG-AB: fo-eu,et//ff-eks“   number, kinds of soil: how it came there - what it is, / over / what lies below; the next profile …
// Read as a gardener needs it: what the topsoil of the most common soil is. It holds for the neighbourhood, not for the bed: BODEN's three questions tell that. docs/planer/karte.md
//   await BODENKARTE.frage({ lat, lon }, NETZ.mach(…)) → { art, kalk?, stein?, nass? } | null: a town's centre, the sea, abroad      throws as NETZ does
//       art: 'sand' | 'lehm' | 'schluff' | 'ton' | 'moor'      kalk: lime in the topsoil      stein: full of stones      nass: 'grund' the ground water is near | 'stau' rain cannot drain
//   BODENKARTE.lies(legende) → the same      .QUELLE for paket.quellen
export const BODENKARTE = (() => {
  const DIENST = 'https://services.bgr.de/arcgis/rest/services/boden/buek200/MapServer/identify',
    QUELLE = {
      was: 'Boden',
      von: 'BÜK200, © BGR, Hannover, 2018',
      lizenz: 'GeoNutzV',
      stand: '2018',
      link: 'https://services.bgr.de/arcgis/rest/services/boden/buek200/MapServer',
    };
  // s sand, l loam, u silt, t clay; ö loess: with sand in it (sö) a loam, more sand than loess (ös) a sand. Of two letters the noun stands last: sl is a sandy loam, ls a loamy sand
  const ERDE = { s: 'sand', l: 'lehm', u: 'schluff', t: 'ton' },
    LOESS = { sö: 'lehm', ös: 'sand' },
    ohneKlammern = s => s.replace(/\([^()]*\)/g, '');

  function lies(legende) {
    const [, typen, profil] = /^\s*\S+\s+([^:]+):\s*([^;]+)/.exec(String(legende ?? '')) || [];
    if (!profil) return null;
    // the kind of soil: of „Gley-Braunerde“ the last word is the noun, too (GG-BB)
    const typ = (/^[^A-Z]*([A-Z]{2})/.exec(ohneKlammern(typen.split(',')[0]).split('-').pop()) || [])[1] || '',
      // the topmost layer: what stands behind the first dash, one or several of them
      oben = ohneKlammern(ohneKlammern(profil)).split(/[/\\]/)[0].replace(/^[^-]*-/, '').split(',').map(s => s.replace(/^.*-/, '').trim()), // prettier-ignore
      was = oben.find(s => /[slutöH]/.test(s)) || '';
    if (!was || /^[IJ]/.test(typ) || /[YF]/.test(oben[0])) return null; // (mudflats; rubble, bare rock)
    const loess = (/sö|ös|ö/.exec(was) || [])[0],
      moor = was.includes('H'),
      art = moor ? 'moor' : loess ? LOESS[loess] || 'schluff' : ERDE[was.match(/[slut]/g).pop()],
      nass = moor || /^(G|M|H)/.test(typ) ? 'grund' : /^S/.test(typ) ? 'stau' : '';
    return {
      art,
      ...((was.includes('e') || /^(RR|RZ|AZ|MC)$/.test(typ)) && { kalk: true }),
      ...(/[nzkwxv]/.test(was) && !moor && { stein: true }),
      ...(nass && { nass }),
    };
  }

  async function frage({ lat, lon }, netz) {
    // (three places after the point are a hundred metres: enough for such a map, and nobody's house)
    const [x, y] = [lon.toFixed(3), lat.toFixed(3)],
      kasten = [+x - 0.005, +y - 0.005, +x + 0.005, +y + 0.005].map(v => v.toFixed(3)).join(),
      p = { geometry: `${x},${y}`, geometryType: 'esriGeometryPoint', sr: 4326, layers: 'all', tolerance: 0, mapExtent: kasten, imageDisplay: '100,100,96', returnGeometry: false, f: 'json' }, // prettier-ignore
      r = await netz.hole(DIENST + '?' + new URLSearchParams(p), 'json');
    for (const { attributes: a } of (r && r.results) || []) if (a && a.Legende) return lies(a.Legende);
    return null;
  }
  return { lies, frage, QUELLE };
})();
