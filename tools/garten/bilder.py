#!/usr/bin/env python3
"""feat/garten-bilder: a picture for every entry of the library of the garden workplace, rendered from the model itself.

    bash tools/browser_lock.sh python3 tools/garten/bilder.py                    # what is missing (resumable)
    bash tools/browser_lock.sh python3 tools/garten/bilder.py --neu              # everything anew
    bash tools/browser_lock.sh python3 tools/garten/bilder.py --nur bau-sauna,pflanze-hasel   # only these (always anew)
    bash tools/browser_lock.sh python3 tools/garten/bilder.py --art bau,vorlage  # only these kinds
    python3 tools/garten/bilder.py --index                                       # no browser: index.json and the sheet from the files

Boots the built page (viz3/dist, ?szenario=gartenbau, render tier „hoch“, a June afternoon), sets every entry alone on the open lawn east
of the garden (PLATZ), frames it (the camera always looks the same way, BLICK; the thing is turned towards it) and saves
viz3/extra/garten-bilder/dist/gbau/bilder/<art>-<id>.jpg (400 × 300, ≤ 30 kB) plus index.json – what GBBILD (viz3/src/gbau/gb_bilder.js)
serves to the library. art: bau (GBKAT.TYPEN), vorlage (GBKAT.VORLAGEN), pflanze and gilde (the planner's database, ten years old, in leaf),
heutebaum (v27-arten: a tree or shrub that stands already, GBBESTREIN.ARTEN, on the day of the year one knows it by).

Nothing may hide the thing. Every picture is rendered three times from the same camera – with the thing, without it, and with a plain
box in its place – and checked: the thing changed the picture where it should stand (with ↔ without), and nothing stands in front of
the box (without ↔ box). If a check fails the whole set-up is turned to another azimuth; if all fail the entry is reported and the
tool ends with exit code 1. A contact sheet of everything goes to out/garten-bilder/sheet.jpg (needs Pillow) – look at it.

The browser is shared on the chat machine: always behind tools/browser_lock.sh, own port (--port, default 9071), never while
viz3/dist is being rebuilt. Details and decisions: docs/features/garten-bilder.md.
"""
import argparse, base64, hashlib, json, os, re, socket, subprocess, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'viz3', 'test'))
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
ARTEN = ['bau', 'vorlage', 'pflanze', 'gilde', 'bestand', 'moebel', 'heute', 'heutebaum']
KEY_RE = re.compile(r'^(bau|vorlage|pflanze|gilde|bestand|moebel|heute|heutebaum)-[a-z0-9]+(-[a-z0-9]+)*$')
BREIT, HOCH = 400, 300          # the picture saved
MAX_BYTES = 30000               # each
MAX_ALLE = 20 * 1024 * 1024     # all together – about 900 pictures (3 MB in the brief for 95 entries, then 5 and 6 MB; Falko 18.12.: 8 MB or more, for the future; 746 with V50: 16 MB)
# ---- one place, one light, one direction for all (found 3.12.2026, see the feature doc) ----
PLATZ = (30.0, -19.0)           # site metres: the meadow east of the garden, between its fence, the brook and the paddock
BLICK = 50.0                    # compass direction the camera looks to: meadow, the brook's bank, the track, the field – no tree, no building
ZEIT = 15 + 20 / 60             # game clock (1 June): the sun (232°, 52° high) stands behind the camera – fronts lit, the side a little less
ZEIT_ART = {'heutebaum': 12.0}  # v27-arten: trees at noon (sun 147°, 58° high): lit from the side a crown has depth and its own green, lit from the front it is pale and flat
WIESE_TAG = 174                 # day of the year for the vegetation only (23 June): this meadow is cut for hay between day 166 and 172,
                                # then it is short and calm – on 1 June it stands 0.7 m high, in flower, and hides a bench
WIESE_FREI = 0.75               # … checked at the start of every run: a box 40 cm high must stand this free at the place
FUELL = (0.72, 0.64)            # the thing's bounds fill this share of the frame's width / height (a card may crop to 2:1)
# furniture (art moebel, gg/gg_dinge.js) stands indoors: on a floor of boards laid over the meadow, wall things before a light wall
BODEN_HOCH = 1.0                # the floor's top above the ground: the mown meadow, its flowers and the low bank of the brook stay below
BODEN_GROSS = 60                # its size (m): at 26° and more above the horizon nothing but floor (or the wall) is behind a thing
# other azimuths to try when something hides the thing: the whole set-up (thing and camera) turned by so many degrees
AUSWEICH = [0, 24, -24, 48, -48, 90, -90, 180]
# the buildings of today stand where they stand: the camera goes round them, beginning on the sun's side (degrees from there), and
# takes the direction from which most of the building's box is seen; BESTAND_BLICK: a direction to look to that is tried first
BESTAND_RUND = [0, -30, 30, -60, 60, -90, 90, -120, 120, -150, 150, 180]
BESTAND_FREI = 0.8              # at least this share of the box must be free (eaves and porches stand before it: never all of it)
HEUTE_FREI = 0.55               # garten-bestand (V20t): a small thing of today stands in the grass and among other things
BESTAND_BLICK = {}
# plants of the bed atlas (gplan/gplan_3d.js KARTE) that are not themselves in June: the month their picture is drawn in (18.12.2026)
MONAT = {'narzisse': 4, 'pfluecksalat': 5, 'erbse': 7, 'lavendel': 7, 'tomate': 8, 'zucchini': 8, 'sonnenblume': 8, 'phlox': 8,
         'sonnenhut': 8, 'kuerbis': 9, 'gruenkohl': 9}
# V54: what is bought for its flowers or its autumn stands so on its card, as the fruit trees do with their fruit (obst_karten.mjs)
BLUETE = {'zierkirsche': 4, 'blutpflaume': 4, 'zierapfel': 5, 'tulpenmagnolie': 4, 'forsythie': 4, 'flieder': 5, 'rhododendron': 5, 'blauregen': 5, 'weigelie': 6, 'pfeifenstrauch': 6, 'kletterrose': 6,
          'bauernhortensie': 7, 'clematis': 7, 'rispenhortensie': 8, 'sommerflieder': 8, 'garteneibisch': 8, 'faecherahorn': 10, 'amberbaum': 10, 'wilder-wein': 10}
ENG = {'zucchini': 0.6, 'kuerbis': 0.5}      # set closer in the picture: they are drawn narrower than the room they take in the bed


WASSER = {'pf-mikro'} | {'vs-' + k for k in 'brunnen druck filter tischfilter wassertank erdtank regentank warmwasser dusche spuele toilette zapfstelle regner tropf kanister'.split()}     # natur-wasser


# v27-arten: forest trees of the plant database whose card is the picture of the same kind in the shelf „Heute“ (heutebaum-…): copied by --index
WIE_HEUTE = {'schwarzerle': 'alder', 'winterlinde': 'linde', 'stieleiche': 'eiche', 'rotbuche': 'buche', 'hainbuche': 'hainbuche', 'bergahorn': 'bergahorn',
             'salweide': 'salweide', 'waldkiefer': 'kiefer', 'laerche': 'laerche', 'feldahorn': 'feldahorn', 'eibe': 'eibe'}


def gemalt():
    """The plants whose card tools/garten/obst_karten.mjs draws (the lines of its SORTEN)."""
    t = open(os.path.join(ROOT, 'tools', 'garten', 'obst_karten.mjs'), encoding='utf-8').read()
    t = t[t.index('const SORTEN = {'):]
    u = open(os.path.join(ROOT, 'tools', 'garten', 'gehoelz_karten.py'), encoding='utf-8').read()      # V55: … and the ornamental trees and shrubs, seen from the ground before the sky
    u = u[u.index('KARTEN = {'):]
    return set(re.findall(r"^  '?([a-z0-9-]+)'?: ", t[:t.index('\n};')], re.M)) | set(re.findall(r"'([a-z0-9-]+)': \d", u[:u.index('}')]))


LANG = {'al-slackline': dict(dreh=38, el=17, fov=30, fuell=(0.92, 0.86)), 'al-reck': dict(dreh=38, el=15, fov=30), 'al-fahnenmast': dict(dreh=24, el=5, fov=30, oben=0.48)}


