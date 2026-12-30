// ===================== V42: the workshop as a place – what stands where, how the wood goes from one to the next (FHALLE, pure) =====================
// Falko, 25.12.2026, 0:17: „… es darf nicht so sein, dass plötzlich Geräte, Maschinen oder Tische einfach so erscheinen … entweder hingefahren … oder einfach das Brett hingebracht … oder
// einfach sinnvoll schon nebeneinander stehen“, „… Achte auch darauf, dass genug Platz sein muss, falls es mal regnet, um die Maschinen zu überdachen.“
// Every step of the film has a place. A place stands at { x, y, az } in the frame of the band mill (metres; x along its rails, +y the side one looks from); az is where its own +y
// side looks, the one people stand at: 0 to +y, 90 to +x, 180 to −y. Only quarter turns are laid by hand here, what stands in the garden may stand at any angle.
//   FHALLE.ORT[id]          { n: name, typ: the thing of the planner, w, d: its furniture, metres, mitte: [x, y] the middle of that, strom: kW while it runs, nass, dach: 'muss' | 'soll' | 'egal',
//                             leicht: it stands on wheels, aussen: away from home, wagen: [x, y, az] where the trolley waits, szenen: { scene | 'scene:way' | 'film': the film's own | 'filmarm': the
//                             router served by the arm → { kasten, leute: [x0, x1, y0, y1], h, moebel: [[x0, x1, y0, y1, h] …], frei: the floor its people and what they move need, wagen,
//                             blick: [[eye x, y, z, aim x, y, z] …] its cameras, amTisch: it is the film's own table, lose: furniture that is put aside when the scene is over } } }
//                           ORT.arm: saeule, heber, halter, dock, park, gasse, fraese – how the arm's cell is divided
//   FHALLE.ortVon(s)        a step of the film (s.szene, s.kap, s.id, s.wo) → id of its place
//   FHALLE.folge(A, wege)   the story (FBLOCK.ablauf) → [{ ort, szene, weg, von, bis }], neighbours of one place and scene in one; the router has no step in it: von = the next step, bis = von − 1
//                           (wege: only to know whether the arm serves the router)
//   FHALLE.plan(folge, o)   → { L: [{ id, x, y, az, szene: its first ('' the film's own), szenen: all of them, fest, unter: a roof is over it, aussen, wagen: [x, y, az], moebel, frei, r: its outline,
//                             all in the frame of the saw }], ort: { id: … }, rahmen: [x0, x1, y0, y1] the roof, w, d, m2 of it, dach: { muss, soll: m², rahmen: what is needed at once }, gang: how
//                             wide the way between the rows is at least, tor: [x, y] where one comes in, seite, stufe, hand: laid by hand, wert: the less the better }
//                           o: { stufe, fest: { id: { x, y, az } } what stands in the garden (null: today's drum sander or table saw is not there), sperr: [{ x, y, az, w, d }], seite: 1 the second
//                             row on the viewer's side, -1 behind the mill, arm: it serves the router, auto: [x, y] where the car stands, hand: { A, B, wie } an order of one's own (VON_HAND) }
//                           … park: { platten, block, bretter: [x, y, az] } where a cart stands while nobody needs it: at the edge of the rows, in nobody's way, before no camera
//                           … ort.vortisch: { wagen } before the table at the rails, there the block's cart stands (no place of L)
//   FHALLE.weg(plan, a, b, o)   → { P: [[x, y] …], m, frei: there is a way, mann: he who pushes and the cart touch nothing on it either, stoesst: how often they do, 0: never, -1: no way }
//                           with a cart from a to b, places or 'park:platten', 'park:block', 'park:bretter'; reckoned as it is really gone (FWAGEN.bahn)
//                           o: { was: 'platten' | 'block' | 'bretter' (without it: the one that starts there), steht: [{ x, y, az, w, d }] other carts and what else stands about,
//                             r: half its breadth, grob: true only a quick guess, 'vor': the same with a step straight on first }
//                           (what lies on the ground, lower than a hand – the folded sheet, the slab beside the rails – stops the cart, he steps over it)
//   FHALLE.sicht(plan, id, eye, aim)   → ids of what stands between them        .TISCH  the gluing table        .HEUTE  the two old machines under the lean-to
//   FHALLE.hindernisse(plan)   → [[x0, x1, y0, y1, h?] …] furniture, walls, trees in the frame of the saw        .gehweit(plan, from)   → ([x, y]) → metres on foot from there (Infinity: no way)
import { FLAUF } from './fert_lauf.js';
import { FWAGEN } from './fert_wagen.js';
export const FHALLE = (() => {
  const { min, max, abs, hypot, round, ceil, floor, sin, cos, atan2, PI } = Math,
    D2R = PI / 180,
    r2 = v => round(v * 100) / 100;
  // ---------------------------------------------------------------- what every scene takes ----------------------------------------------------------------
  // centimetres in the frame of the scene, measured on the workbench. k: all of its furniture, l: where people are, h: how high; m: the furniture piece by piece [x0, x1, y0, y1, h],
  // f: floor that has to stay free while it is played (people with their elbows, what they push), w: the trolley [x, y, az]
  const SZ = {
    'plattenwagen:einzeln': { k: [-125, 215, -60, 60], l: [-42, 120, -76, 76], h: 112, m: [[-130, 60, -45, 45, 86], [130, 220, -65, 65, 70]], f: [[-70, 62, 45, 105], [60, 130, -100, 100], [-70, 62, -105, -45]], w: [-130, 115, 90], b: [[-135, 125, 180, 15, 0, 100], [-195, 75, 195, 75, 0, 80]] }, // prettier-ignore
    'plattenwagen:wagen': { k: [-125, 214, -63, 173], l: [94, 180, 0, 210], h: 125, m: [[-130, 60, -45, 45, 86], [145, 215, -65, 65, 125]], f: [[70, 145, -30, 120], [145, 215, 65, 232]], w: [-90, 120, 90], b: [[-130, -120, 170, 40, 0, 120], [-55, -210, 180, 130, 35, 80], [-40, -205, 180, 90, 5, 105], [35, -210, 185, 90, 5, 105]] }, // prettier-ignore
    leimgeraet: { k: [-191, 129, -123, 97], l: [-150, 244, -100, 154], h: 143, m: [[-60, 60, -40, 40, 100], [-195, -105, -40, 40, 60]], f: [[-160, 125, 40, 110], [30, 250, 100, 175], [-160, 130, -135, -40]], w: [-150, 150, 90], b: [[195, -30, 195, 5, 10, 85], [-215, 80, 190, 0, 5, 105], [-150, 135, 150, 0, 10, 95], [-180, 60, 180, -10, 0, 105], [175, 35, 195, -50, 0, 95]] }, // prettier-ignore
    rahmenpresse: { k: [-150, 255, -97, 161], l: [-141, 244, 57, 210], h: 206, m: [[-120, 10, -45, 45, 205], [-150, -130, -5, 30, 123], [50, 190, -35, 35, 100], [200, 260, -40, 40, 79]], f: [[-160, 262, 45, 108], [-160, 112, 108, 185]], w: [165, 135, 90], b: [[80, 130, 180, -50, 15, 95], [-30, 295, 190, -50, 30, 100], [15, -140, 180, 110, 15, 95], [60, 195, 150, -95, 25, 100], [5, 170, 140, -105, 25, 100]] }, // prettier-ignore
    leimstation: { k: [-211, 194, -97, 97], l: [-265, 150, 70, 200], h: 178, m: [[-210, 195, -45, 60, 162]], f: [[-190, 185, 60, 110], [-285, -130, 95, 225]], w: [140, 130, 90], b: [[-200, -200, 180, -135, 10, 100], [30, 200, 160, -100, 20, 105], [-70, 210, 150, -100, 10, 105], [105, -195, 170, 110, 10, 100], [65, -195, 170, 75, 10, 100]] }, // prettier-ignore
    formatsaege: { k: [-108, 182, -136, 208], l: [35, 98, 42, 168], h: 170, m: [[-110, 35, -50, 55, 150], [-5, 35, -85, 100, 90], [35, 110, 25, 80, 95], [120, 185, 75, 205, 90]], f: [[35, 120, 80, 200], [-5, 35, -135, -85]], w: [-50, 160, 90], b: [[155, -145, 195, 60, 70, 95], [-140, 100, 175, 10, 40, 110], [120, -95, 175, 30, 50, 105], [-130, 150, 175, 25, 75, 115], [95, -170, 180, 10, 35, 100]] }, // prettier-ignore
    breitband: { k: [-161, 66, -149, 174], l: [-98, 9, -120, 134], h: 203, m: [[-65, 65, -75, 75, 203], [-165, -95, -150, -75, 90], [-150, -80, 100, 175, 90]], f: [[-75, 40, 75, 162], [-130, -65, -100, 100], [-95, 40, -145, -75]], w: [-215, 130, 0], b: [[-300, 10, 200, -30, 0, 90], [-245, -60, 185, -45, -100, 95], [-235, 80, 185, -30, 110, 100], [140, 150, 180, 0, 80, 110], [-175, -55, 175, 0, -95, 100]] }, // prettier-ignore
    breitbandfein: { k: [-166, 66, -159, 174], l: [-98, 9, -120, 134], h: 203, m: [[-65, 65, -75, 75, 203], [-170, -105, -160, -65, 95], [-150, -80, 100, 175, 90]], f: [[-75, 40, 75, 162], [-130, -65, -100, 100], [-95, 40, -145, -75]], w: [-215, 130, 0], b: [[-235, -70, 165, -105, -115, 110], [-220, -175, 180, -110, -110, 110], [-245, -45, 185, -45, -100, 100], [-235, 80, 185, -30, 110, 100], [-300, 10, 200, -30, 0, 90]] }, // prettier-ignore
    schiene: { k: [-133, 161, -45, 158], l: [-16, 60, 66, 123], h: 163, m: [[-135, -75, -55, 60, 60], [-70, 70, -35, 40, 95], [95, 165, 30, 160, 90]], f: [[-45, 88, 40, 150]], w: [-95, 130, 90], b: [[-95, -160, 180, 0, 15, 100], [65, -120, 150, 0, 0, 105], [100, -110, 180, 10, 15, 110]] }, // prettier-ignore
    lohn: { k: [-114, 175, -155, 172], l: [-42, 223, -122, 138], h: 203, m: [[-75, 80, -75, 50, 203], [-115, -50, -155, -90, 90], [-115, 180, 95, 175, 90]], f: [], w: [0, 230, 90] }, // prettier-ignore
    tauchbad: { k: [-185, 148, -30, 140], l: [-75, 115, 46, 68], h: 185, m: [[-185, -120, 10, 145, 185], [-80, 10, -35, 35, 95], [20, 150, -30, 30, 110]], f: [[-118, 142, 35, 95]], w: [-45, 160, 90], b: [[40, -170, 185, -10, 20, 110], [280, -15, 185, 90, 20, 110], [195, -15, 160, 105, 10, 90], [35, -145, 170, -85, 40, 100], [-75, -175, 185, 10, 20, 100]] }, // prettier-ignore
    leisten: { k: [-95, 177, -36, 98], l: [-24, 150, 64, 86], h: 146, m: [[-95, 95, -40, 40, 95], [115, 185, -15, 35, 146]], f: [[-50, 178, 40, 112]], w: [-40, 140, 90], b: [[-120, -140, 185, -15, 20, 105], [-35, -175, 195, 70, 30, 95], [-60, -70, 155, 0, 5, 95], [-150, 10, 160, 0, 30, 100]] }, // prettier-ignore
    oelregal: { k: [-115, 181, -36, 86], l: [-42, 150, 62, 86], h: 175, m: [[-115, 40, -40, 40, 95], [55, 185, -35, 35, 175]], f: [[-68, 178, 40, 112]], w: [-80, 130, 90], b: [[-145, -140, 185, -35, 20, 105], [-160, 0, 160, -15, 25, 105], [255, 95, 180, 135, 30, 110], [-10, 100, 180, 100, 30, 110], [90, 105, 175, 135, 0, 110]] }, // prettier-ignore
    grossekiste: { k: [-268, 213, -62, 64], l: [-165, 264, 0, 98], h: 74, m: [[-270, 20, -35, 35, 74], [-205, -120, 35, 65, 60], [20, 215, -22, 22, 56]], f: [[-120, 60, 35, 125], [20, 290, -32, 60]], w: [320, 70, 0], b: [[105, 295, 190, 30, 10, 75], [-10, 140, 100, -160, 50, 35], [-100, 160, 90, -140, 20, 40], [-160, 200, 190, -5, 10, 70]] }, // prettier-ignore
    spruehen: { k: [-114, 61, -31, 71], l: [-220, 32, 100, 150], h: 175, m: [[-65, 65, -35, 35, 175], [-115, -80, 25, 60, 60]], f: [[-78, 60, 35, 130], [-245, -78, 85, 175]], w: [-162, 0, 0], b: [[235, 130, 170, 0, 40, 100], [220, 140, 110, 0, 45, 80], [100, 230, 175, -5, 10, 90], [135, 255, 175, -35, 45, 100]] }, // prettier-ignore
    nebel: { k: [-80, 134, -50, 143], l: [-230, 84, 75, 185], h: 204, m: [[-80, 95, -50, 55, 204], [95, 135, -50, 50, 60]], f: [[-70, 110, 55, 210], [-255, -70, 95, 185]], w: [205, 40, 0], b: [[185, 245, 180, 5, 35, 110], [-175, 235, 170, 10, 30, 105], [130, 250, 165, -5, 5, 100], [195, 175, 160, 55, 40, 120], [235, 235, 185, 0, 60, 100]] }, // prettier-ignore
    schrank: { k: [-91, 119, -104, 175], l: [-26, 210, 83, 216], h: 209, m: [[-60, 50, -105, 50, 209], [55, 120, 60, 95, 40]], f: [[-95, 55, 50, 240], [55, 235, 95, 175]], w: [-120, 80, 0], b: [[185, 255, 180, -5, 75, 105], [195, 140, 130, 20, 70, 40], [40, 225, 155, 0, 30, 120], [250, 235, 195, -10, 80, 100], [155, 185, 175, 15, 50, 140]] }, // prettier-ignore
    fraestisch: { k: [-128, 128, -106, 47], l: [-85, 95, 53, 65], h: 139, m: [[-130, 130, 0, 40, 92], [-65, 65, -40, 40, 139], [0, 75, -110, -40, 60]], f: [[-110, 120, 40, 92]], w: [-80, 120, 90], b: [[50, -70, 150, 0, 10, 95], [40, -125, 150, 0, 20, 110], [20, -200, 195, -25, 20, 90], [-110, -105, 155, -5, 10, 100], [-55, -150, 170, 60, 25, 90]] }, // prettier-ignore
    fraeskante: { k: [-128, 128, -106, 47], l: [-85, 95, 53, 65], h: 139, m: [[-130, 130, 0, 40, 92], [-65, 65, -40, 40, 139], [0, 75, -110, -40, 60]], f: [[-110, 120, 40, 92]], w: [-80, 130, 90], b: [[115, 20, 155, 0, 15, 100], [80, -70, 185, 0, 20, 100], [-55, -150, 170, 60, 25, 90], [20, -200, 195, -25, 20, 90], [-95, -105, 160, -10, 10, 100]] }, // prettier-ignore
    hobel: { k: [-118, 43, -37, 49], l: [-81, 2, 58, 72], h: 139, m: [[-120, 35, -40, 50, 95]], f: [[-106, 30, 50, 100]], w: [-60, 140, 90], b: [[110, 120, 165, -20, 25, 95], [-40, -125, 180, -10, 30, 105], [75, 65, 135, 10, 35, 100], [110, 30, 160, -5, 40, 115]] }, // prettier-ignore
    feile: { k: [-118, 43, -37, 49], l: [-81, 2, 58, 72], h: 139, m: [[-120, 35, -40, 50, 95]], f: [[-106, 30, 50, 100]], w: [-60, 140, 90], b: [[110, 120, 165, -20, 25, 95], [-40, -125, 180, -10, 30, 105], [10, -115, 170, -40, 25, 105], [85, 75, 140, 5, 35, 105], [110, 30, 160, -5, 40, 115]] }, // prettier-ignore
    nachschleifen: { k: [-55, 71, -106, 33], l: [-36, 20, 57, 62], h: 140, m: [[-60, 60, -35, 35, 95], [28, 75, -110, -50, 60]], f: [[-62, 46, 35, 90]], w: [-10, 120, 90], b: [[-70, -100, 170, 0, 10, 105], [-110, 20, 150, -5, 15, 105], [115, 15, 155, 5, 20, 105]] }, // prettier-ignore
    feingang: { k: [-55, 71, -106, 33], l: [-36, 20, 57, 62], h: 140, m: [[-60, 60, -35, 35, 95], [28, 75, -110, -50, 60]], f: [[-62, 46, 35, 90]], w: [-10, 120, 90], b: [[-70, -85, 170, -10, 15, 110], [-110, 20, 150, -5, 15, 105]] }, // prettier-ignore
    'laser:laser': { k: [-62, 179, -57, 48], l: [-42, 152, 62, 71], h: 181, m: [[-45, 45, -50, 40, 130], [45, 160, -30, 35, 90]], f: [[-68, 178, 40, 97]], w: [45, 150, 90], b: [[-150, -50, 175, 30, 30, 100], [45, 85, 190, 130, 25, 110], [20, 30, 120, -10, 15, 85]] }, // prettier-ignore
    'laser:vier': { k: [-66, 181, -60, 50], l: [-45, 155, 72, 74], h: 176, m: [[-65, 65, -60, 50, 140], [65, 180, -20, 45, 90]], f: [[-70, 181, 50, 100]], w: [75, 130, 90], b: [[-175, -60, 175, 35, 30, 100], [20, 40, 150, -10, 25, 85]] }, // prettier-ignore
    brennstempel: { k: [-90, 90, -40, 40], l: [-34, 38, 61, 67], h: 140, m: [[-90, 90, -45, 45, 95]], f: [[-60, 64, 45, 93]], w: [-40, 130, 90], b: [[85, -110, 175, 0, 25, 105], [75, -70, 150, -5, 30, 120], [100, 75, 190, 5, 20, 95]] }, // prettier-ignore
    kamera: { k: [-197, 197, -102, 61], l: [-78, 64, 66, 92], h: 164, m: [[-200, 200, -30, 35, 92], [-50, 50, -30, 35, 151], [-120, -40, 35, 65, 92], [-88, -72, -100, -30, 84]], f: [[-104, 90, 35, 118]], w: [150, 110, 90], b: [[-175, -70, 165, -80, 55, 115], [105, -180, 175, 10, 15, 100], [-25, -110, 150, 5, 5, 90], [-175, -120, 170, -60, 35, 95]] }, // prettier-ignore
    pruefen: { k: [-90, 90, -40, 40], l: [-31, 26, 67, 80], h: 102, m: [[-90, 90, -45, 45, 90]], f: [[-57, 52, 45, 106]], w: [-40, 150, 90], b: [[-75, -105, 160, 35, 20, 105], [-120, -70, 120, -30, 15, 100], [35, -130, 155, 0, 20, 100], [-165, -95, 165, -25, 25, 100]] }, // prettier-ignore
    'packen:hand': { k: [-90, 248, -40, 67], l: [-40, 206, 67, 98], h: 153, m: [[-90, 110, -45, 45, 95], [130, 220, -30, 50, 110]], f: [[-66, 232, 45, 124]], w: [-40, 150, 90], b: [[-75, -125, 175, 60, 25, 110], [-120, -100, 160, 0, 20, 100], [-60, 275, 170, 105, 25, 85]] }, // prettier-ignore
    'packen:platz': { k: [-90, 248, -40, 67], l: [-40, 206, 67, 98], h: 195, m: [[-90, 90, -45, 0, 194], [-90, 160, -45, 45, 95], [160, 250, -30, 50, 110]], f: [[-66, 232, 45, 124]], w: [-40, 160, 90], b: [[140, 15, 170, 0, 20, 100], [-60, 275, 170, 105, 25, 85], [-55, 195, 175, 75, 15, 90]] }, // prettier-ignore
    // One arm for all of it: its column (0, −0.42) is the one that serves the router (FPLATZ.ZELLE.arm), which stands on its +x/−y side. The lift for the boards at its right hand is where
    // the router's finished ones are put down; before that the stand it puts down on; straight before it whatever is docked just now, left of that the post with buttons and grippers; far right what
    // waits on its wheels (gg/gg_fertigung_zelle.js)
    zelle: { k: [-286, 145, -150, 190], l: [-206, 96, -42, 180], h: 185, m: [[-20, 20, -62, -22, 150], [-121, -51, -68, -16, 132], [-99, -71, -4, 62, 79], [-54, 42, -9, 72, 130], [62, 140, 53, 93, 158], [-286, -212, -150, 95, 125]], f: [[-212, 128, 93, 190], [-212, -121, -150, 93]], w: [-225, 130, 90], b: [[-195, 220, 195, 20, 32, 98], [-12, 225, 186, -142, 52, 92], [-50, 215, 172, 85, 95, 118], [105, 228, 185, -35, 50, 95], [-120, 115, 175, 2, 20, 90]] }, // prettier-ignore
    // ---- V47: the new ideas ----
    blockrund: { k: [-60, 70, -78, 33], l: [-36, 46, 54, 62], h: 113, m: [[-60, 60, -45, 45, 100], [28, 75, -120, -60, 60]], f: [[-62, 72, 45, 100]], w: [-150, 115, 90], b: [[-102, -106, 170, 2, 6, 89], [-128, 46, 128, 0, 19, 89]] }, // prettier-ignore
    vnut: { k: [-60, 60, -66, 33], l: [-20, 40, 54, 62], h: 113, m: [[-60, 60, -45, 45, 100]], f: [[-50, 72, 45, 100]], w: [-150, 115, 90], b: [[98, -80, 168, -10, 8, 90], [-78, -92, 162, 14, 4, 88]] }, // prettier-ignore
    feld: { k: [-81, 81, -130, 43], l: [-60, 70, 62, 70], h: 98, m: [[-81, 81, -43, 43, 92], [28, 75, -130, -72, 60]], f: [[-80, 92, 43, 108]], w: [-150, 100, 90], b: [[-115, -100, 189, 6, 8, 81], [95, -95, 164, 0, 10, 85], [150, -30, 160, 45, 16, 84]] }, // prettier-ignore
    // ---- V58: whole panels: a slice over the table saw, strips glued on the gluing table ----
    scheibeteilen: { k: [-56, 42, -44, 44], l: [-45, 30, 58, 100], h: 108, m: [[-42, 42, -44, 44, 108], [-46, 0, 44, 62, 90]], f: [[-62, 45, 44, 140], [-45, 45, -100, -44]], w: [-170, -60, 90], b: [[-118, 118, 172, -8, 0, 92], [88, 62, 158, -4, 2, 90], [104, -96, 168, -6, 6, 88]] }, // prettier-ignore
    streifenkleben: { k: [-60, 92, -45, 48], l: [-40, 40, 62, 78], h: 100, m: [[-60, 60, -45, 45, 100], [60, 92, 4, 48, 75]], f: [[-62, 58, 45, 105]], w: [-150, 115, 90], b: [[94, -86, 162, -10, 4, 70], [-66, -100, 156, 6, 2, 70], [-84, -72, 136, 2, 4, 74], [66, -78, 132, 8, 2, 70]] }, // prettier-ignore
    // ---- V50: the routing place worked by hand; its cameras look over its back edge ----
    handfraes: { k: [-83, 92, -41, 61], l: [-64, 58, 54, 134], h: 199, m: [[-73, 92, -38, 45, 95], [-68, -60, -41, -34, 199]], f: [[-92, 88, 45, 95], [-92, -25, 95, 165]], w: [-120, 115, 0], b: [[80, -86, 152, 2, 5, 95], [112, -120, 182, 0, 10, 98], [132, 10, 168, 2, -2, 97], [-162, -92, 172, -40, 24, 92], [125, -85, 195, -42, 62, 95], [-62, -118, 175, 26, 24, 96]] }, // prettier-ignore
    // ---- the film's own places (with the slab beside the rails, the folded sheet beside the drum sander) ----
    'film:leim': { k: [-60, 60, -160, 50], l: [-60, 60, -78, 78], h: 100, m: [[-55, 55, -45, 45, 100], [-40, 40, -160, -114, 70], [-155, -90, -150, -48, 40], [-95, -65, 5, 40, 45]], f: [[-62, 80, 45, 105], [-88, 80, -112, -45]], w: [-150, 115, 90], b: [[215, 85, 180, 90, 20, 120]] }, // prettier-ignore
    'film:saege': { k: [-80, 80, -135, 75], l: [-180, 90, -178, 174], h: 160, m: [[-80, 80, -45, 45, 60], [20, 80, -70, 75, 160], [-50, 20, -135, -95, 80], [-320, -205, -50, 50, 60], [-91, -33, -192, -144, 5]], f: [[-205, -80, -62, 62], [-205, 100, 45, 125], [-125, 20, -95, -45]], w: [-125, -135, 0], b: [[-210, 275, 145, -130, 155, 120], [25, 215, 170, -45, 95, 115], [-275, 160, 160, -165, 75, 100], [-190, 155, 140, -105, 40, 100]] }, // prettier-ignore
    'film:trommel': { k: [-60, 65, -68, 68], l: [-44, 7, -94, 94], h: 135, m: [[-60, 65, -68, 68, 135], [-151, -97, -19, 23, 10]], f: [[-60, 50, 68, 150], [-60, 50, -150, -68], [-115, -60, -110, 110], [-260, -60, 50, 240]], w: [-120, 180, 0] }, // prettier-ignore
    'film:kreis': { k: [-42, 42, -44, 44], l: [-23, 0, 58, 100], h: 108, m: [[-42, 42, -44, 44, 108], [-46, 0, 44, 62, 90]], f: [[-60, 45, 44, 140], [-45, 45, -100, -44]], w: [-170, -60, 90] }, // prettier-ignore
    'film:bank': { k: [-60, 75, -110, 35], l: [-15, 16, 59, 109], h: 95, m: [[-60, 60, -35, 35, 95], [28, 75, -110, -50, 60]], f: [[-62, 46, 35, 125]], w: [115, 100, 90], b: [[-95, -80, 165, 0, 20, 110], [-60, -60, 145, 20, 50, 85], [-100, -5, 130, 45, 35, 95], [-50, 90, 185, 10, -5, 85]] }, // prettier-ignore
    'film:rauch': { k: [-64, 125, -35, 45], l: [-40, 62, 66, 141], h: 90, m: [[-64, 64, -35, 35, 74], [72, 125, -12, 44, 85]], f: [[-68, 88, 35, 165]], w: [60, 185, 90], b: [[-130, -100, 170, -25, -15, 105], [195, 100, 110, 60, 55, 60], [-75, -100, 160, -5, 25, 120], [-45, 155, 90, -5, 20, 45], [-5, 155, 90, 0, 15, 45]] }, // prettier-ignore
    'film:fraese': { k: [-125, 72, -55, 65], l: [-60, 60, 60, 140], h: 160, m: [[-55, 55, -55, 55, 160], [38, 72, 30, 65, 130], [-125, -60, 5, 60, 80]], f: [[-62, 62, 55, 145]], w: [-118, 110, 90] }, // prettier-ignore
    'film:fraesearm': { k: [-190, 72, -55, 85], l: [-60, 60, 60, 140], h: 160, m: [[-55, 55, -55, 55, 160], [38, 72, 30, 65, 130], [-112, -68, 28, 72, 150], [-190, -60, -52, 2, 132], [-211, -141, 24, 76, 132]], f: [[-62, 62, 55, 145]], w: [-257, -10, 0] }, // prettier-ignore
  };
  const m1 = L => L.map(v => v / 100);
  function szene(key) {
    const q = SZ[key];
    return {
      kasten: m1(q.k),
      leute: m1(q.l),
      h: q.h / 100,
      moebel: q.m.map(m1),
      frei: q.f.map(m1),
      wagen: [q.w[0] / 100, q.w[1] / 100, q.w[2]],
      blick: (q.b || []).map(m1),
    };
  }
  // ---------------------------------------------------------------- the places ----------------------------------------------------------------
  // the roof: 'muss' – glue, paper, electronics, what dries for days; 'soll' – one can work there on a dry day and rolls it away; 'egal' – the smoke belongs outside anyway
  const ORTE = {
    platten: ['Plattenwagen', 'ws-plattenwagen', { dach: 'muss', leicht: true }, ['plattenwagen:wagen', 'plattenwagen:einzeln']], // prettier-ignore
    leim: ['Leimplatz', 'ws-leimtisch', { dach: 'muss', strom: 0 }, ['film:leim', 'leimgeraet', 'rahmenpresse', 'leimstation', 'blockrund', 'vnut', 'streifenkleben']], // prettier-ignore
    saege: ['Blockbandsäge', 'ws-blockbandsaege', { dach: 'soll', strom: 2.2 }, ['film:saege']],
    trommel: ['Trommelschleifer', 'ws-trommelschleifer', { dach: 'muss', strom: 2.6 }, ['film:trommel']],
    kreis: ['Tischkreissäge', 'ws-tischkreissaege', { dach: 'muss', strom: 2.2 }, ['film:kreis', 'scheibeteilen']],
    format: ['Formatkreissäge', 'ws-formatsaege', { dach: 'muss', strom: 3, v: 1 }, ['formatsaege']],
    breitband: [
      'Breitbandschleifer',
      'ws-breitband',
      { dach: 'muss', strom: 6, laengs: true, v: 0.65 },
      ['breitband', 'breitbandfein'],
    ],
    fraese: ['Portalfräse', 'fert-fraese', { dach: 'muss', strom: 3.4 }, ['film:fraese', 'film:fraesearm']],
    fraestisch: ['Frästisch', 'fert-fraestisch', { dach: 'soll', strom: 1.8, leicht: true }, ['fraestisch', 'fraeskante']], // prettier-ignore
    // (never two of its machines at once: the large router and the vacuum)
    fraesplatz: ['Fräsplatz', 'fert-fraesplatz', { dach: 'muss', strom: 3.4 }, ['handfraes']],
    hobelbank: ['Hobelbank', 'ws-hobelbank', { dach: 'soll', strom: 0 }, ['hobel', 'feile']],
    bank: ['Schleifbank', 'fert-schleifbank', { dach: 'soll', strom: 1.4 }, ['film:bank', 'nachschleifen', 'feingang', 'schiene', 'feld']], // prettier-ignore
    wasser: ['Wässerplatz', 'fert-waesserhaube', { dach: 'soll', strom: 0, nass: true, leicht: true }, ['spruehen', 'nebel']], // prettier-ignore
    rauch: ['Räucherplatz', 'fert-raeucherkiste', { dach: 'egal', strom: 0 }, ['film:rauch', 'grossekiste', 'schrank']],
    oel: ['Ölplatz', 'fert-oeltisch', { dach: 'muss', strom: 0, nass: true }, ['leisten', 'oelregal', 'tauchbad']],
    gravur: ['Gravur', 'fert-laser', { dach: 'muss', strom: 0.15 }, ['laser:laser', 'laser:vier', 'brennstempel']],
    kamera: ['Prüfplatz mit Kamera', 'fert-kamera', { dach: 'muss', strom: 0.1, leicht: true }, ['kamera']],
    ende: ['Packtisch', 'ws-packtisch', { dach: 'muss', strom: 0 }, ['pruefen', 'packen:hand', 'packen:platz']],
    arm: ['Greifarm', 'fert-arm', { dach: 'muss', strom: 1.2 }, ['zelle']],
    tischler: ['Beim Tischler', '', { dach: 'egal', strom: 0, aussen: true }, ['lohn']],
  };
  const ORT = {},
    WO = {}; // scene → its place
  for (const [id, [n, typ, x, S]] of Object.entries(ORTE)) {
    const szenen = {};
    for (const key of S) {
      const [a, b] = key.split(':'),
        name = a === 'film' ? (b === 'fraesearm' ? 'filmarm' : 'film') : key;
      szenen[name] = szene(key);
      if (a !== 'film' && a !== 'zelle') WO[a] = id;
    }
    const e = Object.values(szenen)[0],
      K = huelle(e.moebel);
    ORT[id] = Object.assign({ n, typ, w: r2(K[1] - K[0]), d: r2(K[3] - K[2]), mitte: [r2((K[0] + K[1]) / 2), r2((K[2] + K[3]) / 2)], strom: 0, nass: false, leicht: false, wagen: e.wagen, szenen }, x); // prettier-ignore
  }
  // one and the same table: while this scene stands there the film's own is not shown
  for (const k of ['leimgeraet', 'blockrund', 'vnut', 'streifenkleben']) ORT.leim.szenen[k].amTisch = true;
  // … and what stands there only while the glue is rolled on, in the way of the block afterwards: the little table, the rack of panels
  ORT.leim.szenen.leimgeraet.lose = [[0.65, 1.25, 0.45, 1], [0.75, 1.3, -1.35, -0.55]]; // prettier-ignore
  // the arm's cell, for all who build at it (metres, its own frame): the column, the lift the router's finished boards are put down on, the post with buttons and grippers, where a device is
  // docked, the stand the arm puts down on, where the others wait on their wheels, the lane from where one fills the lift; the router stands at its +x/−y side, the arm where FPLATZ.ZELLE.arm has it
  Object.assign(ORT.arm, { saeule: [0, -0.42], heber: [-1.21, -0.51, -0.68, -0.16], halter: [0.62, 1.4, 0.53, 0.93], dock: [-0.54, 0.42, -0.09, 0.72], ablage: [-0.99, -0.71, -0.04, 0.62], park: [-2.86, -2.12, -1.5, 0.95], gasse: [-2.12, -1.21, -1.5, 0.95], fraese: [0.9, -0.92] }); // prettier-ignore
  for (const s of ['arm_laser', 'arm_tauch', 'arm_packen', 'arm_schleif']) {
    ORT.arm.szenen[s] = ORT.arm.szenen.zelle;
    WO[s] = 'arm';
  }
  WO.hubtisch = 'saege';
  function huelle(R) {
    const K = [Infinity, -Infinity, Infinity, -Infinity];
    for (const r of R) for (const i of [0, 1, 2, 3]) K[i] = i % 2 ? max(K[i], r[i]) : min(K[i], r[i]);
    return K;
  }
  // ---------------------------------------------------------------- the film ----------------------------------------------------------------
  const HAND = { trommel: 'trommel', saege: 'kreis', tisch: 'bank' };
  function ortVon(s) {
    if (s.szene) return WO[s.szene] || null;
    if (s.kap === 'saegen') return /^(loesen|hobeln)$/.test(s.id) ? 'leim' : 'saege';
    if (s.kap === 'hand') return HAND[s.wo] || 'bank';
    return { leimen: 'leim', rauch: 'rauch', oel: 'bank', fraesen: 'fraese' }[s.kap] || null;
  }
  // which of its two looks a scene has: its parts say it
  const WEGE = { plattenwagen: [['tragen', 'einzeln'], ['', 'wagen']], laser: [['hinten', 'vier'], ['', 'laser']], packen: [['falten', 'hand'], ['', 'platz']] }; // prettier-ignore
  function folge(A, wege = {}) {
    const S = A.schritte,
      F = [];
    const ab = A.fraese ? S.findLastIndex(s => s.kap === 'saegen') + 1 : -1;
    const fraese = i => F.push({ ort: 'fraese', szene: wege.wenden === 'arm' ? 'filmarm' : 'film', weg: '', von: i, bis: i - 1 }); // prettier-ignore
    S.forEach((s, i) => {
      if (i === ab) fraese(i);
      const ort = ortVon(s),
        sz = s.szene || 'film',
        q = F[F.length - 1];
      if (!ort) return;
      if (q && q.ort === ort && q.szene === sz) q.bis = i;
      else F.push({ ort, szene: sz, weg: '', von: i, bis: i });
    });
    if (ab === S.length) fraese(ab);
    for (const q of F) {
      const W = WEGE[q.szene];
      if (W) q.weg = W.find(([teil]) => !teil || S.slice(q.von, q.bis + 1).some(s => s.teil === teil))[1];
    }
    return F;
  }
  // ---------------------------------------------------------------- shapes in the saw's frame ----------------------------------------------------------------
  const viertel = az => ((round(az / 90) % 4) + 4) % 4,
    gerade = az => abs(az - round(az / 90) * 90) < 0.5;
  // a rectangle of a place that stands at x, y with q quarter turns
  function dreh([a, b, c, d], x, y, q) {
    return q === 0 ? [x + a, x + b, y + c, y + d] : q === 1 ? [x + c, x + d, y - b, y - a] : q === 2 ? [x - b, x - a, y - d, y - c] : [x - d, x - c, y + a, y + b]; // prettier-ignore
  }
  const welt = (P, x, y) => {
    const s = sin(P.az * D2R),
      c = cos(P.az * D2R);
    return [P.x + x * c + y * s, P.y - x * s + y * c];
  };
  // … at any angle: strips along y, each as wide as the slanted piece is there
  function streifen(P, r) {
    if (gerade(P.az)) return [dreh(r, P.x, P.y, viertel(P.az))];
    const E = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(p => welt(P, p[0], p[1])), // prettier-ignore
      y0 = min(...E.map(p => p[1])),
      y1 = max(...E.map(p => p[1])),
      n = max(1, min(24, ceil((y1 - y0) / 0.4))),
      L = [];
    for (let i = 0; i < n; i++) {
      const a = y0 + ((y1 - y0) * i) / n,
        b = y0 + ((y1 - y0) * (i + 1)) / n;
      let x0 = Infinity,
        x1 = -Infinity;
      for (let k = 0; k < 4; k++) {
        const p = E[k],
          q = E[(k + 1) % 4],
          rein = (x, y) => y >= a - 1e-9 && y <= b + 1e-9 && ((x0 = min(x0, x)), (x1 = max(x1, x)));
        rein(p[0], p[1]);
        if (abs(q[1] - p[1]) > 1e-9)
          for (const y of [a, b]) {
            const t = (y - p[1]) / (q[1] - p[1]);
            if (t >= 0 && t <= 1) rein(p[0] + (q[0] - p[0]) * t, y);
          }
      }
      if (x1 > x0) L.push([x0, x1, a, b]);
    }
    return L;
  }
  const STEHT = 0.75; // so far before it one stands
  // (what lies in another one, no higher than that, says nothing new)
  const einmal = L => L.filter((q, i) => !L.some((r, j) => i !== j && q[0] >= r[0] && q[1] <= r[1] && q[2] >= r[2] && q[3] <= r[3] && !(q[4] > r[4]) && (j < i || q.some((v, k) => v !== r[k])))); // prettier-ignore
  // what a place takes with all its scenes: { M: furniture, F: floor to keep free, W: the trolley }
  function form(id, S) {
    const O = ORT[id],
      E = S.map(k => O.szenen[k]).filter(Boolean);
    if (!E.length) E.push(Object.values(O.szenen)[0]);
    const W = E[0].wagen,
      quer = W[2] % 180 === 90;
    // the trolley's own floor is kept free as well; where it stands between two machines, its way in from the front, too
    const w = quer ? [W[0] - 0.5, W[0] + 0.5, W[1] - 0.3, W[1] + 0.3] : [W[0] - 0.46, W[0] + 0.46, W[1] - 1.3, max(W[1] + 0.5, 1)]; // prettier-ignore
    const M = E.flatMap(e => e.moebel),
      K = huelle(M),
      v = ORT[id].v || max(0.3, ...M.filter(r => r[4] > 0.7 && r[3] < 0.7).map(r => r[3])); // its front edge
    return { id, M, F: [...E.flatMap(e => e.frei), w], W, B: E.flatMap(e => e.blick), E, v, V: [K[0], K[1], v, v + STEHT] }; // prettier-ignore
  }
  const key = f => (f.weg ? f.szene + ':' + f.weg : f.szene);
  const trifft = (a, b, g) => a[0] < b[1] + g && a[1] > b[0] - g && a[2] < b[3] + g && a[3] > b[2] - g;
  const LUFT = 0.08; // between two pieces of furniture
  // it lies there: its rectangles in the saw's frame, its cameras, its trolley
  function lege(T, x, y, az) {
    const P = { x, y, az },
      r = L => L.flatMap(q => streifen(P, q).map(s => (q.length > 4 ? [...s, q[4]] : s))),
      wo = (e, d) => {
        const p = welt(P, e.W[0], e.W[1]);
        return d ? [p[0], p[1], (az + e.W[2]) % 360] : p;
      };
    T.x = x;
    T.y = y;
    T.az = az;
    T.RM = r(T.M);
    T.RF = r(T.F);
    T.RB = T.B.map(b => [...welt(P, b[0], b[1]), b[2], ...welt(P, b[3], b[4]), b[5]]);
    T.RV = r([T.V]);
    T.RW = wo(T, true);
    if (T.arm) {
      const p = welt(P, NEBEN[0], NEBEN[1]),
        w = welt({ x: p[0], y: p[1], az }, T.arm.W[0], T.arm.W[1]);
      T.arm.RW = [w[0], w[1], (az + T.arm.W[2]) % 360];
    }
    return T;
  }
  // how far it has to go on to −x until it is in nobody's way (0: it stands well)
  function stoss(T, da) {
    let d = 0;
    for (const b of da) {
      for (const m of T.RM) {
        for (const q of b.RM) if (trifft(m, q, LUFT)) d = max(d, m[1] - q[0] + LUFT + 1e-4);
        for (const q of b.RF) if (trifft(m, q, 0)) d = max(d, m[1] - q[0] + 1e-4);
      }
      for (const f of T.RF) for (const q of b.RM) if (trifft(f, q, 0)) d = max(d, f[1] - q[0] + 1e-4);
    }
    return d;
  }
  // ---------------------------------------------------------------- packing ----------------------------------------------------------------
  // Two rows with a way between them, from the mill away along its rails: in line with it what comes before it (panels, glue), opposite what comes after; at the open end the smoke, there the
  // way turns back. So what is delivered and what is sent off meet at one entrance, and the roof is a plain rectangle that joins today's lean-to.
  const TISCH = [-2.65, 0], // the gluing table: from there the block goes straight into the mill
    VORN = 0.45, // the front of the row in line with the rails …
    GANG = 2.35, // … and so far before it the front of the other: one stands, one goes by with the trolley
    FREI = 1.1, // so wide at least the way is everywhere
    TIEF = 5.6, // no deeper: beams of 5 m and the eaves
    NEBEN = [-0.9, 0.92], // the arm's cell in the frame of the router: its column where FPLATZ.ZELLE.arm has it
    RECHTS = -0.1, // the second row ends before the lean-to
    AM_TISCH = new Set(['film', 'leimgeraet']),
    // where the two old machines stand under the lean-to (garden/workshop.js), in the frame of the mill; null in `fest`: they are not there
    HEUTE = { trommel: { x: 1.2, y: 2.28, az: 0 }, kreis: { x: 1, y: -2.15, az: 0 } };
  // The five stages, laid by hand: A – the row in line with the rails, seen from the mill outwards, B – the one opposite, wie – where the smoke stands (0: in line with B, 1: with A, 2: across
  // the open end). A number: the next one begins no nearer to the mill. The thought is the same in all of them: panels come in at the open end and go straight to the glue; the router stands
  // near the mill, where it is driest; sanding and water lie at the open end – light, dust and drops go out, and the roof over them can follow later –, the smoke outside beside them; oil far
  // from the dust; packing at the entrance. The router stands at the same spot from the third stage to the fifth: right of it is room for magazine and arm, until then the laser has it
  const VON_HAND = {
    heute: { A: ['platten'], B: ['bank', 'gravur', 'ende'], wie: 1 },
    ganz: { A: ['platten'], B: ['bank', 'gravur', 'ende'], wie: 1 }, // (V58: today's machines, another block)
    schnell: { A: ['platten', 'bank'], B: ['oel', 'gravur', 'ende'], wie: 1 },
    halb: { A: ['platten', 'bank', 'wasser'], B: ['gravur', -2.61, 'fraese', 'oel', 'ende'], wie: 1 },
    zelle: { A: ['leim', 'platten', 'bank', 'wasser'], B: [-1.75, 'fraese', 'oel', 'gravur', 'ende'], wie: 1 },
    linie: { A: ['leim', 'platten'], B: ['fraese', 'kamera', 'wasser'], wie: 1 },
  };
  function plaetze(F, o) {
    const T = new Map(),
      ids = [...new Set(F.map(f => f.ort).filter(id => ORT[id]))];
    if (!ids.includes('saege')) ids.push('saege');
    for (const id of ids) {
      let S = [...new Set(F.filter(f => f.ort === id).map(key))].filter(k => ORT[id].szenen[k]);
      if (id === 'fraese' && (o.arm || ids.includes('arm'))) S = ['filmarm'];
      if (!S.length) S = [Object.keys(ORT[id].szenen)[0]];
      T.set(id, Object.assign(form(id, S), { S }));
    }
    return T;
  }
  // the arm goes with the router
  function koppeln(r, a) {
    const um = L => L.map(q => [...dreh(q, NEBEN[0], NEBEN[1], 0), ...q.slice(4)]);
    r.M0 = r.M;
    r.F0 = r.F;
    r.M = [...r.M, ...um(a.M)];
    r.F = [...r.F, ...um(a.F)];
    r.arm = a;
  }
  // where it stands in its row: y of its zero, and which way it looks
  let mehr = 0; // the way between the rows wider by this, where two things that reach out face each other
  function richte(t, oben, s) {
    const O = ORT[t.id],
      v = t.v,
      linie = oben ? VORN + GANG + mehr : VORN;
    // (a machine the boards run through stands along the row, its free side to the way)
    return { y: s * (oben ? linie + v : linie - v), az: ((oben === s > 0 ? 180 : 0) + (O.laengs ? 90 : 0)) % 360 };
  }
  function reihe(L, alle, x0, oben, s) {
    for (const t of L) {
      if (typeof t === 'number') {
        x0 = min(x0, t);
        continue;
      }
      const { y, az } = richte(t, oben, s);
      lege(t, 0, y, az);
      const K = huelle(t.RM);
      // (what people need there does not reach under the lean-to either)
      lege(t, min(x0 - K[1], 0.1 - max(...t.RF.map(q => q[1]))), y, az);
      for (let i = 0; i < 60; i++) {
        const d = stoss(t, alle);
        if (!d) break;
        lege(t, t.x - d, y, az);
      }
      alle.push(t);
    }
  }
  // the smoke and whatever else belongs outside: in line with either row beyond the roof, or across its open end
  function draussen(t, wie, x, alle, s) {
    const q = wie === 2 ? { y: s * (VORN + GANG / 2 + (t.M[0][0] + t.M[0][1]) / 2), az: 90 } : richte(t, wie === 0, s);
    lege(t, 0, q.y, q.az);
    const K = huelle(t.RM),
      weit = wie === 2 ? 2.2 : 1.5; // (ammonia, and room to turn the trolley)
    lege(t, x - weit - K[1], q.y, q.az);
    for (let i = 0; i < 60; i++) {
      const d = stoss(t, alle);
      if (!d) return;
      lege(t, t.x - d, q.y, q.az);
    }
  }
  // what has to be covered: the furniture of all that does not belong outside, the gluing table, the mill up to today's lean-to (what stands under that has a roof)
  const unterDach = t => !(ORT[t.id].dach === 'egal' || ORT[t.id].aussen || t.id === 'trommel' || t.id === 'kreis');
  function dach(Q, muss) {
    const L = [];
    for (const t of Q) {
      if (!unterDach(t) || (muss && ORT[t.id].dach !== 'muss')) continue;
      if (t.id === 'saege') L.push([-3.2, 0.1, -0.7, 1.15]);
      else if (t.id === 'leim' && t.x === TISCH[0]) L.push([-3.3, 0.1, -1.05, 1.15]);
      else L.push(...t.RM.filter(r => flaeche(r) > 0.35 || (r[4] > 0.6 && flaeche(r) > 0.15)), ...t.RV); // (a vacuum stands under the eaves)
    }
    return L.length ? huelle(L) : [0, 0, 0, 0];
  }
  const flaeche = K => (K[1] - K[0]) * (K[3] - K[2]);
  // does a piece of furniture stand between the eye and what it looks at (near its aim everything is low)
  function verdeckt(b, r) {
    if (r[4] < 1) return false;
    let a = 0,
      e = 0.88;
    for (const i of [0, 1]) {
      const d = b[i + 3] - b[i],
        lo = r[i * 2],
        hi = r[i * 2 + 1];
      if (abs(d) < 1e-6) {
        if (b[i] < lo || b[i] > hi) return false;
        continue;
      }
      const p = (lo - b[i]) / d,
        q = (hi - b[i]) / d;
      a = max(a, min(p, q));
      e = min(e, max(p, q));
      if (a > e) return false;
    }
    return r[4] > b[2] + (b[5] - b[2]) * e;
  }
  // the share of a place's cameras that cannot see past the others
  function blind(t, Q) {
    if (!t.RB.length) return 0;
    let n = 0;
    for (const b of t.RB) if (Q.some(q => q !== t && q !== t.arm && t !== q.arm && q.RM.some(r => verdeckt(b, r)))) n++;
    return n / t.RB.length;
  }
  const STAUB = ['bank', 'arm', 'breitband', 'trommel', 'format', 'fraestisch', 'fraesplatz'],
    mitte = t => {
      const K = huelle(t.RM);
      return [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2];
    };
  // what a layout costs, all of it in square metres of roof: the roof itself (what can follow later counts less), the way of the wood, a camera without a view, a way too narrow, oil near dust,
  // the router or the laser at the open end, packing far from the entrance, the garden it takes
  function kosten(Q, F, K, A, B) {
    const muss = flaeche(dach(Q, true)),
      D = new Map(Q.map(t => [t.id, t.RW]));
    for (const t of Q) if (t.arm) D.set('arm', t.arm.RW);
    let c = muss + 0.65 * (flaeche(K) - muss) + 40 * max(0, K[3] - K[2] - TIEF),
      w = 0;
    for (let i = 1; i < F.length; i++) {
      const a = D.get(F[i - 1].ort),
        b = D.get(F[i].ort);
      if (a && b) w += abs(a[0] - b[0]) + abs(a[1] - b[1]);
    }
    c += w * 0.3;
    for (const t of Q) c += blind(t, Q) * 5;
    for (const a of A)
      for (const b of B)
        for (const r of a.RM)
          for (const q of b.RM)
            if (r[0] < q[1] + 0.25 && r[1] > q[0] - 0.25) {
              const g = max(q[2] - r[3], r[2] - q[3]);
              if (g < FREI + 0.08) c += 4 + (FREI + 0.08 - g) * 40;
            }
    const oel = Q.find(t => t.id === 'oel');
    if (oel)
      for (const t of Q)
        if (STAUB.includes(t.id)) {
          const p = mitte(oel),
            q = mitte(t);
          c += max(0, 2.6 - hypot(p[0] - q[0], p[1] - q[1])) * 4;
        }
    for (const t of Q) {
      const m = mitte(t);
      if (t.id === 'fraese' || t.id === 'gravur') c += max(0, 2.2 - (m[0] - K[0])) * 0.8;
      if (t.id === 'ende') c += (m[0] - K[0]) * 0.25;
    }
    return c + (K[1] - min(...Q.flatMap(t => t.RM.map(r => r[0]))));
  }
  function versuch(X, A, B, F, s, wie = 0) {
    const alle = [...X.da, ...X.sperr];
    reihe(A, alle, -3.3, false, s);
    reihe(B, alle, RECHTS, true, s);
    A = A.filter(t => t.id);
    B = B.filter(t => t.id);
    const Q = [...X.da, ...A, ...B],
      K = dach(Q);
    let x = K[0];
    for (const t of X.aus) {
      draussen(t, wie, x, alle, s);
      alle.push(t);
      Q.push(t);
      x = min(x, ...t.RM.map(r => r[0]));
    }
    return { wert: kosten(Q, F, K, A, B), A, B, s, wie, P: Q.map(t => [t, t.x, t.y, t.az]) };
  }
  // every split of what comes after the mill into the two rows, both orders of the first: a rough guess by lengths alone picks some thirty of them to be laid out; then the best few are
  // pushed about
  function packe(X, F, s) {
    const n = X.rueck.length,
      lang = new Map([...X.hin, ...X.rueck].map(t => [t, (K => (ORT[t.id].laengs ? K[3] - K[2] : K[1] - K[0]) + 0.15)(huelle(t.M))])), // prettier-ignore
      wo = new Map(X.da.map(t => [t.id, [t.RW[0], t.RW[1]]])),
      grob = [];
    const schaetze = (A, B) => {
      let a = 3.3,
        b = 0.3;
      for (const t of [...X.hin, ...A]) {
        a += lang.get(t);
        wo.set(t.id, [lang.get(t) / 2 - a, 1.2]);
      }
      for (const t of B) {
        b += lang.get(t);
        wo.set(t.id, [lang.get(t) / 2 - b, 2.2]);
      }
      const L = max(a, b);
      for (const t of X.aus) wo.set(t.id, [-L - 1.5, 1.5]);
      if (wo.has('fraese')) wo.set('arm', wo.get('fraese'));
      let w = 0;
      for (let i = 1; i < F.length; i++) {
        const p = wo.get(F[i - 1].ort),
          q = wo.get(F[i].ort);
        if (p && q) w += abs(p[0] - q[0]) + abs(p[1] - q[1]);
      }
      return L * 6 + w * 0.3;
    };
    for (let m = 0; m < 1 << n; m++) {
      const A = [],
        B = [];
      for (let i = 0; i < n; i++) ((m >> i) & 1 ? A : B).push(X.rueck[i]);
      grob.push([schaetze(A, B), A, B]);
      if (A.length > 1) {
        const R = A.slice().reverse();
        grob.push([schaetze(R, B), R, B]);
      }
    }
    grob.sort((p, q) => p[0] - q[0]);
    const L = grob.slice(0, 32).map(([, A, B]) => versuch(X, [...X.hin, ...A], B, F, s));
    L.sort((p, q) => p.wert - q.wert);
    if (globalThis.HALLE_ZEIG) globalThis.HALLE_ZEIG(L); // (tools/werkbank/halle.mjs --alle)
    const beste = L.slice(0, 4);
    for (let v of beste.slice(0, 3)) {
      for (let runde = 0; runde < 2; runde++) {
        const vor = v.wert;
        for (const k of ['A', 'B'])
          for (let i = k === 'A' ? X.hin.length : 0; i + 1 < v[k].length; i++) {
            const R = v[k].slice();
            [R[i], R[i + 1]] = [R[i + 1], R[i]];
            const u = versuch(X, k === 'A' ? R : v.A, k === 'B' ? R : v.B, F, s, v.wie);
            if (u.wert < v.wert - 1e-6) v = u;
          }
        if (X.aus.length)
          for (const wie of [0, 1, 2]) {
            if (wie === v.wie) continue;
            const u = versuch(X, v.A, v.B, F, s, wie);
            if (u.wert < v.wert - 1e-6) v = u;
          }
        if (v.wert > vor - 1e-6) break;
      }
      beste.push(v);
    }
    return beste.sort((p, q) => p.wert - q.wert);
  }
  function plan(F, o = {}) {
    const T = plaetze(F, o),
      fest = Object.assign({}, o.fest, { saege: { x: 0, y: 0, az: 0 } }),
      f = T.get('fraese'),
      a = T.get('arm');
    for (const id of ['trommel', 'kreis']) if (fest[id] === undefined) fest[id] = HEUTE[id];
    if (T.has('leim') && !fest.leim && AM_TISCH.has(T.get('leim').S[0]))
      fest.leim = { x: TISCH[0], y: TISCH[1], az: 0 };
    const neben = p => {
      const w = welt(p, NEBEN[0], NEBEN[1]);
      return { x: w[0], y: w[1], az: p.az || 0 };
    };
    if (f && a && !fest.arm) {
      if (fest.fraese) fest.arm = neben(fest.fraese);
      else {
        koppeln(f, a);
        T.delete('arm');
      }
    }
    // (what stands in the garden and is not used in this film is in the way like a tree)
    const sperr = (o.sperr || []).slice();
    for (const [id, p] of Object.entries(o.fest || {}))
      if (p && ORT[id] && !T.has(id) && id !== 'saege')
        for (const [x0, x1, y0, y1] of Object.values(ORT[id].szenen)[0].moebel) {
          const [x, y] = welt({ x: p.x, y: p.y, az: p.az || 0 }, (x0 + x1) / 2, (y0 + y1) / 2);
          sperr.push({ x, y, az: p.az || 0, w: x1 - x0, d: y1 - y0 });
        }
    const X = { da: [], sperr: sperr.map(s => ({ RM: streifen(s, [-s.w / 2, s.w / 2, -s.d / 2, s.d / 2]).map(r => [...r, 3]), RF: [], RB: [] })), aus: [], hin: [], rueck: [], fort: [] }; // prettier-ignore
    for (const t of T.values()) {
      const p = fest[t.id];
      if (p) X.da.push(Object.assign(lege(t, p.x, p.y, p.az || 0), { fest: true }));
      else if (ORT[t.id].aussen) X.fort.push(t);
      else if (ORT[t.id].dach === 'egal') X.aus.push(t);
      else (t.id === 'leim' || t.id === 'platten' ? X.hin : X.rueck).push(t);
    }
    X.hin.sort((p, q) => (p.id === 'leim' ? -1 : q.id === 'leim' ? 1 : 0));
    const s = o.seite === -1 ? -1 : 1,
      H = o.hand || VON_HAND[o.stufe],
      los = new Map([...X.hin, ...X.rueck].map(t => [t.id, t])),
      dabei = H && [...H.A, ...H.B].filter(k => typeof k === 'string'),
      L = [];
    // laid by hand when it is just this stage and nothing in the garden is in its way, else the best of all that can be tried
    if (H && dabei.length === los.size && dabei.every(k => los.has(k))) {
      const nimm = R => R.map(k => los.get(k) || k),
        v = versuch(X, nimm(H.A), nimm(H.B), F, s, H.wie);
      v.hand = true;
      L.push(v);
    }
    if (!L.length || X.sperr.length || o.packen) {
      const M = packe(X, F, s);
      if (L.length && M[0].wert > L[0].wert * 0.8) L.push(...M);
      else L.unshift(...M);
    }
    // the first of them where the trolley gets everywhere
    let best = L[0];
    for (let v of L) {
      stelle(v);
      const Q = v.P.map(p => p[0]);
      if (erreicht(Q, X.sperr, 0.36)) {
        best = v;
        break;
      }
    }
    stelle(best);
    const g = enge(
      best.P.map(p => ({ moebel: p[0].RM })),
      dach(best.P.map(p => p[0])),
      s
    );
    if (g < FREI && !best.hand) {
      mehr = FREI + 0.02 - g;
      const v = versuch(X, best.A, best.B, F, s, best.wie);
      mehr = 0;
      if (
        erreicht(
          v.P.map(p => p[0]),
          X.sperr,
          0.36
        )
      )
        best = v;
    }
    stelle(best);
    // away from home: only how far the trolley goes, to the car at the edge of the garden
    for (const t of X.fort) {
      const x = min(...best.P.flatMap(p => p[0].RM.map(r => r[0]))),
        [ax, ay] = o.auto || [x - 6, best.s * (VORN + GANG / 2)];
      lege(t, ax - 2.4, ay, 90);
      best.P.push([t, t.x, t.y, t.az]);
      t.RW = [ax, ay, 90];
    }
    return fertig(best, F, Object.assign({}, o, { sperr }));
  }
  const stelle = v => v.P.forEach(([t, x, y, az]) => ORT[t.id].aussen || lege(t, x, y, az));
  // does the trolley get from the mill to every place: a flood over cells of 12 cm
  function erreicht(Q, sperr, r) {
    const R = [...Q, ...sperr].flatMap(t => t.RM),
      W = Q.flatMap(t => (t.arm ? [t.RW, t.arm.RW] : [t.RW])),
      K = huelle([...R.slice(0, R.length), ...W.map(p => [p[0], p[0], p[1], p[1]])].map(q => [max(q[0], -30), min(q[1], 8), max(q[2], -12), min(q[3], 14)])), // prettier-ignore
      C = 0.12,
      x0 = K[0] - 1.6,
      y0 = K[2] - 1.6,
      nx = ceil((K[1] + 1.6 - x0) / C),
      ny = ceil((K[3] + 1.6 - y0) / C),
      zu = new Uint8Array(nx * ny),
      i = (x, y) => floor((y - y0) / C) * nx + floor((x - x0) / C);
    for (const q of R)
      for (let y = max(0, ceil((q[2] - r - y0) / C - 0.5)); y < min(ny, (q[3] + r - y0) / C - 0.5); y++)
        for (let x = max(0, ceil((q[0] - r - x0) / C - 0.5)); x < min(nx, (q[1] + r - x0) / C - 0.5); x++)
          zu[y * nx + x] = 1;
    for (const [px, py] of W)
      for (let y = -3; y < 4; y++)
        for (let x = -3; x < 4; x++) if (hypot(x, y) * C < 0.34) zu[i(px + x * C, py + y * C)] = 0;
    const S = [i(W[0][0], W[0][1])];
    zu[S[0]] = 2;
    while (S.length) {
      const c = S.pop();
      for (const d of [1, -1, nx, -nx]) {
        const e = c + d;
        if (e < 0 || e >= zu.length || zu[e] || (abs(d) === 1 && floor(e / nx) !== floor(c / nx))) continue;
        zu[e] = 2;
        S.push(e);
      }
    }
    return W.every(p => zu[i(p[0], p[1])] === 2);
  }
  // how wide the way between the rows is where it is narrowest, up to the gluing table (beyond 3 m nobody asks)
  function enge(L, K, s) {
    const m = s * (VORN + GANG / 2),
      R = L.flatMap(e => e.moebel);
    let g = 3;
    for (let x = K[0] + 0.05; x < -2; x += 0.1) {
      let best = 0;
      // (it may lead a little to one side)
      for (const y of [m, m - 0.45, m + 0.45]) {
        let a = -9,
          b = 9;
        for (const q of R) {
          if (x < q[0] || x > q[1]) continue;
          if (y > q[2] && y < q[3]) a = b = y;
          else if (q[3] <= y) a = max(a, q[3]);
          else b = min(b, q[2]);
        }
        best = max(best, b - a);
      }
      g = min(g, best);
    }
    return r2(g);
  }
  function fertig(v, F, o) {
    const Q = v.P.map(p => p[0]);
    for (const t of Q.slice())
      if (t.arm) {
        // (each of the two for itself again)
        const w = welt(t, NEBEN[0], NEBEN[1]),
          { x, y, az } = t;
        // (the trolley goes straight on from the one to the other: at the router it waits a little nearer to the way, at the arm a little farther along it than for one who comes by the row)
        Object.assign(t, { M: t.M0, F: t.F0, W: [-2.57, 0.95, 0] });
        t.arm.W = [-2.6, 1.3, 90];
        lege(t, x, y, az);
        Q.push(lege(t.arm, w[0], w[1], az));
        t.arm = null;
      }
    const L = Q.map(t => ({
        id: t.id,
        x: r2(t.x),
        y: r2(t.y),
        az: t.az,
        szene: /^film/.test(t.S[0]) ? '' : t.S[0].split(':')[0],
        szenen: t.S,
        fest: !!t.fest,
        unter: ORT[t.id].aussen ? false : HEUTE[t.id] ? t.x === HEUTE[t.id].x && t.y === HEUTE[t.id].y : unterDach(t),
        aussen: !!ORT[t.id].aussen,
        wagen: t.RW.map(r2),
        moebel: ORT[t.id].aussen ? [] : einmal(t.RM.map(r => r.map(r2))),
        frei: ORT[t.id].aussen ? [] : einmal(t.RF.map(r => r.map(r2))),
        r: huelle(t.RM).map(r2),
      })),
      K = dach(Q).map(r2),
      M = dach(Q, true),
      w = r2(K[1] - K[0]),
      d = r2(K[3] - K[2]),
      m2 = r2(w * d),
      muss = min(m2, r2(flaeche(M)));
    const p = {
      L,
      ort: Object.fromEntries(L.map(e => [e.id, e])),
      w,
      d,
      m2,
      dach: { muss, soll: r2(m2 - muss), rahmen: M.map(r2) },
      gang: enge(L, K, v.s),
      rahmen: K,
      stufe: o.stufe || '',
      sperr: o.sperr || [],
      tor: [r2(K[0]), r2(v.s * (VORN + GANG / 2))],
      seite: v.s,
      wert: r2(v.wert),
      hand: !!v.hand,
    };
    // before the table at the rails: there the block comes down from its cart
    p.ort.vortisch = { id: 'vortisch', wagen: [TISCH[0] - 0.05, TISCH[1] + 0.94, 90] };
    richteWagen(p, Q, F);
    parke(p, Q, F);
    return p; // prettier-ignore
  }
  // ---------------------------------------------------------------- the way with the trolley ----------------------------------------------------------------
  // what stands there, as FLAUF.gehe takes it (its headings are the catalogue's: a quarter turn more)
  function hindernisse(p) {
    if (p.H) return p.H;
    const R = p.L.flatMap(e => e.moebel);
    for (const s of p.sperr || []) R.push(...streifen(s, [-s.w / 2, s.w / 2, -s.d / 2, s.d / 2]));
    const H = mitR(R);
    Object.defineProperty(p, 'H', { value: H, enumerable: false });
    return H;
  }
  function mitR(R) {
    const H = FLAUF.hindernisse(R.map(r => ({ x: (r[0] + r[1]) / 2, y: (r[2] + r[3]) / 2, az: 90, w: r[1] - r[0], d: r[3] - r[2] }))); // prettier-ignore
    H.R = R;
    return H;
  }
  // the ground in cells of 12 cm, once for every breadth: 1 where a cart so broad cannot be
  const ZELLE = 0.12;
  function raster(H, r, P = []) {
    const k = round(r * 100),
      Z = H.Z || (H.Z = new Map()),
      da = Z.get(k);
    if (da && P.every(p => p[0] > da.x0 + 0.4 && p[1] > da.y0 + 0.4 && p[0] < da.x1 - 0.4 && p[1] < da.y1 - 0.4)) return da; // prettier-ignore
    // (a tree at the other end of the garden does not make it larger)
    const K = huelle([...H.R.filter(q => q[1] > -26 && q[0] < 9 && q[3] > -9 && q[2] < 12), ...P.map(p => [p[0], p[0], p[1], p[1]])]), // prettier-ignore
      x0 = K[0] - 2.4,
      y0 = K[2] - 2.4,
      nx = ceil((K[1] + 2.4 - x0) / ZELLE),
      ny = ceil((K[3] + 2.4 - y0) / ZELLE),
      zu = new Uint8Array(nx * ny);
    for (const q of H.R) {
      const a = max(0, ceil((q[0] - r - x0) / ZELLE - 0.5)),
        b = min(nx - 1, floor((q[1] + r - x0) / ZELLE - 0.5));
      for (let y = max(0, ceil((q[2] - r - y0) / ZELLE - 0.5)); y < ny && y0 + (y + 0.5) * ZELLE < q[3] + r; y++)
        if (b >= a) zu.fill(1, y * nx + a, y * nx + b + 1);
    }
    zu.fill(1, 0, nx);
    zu.fill(1, nx * ny - nx);
    for (let c = nx; c < nx * ny; c += nx) zu[c] = zu[c - 1] = 1;
    const G = { x0, y0, x1: x0 + nx * ZELLE, y1: y0 + ny * ZELLE, nx, ny, zu, D: new Float32Array(nx * ny), V: new Int32Array(nx * ny), M: new Int32Array(nx * ny), m: 0, A: new Uint8Array(nx * ny) }; // prettier-ignore
    Z.set(k, G);
    return G;
  }
  const NACH = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]]; // prettier-ignore
  // the cells around the ends of a way are open, whatever stands there (the last step beside a machine may be narrow)
  const auf = (G, L, v) => {
    for (const c of L)
      for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) if (x * x + y * y < 8.5) G.A[c + y * G.nx + x] = v; // prettier-ignore
  };
  const zelle = (G, p) => floor((p[1] - G.y0) / ZELLE) * G.nx + floor((p[0] - G.x0) / ZELLE);
  // From cell s to cell e, or to all of them (e -1): G.D how far, G.V where from, both only where G.M is G.m. A cell close to something (eng) counts half as much again: so it goes through the
  // middle of a gap, and who walks behind has room to swing out
  const KOPF = new Int32Array(4096),
    WER = new Int32Array(1 << 18),
    DANN = new Int32Array(1 << 18),
    NX = Int32Array.from(NACH, q => q[0]),
    NY = Int32Array.from(NACH, q => q[1]);
  function flut(G, eng, s, e) {
    const { nx, zu, D, V, M, A } = G,
      m = ++G.m,
      ex = e % nx,
      ey = floor(e / nx),
      weit = (x, y) => {
        const u = abs(x - ex),
          v = abs(y - ey);
        return u > v ? u + 0.4142 * v : v + 0.4142 * u;
      },
      q0 = e < 0 ? 0 : weit(s % nx, floor(s / nx)),
      halt = KOPF.length;
    let n = 1; // (so many entries: which cell, which one comes after it in its bucket)
    KOPF.fill(0);
    KOPF[0] = 1;
    WER[1] = s;
    DANN[1] = D[s] = 0;
    M[s] = m;
    V[s] = -1;
    for (let k = 0, z = 0; k < halt && z < n && (e < 0 || M[e] !== m); k++)
      for (let q = KOPF[k]; q; q = KOPF[k]) {
        const c = WER[q],
          cx = c % nx,
          cy = (c / nx) | 0,
          dc = D[c];
        KOPF[k] = DANN[q];
        z++;
        if (dc + (e < 0 ? 0 : weit(cx, cy)) - q0 < k / 2 - 0.51) continue;
        for (let i = 0; i < 8; i++) {
          const x = cx + NX[i],
            y = cy + NY[i],
            j = y * nx + x;
          if (zu[j] && !A[j]) continue; // (the outermost cells are closed)
          const d = dc + (i < 4 ? 1 : 1.4142) * (eng[j] ? 1.5 : 1);
          if (M[j] === m && d > D[j] - 1e-4) continue;
          M[j] = m;
          D[j] = d;
          V[j] = c;
          let f = ((d + (e < 0 ? 0 : weit(x, y)) - q0) * 2 + 0.5) | 0;
          if (f < k) f = k;
          if (f >= halt || n + 2 > WER.length) continue;
          WER[++n] = j;
          DANN[n] = KOPF[f];
          KOPF[f] = n;
        }
      }
    return e < 0 || M[e] === m;
  }
  // the shortest way for a cart so broad, pulled tight, or null. As FLAUF.gehe, but over the whole place, quick enough for a hundred of them
  function pfad(H, a, b, r) {
    const G = raster(H, r, [a, b]),
      { x0, y0, nx, zu, A, V } = G,
      eng = raster(H, r + 0.17, [a, b]).zu,
      s = zelle(G, a),
      e = zelle(G, b),
      sicht = (p, q) => {
        const n = ceil(hypot(q[0] - p[0], q[1] - p[1]) / 0.08),
          dx = (q[0] - p[0]) / n / ZELLE,
          dy = (q[1] - p[1]) / n / ZELLE;
        let x = (p[0] - x0) / ZELLE,
          y = (p[1] - y0) / ZELLE,
          l = 0;
        for (let k = 1; k < n; k++) {
          x += dx;
          y += dy;
          const c = (y | 0) * nx + (x | 0);
          if (zu[c]) {
            if (!A[c]) return Infinity;
          } else l += eng[c];
        }
        return (l * 0.08) / ZELLE; // (so many cells of it are close to something)
      };
    auf(G, [s, e], 1);
    let T = null;
    if (sicht(a, b) < 1) T = [a, b];
    else if (flut(G, eng, s, e)) {
      const W = [b];
      for (let k = V[e]; k !== s && k >= 0; k = V[k])
        W.push([x0 + ((k % nx) + 0.5) * ZELLE, y0 + (floor(k / nx) + 0.5) * ZELLE]);
      W.push(a);
      W.reverse();
      // only the corners stay, as long as the straight line does not come closer to things than the way found
      const nah = [0];
      for (let k = 1; k < W.length; k++) nah.push(nah[k - 1] + eng[zelle(G, W[k])]);
      T = [a];
      for (let k = 0; k < W.length - 1;) {
        let j = k + 1;
        for (let w = 16; w; w >>= 1) while (j + w < W.length && sicht(W[k], W[j + w]) <= nah[j + w] - nah[k] + 1.5) j += w; // prettier-ignore
        T.push(W[(k = j)]);
      }
    }
    auf(G, [s, e], 0);
    return T;
  }
  // how far it is from b to other places: p → metres, Infinity where it does not get to (good until the next search)
  function feld(H, b, r) {
    const G = raster(H, r, [b]),
      s = zelle(G, b);
    auf(G, [s], 1);
    flut(G, raster(H, r + 0.17, [b]).zu, s, -1);
    auf(G, [s], 0);
    return p => {
      let d = Infinity;
      if (p[0] < G.x0 + 0.5 || p[1] < G.y0 + 0.5 || p[0] > G.x1 - 0.5 || p[1] > G.y1 - 0.5) return d;
      const c = zelle(G, p);
      for (let y = -2; y < 3; y++)
        for (let x = -2; x < 3; x++) {
          const j = c + y * G.nx + x;
          if (G.M[j] === G.m) d = min(d, G.D[j] + abs(x) + abs(y));
        }
      return d * ZELLE;
    };
  }
  // ---------------------------------------------------------------- the carts ----------------------------------------------------------------
  // The way as it is really gone (fert/fert_wagen.js bahn): the cart turns, its rear cuts the corner, behind it goes the one who pushes. All of that has to be free, not the line alone
  const MANN = 0.3, // half as broad as he is with his elbows, and so far behind his middle
    art = a => (/^(park:)?platten$/.test(a) ? 'platten' : /^(leim|park:block)$/.test(a) ? 'block' : 'bretter');
  // a rectangle [x0, x1, y0, y1] of a cart that stands at x, y with heading th against an upright one q
  function beruehrt(x, y, s, c, r, q) {
    const hx = (r[1] - r[0]) / 2,
      hy = (r[3] - r[2]) / 2,
      mx = (r[0] + r[1]) / 2,
      my = (r[2] + r[3]) / 2,
      dx = x + mx * c + my * s - (q[0] + q[1]) / 2,
      dy = y - mx * s + my * c - (q[2] + q[3]) / 2,
      gx = (q[1] - q[0]) / 2,
      gy = (q[3] - q[2]) / 2,
      S = abs(s),
      C = abs(c);
    return abs(dx) < gx + hx * C + hy * S && abs(dy) < gy + hx * S + hy * C && abs(dx * c - dy * s) < hx + gx * C + gy * S && abs(dx * s + dy * c) < hy + gx * S + gy * C; // prettier-ignore
  }
  // the cart, and he behind it, with so much room around them
  const zug = (was, g, m = g) => {
    const M = FWAGEN.MASS[was],
      w = M.w / 2 + g,
      l = M.l / 2 + g;
    return [
      [-w, w, -l, l],
      [-MANN - m, MANN + m, -M.mann - MANN - m, -l],
    ];
  };
  // the same trip in a rough way, for the search: a point every hand's breadth, the corners rounded, the cart's heading a little behind that of the way, at both ends as it stands there. The rules
  // are those of FWAGEN.bahn, a thirtieth of its time
  const wrap = FWAGEN.wrap,
    glatt = t => ((t = max(0, min(1, t))), t * t * (3 - 2 * t));
  function grob(was, P, a0, a1) {
    const M = FWAGEN.MASS[was],
      DS = 0.1,
      E = [P[0]];
    for (let i = 1; i < P.length - 1; i++) {
      const [p, q, z] = [P[i - 1], P[i], P[i + 1]],
        u = hypot(p[0] - q[0], p[1] - q[1]) || 1,
        v = hypot(z[0] - q[0], z[1] - q[1]) || 1,
        d = min(0.5, u / 2, v / 2);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const k = (1 - t) * (1 - t),
          l = t * t,
          m = 1 - k - l,
          f = c => k * (q[c] + ((p[c] - q[c]) * d) / u) + m * q[c] + l * (q[c] + ((z[c] - q[c]) * d) / v);
        E.push([f(0), f(1)]);
      }
    }
    E.push(P[P.length - 1]);
    const C = [E[0]];
    let rest = DS;
    for (let i = 1; i < E.length; i++) {
      const [a, b] = [E[i - 1], E[i]],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      let s = rest;
      for (; s < l; s += DS) C.push([a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]);
      rest = s - l;
    }
    C.push(E[E.length - 1]);
    const n = C.length,
      L = (n - 1) * DS,
      th = new Float64Array(n),
      ri = (i, j) => atan2(C[j][0] - C[i][0], C[j][1] - C[i][1]) / D2R,
      ph = i => ri(max(0, i - 1), min(n - 1, i + 1)),
      um = (az, r) => (abs(wrap(az - r)) > (M.beide ? 90 : 100) ? az + 180 : az),
      r0 = ri(0, min(n - 1, 5)),
      r1 = ri(max(0, n - 6), n - 1);
    th[0] = ph(0);
    for (let i = 1; i < n; i++) th[i] = th[i - 1] + (sin(max(-90, min(90, wrap(ph(min(n - 1, i + 2)) - th[i - 1]))) * D2R) * DS) / 0.6 / D2R; // prettier-ignore
    const e = wrap(um(a0, r0) - th[0]),
      q = wrap(um(a1, r1) - th[n - 1]),
      b0 = min(0.35 + (1.15 * abs(wrap(um(a0, r0) - r0))) / 90, 0.92 * L) || 0.1,
      b1 = min(0.45 + (1.5 * abs(wrap(um(a1, r1) - r1))) / 90, 0.92 * L) || 0.1,
      still = min(0.12, 0.1 * L);
    for (let i = 0; i < n; i++) th[i] += e * (1 - glatt((i * DS) / b0)) + q * glatt((i * DS - L + b1) / (b1 - still || 1)); // prettier-ignore
    return { was, C, th, n, L };
  }
  // how much of a trip touches something (in steps of a hand's breadth), 0: none of it
  function stoesse(T, R, wo = null, luft = 0.04) {
    // (where the trip is only guessed they get a little more room, the cart not where it stands)
    const eng = zug(T.was, -0.01, T.R ? -0.01 : 0.06),
      weit = T.R ? eng : zug(T.was, luft, 0.06);
    let n = 0;
    const je = max(1, round(0.1 / (T.L / (T.n - 1) || 0.1)));
    for (let i = 0; i < T.n; i = i === T.n - 1 ? T.n : min(T.n - 1, i + je)) {
      const Z = min(i, T.n - 1 - i) * T.L < 0.5 * T.n ? eng : weit,
        s = sin(T.th[i] * D2R),
        c = cos(T.th[i] * D2R),
        [x, y] = T.C[i];
      for (const q of R) {
        if (x < q[0] - 1.8 || x > q[1] + 1.8 || y < q[2] - 1.8 || y > q[3] + 1.8) continue;
        // (over a folded sheet, a slab on the ground he steps, the cart does not roll)
        if (beruehrt(x, y, s, c, Z[0], q) || (!(q[4] < 0.15) && beruehrt(x, y, s, c, Z[1], q))) {
          n++;
          if (wo) wo.push([x, y]);
          break;
        }
      }
    }
    return n;
  }
  // where something stands or starts from: a place, or a cart's own corner ('park:block')
  const stelleVon = (p, a) => (a.startsWith('park:') ? p.park && p.park[a.slice(5)] : p.ort[a] && p.ort[a].wagen);
  function weg(p, a, b, o = {}) {
    const A = stelleVon(p, a),
      B = stelleVon(p, b);
    if (!A || !B) return null;
    const was = o.was || art(a === 'saege' ? b : a),
      name = JSON.stringify([A, B, was, o.r || 0, o.grob || 0, o.steht || 0]),
      merk = p.W || Object.defineProperty(p, 'W', { value: new Map(), enumerable: false }).W;
    if (!merk.has(name)) merk.set(name, suche(p, A, B, was, o));
    return merk.get(name);
  }
  // the corners of a way moved by a hand's length or two, as long as less is touched for it
  function ruecke(P, teile, R, weiter) {
    let Q = P.map(p => [p[0], p[1]]),
      wo = [],
      n = teile(Q, wo),
      c = lang(Q) + 2.5 * n;
    for (let runde = 0; runde < 4 && n; runde++) {
      let neu = null;
      for (let i = 1; i < Q.length - 1; i++) {
        // (only the corners near by have to do with it)
        if (!wo.some(w => hypot(w[0] - Q[i][0], w[1] - Q[i][1]) < 2.3)) continue;
        for (const d of [0.4, 0.9])
          for (const [x, y] of NACH) {
            const f = x && y ? d * 0.7071 : d,
              q = [Q[i][0] + x * f, Q[i][1] + y * f];
            if (!weiter() || !klar(R, Q[i - 1], q, i > 1 ? 0.3 : 0.2) || !klar(R, q, Q[i + 1], i < Q.length - 2 ? 0.3 : 0.2)) continue; // prettier-ignore
            const Z = Q.slice();
            Z[i] = q;
            const m = teile(Z),
              k = lang(Z) + 2.5 * m;
            if (k < c - 0.05) [neu, n, c] = [Z, m, k];
          }
      }
      if (!neu) break;
      Q = neu;
      if (n) teile(Q, (wo = []));
    }
    return Q;
  }
  // nothing nearer than r to the straight line from a to b
  const klar = (R, a, b, r) => !R.some(q => quert(a, b, [q[0] - r, q[1] + r, q[2] - r, q[3] + r]));
  function quert(a, b, q) {
    let u = 0,
      v = 1;
    for (const i of [0, 1]) {
      const d = b[i] - a[i],
        lo = q[i * 2],
        hi = q[i * 2 + 1];
      if (abs(d) < 1e-9) {
        if (a[i] <= lo || a[i] >= hi) return false;
        continue;
      }
      u = max(u, min((lo - a[i]) / d, (hi - a[i]) / d));
      v = min(v, max((lo - a[i]) / d, (hi - a[i]) / d));
      if (u >= v) return false;
    }
    return true;
  }
  const AUSWEG = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ];
  const lang = P => P.reduce((s, q, i) => (i ? s + hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), 0);
  function suche(p, A, B, was, o) {
    let H = o.H || hindernisse(p);
    if (o.steht && o.steht.length) {
      const R = o.steht.flatMap(s =>
        streifen({ x: s.x, y: s.y, az: s.az || 0 }, [-s.w / 2, s.w / 2, -s.d / 2, s.d / 2])
      );
      H = mitR([...H.R, ...R]);
    }
    const von = [A[0], A[1]],
      nach = [B[0], B[1]],
      R = H.R,
      // a metre and a bit straight on out of its place, straight into the next one: so he does not swing out there
      vor = (Q, d) => [Q[0] + sin(Q[2] * D2R) * d, Q[1] + cos(Q[2] * D2R) * d];
    let best = null;
    let mal = 0;
    const teile = (P, wo) => (mal++, stoesse(grob(was, P, A[2], B[2]), R, wo, o.grob === true ? -0.01 : 0.04)),
      nimm = (P, n) => {
        const m = lang(P),
          c = m + 2.5 * n;
        if (!best || c < best.c - 0.01) best = { P, m, n, c };
      },
      genau = P => stoesse(FWAGEN.bahn({ was, P, von: { x: A[0], y: A[1], az: A[2] }, nach: { x: B[0], y: B[1], az: B[2] } }), R); // prettier-ignore
    const P0 = pfad(H, von, nach, o.r || 0.42) || pfad(H, von, nach, 0.34);
    // (what the guess already finds bad is not worked out)
    if (P0) nimm(P0, (n => (o.grob || n > 3 ? n : genau(P0)))(teile(P0)));
    // Where he or the cart would touch something: straight on out of its place and straight into the next one, or as wide as it can be had, and the corners moved about a little – mostly the
    // turn comes later, so that he has passed the edge before he swings out
    if (best && best.n && o.grob !== true && hypot(von[0] - nach[0], von[1] - nach[1]) > 0.4) {
      const L = [P0];
      for (const [d0, d1] of AUSWEG) {
        if (!klar(R, von, d0 ? vor(A, d0) : von, 0.2) || !klar(R, nach, d1 ? vor(B, d1) : nach, 0.2)) continue;
        const P = pfad(H, d0 ? vor(A, d0) : von, d1 ? vor(B, d1) : nach, 0.42);
        if (P) L.push([...(d0 ? [von] : []), ...P, ...(d1 ? [nach] : [])]);
      }
      const weit = !o.grob && pfad(H, von, nach, 0.56);
      if (weit) L.push(weit);
      const K = L.map(P => [lang(P) + 2.5 * teile(P), P]).sort((p, q) => p[0] - q[0]);
      let n = 0;
      if (o.grob) nimm(K[0][1], round((K[0][0] - lang(K[0][1])) / 2.5));
      for (const [, P] of K) {
        // (one that is clean, but a long way round, does not end it)
        if (o.grob || n > (o.H ? 1 : 3) || (!best.n && lang(P) > best.m - 1)) continue;
        n++;
        mal = 0;
        const Q = ruecke(P, teile, R, () => mal < (o.H ? 30 : 60));
        nimm(Q, genau(Q));
      }
    }
    const P = best ? best.P : [von, nach];
    return { P, m: lang(P), frei: !!best, mann: !!best && !best.n, stoesst: best ? best.n : -1 };
  }
  // ---- the trolley's places looked at once more, now that everything stands: where somebody would bump into something on one of his ways it waits a little to one side ----
  const wege = (p, F) => {
    const L = [];
    for (let i = 1; i < F.length; i++) {
      const a = F[i - 1].ort,
        b = a === 'leim' && F[i].ort === 'saege' ? 'vortisch' : F[i].ort;
      if (a !== b && p.ort[a] && p.ort[b] && !L.some(q => q[0] === a && q[1] === b)) L.push([a, b]);
    }
    // (glued at the table before the rails the block needs no cart)
    return L.filter(([a]) => a !== 'leim' || !amTisch(p));
  };
  const amTisch = p => p.ort.leim && p.ort.leim.x === TISCH[0] && p.ort.leim.y === TISCH[1];
  const teuer = w => (w && w.frei ? w.stoesst : 60);
  function richteWagen(p, Q, F) {
    const L = wege(p, F);
    for (const t of Q) {
      const e = p.ort[t.id],
        mein = L.filter(q => q.includes(t.id));
      if (e.aussen || !mein.length) continue;
      // (as soon as it is worse than what one has it is not reckoned to the end)
      const kostet = halt => {
          let c = 0;
          for (const [a, b] of mein) if ((c += teuer(weg(p, a, b, { grob: true }))) >= halt) return c;
          return c;
        },
        n = kostet(Infinity);
      // (what the rough guess finds may still go: then the way as it is really gone decides, the film asks for it anyway)
      if (!n || mein.every(([a, b]) => (w => w.mann && w.m < weg(p, a, b, { grob: true }).m + 2)(weg(p, a, b))))
        continue;
      let best = [n, e.wagen];
      for (const [d, W] of andere(t, p).slice(0, 10)) {
        if (d >= best[0]) break;
        e.wagen = W;
        const k = kostet(best[0] - d) + d;
        if (k < best[0]) best = [k, W];
        if (k - d < 1) break;
      }
      e.wagen = best[1];
    }
  }
  // other places for it, a step or two from the usual one: beside its own furniture and that of the others, not where somebody stands at work, not before a lens, and he who pushes it has room
  // on both sides, else on one
  function andere(t, p) {
    const R = hindernisse(p).R,
      // (v44-werk: never behind a wall: one would walk round the house to fetch it)
      wand = (p.sperr || []).filter(q => min(q.w, q.d) < 0.2).flatMap(q => streifen(q, [-q.w / 2, q.w / 2, -q.d / 2, q.d / 2])), // prettier-ignore
      l = FWAGEN.MASS.bretter.l / 2 + 0.03,
      b = FWAGEN.MASS.bretter.w / 2 + 0.03,
      L = [];
    for (const az of [90, 0])
      for (let dy = -0.7; dy < 1.1; dy += 0.35)
        for (let dx = -1.4; dx < 1.41; dx += 0.35) {
          const x = t.W[0] + dx,
            y = t.W[1] + dy,
            [hx, hy] = az ? [l, b] : [b, l];
          if (t.E.some(e => x + hx > e.leute[0] - 0.25 && x - hx < e.leute[1] + 0.25 && y + hy > e.leute[2] - 0.25 && y - hy < e.leute[3] + 0.25)) continue; // prettier-ignore
          const w = welt(t, x, y),
            P = { x: w[0], y: w[1], az: t.az },
            [k] = streifen(P, [-hx, hx, -hy, hy]);
          if (R.some(q => trifft(k, q, 0.02)) || t.RB.some(c => verdeckt(c, [...k, 1]))) continue;
          if (wand.some(q => quert(w, [t.x, t.y], q))) continue;
          const s = [1.3, -1.3].filter(d => {
            const [m] = streifen(P, az ? [min(0, d), max(0, d), -MANN, MANN] : [-MANN, MANN, min(0, d), max(0, d)]);
            return !R.some(q => !(q[4] < 0.15) && trifft(m, q, 0));
          }).length;
          if (s) L.push([hypot(dx, dy) + (2 - s) * 0.8 + (az === t.W[2] % 180 ? 0 : 0.5), [r2(w[0]), r2(w[1]), (t.az + az) % 360]]); // prettier-ignore
        }
    return L.sort((p, q) => p[0] - q[0]);
  }
  // ---- where the carts stand while nobody needs them: at the edge of the rows, out of every way and every shot, as near as may be to where they are needed ----
  function parke(p, Q, F) {
    const M = FWAGEN.MASS,
      R = hindernisse(p).R,
      frei = p.L.flatMap(e => e.frei),
      spur = [], // where carts and people go
      K = p.rahmen,
      B = Q.flatMap(t => t.RB),
      letzt = F[F.length - 1].ort,
      // the ways it really goes: off to its work, back from it, and how much each of them counts
      GANGE = {
        block: [...(amTisch(p) ? [] : [['park:block', 'leim', 1]]), ['vortisch', 'park:block', 1]],
        platten: [['leim', 'park:platten', 1], ['park:platten', 'platten', 1]],
        bretter: [['park:bretter', 'saege', 1], [letzt, 'park:bretter', 0.4]],
      }, // prettier-ignore
      merke = (a, b, was, P) => {
        const T = grob(was, P, stelleVon(p, a)[2], stelleVon(p, b)[2]);
        for (let i = 0; i < T.n; i += 3) spur.push(T.C[i], [T.C[i][0] - sin(T.th[i] * D2R) * M[was].mann, T.C[i][1] - cos(T.th[i] * D2R) * M[was].mann]); // prettier-ignore
      };
    for (const [a, b] of wege(p, F)) {
      const w = weg(p, a, b, { grob: true });
      if (w && w.frei) merke(a, b, art(a), w.P);
    }
    // (the carts at rest at a place: they and he who takes hold of them)
    for (const e of [...p.L, p.ort.vortisch]) if (!e.aussen) spur.push([e.wagen[0], e.wagen[1]]);
    p.park = {};
    const da = [];
    for (const was of ['bretter', 'block', 'platten']) {
      const Z = GANGE[was].filter(([a, b]) => (a.startsWith('park') || p.ort[a]) && (b.startsWith('park') || p.ort[b])),
        ziel = Z.map(([a, b, v]) => [p.ort[a.startsWith('park') ? b : a].wagen, v]),
        H = mitR([...R, ...da.map(k => [...k, 1])]),
        hx = M[was].w / 2 + 0.06,
        hy = M[was].l / 2 + 0.06,
        L = [];
      // (V52: a workshop that is furnished has its free corners on the other side of the mill, too)
      for (
        let x = K[0] - 2.2;
        x < (p.L.every(e => e.fest || e.aussen || e.id === 'saege') ? K[1] + 1.4 : 0.2);
        x += 0.2
      )
        for (let y = min(-2.6, K[2] - 1.2); y < K[3] + 1.4; y += 0.2)
          for (const quer of [0, 1]) {
            const k = quer ? [x - hy, x + hy, y - hx, y + hx] : [x - hx, x + hx, y - hy, y + hy],
              raus = max(0, K[0] - k[0]) + max(0, k[1] - K[1]) + max(0, K[2] - k[2]) + max(0, k[3] - K[3]),
              r = min(1.5, raus * 1.5);
            L.push([r, k, [r2(x), r2(y), quer ? 90 : 0], r]);
          }
      // (V52: between two machines only just as broad as the cart: then a rougher guess – what really goes is asked below)
      for (const radius of [0.42, 0.3]) {
        const Z2 = ziel.map(([q, v]) => [feld(H, q, radius), v]);
        for (const e of L) e[0] = e[3] + Z2.reduce((n, [d, v]) => n + d(e[2]) * 0.45 * v, 0);
        if (L.some(e => e[0] < Infinity)) break;
      }
      L.sort((a, b) => a[0] - b[0]);
      // (the nearest first, every other one farther off from those that were no good: the first one where he gets round everywhere)
      const gut = [];
      // (V52: in a full workshop a corner that a lens looks over or somebody passes closely is better than none)
      for (const luft of [0.42, 0.12]) {
        if (gut.length) break;
        for (const [c, k, W, r] of L) {
          if (gut.length > 5 || c === Infinity || (gut.length && c > min(...gut.map(q => q.c)))) break;
          if (gut.some(q => hypot(q.W[0] - W[0], q.W[1] - W[1]) < 0.3 + 0.4 * gut.length)) continue;
          if (R.some(q => trifft(k, q, 0)) || frei.some(q => trifft(k, q, 0)) || da.some(q => trifft(k, q, 0.05)))
            continue;
          if (spur.some(q => q[0] > k[0] - luft && q[0] < k[1] + luft && q[1] > k[2] - luft && q[1] < k[3] + luft))
            continue;
          if (luft > 0.4 && B.some(b => verdeckt(b, [...k, M[was].h]))) continue;
          const hier = a => (a.startsWith('park') ? W : p.ort[a].wagen),
            T = Z.map(([a, b]) => suche(p, hier(a), hier(b), was, { H }));
          gut.push({ c: T.reduce((n, w, i) => n + 3 * teuer(w) + w.m * 0.45 * Z[i][2], r), W, k, T });
          if (T.every(w => w.mann) && gut[gut.length - 1].c < c + 1) break;
        }
      }
      gut.sort((a, b) => a.c - b.c);
      p.park[was] = gut.length ? gut[0].W : null;
      if (!gut.length) continue;
      da.push(gut[0].k);
      Z.forEach(([a, b], i) => merke(a, b, was, gut[0].T[i].P));
    }
  }
  // what of the others stands between an eye and what it looks at, both in the frame of the saw: ids        (gg/gg_fertigung_station.js asks before it takes a shot)
  const sicht = (p, id, auge, ziel) => p.L.filter(e => e.id !== id && e.moebel.some(r => verdeckt([...auge, ...ziel], r))).map(e => e.id); // prettier-ignore
  // V52: on foot from one place to another, round everything that stands there, and round the rectangles dazu → [[x, y] …]
  const zuFuss = (p, a, b, dazu = []) => {
    const H = dazu.length ? mitR([...hindernisse(p).R, ...dazu]) : hindernisse(p);
    return pfad(H, a, b, 0.3) || pfad(H, a, b, 0.2) || [a, b];
  };
  return { ORT, ortVon, folge, plan, weg, zuFuss, sicht, hindernisse: p => hindernisse(p).R, gehweit: (p, von) => feld(hindernisse(p), von, 0.3), TISCH, HEUTE, STUFEN: Object.keys(VON_HAND) }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.FHALLE = FHALLE;
