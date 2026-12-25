# heute: the planner starts from the garden of today – the old tin garage on its slab, not the large pavilion (Falko, 23.12.2026 01:27: „der
# große zweistöckige Pavillon … existiert noch nicht und soll in der Standardvariante auch nicht angezeigt werden, sondern nur optional
# hinzugefügt werden können … grundsätzlich wollen wir vom jetzigen Heute-Stand ausgehen, wo die Garage noch da steht“). With a real mouse:
#   - the buildings of the shelf „Bestand“ begin with the garage, nowhere in the planner a „Pavillon“; what the advisers read has the garage on the slab
#   - a click on it in the Vogelblick chooses it; its properties can move, turn, take away, replace and paint it
#   - dragged, it goes along with the pointer itself: the same tin garage with everything in it, its outline the 4 × 4 m under its walls, moved and turned
#     (Falko's rule taken on, 23.12.: before, the garage of the later phases – longer, a flat roof with solar modules – came in its place); one undo and it
#     stands on its slab again
#   - moved and turned one walks into it: the leaves slide, its floor carries, the mower comes out, its lantern lights it in the evening
#   - turned by 15° and back it is today's garage again; taken away the slab is free to build on; replaced, the new house stands where it stood, its door on
#     the same side; „Vorher“ shows it on the slab; in a later phase the later garage stands at the place of the draft
#   - its paint is measured on its own walls, no word of solar modules (its roof has none)
#   - a warning beside it names the garage; an add-on at it says that a tin wall carries nothing
#   - the large house is the last card of the ideas and shows the garage no more while it stands; its card takes it away again
# Pictures in out/heute_garage/.   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9078 --serve heute_garage
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('heute_garage')
ck = lib.Checks('heute_garage')
HELP = """window.HG = {
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  platte: () => GBLAGE.poly([[0, 0], [4, 0], [4, 4], [0, 4]]),
  c: () => { const P = HG.platte(); return [0, 1].map(i => P.reduce((s, p) => s + p[i] / 4, 0)); },
  mitte: () => { const R = GEOH.bldRects(BUILD.garage); return [0, 1].map(i => R.reduce((s, r) => s + r.c[i], 0) / R.length); },
  sieht: o => { let v = 0; if (o.visible) o.traverse(m => { if (m.isMesh && m.visible) v++; }); return v; },
  st: () => ({ stand: GARAGE.stand, alt: GARAGE.alt.visible && HG.sieht(GARAGE.alt) > 0, neu: HG.sieht(BUILD.garage.root) > 0, aend: GBBEST.aend('garage'), sel: GG.sel, site: GPLAN.site().buildings.map(b => b.key) }),
  // the old garage itself: its frame, the heading of its door, and how the workplace's outline and the advisers' footprint lie on it (metres, degrees)
  G: GARAGE.GAR.alt,
  az: () => GARAGE.headOf(HG.G),
  sitzt() { const U = GGBEST.umriss('garage'), m = HG.G.toW(2, 2), F = GPLAN.site().buildings.filter(b => b.key === 'garage').map(b => b.foot)[0] || [],
    E = [[0, 0], [4, 0], [4, 4], [0, 4]].map(p => HG.G.toW(...p)), k = (((U.az - HG.az()) % 90) + 90) % 90;
    return { w: +U.w.toFixed(3), d: +U.d.toFixed(3), ab: +Math.hypot(U.x - m[0], U.y - m[1]).toFixed(3), schief: +Math.min(k, 90 - k).toFixed(3),
      fuss: +Math.max(...F.map(p => Math.min(...E.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))), F.length ? 0 : 99).toFixed(3) }; },
  // the walker in the garage's own coordinates (0 … 4, the door in the north): stands at (lx, ly), looks to (zx, zy)
  auge(lx, ly, zx, zy, z = 1.62, zz = 1.2, f = 62) { const a = HG.G.toW(lx, ly), b = HG.G.toW(zx, zy); window.FOVX = f;
    GAME.view(a[0], a[1], z + GAME.floorAt(a[0], a[1], 0.5), Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI, Math.atan2(zz - z, Math.hypot(b[0] - a[0], b[1] - a[1])) * 180 / Math.PI, f);
    for (let i = 0; i < 4; i++) GAME.step(0.05); },
  wo() { const P = GAME.P, l = HG.G.toL(P.x, P.y); return { x: +l[0].toFixed(2), y: +l[1].toFixed(2), z: +P.feet.toFixed(3), ort: KERN.place(P.x, P.y, P.feet) }; },
  geh(s, f = 1) { for (let t = 0; t < s; t += 0.05) GAME.step(0.05, f); return HG.wo(); },
  act: id => PLAY.acts().find(a => a.id === id),
  // stand before an action (d metres, on the side `az` degrees from the garage's door side), look at it: its label
  an(id, d, az) { const p = HG.act(id).pos(), r = (HG.az() + az) * Math.PI / 180, x = p[0] + Math.sin(r) * d, y = p[1] + Math.cos(r) * d;
    GAME.view(x, y, 1.62 + GAME.floorAt(x, y, 0.5), Math.atan2(p[0] - x, p[1] - y) * 180 / Math.PI, -12); GAME.step(0.1); return HG.act(id).label(); },
  tu(id, s = 0.3) { const l = HG.act(id).label(); if (!l) return 'nichts'; PLAY.run(HG.act(id)); for (let t = 0; t < s; t += 0.05) GAME.step(0.05); return l; },
  m() { const M = GPLAY.M, l = HG.G.toL(M.x, M.y); return { x: +l[0].toFixed(2), y: +l[1].toFixed(2), z: +M.z.toFixed(3), az: +((((M.az - HG.az()) % 360) + 540) % 360 - 180).toFixed(1), mode: M.mode }; },
  kannen: () => [GPLAY.CANT, QUESTS.things.CAN].filter(t => t && t.pos).map(t => HG.G.toL(t.pos[0], t.pos[1]).concat(t.pos[2]).map(v => +v.toFixed(2))),
  // the picture for the shelf's card: from `el` degrees above, `daz` degrees beside the door's direction, D metres away – settled in the model view first
  karte(daz, el, D, f) { const c = HG.G.toW(2, 2.1), z = 1.15, b = HG.az() + daz, a = b * Math.PI / 180, e = el * Math.PI / 180;
    GAME.orbit((b + 360) % 360, el, D, [c[0], c[1], z]); for (let i = 0; i < 8; i++) GAME.step(0.05);
    window.FOVX = f; GAME.view(c[0] + Math.sin(a) * Math.cos(e) * D, c[1] + Math.cos(a) * Math.cos(e) * D, z + Math.sin(e) * D, (b + 180) % 360, -el, f); },
  zeit(h) { if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); },
}; 0"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0&wetter=klar')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def landen(n=100):
        while n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            n -= 1

    def blick(az=205, el=38, r=22):
        E(f"(() => {{ const c = HG.c(); GAME.orbit({az}, {el}, {r}, [c[0], c[1], KERN.ground(c[0], c[1]) + 1]); }})()")
        steps(8)

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1')")
        E(HELP)
        steps(10)
        time.sleep(1)
        steps(4)
        raf()
        # ---- the shelf, the words, what the advisers read
        s0 = J("HG.st()")
        E("GG.bibliothek.zeige('bestand')")
        raf(3)
        namen = J("[...document.querySelectorAll('#ggbib .gg-card b')].map(q => q.textContent)")
        text = E("document.body.innerText")
        lib.page_shot(pg, OUT, '1_regal')
        # (since V27 two cards for the trees that stand there come first, then the buildings)
        ck('the buildings of the shelf „Bestand“ begin with the garage; what the advisers read has it on the slab, no pavilion',
           [n for n in namen if 'Baum' not in n and 'Bäume' not in n][:1] == ['Garage'] and namen.count('Garage') == 1 and 'garage' in s0['site'] and 'pavillon' not in s0['site'], json.dumps([namen[:9], s0], ensure_ascii=False))
        ck('no word of the pavilion on the screen of the planner', 'Pavillon' not in text.replace('Sitzpavillon', ''), str([z for z in text.split('\n') if 'Pavillon' in z][:4]))
        # ---- a click on it in the Vogelblick
        E("GG.ansicht('vogel')")
        landen()
        blick()
        p = J("HG.scr(...HG.c(), KERN.ground(...HG.c()) + 2.3)")
        pg.mouse.click(p[0], p[1])
        time.sleep(0.6)
        steps(3)
        raf(3)
        sel = J("GG.sel")
        lib.shot(pg, OUT, '2_heute')
        lib.page_shot(pg, OUT, '2_gewaehlt')
        kn = J("[...document.querySelectorAll('#ggeig [data-gbest]')].map(q => q.dataset.gbest)")
        kopf = E("(document.querySelector('#ggeig') || {}).innerText || ''")
        ck('a click on it in the Vogelblick chooses the garage; it can be moved, turned, taken away, replaced and painted',
           sel == {'art': 'bestand', 'id': 'garage'} and {'zieh', 'l', 'r', 'weg', 'ers'} <= set(kn) and 'garage' in kopf.lower() and 'umbauen' in kopf.lower(), json.dumps([sel, kn, kopf[:200]], ensure_ascii=False))
        g0, fk = J("HG.sitzt()"), J("GBUMBAU.fakten('garage')")
        ck('its outline is the 4 × 4 m of the slab, exactly under its walls – the advisers read the same', g0['w'] == 4 and g0['d'] == 4 and max(g0['ab'], g0['schief'], g0['fuss']) < 0.01, json.dumps(g0))
        ck('„Umbauen“ measures its own walls and names its own roof: no solar modules on it', 33 < fk['fassade'] < 37 and not fk['kannDach'] and 'Satteldach' in kopf and 'Solar' not in kopf, json.dumps([fk['fassade'], kopf[-400:]], ensure_ascii=False))
        lib.until(pg, 'GPLAY.CANT.pos && QUESTS.things.CAN && QUESTS.things.CAN.pos', 60)
        innen0 = J("({ m: HG.m(), k: HG.kannen() })")
        # ---- a drag from the slab
        c0 = J("HG.c()")
        p0 = J("HG.scr(...HG.c(), KERN.ground(...HG.c()))")
        z = [c0[0] - 5, c0[1] - 6]
        p1 = J(f"HG.scr({z[0]}, {z[1]}, KERN.ground({z[0]}, {z[1]}))")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for i in range(1, 7):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * i / 6, p0[1] + (p1[1] - p0[1]) * i / 6)
            steps(2)
        pg.mouse.up()
        steps(6)
        raf(2)
        s1, m1, g1 = J("HG.st()"), J("HG.mitte()"), J("HG.sitzt()")
        blick(r=30)
        lib.shot(pg, OUT, '3_gezogen')
        lib.page_shot(pg, OUT, '3_umriss')
        ck('dragged from the slab: today’s garage itself stands where the pointer let go, no other one comes',
           s1['stand'] == 'neu' and s1['alt'] and not s1['neu'] and abs(m1[0] - z[0]) < 1.2 and abs(m1[1] - z[1]) < 1.2 and s1['site'].count('garage') == 1, json.dumps([s1, m1, z]))
        ck('… its outline 4 × 4 m under its walls there too', g1['w'] == 4 and g1['d'] == 4 and max(g1['ab'], g1['schief'], g1['fuss']) < 0.01, json.dumps(g1))
        innen1 = J("({ m: HG.m(), k: HG.kannen() })")
        gleich = lambda a, b: all(abs(p - q) < 0.03 for u, v in zip([[a['m'][k] for k in 'xyz']] + a['k'], [[b['m'][k] for k in 'xyz']] + b['k']) for p, q in zip(u, v))
        ck('… the mower and both cans stand in it as before', gleich(innen0, innen1) and innen1['m']['mode'] == 'park', json.dumps([innen0, innen1]))
        E("GG.verlauf.zurueck()")
        steps(6)
        s2, innen2 = J("HG.st()"), J("({ m: HG.m(), k: HG.kannen() })")
        ck('one undo: today’s garage on its slab, the mower in it', s2['stand'] == '' and s2['alt'] and s2['aend'] is None and gleich(innen0, innen2), json.dumps([s2, innen2]))
        # ---- turned and back
        E("GG.waehle('bestand', 'garage')")
        raf(3)
        E("document.querySelector('#ggeig [data-gbest=l]').click()")
        steps(5)
        raf(2)
        s3, m3 = J("HG.st()"), J("HG.mitte()")
        E("document.querySelector('#ggeig [data-gbest=r]').click()")
        steps(5)
        raf(2)
        s4 = J("HG.st()")
        ck('turned by 15° it stands on the slab still; turned back it is today’s garage again',
           s3['stand'] == 'neu' and abs(m3[0] - c0[0]) < 0.3 and abs(m3[1] - c0[1]) < 0.3 and s4['stand'] == '' and s4['aend'] is None, json.dumps([s3, m3, c0, s4]))
        # ---- moved and turned: the outline, then on foot – the leaves, the floor, the mower, the evening
        # (the meadow in the west of the garden, its door to the north-north-east: nothing stands there)
        soll = J("LAGE.nach(-6.5, -3.5)")
        E(f"GBAU.bestand('garage', GBBEST.garVon(-30, {json.dumps(soll)})); GG.neu(); 0")
        steps(6)
        raf(2)
        az0, az1, g2, s2 = E("LAGE.az(0)"), E("HG.az()"), J("HG.sitzt()"), J("HG.st()")
        ck('moved and turned by 30° to the right: the outline goes along, the door looks there', abs(((az1 - az0 - 30 + 540) % 360) - 180) < 0.1 and s2['alt'] and not s2['neu'] and g2['w'] == 4 and g2['d'] == 4 and max(g2['ab'], g2['schief'], g2['fuss']) < 0.01, json.dumps([az0, az1, g2, s2]))
        E("(() => { const c = HG.G.toW(2, 2); GAME.orbit(HG.az() + 25, 32, 19, [c[0], c[1], 1]); })()")
        steps(8)
        lib.page_shot(pg, OUT, '3_gedreht')
        text = E("(document.querySelector('#ggeig') || {}).innerText || ''")
        ck('its properties say how far it was moved and turned, and that the slab stays', '10,1 m verschoben' in text and '30° gedreht' in text and 'Betonplatte bleibt' in text, text[:300])
        E("GG.waehle(null)")
        # (through the walker's own eyes: seen from behind the figure stands before what is to be looked at)
        E("GAME.setView3(false); HG.zeit(10); 0")
        lib.settle_light(pg)
        E("HG.auge(4.6, 9.4, 1.9, 2.6, 1.62, 1.25, 52)")
        lib.shot(pg, OUT, '3_versetzt_zu')
        E("HG.auge(1.6, 6.0, 1.6, 2)")
        zu = J("HG.geh(3)")
        l1 = [E("HG.an('garage:garageW', 0.9, 0)"), E("HG.tu('garage:garageW', 1.6)"), E("HG.an('garage:garageO', 0.9, 10)"), E("HG.tu('garage:garageO', 1.6)")]
        k = J("HG.G.leaves.map(L => L.k)")
        ck('its shut leaves keep one out; both slide open', zu['y'] > 4.05 and l1 == ['Tor aufschieben'] * 4 and k == [1, 1], json.dumps([zu, l1, k]))
        E("HG.auge(3.6, 9.0, 1.9, 2.4, 1.62, 1.2, 52)")
        lib.shot(pg, OUT, '3_versetzt_offen')
        E("HG.auge(1.4, 6.0, 1.4, 2)")
        r = J("HG.geh(2.2)")
        ck('one walks in: „Alte Garage“, the floor carries', r['ort'] == 'Alte Garage' and r['y'] < 3.8 and abs(r['z'] - 0.15) < 0.02, json.dumps(r))
        E("HG.auge(2.0, 4.4, 2.0, 0.4, 1.62, 1.1, 74)")
        lib.shot(pg, OUT, '3_versetzt_innen')
        lab = [E("HG.an('garage:maeher', 0.4, 180)"), E("HG.tu('garage:maeher', 0.2)")]
        raus = J("HG.geh(4.5)")
        m = J("HG.m()")
        ck('the mower comes out through its door', lab == ['Rasenmäher nehmen'] * 2 and m['mode'] == 'push' and m['y'] > 5 and raus['y'] > 3.6, json.dumps([lab, m, raus]))
        E("GPLAY.release('phase'); GPLAY.mowerHome(0); 0")  # (before one goes elsewhere: who holds the handle stays with the mower)
        platte = J("(() => { const p = LAGE.nach(1, 1); GAME.view(p[0], p[1], 1.8, 0, 0); GAME.step(0.1); return KERN.place(GAME.P.x, GAME.P.y, GAME.P.feet); })()")
        ck('on the empty slab: „Platte der alten Garage“', platte == 'Platte der alten Garage', platte)
        E("HG.zeit(22.6); 0")
        lib.settle_light(pg)
        E("HG.auge(0.6, 9.6, 2.1, 2.6, 1.62, 1.1, 52); for (let i = 0; i < 16; i++) GAME.step(0.05)")
        an = E("GARTEN.isOn('garage-laterne')")
        lib.shot(pg, OUT, '3_versetzt_abend')
        ck('in the evening its lantern lights it where it stands', an is True and E("GARAGE.inside(...GARAGE.light)") is True, str(an))
        # „Vorher“ and a later phase
        E("GBBEST.vorher(true)")
        steps(4)
        v1 = J("[HG.st(), HG.m(), GARAGE.recht().c.map((v, i) => Math.abs(v - LAGE.nach(2, 2)[i]))]")
        E("GBBEST.vorher(false)")
        steps(4)
        v2 = J("[HG.st(), HG.m()]")
        ck('„Vorher“ has it on the slab with its mower, „Nachher“ where the draft put it', v1[0]['stand'] == '' and max(v1[2]) < 1e-6 and v2[0]['stand'] == 'neu' and abs(v1[1]['y'] - v2[1]['y']) < 0.03 and abs(v1[1]['x'] - v2[1]['x']) < 0.03, json.dumps([v1, v2]))
        E("GAME.setPhase(3)")
        steps(4)
        w1 = J("[HG.st(), HG.mitte(), GEOH.bldRects(BUILD.garage)[0].hx]")
        E("GAME.setPhase(0)")
        steps(4)
        w2 = J("[HG.st(), HG.mitte(), GEOH.bldRects(BUILD.garage)[0].hx]")
        ck('in a later phase the later garage stands at the draft’s place, back today the old one', w1[0]['neu'] and not w1[0]['alt'] and w1[2] > 2.5 and w2[0]['alt'] and not w2[0]['neu'] and w2[2] == 2 and max(abs(a - b) for a, b in zip(w1[1], w2[1])) < 0.02, json.dumps([w1, w2]))
        E("for (const L of HG.G.leaves) GPLAY.slide(L, 0, true); GAME.step(1.5); GAME.setMode('day'); GG.ansicht('vogel'); 0")
        landen()
        # replaced: the new house has its size and its door on the same side
        i = E("GGBEST.ersetze('garage', 'blockhaus')")
        steps(4)
        q = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {i}); return it ? {{ x: it.x, y: it.y, az: it.az, w: it.o.w, d: it.o.d, stand: GARAGE.stand }} : null; }})()")
        ck('replaced: the new house stands in its place, as large, its door on the same side', bool(q) and q['stand'] == 'weg' and abs(q['x'] - soll[0]) < 0.1 and abs(q['y'] - soll[1]) < 0.1 and abs(q['w'] - 4) < 0.05 and abs(q['d'] - 4) < 0.05 and abs(((q['az'] - 90 - az1 + 540) % 360) - 180) < 8, json.dumps([q, az1]))
        E(f"GBAU.remove({i}); GBAU.bestand('garage', null)")
        steps(5)
        # ---- a warning beside it, an add-on at it
        i = E(f"GBAU.add('schuppen', {c0[0]}, {c0[1]}, {{ az: 0 }})")
        steps(4)
        time.sleep(0.5)
        steps(3)
        w = J(f"GBAU.warnings.filter(q => q.id === {i}).map(q => q.text)")
        E(f"GBAU.remove({i})")
        ck('a shed set on it: the adviser names the garage', any('Garage' in t for t in w) and not any('Pavillon' in t for t in w), json.dumps(w, ensure_ascii=False))
        an = J("GBPASSUNG.haeuser([], 0, null).filter(h => h.key === 'garage').map(h => [h.name, h.W.map(q => q.art)])")
        ck('its walls are tin: nothing is hung on them', len(an) == 1 and an[0][1] == ['blech'] * 4, json.dumps(an))
        # ---- taken away: the slab is free
        E("GG.waehle('bestand', 'garage')")
        raf(3)
        E("document.querySelector('#ggeig [data-gbest=weg]').click()")
        steps(5)
        raf(2)
        i = E(f"GBAU.add('sitzplatz', {c0[0]}, {c0[1]}, {{ az: 0 }})")
        steps(4)
        time.sleep(0.5)
        steps(3)
        s5, w = J("HG.st()"), J(f"GBAU.warnings.filter(q => q.id === {i} && q.lvl === 'warn').map(q => q.text)")
        blick(r=20)
        lib.shot(pg, OUT, '4_platte_frei')
        ck('taken away: the slab may be built on, no warning', s5['stand'] == 'weg' and not s5['alt'] and 'garage' not in s5['site'] and 'pavillon' not in s5['site'] and not w, json.dumps([s5, w], ensure_ascii=False))
        E(f"GBAU.remove({i})")
        E("GBAU.bestand('garage', null)")
        steps(5)
        # ---- today's garage for the shelf's card (viz3/extra/garten-bilder: bestand-garage.jpg is made from it, tools/garten/bilder.py's angle and light)
        E("GG.waehle(null); HG.zeit(9.2); 0")
        lib.settle_light(pg)
        for n, az, el in (('karte_nw', -38, 17), ('karte_nw2', -30, 13), ('karte_w', -52, 20)):
            E(f"HG.karte({az}, {el}, 13, 30)")
            lib.shot(pg, OUT, n, 0.94)
        E("window.FOVX = undefined; GAME.setMode('day'); 0")
        # ---- the large house: tried out, and gone again
        E("GG.bibliothek.zeige('ideen')")
        raf(4)
        K = "[...document.querySelectorAll('#ggbib .gg-card')].pop()"
        E(K + '.click()')
        steps(6)
        raf(3)
        s6 = [E("window.PHASE | 0"), J("GPLAN.site().buildings.map(q => q.key)")]
        landen()
        blick(r=34)
        lib.shot(pg, OUT, '5_haus_als_idee')
        E(K + '.click()')
        steps(6)
        raf(2)
        s7 = [E("window.PHASE | 0"), J("HG.st()")]
        ck('the large house: one click tries it out, the next brings the garage back', s6[0] > 20 and 'pavillon' in s6[1] and s7[0] == 0 and s7[1]['alt'] and 'pavillon' not in s7[1]['site'], json.dumps([s6, s7]))
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} / {gl['maxVert']}")
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