def rezept(e):
    """How an entry is set and seen: dreh – the camera stands so many degrees right of the thing's front; el – its elevation;
    fov – vertical field of view; gruppe – so many plants in a loose group; frei – the lawn's grass is taken away round it."""
    if e['id'] in ('nistkasten', 'futterhaus'):
        return dict(dreh=30, el=12 if e['id'] == 'nistkasten' else 14, fov=30, oben=0.7)   # natur-tierchen: what matters stands on a post
    if e['art'] == 'bestand':
        return dict(el=20, fov=30)
    if e['art'] == 'heute':
        # garten-bestand (V20t): a small thing of today where it stands – a little from above (the grass round it, the slabs, a fire place)
        return dict(el=30, fov=30)
    if e['art'] == 'moebel':
        h = e['mass'][1]
        # front right like a building; small things and what stands on a table from higher up, flat things (a plate, a rug) from 45°
        el = 45 if h < 0.06 else 34 if (e.get('klein') or h < 0.35) else 26
        # v65-dinge: what is long and thin is seen along its length, of a flag its upper half
        return LANG.get(e['id']) or dict(dreh=28, el=el, fov=30)
    if e['art'] == 'vorlage':
        return dict(dreh=28, el=34, fov=40)
    if e['art'] == 'gilde':
        return dict(dreh=0, el=30, fov=40, frei=True)   # ten years old: grown up the middle tree (an alder: 20 m) hides the partners
    if e['art'] == 'heutebaum':
        return dict(dreh=0, el=9 if e['h'] > 5 else 13, fov=30)      # v27-arten: as one sees a tree standing in a meadow
    if e['art'] == 'pflanze':
        if e['schicht'] in ('baum', 'kleinbaum'):
            return dict(dreh=0, el=20, fov=30, monat=BLUETE.get(e['id'], 0))
        if e['schicht'] in ('strauch', 'kletter'):
            return dict(dreh=0, el=18, fov=30, monat=BLUETE.get(e['id'], 0))
        return dict(dreh=0, el=30, fov=30, gruppe=5, frei=True, monat=MONAT.get(e['id'], 0), eng=ENG.get(e['id'], 1))
    if e.get('typ', e['id']) in ('zaun-frei', 'hecke-frei', 'mauer-frei'):
        # natur-linien: a swinging line seen more from the front; low ones from higher up, over the grass before them
        h = (e.get('o') or {}).get('h', e['h'])
        return dict(dreh=34, el=31 if h < 0.6 else 17, fov=30)
    if e.get('typ', e['id']) == 'weg-frei':
        # natur-wege: a short piece of it (setze) from nearer – one wants to see the grain and the hem of grass, not a stripe in a lawn
        # (the mown one stands among tall grass: seen along it and from higher up, else the meadow in front hides it)
        return dict(dreh=80, el=42, fov=32) if e['id'] == 'weg-frei-gras' else dict(dreh=38, el=32, fov=32)
    if e['gruppe'] == 'Hecken und Zäune':
        return dict(dreh=60, el=18, fov=30)       # along their length, at an angle
    if e['id'].startswith('lichterkette-frei'):
        return dict(dreh=18, el=7, fov=30)        # natur-aussen: one looks up to them
    if e['id'].startswith(('beet-frei', 'wiese-frei', 'huegel-frei')):
        return dict(dreh=30, el=25, fov=30)       # natur-flaechen: what grows and rises, seen from lower
    if e['gruppe'] == 'Verrücktes':               # natur-spass: what is long is seen from its beginning, along its length
        return {'seilbahn': dict(dreh=-66, el=12, fov=34), 'wackelbruecke': dict(dreh=48, el=16, fov=32), 'boulebahn': dict(dreh=205, el=27, fov=34),
                'freiluftkino': dict(dreh=30, el=19, fov=34), 'katapult': dict(dreh=146, el=14, fov=32)}.get(e['id'], dict(dreh=30, el=15, fov=30))
    if e['id'] == 'wiese':
        return dict(dreh=35, el=24, fov=30)       # the flower meadow: its flowers seen from lower, else they are dots
    if e['id'].startswith('teich-frei'):
        return dict(dreh=30, el=30, fov=30)       # natur-flaechen: one looks over its plants into the water
    if e['fl']:
        return dict(dreh=35, el=40, fov=30)       # areas, pond, paths: from above
    if e['gruppe'] == 'Aus dem eigenen Stamm' and not e['fl']:
        return dict(dreh=28, el=30 if e['h'] < 0.8 else 24 if e['h'] < 1.6 else 18, fov=30, frei=True)   # natur-hirnholz: low seats and tables would drown in the meadow
    if e['id'] in WASSER and (max(e['w'], e['d']) < 2.3 or e['id'] in ('vs-tropf', 'pf-mikro')):
        return dict(dreh=24, el=42 if e['h'] < 0.9 else 30, fov=30, frei=True, nah=True)     # natur-wasser: a tap, a pump, a vessel: the hay round it is taken away, so no box is asked (it starts 40 cm up, higher than many of them)
    if e['id'].startswith('vs-') and e['h'] < 1.5 or e['id'] == 'vs-puffer':
        # natur-versorgung: devices are small and slim – the meadow's flowers stood before them
        return dict(dreh=28, el=30 if e['h'] < 0.8 else 24, fov=(9 if e['h'] < 0.6 else 14) if e['h'] < 0.8 else 30, frei=True)  # (far away with a narrow lens: closer than 3 m the box check moves the camera)
    if e['id'] in ('pf-beetroboter', 'pf-netz', 'pf-ventile', 'pf-erntearm', 'pf-huehner', 'pf-karre', 'pf-trommel'):      # v25-roboter: one looks into them
        return dict(dreh={'pf-beetroboter': 34, 'pf-netz': 24, 'pf-ventile': 16, 'pf-huehner': 36}.get(e['id'], 30), el={'pf-ventile': 36, 'pf-netz': 27, 'pf-huehner': 22, 'pf-erntearm': 18, 'pf-karre': 24, 'pf-trommel': 20}.get(e['id'], 30), fov=26, frei=True)
    if e['id'] == 'fert-fraese':
        # V27c: tall by its bows of hose and cable, what matters is the table under them: from nearer than the others, looking onto it
        return dict(dreh=30, el=28, fov=30, fuell=(0.86, 0.88))
    if e['id'] == 'fert-fraesplatz':
        # V50: its boom with the hose goes out of the picture above, what matters is the table
        return dict(dreh=30, el=27, fov=30, fuell=(0.88, 0.88), unten=0.66)
    if e['kind'] == 'klein':
        return dict(dreh=28, el=30 if e['h'] < 0.8 else 24 if e['h'] < 1.6 else 20, fov=30)
    return dict(dreh=28, el=20, fov=30)           # buildings: from the front right, slightly above


