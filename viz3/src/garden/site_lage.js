// ===================== lage (22.12.2026): the garden's site data as they really lie (SITELAGE, ?lage=echt) =====================
// The second set of values in site.json / site.js (`echt`), worked out on 22.12.2026 from the official aerial photo (07.04.2024), the
// terrain model and Falko's own drawing of 22.10.2026. Off, nothing here changes anything: every number stays as it was.
//   garden, trees   in the coordinates of the garden's drawing like the first set (agreed between the parts of „Lage“: nobody turns
//                   SITE.garden / SITE.trees in place, every module turns its own copy through LAGE.nach) – but put right: the drawing had
//                   its own frame, turned 1.5° and moved 3 m against the slab; back in it, the border's north side runs along the track and
//                   its east side along the fence one sees on the photo. No parcel data. The trees the photo shows stand where it shows
//                   them, those known from Falko's photos keep their place by brook and gate; the big cherry stood in the list twice, the
//                   second is a place holder far out (kind 'fehlt': never built), so the trees keep their numbers.
//   bld, zaun       where they really stand (world coordinates): read by garden/site_base.js and garden/fences.js
//   namen           where the first list had the trees once the brook of before had arranged them – what a plan kept before calls them
//                   (garden/heute_frueh.js)
//   werkstatt       the workshop's way inside the garden along the garden's own axes, against where the drawing has it. None: Falko, 27.12.2026, „… dort wo sie heute eigentlich steht
//                   (am südzaun)“. From 22.12. to 27.12.2026 it was 12 m towards the gate, from the hours when the border was still drawn too far north (gbau/gb_rahmen.js: plans from then)
// Loads before garden/stream_geo.js, the first to read the trees.
//   SITELAGE.alt    the first set (what a stored plan from before names: { garden, trees, bld })
import { LAGE } from '../core/gartenrahmen.js';
export const SITELAGE = (() => {
  const S = window.SITE,
    E = S.echt || {},
    alt = { garden: S.garden, trees: S.trees, bld: S.bld };
  const paare = L => L.map(p => p.slice());
  // luftbild (22.12.2026, Falko: „die Grundstücksgrenze selbst allerdings auch, um sie genau zu korrigieren“): the border as it was put right in the plan
  // (gg/gg_luftbild.js), kept with this browser's plan of the site as heute.grenze = { echt?: P, alt?: P } – one for each of the garden's two
  // places, in the coordinates of SITE.garden. Read here, before anything is painted, planted or built along it.
  //   SITELAGE.art     which of the two counts now        SITELAGE.fix   the corrections        SITELAGE.lies(v)  such an object cleaned up
  //   SITELAGE.grund   the border as the site has it
  const art = LAGE.an ? 'echt' : 'alt',
    okP = P =>
      Array.isArray(P) &&
      P.length >= 3 &&
      P.length <= 200 &&
      P.every(
        p => Array.isArray(p) && p.length >= 2 && [p[0], p[1]].every(v => Number.isFinite(v) && Math.abs(v) < 150)
      ),
    lies = v => {
      const o = {};
      if (v && typeof v === 'object')
        for (const k of ['echt', 'alt']) if (okP(v[k])) o[k] = v[k].map(p => [p[0], p[1]]);
      return o;
    };
  let fix = {};
  try {
    const st = JSON.parse(window.localStorage.getItem(window.SAVE.name('pav-site')) || 'null'); // (read only; core/save.js keeps it)
    fix = lies(st && st.heute && st.heute.grenze);
  } catch (e) {}
  const grenze = () => {
    const grund = paare(S.garden);
    if (fix[art]) S.garden = paare(fix[art]);
    return { art, fix, lies, grund };
  };
  if (!LAGE.an) return { alt, bld: S.bld, zaun: null, namen: null, werkstatt: [0, 0], ...grenze() };
  if (E.garden) S.garden = paare(E.garden);
  if (E.trees) S.trees = paare(E.trees);
  const bld = {};
  for (const k in S.bld)
    bld[k] = Object.assign({}, S.bld[k], E.bld && E.bld[k] && { ...E.bld[k], c: E.bld[k].c.slice() });
  return {
    alt,
    bld,
    zaun: E.zaun ? paare(E.zaun) : null,
    namen: E.namen || null,
    werkstatt: E.werkstatt || [0, 0],
    ...grenze(),
  };
})();
window.SITELAGE = SITELAGE;
