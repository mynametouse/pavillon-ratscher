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
//   werkstatt       the workshop's way inside the garden along the garden's own axes (it stood behind the garden's real end)
// Loads before garden/stream_geo.js, the first to read the trees.
//   SITELAGE.alt    the first set (what a stored plan from before names: { garden, trees, bld })
import { LAGE } from '../core/gartenrahmen.js';
export const SITELAGE = (() => {
  const S = window.SITE,
    E = S.echt || {},
    alt = { garden: S.garden, trees: S.trees, bld: S.bld };
  if (!LAGE.an) return { alt, bld: S.bld, zaun: null, namen: null, werkstatt: [0, 0] };
  const paare = L => L.map(p => p.slice());
  if (E.garden) S.garden = paare(E.garden);
  if (E.trees) S.trees = paare(E.trees);
  const bld = {};
  for (const k in S.bld)
    bld[k] = Object.assign({}, S.bld[k], E.bld && E.bld[k] && { ...E.bld[k], c: E.bld[k].c.slice() });
  return { alt, bld, zaun: E.zaun ? paare(E.zaun) : null, namen: E.namen || null, werkstatt: E.werkstatt || [0, 0] };
})();
window.SITELAGE = SITELAGE;