# ---------------------------------------------------------------------------------------------------------------------------------
# the page's side: window.BT (injected once per page load)
JS = r"""
window.BT = (() => {
  const T = window.THREE, P = GAME.P, cam = GAME.cam, W = 800, H = 600, NW = 200, NH = 150;
  const rad = d => (d * Math.PI) / 180, deg = r => (r * 180) / Math.PI;
  const gnd = (x, y) => { const z = KERN.ground(x, y); return Number.isFinite(z) ? z : 0; };
  const cv = () => document.querySelector('#stage canvas');
  const S = { pic: {}, vp: null, box: null, boxMat: null, bare: false };
  const M = () => GPLAN.M;
  const step = n => { for (let i = 0; i < n; i++) GAME.step(0.05); };
  // the sun as the renderer has it (compass azimuth, elevation)
  function sonne() {
    let L = null;
    GAME.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow && o.intensity > 0 && (!L || o.intensity > L.intensity)) L = o; });
    if (!L) return null;
    const d = L.position.clone().sub(L.target.position).normalize();
    return { az: +((deg(Math.atan2(d.x, -d.z)) + 360) % 360).toFixed(1), el: +deg(Math.asin(d.y)).toFixed(1), I: +L.intensity.toFixed(2) };
  }
  // everything that gets a picture, with what the recipes need
  function liste() {
    const L = [];
    for (const t of [...GBKAT.TYPEN.filter(T => !(window.GGFAM && GGFAM.ALT[T.id])), GBKAT.typ('lichterkette-frei')].filter(Boolean)) { // natur-aussen: strings of lights are not listed among the types
      const e = { art: 'bau', id: t.id, name: t.name, kind: t.kind, fl: !!t.fl, gruppe: t.gruppe, w: t.def.w, d: t.def.d, h: t.def.h };
      if (GBKAT.TYPEN.includes(t)) L.push(e);
      // natur-wege: a type with cards of its own – a picture for each, in the form the card has
      for (const k of t.karten || []) L.push(Object.assign({}, e, { id: t.id + '-' + k.id, name: k.name, typ: t.id, o: Object.assign({}, k.o, k.f ? { f: k.f } : {}, k.bild || {}) })); // (natur-linien: k.bild – options for the picture alone)
    }
    for (const v of GBKAT.VORLAGEN) L.push({ art: 'vorlage', id: v.id, name: v.name });
    const db = GPLAN.data.db;
    for (const p of db.list) L.push({ art: 'pflanze', id: p.id, name: M().fullName(p), schicht: p.schicht, form: p.form, obst: !!p.darstellung && p.darstellung.typ === 'obstbaum' }); // natur-baeume: obst
    for (const g of db.guilds) L.push({ art: 'gilde', id: g.id, name: g.name });
    const seen = new Set();
    for (const b of GPLAN.site().buildings) if (!seen.has(b.key)) { seen.add(b.key); L.push({ art: 'bestand', id: b.key, name: b.name, h: b.h }); }
    // garten-bestand (V20t): the small things of today (garden/heute_reg.js)
    for (const H of window.HEUTE ? HEUTE.values() : []) if (!H.werk && !H.nachbar) L.push({ art: 'heute', id: H.key, name: H.name }); // (as GBBILD.alle: the machines and the neighbours' buildings have no card picture)
    // v27-arten: the kinds of tree and shrub that stand already
    for (const [id, A] of Object.entries(window.GBBAUMART ? GBBESTREIN.ARTEN : {})) L.push({ art: 'heutebaum', id, name: A.name, h: A.h, gruppe: A.gruppe });
    for (const d of window.GGDINGE ? GGDINGE.liste : [])
      L.push({ art: 'moebel', id: d.id, name: d.name, kat: d.kat, mass: d.mass, wand: !!d.wand, hoch: d.hoch || 0, decke: !!d.decke, klein: !!d.klein,
        licht: (d.nutzen || []).some(n => n.art === 'licht' || n.art === 'feuer'), rasen: !!d.neu && d.passt.includes('draussen') }); // natur-aussen: rasen – it stands on grass
    // the furnishing's own things (gbau/gb_innen.js, drawn by gg/gg_innen.js): no model to load
    for (const d of window.GBINNEN ? GBINNEN.EIGEN : [])
      L.push({ art: 'moebel', id: d.id, name: d.name, kat: d.kat, mass: d.mass, wand: !!d.wand, hoch: d.hoch || 0, decke: !!d.decke, klein: !!d.klein, licht: false });
    return L;
  }
  // ---- furniture: a model is loaded once before its picture (GGDINGE.bau calls back later); after that a copy comes at once ----
  const eigenes = id => !!(window.GBINNEN && GBINNEN.EIGEN.some(q => q.id === id));
  function hole(id) {
    if (eigenes(id)) return Promise.resolve(true);
    return new Promise(res => {
      const t = setTimeout(() => res(false), 45000);
      try {
        GGDINGE.bau(id, g => { clearTimeout(t); if (g) GGDINGE.weg(g); res(!!g); });
      } catch (e) { clearTimeout(t); res(false); }
    });
  }
  // the stage of the furniture: a floor of boards (the floors of the planned buildings: gb_3d.js 'boden'), a light wall for wall things
  function buehne(on, x, y, rasen) {
    if (!on) {
      if (S.boden) S.boden.visible = false;
      if (S.wand) S.wand.visible = false;
      return;
    }
    if (!S.boden) {
      const N = BODEN_GROSS, g = new T.PlaneGeometry(N, N, 1, 1);
      g.rotateX(-Math.PI / 2);
      const q = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i), -q.getZ(i));
      S.boden = new T.Mesh(g, GB3D.mat('boden', {}));
      S.boden.receiveShadow = true;
      S.boden.userData.noMerge = true;
      GAME.scene.add(S.boden);
      S.wand = new T.Mesh(new T.BoxGeometry(1, 1, 1), GB3D.mat('trimw', {}));
      S.wand.receiveShadow = true;
      S.wand.castShadow = false;
      S.wand.userData.noMerge = true;
      GAME.scene.add(S.wand);
    }
    S.boden.material = GB3D.mat(rasen ? 'gel_rasen' : 'boden', {}); // natur-aussen
    // under the place: its top BODEN_HOCH above the ground there
    S.boden.position.set(x, gnd(x, y) + BODEN_HOCH, -y);
    S.boden.updateMatrixWorld(true);
    S.boden.visible = true;
    S.wand.visible = false;
  }
  function wegDing() {
    if (S.ding) { if (eigenes(S.ding.userData.ding)) S.ding.parent && S.ding.parent.remove(S.ding); else GGDINGE.weg(S.ding); S.ding = null; }
  }
  // ---- the place as it should be for every picture ----
  // Ronald's mowing tractor is parked on this meadow (npc/npc.js MOWER.home): it has driven off for the pictures
  function bereite() {
    try { if (window.NPC && NPC.MOWER && NPC.MOWER.g) NPC.MOWER.g.visible = false; } catch (e) {}
  }
  // the vegetation's map of the site (bewuchs/bw_karte.js: no blades in a footprint or on a cleared patch) is rebuilt a few
  // milliseconds a frame after every change – here at once, so that no grass stands in a pond or grows through a deck
  function warte() {
    let n = 0;
    try { while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; } } catch (e) {}
    return n;
  }
  // v27-arten: the tree that stands already, set for its picture – gone again, the leaves of the day as before
  function wegBaum(tag) {
    if (S.baum) { GBBEST.grund(S.baum); S.baum = null; GBBAUMART.jetzt(); }
    if (tag && S.tag) { S.tag = false; LAUBJAHR.setze(); }
  }
  // ---- empty the place ----
  function leer() {
    wegDing();
    wegBaum(true);
    for (const it of GBAU.state.items.slice()) GBAU.remove(it.id);
    if (GPLAN.state.items.length) { GPLAN.state.items.length = 0; GPLAN.changed({ now: true }); }
    if (S.bare) { GRASS.bare('garten-bilder', null); S.bare = false; }
    if (S.box) S.box.visible = false;
  }
  // ---- set an entry at (x, y), its front towards the compass direction `front` ----
  // returns { pts: flat [x, y, z …] of what is to be seen, n }
  function setze(e, x, y, front, rz, blick) {
    const az = (((front + 90) % 360) + 360) % 360, pts = [];
    const it0 = id => (GBAU.state.items.find(q => q.id === id) || {}).typ;
    const fromBau = ids => {
      const v = new T.Vector3();
      for (const id of ids) {
        const L = GB3D.LIVE.get(id);
        if (!L) continue;
        L.group.updateMatrixWorld(true);
        const n0 = pts.length;
        // natur-aussen: a string of lights hangs in a group of its own (gg/gg_dinge_kette.js), lit for its picture
        if (window.GGKETTE && it0(id) === GBKETTE.ID) {
          GGKETTE.sofort(true);
          const g = GGKETTE.gruppe(id);
          if (g) {
            GGSCHEIN.U.uT.value = 3.7; g.updateMatrixWorld(true); GGSCHEIN.schreibe(); GGABEND.sofort();
            // (what hangs there and the heads of the posts fill the picture; their feet may lie outside)
            const ab = gnd(x, y) + 1.3;
            g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y > ab) pts.push(v.x, -v.z, v.y); } });
          }
          continue;
        }
        L.group.traverse(o => {
          if (!o.isMesh || !o.geometry) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push(v.x, -v.z, v.y); }
        });
        // garten-pflanzen (V20s): a lawn or a meadow is the vegetation template's (no geometry of its own) – its outline, knee-high
        if (pts.length - n0 < 12) {
          const f = L.B.foot, it = L.it, a = it.az * Math.PI / 180, c = Math.sin(a), s = Math.cos(a), hz = Math.max(0.3, L.B.top || 0.3);
          for (const [lx, ly] of [[-f.hx, -f.hy], [f.hx, -f.hy], [f.hx, f.hy], [-f.hx, f.hy]])
            for (const z of [0, hz]) { const x = it.x + lx * c - ly * s, y = it.y + lx * s + ly * c; pts.push(x, y, gnd(x, y) + z); }
        }
      }
    };
    if (e.art === 'moebel') {
      // a copy of the thing (loaded before: hole), standing on the floor, hanging from the ceiling's height or on the wall
      let g = null;
      if (eigenes(e.id)) g = GGINNEN.eigen(e.id);
      else GGDINGE.bau(e.id, q => (g = q));
      if (!g) throw new Error('kein Ding ' + e.id + ' (nicht geladen)');
      S.ding = g;
      const d = GGDINGE.finde(e.id) || GBINNEN.ding(e.id), boden = gnd(x, y) + BODEN_HOCH, h = d.mass[1];
      const z = d.decke ? boden + 0.9 + h : d.wand && d.hoch ? boden + d.hoch : boden;
      g.position.set(x, z, -y);
      g.rotation.set(0, (-(az - 90) * Math.PI) / 180, 0);
      GAME.scene.add(g);
      g.updateMatrixWorld(true);
      if (e.licht) {
        GGDINGE.licht(g, true);
        if (window.GGSCHEIN && GGABEND.sofort) { GGSCHEIN.U.uT.value = 3.7; g.updateMatrixWorld(true); GGSCHEIN.schreibe(); GGABEND.sofort(); } // natur-aussen: its flames, and what it lights up, at once
      }
      const v = new T.Vector3();
      g.traverse(o => {
        if (!o.isMesh || !o.geometry || !o.visible) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push(v.x, -v.z, v.y); }
      });
      if (d.wand && S.wand) {
        // the wall right behind its back: the thing's own bounds in its frame (leaning tools lean back into it)
        const bb = new T.Box3(), inv = new T.Matrix4().copy(g.matrixWorld).invert();
        g.traverse(o => {
          if (!o.isMesh || !o.geometry || !o.visible) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          bb.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
        });
        const back = -bb.max.z, r = GB3D.rotOf({ x, y, az }), c = GB3D.toSite(r, 0, back - 0.035), wh = Math.max(4, z - boden + h + 2);
        S.wand.scale.set(14, wh, 0.05);
        S.wand.position.set(c[0], boden + wh / 2 - 0.02, -c[1]);
        S.wand.rotation.set(0, (-(az - 90) * Math.PI) / 180, 0);
        S.wand.visible = true;
        S.wand.updateMatrixWorld(true);
      }
    } else if (e.art === 'heutebaum') {
      const A = GBBESTREIN.ARTEN[e.id], L = GBBAUMREIN.LOOK[e.id], n = 4000, m = new T.Matrix4(), v = new T.Vector3();
      LAUBJAHR.setze(L.tag || 172);
      S.tag = true;
      S.baum = GBBEST.grundState();
      GBBEST.grund([...S.baum.filter(q => q[0] !== 'nr'), ['neu', n, x, y, e.id, A.h, A.r]]);
      step(1);
      GBBAUMART.jetzt();
      // its leaves and its foot, where they are drawn (its place is kept in metres: gbau/gb_baumart.js)
      const K = GBBAUMART.form(L.form), b = GBBEST.baeume ? [...BAUMREG.keys()].find(i => { const q = GBBEST.baum(i); return q && q.neu && Math.hypot(q.x - x, q.y - y) < 0.05; }) : null;
      if (!K || b == null) throw new Error('kein Baum ' + e.id);
      const [im, i] = BAUMREG.get(b).inst[0], P = K.gbStufen[0].attributes.position;
      im.getMatrixAt(i, m);
      for (let k = 0; k < P.count; k += 9) { v.set(P.getX(k) / K.R, Math.max(0, P.getY(k)) / K.H, P.getZ(k) / K.R).applyMatrix4(m); pts.push(v.x, -v.z, v.y); }
      pts.push(x, y, gnd(x, y));
    } else if (e.art === 'bau') {
      // natur-aussen: lanterns that hang in a tree need one (an apple tree of ten years stands there for the picture)
      if (e.o && e.o.kette === 'baum') { GPLAN.setShow(true); GPLAN.setAge(12); GPLAN.add('apfel-rebella', x, y, { quiet: true }); GPLAN.changed({ now: true }); step(3); }
      // natur-wege: a mown path shows only in a meadow – the tall one round it belongs to the picture, not to the thing
      if (e.id === 'weg-frei-gras' && GBKAT.typ('wiese-frei')) GBAU.add('wiese-frei', x, y, { az, o: { wiese: 'hoch', w: 10, d: 7, f: { zu: true, p: GBFORM.rund(10, 7, 3, { wellig: 0.08 }) } } });
      const T0 = GBKAT.typ(e.typ || e.id), weg = (e.typ || e.id) === 'weg-frei', f0 = weg && ((e.o || {}).f || T0.form()), kurz = weg ? 0.56 : 1;
      const oB = weg ? Object.assign({}, e.o, { f: { p: f0.p.map(q => [q[0] * kurz, q[1] * kurz]), b: f0.b } }) : e.o || {};
      if (weg) { const K = GBFORM.kasten(GBFORM.umriss(oB.f)); oB.w = K[1] - K[0]; oB.d = K[3] - K[2]; }
      const id = GBAU.add(e.typ || e.id, x, y, { az, o: oB });
      if (!id) throw new Error('kein Typ ' + e.id);
      // v25-roboter: what works is shown at work – fine rain, apples on their way, hens in their run
      for (const [typ, m] of [['pf-mikro', 'ROBWASSERLEBEN'], ['pf-netz', 'ROBERNTELEBEN'], ['pf-huehner', 'ROBHUEHNERLEBEN'], ['pf-erntearm', 'ROBARMLEBEN']])
        if ((e.typ || e.id) === typ && window[m]) { step(1); window[m].bild(id); step(1); }
      // … the harvest net round a young apple tree: without one nobody sees what it is for
      if ((e.typ || e.id) === 'pf-netz' && window.ROBERNTE) {
        const M = ROBERNTE.masse(GBKAT.opts('pf-netz', oB)), p = GB3D.toSite(GB3D.rotOf({ x, y, az }), M.stamm[0], M.stamm[1]);
        GPLAN.setShow(true); GPLAN.setAge(5); GPLAN.add('apfel-rebella', p[0], p[1], { quiet: true }); GPLAN.changed({ now: true }); step(3);
      }
      fromBau([id]);
    } else if (e.art === 'vorlage') {
      // the group's middle (not its first part) at the place
      const V = GBKAT.vorlage(e.id);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [typ, gx, gy, daz, o] of V.items) {
        const q = GBKAT.opts(typ, o), turned = Math.abs(Math.round(daz / 90)) % 2 === 1, hw = (turned ? q.d : q.w) / 2, hd = (turned ? q.w : q.d) / 2 + (q.veranda || 0);
        x0 = Math.min(x0, gx - hw); x1 = Math.max(x1, gx + hw); y0 = Math.min(y0, gy - hd); y1 = Math.max(y1, gy + hd);
      }
      const o = GB3D.toSite(GB3D.rotOf({ x: 0, y: 0, az }), (x0 + x1) / 2, (y0 + y1) / 2);
      const ids = GBAU.addGroup(e.id, x - o[0], y - o[1], az);
      if (!ids.length) throw new Error('keine Vorlage ' + e.id);
      fromBau(ids);
    } else {
      GPLAN.setShow(true);
      if (GPLAN.state.age !== (rz.alter || 10)) GPLAN.setAge(rz.alter || 10);
      const db = GPLAN.data.db, a = rad(blick), f = [Math.sin(a), Math.cos(a)], r = [f[1], -f[0]];
      if (e.art === 'gilde') {
        if (!GPLAN.placeGuild(e.id, x, y)) throw new Error('keine Gilde ' + e.id);
      } else {
        const p = db.byId.get(e.id);
        if (!p) throw new Error('keine Pflanze ' + e.id);
        // a group: as close as the clumps are drawn (a herb's clump is about as wide as it is high, not as its crown in the data)
        const z = M().sizeAt(p, rz.alter || 10), n = rz.gruppe || 1, s = Math.max(0.16, Math.min(z.w, z.h * 2) * 1.1) * (rz.eng || 1);
        const Q = [[0, 0], [-0.9, 0.5], [0.8, 0.65], [-0.55, -0.75], [0.75, -0.55]].slice(0, n);
        for (const [u, w] of Q) GPLAN.add(e.id, x + (r[0] * u + f[0] * w) * s, y + (r[1] * u + f[1] * w) * s, { quiet: true });
        GPLAN.changed({ now: true });
        if (rz.monat && GPLAN.G3) GPLAN.G3.sync(GPLAN.entries(), { month: rz.monat });
      }
      // what is drawn: the bounds of every instance of the planner's meshes (bark, leaves, blossom), as a rounded body (the middles
      // of the faces and the corners drawn in) – the crown in the data is wider than a clump of herbs is drawn
      const G = GPLAN.G3 && GPLAN.G3.group;
      if (G) {
        G.updateMatrixWorld(true);
        const m = new T.Matrix4(), v = new T.Vector3(), c = new T.Vector3(), hs = new T.Vector3();
        G.traverse(o => {
          if (!o.isInstancedMesh || !o.count || !o.visible) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          const bb = o.geometry.boundingBox;
          bb.getCenter(c);
          bb.getSize(hs).multiplyScalar(0.5);
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            m.premultiply(o.matrixWorld);
            for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
              v.set(c.x + a * hs.x, c.y + b * hs.y, c.z + d * hs.z).applyMatrix4(m);
              if (Math.hypot(v.x - x, -v.z - y) < 30) pts.push(v.x, -v.z, v.y);
            }
            for (const a of [-0.62, 0.62]) for (const b of [-0.62, 0.62]) for (const d of [-0.62, 0.62]) {
              v.set(c.x + a * hs.x, c.y + b * hs.y, c.z + d * hs.z).applyMatrix4(m);
              // only what stands at the place (the planner's group may hold other things, e.g. pots elsewhere)
              if (Math.hypot(v.x - x, -v.z - y) < 30) pts.push(v.x, -v.z, v.y);
            }
          }
        });
      }
      if (!pts.length)
        for (const q of GPLAN.entries()) {
          if (q.age === null) continue;
          const s = M().sizeAt(q.p, q.age, q.seed), c = M().crown(q.p, s), z0 = gnd(q.x, q.y);
          pts.push(q.x, q.y, z0, q.x, q.y, z0 + s.h);
          for (const [k, dz] of [[1, 0], [0.72, 0.7], [0.72, -0.7]])
            for (let i = 0; i < 8; i++) {
              const b = (i * Math.PI) / 4;
              pts.push(q.x + Math.sin(b) * c.r * k, q.y + Math.cos(b) * c.r * k, z0 + Math.max(0.02, c.zc + dz * c.a));
            }
        }
    }
    return pts;
  }
  // ---- the camera: looks to `blick` (compass) from `el` degrees above, so that the points fill the frame as asked ----
  function passe(pts, blick, el, fov, fw, fh) {
    const a = rad(blick), e = rad(el), f = [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), -Math.sin(e)];
    // right (horizontal) and up = right × forward
    const r = [Math.cos(a), -Math.sin(a), 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const tv = Math.tan(rad(fov) / 2), th = (tv * W) / H, n = pts.length / 3;
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pts[i * 3 + k]); hi[k] = Math.max(hi[k], pts[i * 3 + k]); }
    let c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], D = Math.max(3, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 1.6), box = null, C = null;
    for (let it = 0; it < 30; it++) {
      C = [c[0] - f[0] * D, c[1] - f[1] * D, c[2] - f[2] * D];
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < n; i++) {
        const vx = pts[i * 3] - C[0], vy = pts[i * 3 + 1] - C[1], vz = pts[i * 3 + 2] - C[2];
        const z = Math.max(0.05, vx * f[0] + vy * f[1] + vz * f[2]), X = (vx * r[0] + vy * r[1] + vz * r[2]) / (z * th), Y = (vx * u[0] + vy * u[1] + vz * u[2]) / (z * tv);
        if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      }
      box = [x0, x1, y0, y1];
      const k = Math.max((x1 - x0) / 2 / fw, (y1 - y0) / 2 / fh), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      for (let q = 0; q < 3; q++) c[q] += r[q] * mx * th * D + u[q] * my * tv * D;
      D = Math.min(400, Math.max(0.3, D * k));
      if (Math.abs(k - 1) < 1e-4 && Math.abs(mx) < 1e-4 && Math.abs(my) < 1e-4) break;
    }
    return { C, c, D, blick, el, fov, box, lo, hi };
  }
  // the page's model view from the same place: here the world settles (no walking physics), the sun's shadow box follows the target
  function ruhe(K, n) {
    GAME.orbit((K.blick + 180) % 360, K.el, K.D, [K.c[0] + 20, K.c[1], K.c[2]]);
    step(1);
    GAME.orbit((K.blick + 180) % 360, K.el, K.D, [K.c[0], K.c[1], K.c[2]]);
    step(n);
  }
  // one picture from the fitted camera (the walker's eyes, set by hand: any place, any field of view; no step in between)
  function bild(slot, K) {
    if (cv().width !== W || cv().height !== H) throw new Error('Bildfläche ' + cv().width + ' × ' + cv().height + ' statt ' + W + ' × ' + H);
    P.mode = 'walk'; P.x = K.C[0]; P.y = K.C[1]; P.feet = K.C[2] - P.eyeH; P.yaw = K.blick; P.pitch = -K.el; P.body = K.blick;
    window.FOVX = K.fov;
    delete cam._ort; // natur-innen: core/matrizen.js keeps the camera's old matrix when it comes back to the same place from the model view (lookAt left it half made)
    try { GAME.shot(); } finally {
      const c = S.pic[slot] || (S.pic[slot] = Object.assign(document.createElement('canvas'), { width: W, height: H }));
      c.getContext('2d', { willReadFrequently: true }).drawImage(cv(), 0, 0, W, H);
      cam.updateMatrixWorld();
      S.vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      delete window.FOVX;
      GAME.orbit((K.blick + 180) % 360, K.el, K.D, [K.c[0], K.c[1], K.c[2]]);
    }
  }
  const klein = slot => {
    const c = Object.assign(document.createElement('canvas'), { width: NW, height: NH }), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(S.pic[slot], 0, 0, NW, NH);
    return g.getImageData(0, 0, NW, NH).data;
  };
  function maske(a, b, thr) {
    const A = klein(a), B = klein(b), m = new Uint8Array(NW * NH);
    let lum = 0;
    for (let i = 0; i < m.length; i++) {
      const d = Math.abs(A[i * 4] - B[i * 4]) + Math.abs(A[i * 4 + 1] - B[i * 4 + 1]) + Math.abs(A[i * 4 + 2] - B[i * 4 + 2]);
      m[i] = d > thr ? 1 : 0;
      lum += A[i * 4] * 0.3 + A[i * 4 + 1] * 0.59 + A[i * 4 + 2] * 0.11;
    }
    m.lum = lum / m.length;
    return m;
  }
  // site point → cell of the small raster, through the camera of the last picture
  const zelle = (x, y, z) => {
    const v = new T.Vector4(x, z, -y, 1).applyMatrix4(S.vp);
    return v.w > 0.02 ? [((v.x / v.w + 1) / 2) * NW, ((1 - v.y / v.w) / 2) * NH] : null;
  };
  function rahmen(pts) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < pts.length; i += 3) {
      const q = zelle(pts[i], pts[i + 1], pts[i + 2]);
      if (!q) return [0, NW, 0, NH];
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
    }
    return [x0, x1, y0, y1];
  }
  const anteil = (m, x0, x1, y0, y1, hull) => {
    let n = 0, all = 0;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(NH, Math.ceil(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(NW, Math.ceil(x1)); x++) { if (hull && !hull[y * NW + x]) continue; all++; n += m[y * NW + x]; }
    return all ? n / all : 0;
  };
  // ---- a plain box where the thing stands (from 0.4 m above the ground: grass does not count), seen from the same camera ----
  if (window.GGZONEN && GGZONEN.zeige) GGZONEN.zeige(null); // (natur-strom: no place finder's colours in a picture taken in the garden)
  function kasten(pts, K, on, lo = 0.4, hi = 1.4, achse, mind = 0.3) {
    if (!on) { if (S.box) S.box.visible = false; return null; }
    // axes: the camera's (default), or the thing's own (achse: compass direction of its front)
    const a = rad(achse !== undefined ? achse : K.blick), f = [Math.sin(a), Math.cos(a)], r = [f[1], -f[0]];
    let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9, z1 = -1e9;
    for (let i = 0; i < pts.length; i += 3) {
      const dx = pts[i] - K.c[0], dy = pts[i + 1] - K.c[1], uu = dx * r[0] + dy * r[1], ww = dx * f[0] + dy * f[1];
      u0 = Math.min(u0, uu); u1 = Math.max(u1, uu); w0 = Math.min(w0, ww); w1 = Math.max(w1, ww); z1 = Math.max(z1, pts[i + 2]);
    }
    const mx = K.c[0] + r[0] * (u0 + u1) / 2 + f[0] * (w0 + w1) / 2, my = K.c[1] + r[1] * (u0 + u1) / 2 + f[1] * (w0 + w1) / 2, g = gnd(mx, my);
    const zb = g + lo, zt = Math.max(z1, g + hi), sx = Math.max(mind, u1 - u0), sy = Math.max(mind, w1 - w0);
    if (!S.box) {
      S.boxMat = new T.MeshBasicMaterial({ color: 0xff00ff, fog: false, toneMapped: false });
      S.box = new T.Mesh(new T.BoxGeometry(1, 1, 1), S.boxMat);
      S.box.castShadow = S.box.receiveShadow = false;
      S.box.frustumCulled = false;
      S.box.userData.noMerge = true;
      GAME.scene.add(S.box);
    }
    S.box.scale.set(sx, zt - zb, sy);
    S.box.position.set(mx, (zb + zt) / 2, -my);
    S.box.rotation.set(0, Math.atan2(r[1], r[0]), 0);
    S.box.visible = true;
    S.box.updateMatrixWorld(true);
    const cs = [];
    for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const k of [zb, zt]) cs.push([mx + r[0] * sx * i + f[0] * sy * j, my + r[1] * sx * i + f[1] * sy * j, k]);
    return cs;
  }
  // the box's outline in the small raster (convex hull of its corners, filled)
  function huelle(cs) {
    const q = cs.map(c => zelle(c[0], c[1], c[2]));
    if (q.some(p => !p)) return null;
    q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const p of q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of q.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    const hull = lo.slice(0, -1).concat(up.slice(0, -1));
    const c = Object.assign(document.createElement('canvas'), { width: NW, height: NH }), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff';
    g.beginPath();
    hull.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fill();
    const d = g.getImageData(0, 0, NW, NH).data, m = new Uint8Array(NW * NH);
    // one cell in from the edge (the outline's own soft edge is not asked)
    for (let y = 1; y < NH - 1; y++) for (let x = 1; x < NW - 1; x++) {
      const i = y * NW + x;
      m[i] = d[i * 4 + 3] > 250 && d[(i - 1) * 4 + 3] > 250 && d[(i + 1) * 4 + 3] > 250 && d[(i - NW) * 4 + 3] > 250 && d[(i + NW) * 4 + 3] > 250 ? 1 : 0;
    }
    return m;
  }
  // ---- one entry: set, frame, three pictures, the checks; the place is empty again afterwards ----
  // o: { e, rz, x, y, blick, fuell: [w, h], thr }
  function aufnahme(o) {
    const t0 = performance.now(), e = o.e, rz = o.rz, R = { key: e.art + '-' + e.id };
    leer();
    buehne(e.art === 'moebel', o.x, o.y, e.rasen); // natur-aussen
    const front = o.blick + 180 - (rz.dreh || 0);
    let pts = setze(e, o.x, o.y, front, rz, o.blick);
    if (pts.length < 6) throw new Error('nichts zu sehen: ' + R.key);
    if (rz.oben || rz.unten) {
      // (natur-tierchen: only the upper part – from this share of its height – fills the picture; V50: or only the lower one, up to this share)
      let a = 1e9, b = -1e9;
      for (let i = 2; i < pts.length; i += 3) { a = Math.min(a, pts[i]); b = Math.max(b, pts[i]); }
      const q = [];
      for (let i = 0; i < pts.length; i += 3) if (pts[i + 2] >= a + (b - a) * (rz.oben || 0) && pts[i + 2] <= a + (b - a) * (rz.unten || 1)) q.push(pts[i], pts[i + 1], pts[i + 2]);
      pts = q;
    }
    // a first fit, then the thing's own middle is moved onto the place (porches, groups, guilds are not centred on their origin)
    let K = passe(pts, o.blick, rz.el, rz.fov, o.fuell[0], o.fuell[1]);
    if (rz.frei) {
      const hx = Math.max(1.6, (K.hi[0] - K.lo[0]) * 0.75 + 1), hy = Math.max(1.6, (K.hi[1] - K.lo[1]) * 0.75 + 1);
      GRASS.bare('garten-bilder', { c: [(K.lo[0] + K.hi[0]) / 2, (K.lo[1] + K.hi[1]) / 2], az: 90, hx, hy });
      S.bare = true;
    }
    R.karte = warte();
    ruhe(K, 6);
    bild('mit', K);
    const lost = GAME.R.getContext().isContextLost();
    const box = rahmen(pts);
    // without it (the cleared lawn, the floor and the wall stay: only the thing itself is asked)
    wegDing();
    wegBaum();
    for (const it of GBAU.state.items.slice()) GBAU.remove(it.id);
    if (GPLAN.state.items.length) { GPLAN.state.items.length = 0; GPLAN.changed({ now: true }); }
    step(1);
    bild('ohne', K);
    const m = maske('mit', 'ohne', o.thr);
    R.lum = +m.lum.toFixed(1);
    R.lost = lost || GAME.R.getContext().isContextLost();
    R.rahmen = box.map(v => +v.toFixed(1));
    R.fuell = [+((box[1] - box[0]) / NW).toFixed(3), +((box[3] - box[2]) / NH).toFixed(3)];
    R.mitte = +anteil(m, NW * 0.4, NW * 0.6, NH * 0.4, NH * 0.6).toFixed(3);
    R.imRahmen = +anteil(m, box[0], box[1], box[2], box[3]).toFixed(3);
    R.alle = +(m.reduce((s, v) => s + v, 0) / (NW * NH)).toFixed(3);
    // the box in its place
    try {
      // on the floor of the furniture the box starts at the floor (no grass there); a small thing's box is at least 15 cm high
      // (a thing 2 cm deep on the wall keeps its own depth: a box of at least 30 cm would reach into the wall)
      const cs = e.art === 'moebel' ? kasten(pts, K, true, BODEN_HOCH + 0.005, BODEN_HOCH + 0.15, front, 0.02) : e.art === 'bau' && rz.frei ? kasten(pts, K, true, 0.02, 0.12) : kasten(pts, K, true); // (natur-hirnholz: a low thing on cleared lawn – its own box)
      if (K.C[2] < 2.4) step(10); // (natur-hirnholz: the camera stands lower than the walker's eyes – without a step the second picture in a row comes from higher up)
      bild('kasten', K);
      const hull = huelle(cs), mk = maske('kasten', 'ohne', 60);
      let n = 0;
      if (hull) for (let i = 0; i < hull.length; i++) n += hull[i];
      R.kasten = n > 12 ? +anteil(mk, 0, NW, 0, NH, hull).toFixed(3) : null;
      if (/^vs-/.test(e.id)) R.kasten = null; // natur-strom: a device lower than a knee, on the mown lawn (--platz=-13.4,6.4): the box would stand over it
      R.kastenZellen = n;
    } catch (err) {
      R.kasten = null;
      R.kastenFehler = String(err).slice(0, 200);
    }
    kasten(null, null, false);
    leer();
    buehne(false);
    R.K = { C: K.C.map(v => +v.toFixed(2)), c: K.c.map(v => +v.toFixed(2)), D: +K.D.toFixed(2), blick: K.blick, el: K.el, fov: K.fov };
    R.ms = Math.round(performance.now() - t0);
    return R;
  }
  // ---- a building of today, where it stands: seen looking to `blick`; only the box can be asked (it cannot be taken away) ----
  // o: { key, blick, el, fov, fuell }
  function bestand(o) {
    const heute = o.key.startsWith('h:'), t0 = performance.now(), R = { key: (heute ? 'heute-' + o.key.slice(2) : 'bestand-' + o.key) }, pts = [];
    leer();
    // garten-bestand (V20t): a small thing of today – in the garden of today (construction phase 0: the fence at the field path and the stepping
    // stones are there only then); natur-haus2: the garage too – the old tin one on its slab; the large house is an idea and needs the last phase
    // (bestand-garage.jpg of 23.12.2026 was taken by viz3/test/heute_garage.py, 'karte_…': in the morning, when the sun is on its door)
    const soll = heute || o.key === 'garage' ? 0 : o.key === 'pavillon' ? 999 : null;
    if (soll !== null && (GAME.phase() === 0) !== (soll === 0)) { GAME.setPhase(soll); for (let i = 0; i < 6; i++) GAME.step(0.05); }
    if (heute) {
      // the box of its group (garden/heute_reg.js)
      const HD = HEUTE.get(o.key.slice(2)), b = new T.Box3().setFromObject(HD.root);
      for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) pts.push(x, -z, b.min.y, x, -z, Math.max(b.max.y, b.min.y + 0.25));
    } else
    for (const b of GPLAN.site().buildings)
      if (b.key === o.key) for (const [x, y] of b.foot) { const g = gnd(x, y); pts.push(x, y, g, x, y, g + b.h); }
    if (!pts.length) throw new Error('kein Gebäude ' + o.key);
    const K = passe(pts, o.blick, o.el, o.fov, o.fuell[0], o.fuell[1]);
    R.karte = warte();
    ruhe(K, 6);
    bild('mit', K);
    const box = rahmen(pts);
    R.lost = GAME.R.getContext().isContextLost();
    R.fuell = [+((box[1] - box[0]) / NW).toFixed(3), +((box[3] - box[2]) / NH).toFixed(3)];
    try {
      const cs = kasten(pts, K, true);
      bild('kasten', K);
      const hull = huelle(cs), mk = maske('mit', 'kasten', 60);
      let n = 0;
      if (hull) for (let i = 0; i < hull.length; i++) n += hull[i];
      R.lum = +mk.lum.toFixed(1);
      R.kasten = n > 12 ? +anteil(mk, 0, NW, 0, NH, hull).toFixed(3) : null;
    } catch (err) {
      R.kasten = null;
      R.kastenFehler = String(err).slice(0, 200);
    }
    kasten(null, null, false);
    R.K = { C: K.C.map(v => +v.toFixed(2)), c: K.c.map(v => +v.toFixed(2)), D: +K.D.toFixed(2), blick: K.blick, el: K.el, fov: K.fov };
    R.ms = Math.round(performance.now() - t0);
    return R;
  }
  // keep a picture under another name (the best of several tries)
  function halte(von, nach) {
    const c = S.pic[nach] || (S.pic[nach] = Object.assign(document.createElement('canvas'), { width: W, height: H }));
    c.getContext('2d', { willReadFrequently: true }).drawImage(S.pic[von], 0, 0);
  }
  // v27-arten: the thing sharp, what lies behind it soft, as a lens shows a tree in a meadow – read more easily as small as a card, and half the bytes.
  // What differs between the picture with it and the one without stays (its shadow, too)
  // (box: the share of the frame the tree fills – beside it, above the grass, what differs is a car on the road or a crow: that goes soft with the meadow)
  function weich(r, box) {
    const neu = () => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
    const g = neu(), A = S.pic.mit.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H), O = S.pic.ohne.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, a = A.data;
    g.filter = `blur(${r}px)`;
    g.drawImage(S.pic.ohne, -10, -8, W + 20, H + 16);
    g.filter = 'none';
    const b = g.getImageData(0, 0, W, H).data, m = neu(), M = m.createImageData(W, H);
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.max(Math.abs(a[i] - O[i]), Math.abs(a[i + 1] - O[i + 1]), Math.abs(a[i + 2] - O[i + 2]));
      const k = i / 4, neben = box && Math.abs((k % W) - W / 2) > (box[0] / 2 + 0.04) * W && k < W * H * 0.62;
      M.data[i + 3] = neben ? 0 : Math.max(0, Math.min(255, (d - 12) * 9));
    }
    // (the mask a pixel wider and soft: no edge of the old meadow round the leaves, no holes between them)
    m.putImageData(M, 0, 0);
    const n = neu();
    n.filter = 'blur(1.6px)';
    for (let k = 0; k < 3; k++) n.drawImage(m.canvas, 0, 0);
    const q = n.getImageData(0, 0, W, H).data;
    for (let i = 0; i < a.length; i += 4) {
      const f = q[i + 3] / 255;
      for (let k = 0; k < 3; k++) a[i + k] = a[i + k] * f + b[i + k] * (1 - f);
    }
    (S.pic.weich = g.canvas).getContext('2d').putImageData(A, 0, 0);
  }
  function jpeg(slot, w, h, max) {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(S.pic[slot], 0, 0, w, h);
    let q = 0.86, url = '';
    for (;;) {
      url = c.toDataURL('image/jpeg', q);
      if ((url.length - 23) * 0.75 <= max || q < 0.42) break;
      q -= 0.03;
    }
    return { url, q: +q.toFixed(2) };
  }
  // how free a low box (2 × 2 m, from 0.2 to 0.6 m above the ground) stands at the place: 1 on a mown meadow, far less in high grass
  function wiese(x, y, blick) {
    leer();
    warte();
    const g = gnd(x, y), pts = [];
    for (const i of [-1, 1]) for (const j of [-1, 1]) pts.push(x + i, y + j, g + 0.2, x + i, y + j, g + 0.6);
    const K = passe(pts, blick, 20, 30, 0.5, 0.5);
    ruhe(K, 3);
    bild('ohne', K);
    const cs = kasten(pts, K, true, 0.2, 0.6);
    bild('kasten', K);
    kasten(null, null, false);
    const hull = huelle(cs), mk = maske('kasten', 'ohne', 60);
    return hull ? +anteil(mk, 0, NW, 0, NH, hull).toFixed(3) : null;
  }
  // is the picture there at all? (mean brightness of a frame of the model view, the state of the graphics context)
  function probe() {
    GAME.shot();
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 48 }), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(cv(), 0, 0, 64, 48);
    const d = g.getImageData(0, 0, 64, 48).data;
    let l = 0;
    for (let i = 0; i < d.length; i += 4) l += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    return { lum: +(l / (d.length / 4)).toFixed(1), lost: GAME.R.getContext().isContextLost(), programme: GAME.R.info.programs.length };
  }
  return { S, weich, sonne, liste, bereite, warte, leer, setze, passe, ruhe, bild, maske, kasten, aufnahme, bestand, halte, jpeg, step, gnd, probe, wiese, hole, buehne };
})();
"""


# ---------------------------------------------------------------------------------------------------------------------------------
def jpeg_size(data):
    """(width, height) of a JPEG from its frame header, or None."""
    i = 2
    if data[:2] != b'\xff\xd8':
        return None
    while i + 9 < len(data):
        if data[i] != 0xFF:
            return None
        m = data[i + 1]
        if m in (0xC0, 0xC1, 0xC2):
            return (data[i + 7] << 8 | data[i + 8], data[i + 5] << 8 | data[i + 6])
        if m in (0xD8, 0x01) or 0xD0 <= m <= 0xD7:
            i += 2
            continue
        i += 2 + (data[i + 2] << 8 | data[i + 3])
    return None


def write_index(ziel=ZIEL, quiet=False):
    """index.json from the pictures that are there (and that are right: name, 400 × 300, ≤ 30 kB). Returns (keys, problems)."""
    keys, bad, total = [], [], 0
    for f in sorted(os.listdir(ziel)) if os.path.isdir(ziel) else []:
        if not f.endswith('.jpg'):
            continue
        k, d = f[:-4], open(os.path.join(ziel, f), 'rb').read()
        if not KEY_RE.match(k):
            bad.append(f'{f}: kein gültiger Name')
        elif jpeg_size(d) != (BREIT, HOCH):
            bad.append(f'{f}: {jpeg_size(d)} statt {BREIT} × {HOCH}')
        elif len(d) > MAX_BYTES:
            bad.append(f'{f}: {len(d)} Bytes, mehr als {MAX_BYTES}')
        else:
            keys.append(k)
            total += len(d)
    if total > MAX_ALLE:
        bad.append(f'alle Bilder zusammen {total} Bytes, mehr als {MAX_ALLE}')
    order = {a: i for i, a in enumerate(ARTEN)}
    keys.sort(key=lambda k: (order[k.split('-', 1)[0]], k))
    if os.path.isdir(ziel):
        with open(os.path.join(ziel, 'index.json'), 'w', encoding='utf-8') as fh:
            fh.write('{\n' + ',\n'.join(f'  "{k}": 1' for k in keys) + '\n}\n')
    if not quiet:
        print(f'index.json: {len(keys)} Bilder, {round(total / 1024)} kB' + (f' – {len(bad)} Probleme' if bad else ''), flush=True)
        for b in bad:
            print('  PROBLEM', b, flush=True)
    return keys, bad


def sheet(ziel, out, names=None, cols=8):
    """Contact sheets with Pillow: out/sheet.jpg (everything, small) and out/sheet-<art>-<n>.jpg (twelve to a page, full size).
    Without Pillow: a note, nothing else."""
    try:
        from PIL import Image, ImageDraw
    except Exception:
        print('Kontaktbogen: Pillow fehlt (pip install pillow) – übersprungen', flush=True)
        return []
    names = names or {}
    order = {a: i for i, a in enumerate(ARTEN)}
    keys = sorted((f[:-4] for f in os.listdir(ziel) if f.endswith('.jpg') and KEY_RE.match(f[:-4])), key=lambda k: (order[k.split('-', 1)[0]], k))
    made = []

    def one(path, ks, cols, cw, ch):
        if not ks:
            return
        rows = (len(ks) + cols - 1) // cols
        im = Image.new('RGB', (cols * cw, rows * (ch + 16)), (244, 241, 234))
        dr = ImageDraw.Draw(im)
        for i, k in enumerate(ks):
            x, y = (i % cols) * cw, (i // cols) * (ch + 16)
            try:
                p = Image.open(os.path.join(ziel, k + '.jpg')).convert('RGB')
                if p.size != (cw, ch):
                    p = p.resize((cw, ch), Image.LANCZOS)
                im.paste(p, (x, y))
            except Exception as ex:
                dr.text((x + 4, y + 4), 'kaputt: ' + str(ex)[:30], fill=(180, 30, 30))
            dr.text((x + 3, y + ch + 2), k[:int(cw / 6.2)], fill=(30, 30, 30))
        im.save(path, quality=86)
        made.append(path)

    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if re.match(r'^sheet(-[a-z]+-\d+)?\.jpg$', f):
            os.remove(os.path.join(out, f))
    one(os.path.join(out, 'sheet.jpg'), keys, cols, 200, 150)
    for a in ARTEN:
        ks = [k for k in keys if k.startswith(a + '-')]
        for n in range(0, len(ks), 12):
            one(os.path.join(out, f'sheet-{a}-{n // 12 + 1}.jpg'), ks[n:n + 12], 4, 400, 300)
    if made:
        print(f'Kontaktbogen: {os.path.relpath(made[0], ROOT)} und {len(made) - 1} Seiten sheet-<art>-<n>.jpg', flush=True)
    return made


def port_open(port):
    with socket.socket() as s:
        s.settimeout(1)
        return s.connect_ex(('127.0.0.1', port)) == 0


def urteil(R, e, rz):
    """Is the picture good? Returns a list of what is wrong (empty: good)."""
    bad = []
    if R.get('lost') or R['lum'] < 12:
        bad.append('Bild schwarz oder Grafik verloren')
        return bad
    # the thing changed the picture where it stands: its middle, or – for things one looks through or that lie flat – a share of its frame
    # (a string of lights, a thermometer on the wall – 5 cm deep or less – fill little of their frame: 2 % is enough there)
    duenn = (e.get('art') == 'moebel' and e['mass'][2] <= 0.05) or e['id'] in ('vs-regner', 'vs-tropf', 'pf-mikro')     # natur-wasser: a hose, thin pipes
    duenn = duenn or e.get('id') in LANG     # v65-dinge: a webbing eight metres long, three bars, a pole
    duenn = duenn or str(e.get('id')).startswith('lichterkette-frei')  # natur-aussen: a cord with bulbs between two posts
    duenn = duenn or e.get('id') == 'weg-frei-gras'     # natur-wege: a mown path is a trace of trodden earth and shorter grass, nothing more
    duenn = duenn or str(e.get('id')).startswith('rasen-frei')     # natur-flaechen: small flowers in a lawn, a steel edge – the lawn itself is the one of today
    if R['mitte'] < 0.3 and R['imRahmen'] < (0.02 if duenn else 0.07):
        bad.append(f"nichts zu sehen (Mitte {R['mitte']}, im Rahmen {R['imRahmen']})")
    # nothing in front of the box that stands in its place
    # (natur-aussen: a thing on the lawn stage stands clear by itself; its frame is laid tight round what is low, so the box reaches out of the picture;
    #  natur-hirnholz: on cleared lawn nothing can stand before it – only that the box is there;
    #  natur-waerme: a device with the grass taken away round it is so small that the box's soft edge alone is 6 % of it – looked at, nothing stood there)
    if R.get('kasten') is not None and R['kasten'] < (0.9 if e.get('id', '').startswith('vs-') and rz.get('frei') else 0.4 if rz.get('frei') and e['art'] == 'bau' else 0.965) and not rz.get('nah') and not e.get('rasen'):
        bad.append(f"etwas steht davor (Kasten nur zu {round(R['kasten'] * 100)} % frei)")
    # framed as asked (the fit and the page's camera agree)
    fw, fh = R['fuell']
    F = rz.get('fuell', FUELL)
    if max(fw / F[0], fh / F[1]) < 0.9 or fw > F[0] + 0.04 or fh > F[1] + 0.04:
        bad.append(f'Ausschnitt stimmt nicht ({fw} × {fh})')
    return bad


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--port', type=int, default=9071)
    ap.add_argument('--neu', action='store_true', help='render also what exists')
    ap.add_argument('--nur', default='', help='only these: bau-sauna,pflanze-hasel or plain ids (always rendered anew)')
    ap.add_argument('--art', default='', help='only these kinds: bau,vorlage,pflanze,gilde')
    ap.add_argument('--gruppe', default='', help='only catalogue groups (or kinds of furniture) whose name contains one of these: Häuser,Flächen or sitzen,tisch')
    ap.add_argument('--ziel', default=ZIEL, help='where the pictures go (default: the feature\'s dist folder)')
    ap.add_argument('--out', default=os.path.join(ROOT, 'out', 'garten-bilder'), help='sheet, run log, the big pictures of failed entries')
    ap.add_argument('--index', action='store_true', help='no browser: write index.json and the sheet from the pictures that are there')
    ap.add_argument('--platz', default='', help='x,y instead of PLATZ (to try a place)')
    ap.add_argument('--blick', type=float, default=BLICK)
    ap.add_argument('--zeit', type=float, default=ZEIT)
    ap.add_argument('--tag', type=float, default=WIESE_TAG, help='day of the year for the vegetation (the meadow\'s height)')
    ap.add_argument('--erkunden', action='store_true', help='reconnaissance: the sun by the hour, the place empty for some directions; pictures go to --out/erkunden, nothing to --ziel')
    ap.add_argument('--gross', action='store_true', help='keep the 800 × 600 pictures (with, without, box) of every entry in --out/gross')
    a = ap.parse_args(argv)
    ziel, out = os.path.abspath(a.ziel), os.path.abspath(a.out)
    os.makedirs(ziel, exist_ok=True)
    os.makedirs(out, exist_ok=True)
    if a.index:
        for pid, art in WIE_HEUTE.items():
            von = os.path.join(ziel, f'heutebaum-{art}.jpg')
            if os.path.exists(von):
                open(os.path.join(ziel, f'pflanze-{pid}.jpg'), 'wb').write(open(von, 'rb').read())
        keys, bad = write_index(ziel)
        sheet(ziel, out)
        return 1 if bad else 0
    platz = tuple(float(v) for v in a.platz.split(',')) if a.platz else PLATZ
    import lib
    server = None
    if not port_open(a.port):
        server = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(a.port), os.path.join(ROOT, 'viz3', 'dist')],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            if port_open(a.port):
                break
            time.sleep(0.2)
    T0 = time.time()
    log = lambda *x: print(f'[{round(time.time() - T0):4d} s]', *x, flush=True)
    nur = [s.strip() for s in a.nur.split(',') if s.strip()]
    arten = [s.strip() for s in a.art.split(',') if s.strip()] or ARTEN
    done, failed, lauf = [], [], {'platz': platz, 'blick': a.blick, 'zeit': a.zeit, 'tag': a.tag, 'bilder': {}}
    try:
        with lib.browser() as b:
            state = {'pg': None, 'errs': []}

            def start():
                if state['pg']:
                    state['pg'].close()
                errs = state['errs'] = []
                pg = state['pg'] = lib.page(b, 800, 600, errs, tier='hoch')
                lib.boot(pg, a.port, '?szenario=gartenbau')
                E = pg.evaluate
                pg.wait_for_function('window.GPLAN && GPLAN.ready', timeout=120000)
                # garten-pflanzen (V20s): the plants of beds and the planner's perennials are pictures of the bed atlas – loaded first
                E("window.GBKARTEN ? GBKARTEN.lade().then(() => 1) : 0")
                E("window.GBLINBILD && GBLINBILD.lade ? GBLINBILD.lade().then(() => 1) : 0")  # natur-linien: the leaves of the hedges, the turf behind a wall
                E("(async () => { const m = GB3D.mat('gel_rasen', {}); for (let i = 0; i < 250 && !(m.map && m.map.image && m.map.image.width); i++) await new Promise(r => setTimeout(r, 100)); return 1; })()")
                E(JS.replace('BODEN_HOCH', str(BODEN_HOCH)).replace('BODEN_GROSS', str(BODEN_GROSS)) + '\n0')
                # the model view, eyes instead of the figure, a June afternoon, the clock stands
                E("GBAU.view('3d'); GAME.setView3 && GAME.setView3(false); BT.step(2)")
                # the picture area exactly 800 × 600: the window is sized by what the page leaves for the stage (in the garden mode the
                # page's header is hidden since V20k – before, it took 57 px)
                for k in range(8):
                    cs = json.loads(E("JSON.stringify((() => { window.dispatchEvent(new Event('resize')); const c = document.querySelector('#stage canvas'), s = document.getElementById('stage') || document.body; return [c.width, c.height, s.clientWidth, s.clientHeight, innerWidth, innerHeight]; })())"))
                    if cs[:2] == [800, 600]:
                        break
                    pg.set_viewport_size({'width': cs[4] + 800 - cs[2], 'height': cs[5] + 600 - cs[3]})
                    time.sleep(0.6)
                else:
                    raise RuntimeError(f'Bildfläche {cs[:2]} statt 800 × 600')
                E(f"if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {a.zeit} * 60; DN.update(true)")
                lib.settle_light(pg)
                E(f"BEWUCHS.set({{ doy: {a.tag} }}); BT.bereite(); BT.leer(); BT.step(6)")
                # a first picture: on a busy machine the graphics context is sometimes lost while loading – then everything stays black
                for k in range(3):
                    st = json.loads(E("JSON.stringify(BT.probe())"))
                    if not st['lost'] and st['lum'] > 12:
                        break
                    print('  erstes Bild schwarz', st, '– warte', flush=True)
                    try:
                        pg.wait_for_function('!GAME.R.getContext().isContextLost()', timeout=45000)
                    except Exception:
                        pass
                    time.sleep(3)
                    E("BT.step(4)")
                else:
                    raise RuntimeError('Grafik verloren: das erste Bild bleibt schwarz')
                return pg

            pg = start()
            E = pg.evaluate
            J = lambda s: json.loads(pg.evaluate('JSON.stringify(' + s + ')'))
            log('Licht', J("({ sonne: BT.sonne(), datum: DN.dateStr(CLOCK.t, true), uhr: CLOCK.hm(), belichtung: DN.dbg().exp, wetter: WETTER.state().label, bauphase: GAME.phase() + ' von ' + (GAME.PHASES.length - 1), programme: GAME.R.info.programs.length })"))

            def save_big(name, slot):
                d = os.path.join(out, 'gross')
                os.makedirs(d, exist_ok=True)
                url = E(f"BT.S.pic['{slot}'].toDataURL('image/jpeg', 0.9)")
                open(os.path.join(d, name + '.jpg'), 'wb').write(base64.b64decode(url.split(',')[1]))

            def leer_bild(bl, d, name):
                # the empty place as the camera of a hut sees it (12 m away, 20° above)
                K = f"{{ C: [{platz[0]} - Math.sin({bl} * Math.PI / 180) * 11.3, {platz[1]} - Math.cos({bl} * Math.PI / 180) * 11.3, 5.3], c: [{platz[0]}, {platz[1]}, 1.2], D: 12, blick: {bl}, el: 20, fov: 30 }}"
                E(f"(() => {{ const K = {K}; BT.leer(); BT.warte(); BT.ruhe(K, 4); BT.bild('leer', K); }})()")
                os.makedirs(d, exist_ok=True)
                url = E("BT.S.pic.leer.toDataURL('image/jpeg', 0.9)")
                open(os.path.join(d, name + '.jpg'), 'wb').write(base64.b64decode(url.split(',')[1]))

            # for the record: the place as it is before anything is set (look at it – nothing but meadow should be there)
            leer_bild(a.blick, out, 'leer')
            frei = E(f"BT.wiese({platz[0]}, {platz[1]}, {a.blick})")
            log(f'Wiese am Platz: ein 40 cm hoher Kasten steht zu {round((frei or 0) * 100)} % frei (Bewuchs-Tag {a.tag:g})')
            lauf['wiese'] = frei
            if frei is not None and frei < WIESE_FREI and not a.erkunden:
                raise SystemExit(f'Die Wiese am Platz steht zu hoch ({round(frei * 100)} % frei, nötig {round(WIESE_FREI * 100)} %): sie ist am Bewuchs-Tag {a.tag:g} nicht gemäht. '
                                 'Den richtigen Tag zeigt --erkunden (Zeilen „Wiese am Tag …“); dann --tag N oder WIESE_TAG im Werkzeug.')
            if a.erkunden:
                tab = []
                for h in (12, 13, 14, 15, 16, 17, 18, 19):
                    E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; DN.update(true); BT.step(2)")
                    tab.append((h, J("BT.sonne()")))
                for h, s in tab:
                    log(f'Sonne {h:2d} Uhr: Azimut {s["az"]:6.1f}°, Höhe {s["el"]:5.1f}°')
                E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {a.zeit} * 60; DN.update(true)")
                lib.settle_light(pg)
                # the meadow through June and July: when is it cut?
                for d in range(150, 200, 4):
                    E(f"BEWUCHS.set({{ doy: {d} }}); BT.step(4)")
                    log(f'Wiese am Tag {d}: zu {round((E(f"BT.wiese({platz[0]}, {platz[1]}, {a.blick})") or 0) * 100)} % frei')
                E(f"BEWUCHS.set({{ doy: {a.tag} }}); BT.step(4)")
                # the place empty, as the camera of a hut sees it, for some directions
                for bl in (a.blick - 30, a.blick + 30, a.blick + 60):
                    leer_bild(bl, os.path.join(out, 'gross'), f'erkunden_leer_{round(bl) % 360:03d}')
                    log('leer', round(bl) % 360)
            todo = [e for e in J('BT.liste()') if e['art'] in arten]
            if a.gruppe:
                gr = [g.strip().lower() for g in a.gruppe.split(',') if g.strip()]
                todo = [e for e in todo if any(g in (e.get('gruppe') or e.get('kat') or e['art']).lower() for g in gr)]
            if nur:
                todo = [e for e in todo if e['art'] + '-' + e['id'] in nur or e['id'] in nur]
            elif not a.neu:
                todo = [e for e in todo if not os.path.exists(os.path.join(ziel, e['art'] + '-' + e['id'] + '.jpg'))]
            if not nur:  # natur-baeume: a fruit tree's card shows its fruit and habit – drawn by tools/garten/obst_karten.mjs, here only when asked for by name
                # (v27-arten: so do the berry bushes and climbers; a forest tree has the picture of the one that stands already)
                mal = gemalt()
                todo = [e for e in todo if not e.get('obst') and not (e['art'] == 'pflanze' and (e['id'] in mal or e['id'] in WIE_HEUTE))]
            if a.erkunden and not nur and not a.gruppe and not a.art:
                todo = []
            log(f'{len(todo)} Bilder zu rechnen' + (' (erkunden: nichts wird gespeichert)' if a.erkunden else ''))
            # natur-wege: the photos of gravel, bark … are fetched when the first of them is laid – here before the first picture is taken
            if any(e['art'] == 'bau' and '-frei' in e['id'] for e in todo):
                E("(async () => { if (!window.GBWEG3D) return false; for (const k of ['weg_kies', 'weg_splitt', 'weg_mulch', 'weg_erde']) GB3D.mat(k, {}); await GBWEG3D.bereit; return true; })()")
            # natur-aussen: so is the photo of the lawn on the stage – the first things for outside stood on black
            if any(e.get('rasen') for e in todo):
                E("(async () => { const m = GB3D.mat('gel_rasen', {}); for (let i = 0; i < 250 && !(m.map && m.map.image && m.map.image.width); i++) await new Promise(r => setTimeout(r, 100)); BT.step(4); return !!(m.map && m.map.image); })()")
            if any(re.match(r'(pf-|vs-maeher)', e.get('typ') or e['id']) for e in todo):     # v25-roboter: their picture is painted beside the page
                E("(async () => { if (!window.ROBBILD) return false; GB3D.mat('rob', {}); await ROBBILD.bereit; return true; })()")
                # (the bed robot's vegetables: their models and pictures come from a worker)
                E("(async () => { if (!window.GBSTAUDE || !GBKAT.typ('pf-beetroboter')) return false; const id = GBAU.add('pf-beetroboter', 0, 60, { az: 0, o: {} }); BT.step(2); await GBSTAUDE.fertig(); BT.step(2); await GBSTAUDE.fertig(); GBAU.remove(id); return true; })()")
            # natur-hirnholz: the pictures of cut wood are painted between frames – all of them before the first picture is taken
            E('''(async L => { if (!window.GBHIRN3D) return false; for (const [t, o] of L) { const B = GBBAU.build(t, o); if (B) for (const p of B.parts) if (p.m.startsWith('hirn_')) GB3D.mat(p.m, {}); } await GBHIRN3D.bereit; return true; })(''' + json.dumps([[e.get('typ') or e['id'], e.get('o') or {}] for e in todo if e['art'] == 'bau']) + ')')
            def versuche_ding(e, rz, key):
                # a catalogue thing, a group, a plant, a guild: set on the meadow; turned to other azimuths until nothing hides it
                R, bad, used = None, ['nicht versucht'], None
                if e['id'] == 'pf-erntearm':     # v25-roboter: tomatoes are red in August, not on the first of June (its plants come from a worker: loaded first)
                    E("(async () => { BT.tag0 = DN.e0; DN.e0 = Date.UTC(2026, 7, 20) / 864e5 - Math.floor(CLOCK.t / 1440); DN.update(true); const id = GBAU.add('pf-erntearm', 0, 60, { az: 0, o: {} }); BT.step(2); await GBSTAUDE.fertig(); BT.step(2); await GBSTAUDE.fertig(); GBAU.remove(id); BT.step(2); return true; })()")
                elif E("BT.tag0 !== undefined"):
                    E("DN.e0 = BT.tag0; BT.tag0 = undefined; DN.update(true); BT.step(2)")
                stunde = a.zeit if a.zeit != ZEIT else ZEIT_ART.get(e['art'], ZEIT)
                if E('BT.stunde') != stunde and (E('BT.stunde') is not None or stunde != ZEIT):
                    E(f"BT.stunde = {stunde}; CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {stunde} * 60; DN.update(true); BT.step(40)")
                if e['art'] == 'moebel' and not pg.evaluate(f"BT.hole({json.dumps(e['id'])})"):
                    return None, ['Modell nicht geladen'], None
                for dw in AUSWEICH:
                    bl = (a.blick + dw) % 360
                    R = J(f"BT.aufnahme({json.dumps({'e': e, 'rz': rz, 'x': platz[0], 'y': platz[1], 'blick': bl, 'fuell': rz.get('fuell', FUELL), 'thr': 30})})")
                    bad, used = urteil(R, e, rz), dw
                    if a.gross or bad:
                        for sl in ('mit', 'ohne', 'kasten'):
                            try:
                                save_big(f'{key}_{sl}' + (f'_{dw:+d}' if dw else ''), sl)
                            except Exception:
                                pass
                    if not bad or 'schwarz' in bad[0]:
                        break
                    log(f'  {key}: Blick {bl:.0f}° – ' + '; '.join(bad))
                return R, bad, used

            def versuche_bestand(e, rz, key):
                # a building of today: round it, beginning on the sun's side – the direction from which most of its box is seen
                sun, best, used = J('BT.sonne()')['az'], None, None
                rund = [(sun + 180 + d) % 360 for d in BESTAND_RUND]
                if e['id'] in BESTAND_BLICK:
                    rund.insert(0, BESTAND_BLICK[e['id']])
                for n, bl in enumerate(rund):
                    bk = ('h:' + e['id']) if e['art'] == 'heute' else e['id']
                    Rb = J(f"BT.bestand({json.dumps({'key': bk, 'blick': bl, 'el': rz['el'], 'fov': rz['fov'], 'fuell': FUELL})})")
                    if Rb.get('lost') or (Rb.get('lum') is not None and Rb['lum'] < 12):
                        return Rb, ['Bild schwarz oder Grafik verloren'], None, 'best'
                    frei = Rb.get('kasten') or 0
                    if a.gross:
                        save_big(f'{key}_{round(bl):03d}', 'mit')
                    if best is None or frei > (best.get('kasten') or 0) + 0.03:
                        best, used = Rb, round(bl)
                        E("BT.halte('mit', 'best')")
                    # quite free: take it at once; free enough: once the three directions on the sun's side are tried
                    if frei >= 0.97 or ((best.get('kasten') or 0) >= 0.93 and n >= 2):
                        break
                best.update(mitte=1.0, imRahmen=1.0)
                frei = best.get('kasten') or 0
                grenze = HEUTE_FREI if e['art'] == 'heute' else BESTAND_FREI
                return best, ([] if frei >= grenze else [f'von keiner Seite frei zu sehen (Kasten höchstens zu {round(frei * 100)} % frei)']), used, 'best'

            reloads = 0
            i = 0
            while i < len(todo):
                e = todo[i]
                key = e['art'] + '-' + e['id']
                rz = rezept(e)
                R, bad, used, slot = None, ['nicht versucht'], None, 'mit'
                try:
                    if e['art'] in ('bestand', 'heute'):
                        R, bad, used, slot = versuche_bestand(e, rz, key)
                    else:
                        R, bad, used = versuche_ding(e, rz, key)
                except Exception as ex:
                    bad = ['Fehler: ' + str(ex)[:300]]
                if bad and ('schwarz' in bad[0] or 'Fehler' in bad[0]) and reloads < 3:
                    # the graphics context was lost or the page broke: load anew and go on with this entry
                    reloads += 1
                    log(f'  {key}: {bad[0]} – Seite wird neu geladen ({reloads}/3)')
                    try:
                        pg = start()
                        E = pg.evaluate
                        continue
                    except Exception as ex:
                        log('  Neuladen gescheitert: ' + str(ex)[:200])
                        failed.append((key, bad))
                        break
                i += 1
                lauf['bilder'][key] = {'R': R, 'rezept': rz, 'gedreht': used, 'schlecht': bad}
                if bad:
                    failed.append((key, bad))
                    log(f'FEHLT {key}: ' + '; '.join(bad))
                    continue
                grenze = MAX_BYTES
                if e['art'] == 'heutebaum':
                    E(f"BT.weich(5, {json.dumps(R['fuell'])})")
                    slot, grenze = 'weich', 10500   # (the soft meadow costs next to nothing; all pictures together have a limit)
                j = J(f"BT.jpeg('{slot}', {BREIT}, {HOCH}, {grenze})")
                data = base64.b64decode(j['url'].split(',')[1])
                if len(data) > MAX_BYTES or jpeg_size(data) != (BREIT, HOCH):
                    failed.append((key, [f'JPEG {len(data)} Bytes, {jpeg_size(data)}']))
                    log(f'FEHLT {key}: JPEG {len(data)} Bytes, {jpeg_size(data)}')
                    continue
                dest = os.path.join(out, 'erkunden') if a.erkunden else ziel
                os.makedirs(dest, exist_ok=True)
                open(os.path.join(dest, key + '.jpg'), 'wb').write(data)
                done.append(key)
                lauf['bilder'][key]['bytes'] = len(data)
                lauf['bilder'][key]['q'] = j['q']
                log(f"ok    {key:34s} {len(data) / 1024:5.1f} kB q{j['q']:.2f}  {R['ms']:5d} ms  Füllung {R['fuell'][0]:.2f} × {R['fuell'][1]:.2f}  Mitte {R['mitte']:.2f}  Rahmen {R['imRahmen']:.2f}  Kasten {R.get('kasten')}"
                    + (f'  Blick {used}°' if e['art'] in ('bestand', 'heute') else f'  gedreht {used:+d}°' if used else ''))
            lauf['sonne'] = J('BT.sonne()')
            lauf['programme'] = E('GAME.R.info.programs.length')
            pe = [x for x in state['errs'] if x.startswith('PAGEERR')]
            if pe:
                log('Seitenfehler:', pe[:3])
    finally:
        if server:
            server.terminate()
    json.dump(lauf, open(os.path.join(out, 'lauf.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    bad = []
    if not a.erkunden:
        keys, bad = write_index(ziel)
        sheet(ziel, out)
    else:
        sheet(os.path.join(out, 'erkunden'), os.path.join(out, 'erkunden')) if os.path.isdir(os.path.join(out, 'erkunden')) else None
    print(f'RESULT garten-bilder: {len(done)}/{len(done) + len(failed)} ok in {round(time.time() - T0)} s' + (' – FEHLT: ' + ', '.join(k for k, _ in failed[:8]) if failed else ''), flush=True)
    return 1 if failed or bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
