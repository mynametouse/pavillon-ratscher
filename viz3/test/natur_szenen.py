# natur-szenen (Falko, 23.12.2026: „noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht … alles was sozusagen gemütlich macht“): the ready-made
# corners of gg/gg_szenen.js at the garden's real place (?gg&lage=echt&modus=garten). A card is chosen with the mouse, the corner follows the pointer over
# the garden as it will stand, gives way to houses and trees, one click sets it, one „Rückgängig“ takes all of it back. Pictures: out/natur_szenen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9217 --serve natur_szenen
#   natur_szenen:bilder            every corner at its best place: _tag and _abend as one comes near, _nah and _nacht close to it, _oben from above; what it costs
#   natur_szenen:bilder=teich+winter      only these     natur_szenen:karten[=…]      the pictures of the shelf (out/natur_szenen/karten/<id>-tag.jpg, -abend.jpg)
#   natur_szenen:1 and :2          the pictures of one half of the corners, day and evening (tests.txt: two machines side by side)
import sys, os, json, time, math, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else ''
WAS, _, NUR = ARG.partition('=')
NUR = [a for a in NUR.replace(',', '+').split('+') if a]
OUT = lib.out('natur_szenen')
ck = lib.Checks('natur_szenen')
T0 = time.time()
NAH = {'winter', 'laternenweg', 'abendbank', 'kaffeetafel', 'kraeuterspirale', 'trockenmauer', 'kinderecke', 'werkbank', 'bachbank', 'fruehstueck', 'kompostecke'}  # cards taken from close by
# corners that show their face from behind the seats: the film on its sail (seen from ahead it is the back of the cloth), the bench before the brook (ahead stands a willow)
SICHT = {'kino': (200, 6.2, 2.0, 1.2, 58), 'bachspiel': (205, 4.4, 2.0, 0.3, 58),
         # v27-insel: the plant islands are eight to eleven metres across – from a few steps further off, a little from above, five years old
         **{'insel-' + i: (24, 7.4, 2.3, 0.6, 56) for i in ('apfel', 'nuss', 'beeren', 'sonne', 'schatten', 'hummel', 'pilz')},
         'insel-bach': (200, 6.8, 3.7, 0.1, 60)}  # (from the lawn beside the carport, over the bench to the water: seen from the bank the old trees stand before it)
HELP = r"""window.NSZ = {
  // a corner set at its i-th best place (or at o) through the module itself
  setz(id, g = 1, k = 0, i = 0, o = null) { const U = GGSZENEN.umfeld(), L = GBSZENEN.baue(id, { g, k }), O = o ? [o] : GBSZENEN.plaetze(id, U, 3, L), q = O[Math.min(i, O.length - 1)]; if (!q) return null;
    GG.arm('szene', id); Object.assign(GGSZENEN.S, { id, g, k, dreh: null }); GGSZENEN.lege(q.x, q.y); const E = GGSZENEN.S.erg, m = { lv: E.lv, text: E.text, weg: E.weg, fall: E.fall }, n = GGSZENEN.setze(), Z = GGSZENEN.S.letzte;
    return n ? { x: Z.x, y: Z.y, az: Z.az, ids: Z.ids, pfl: Z.pfl, r: L.r, ort: q.text || '', plaetze: O.length, ...m, n } : { ...m, n: 0, x: q.x, y: q.y, r: L.r }; },
  fertig: ids => ids.every(id => { const L = GB3D.LIVE.get(id); if (!L) return false; if (L.it.typ !== 'ding') return true; const I = GGINNEN.info(id); return !!I && I.wait === 0; }),
  // a look at the corner from its own frame: from (a: degrees clockwise from ahead, r metres from its middle, h above the ground) at the height z;
  // the eye alone, nobody stands in the picture; a crown or a house in between: the next direction that is free
  frei(q, a, r, h) { const U = GGSZENEN.umfeld(), ok = w => { const p = GBSZENEN.welt(q, Math.sin(w * Math.PI / 180) * r, Math.cos(w * Math.PI / 180) * r); if (h > 4) return true;
      for (const t of U.baeume || []) { const dx = q.x - p[0], dy = q.y - p[1], l = Math.hypot(dx, dy), v = ((t.x - p[0]) * dx + (t.y - p[1]) * dy) / l, n = Math.abs((t.x - p[0]) * dy - (t.y - p[1]) * dx) / l; if (v > -0.8 && v < l * 0.72 && n < Math.min(1.1, (t.R || 1.5) * 0.6)) return false; }
      for (const t of U.straeucher || []) { const dx = q.x - p[0], dy = q.y - p[1], l = Math.hypot(dx, dy), v = ((t.x - p[0]) * dx + (t.y - p[1]) * dy) / l, n = Math.abs((t.x - p[0]) * dy - (t.y - p[1]) * dx) / l; if (t.h > 0.9 && v > -0.6 && v < l * 0.7 && n < t.r * 0.9 + 0.2) return false; }
      for (const b of U.bauten || []) for (let i = 0; i <= 8; i++) if (GBREGELN.inP([p[0] + (q.x - p[0]) * i / 12, p[1] + (q.y - p[1]) * i / 12], b.P)) return false; return true; };
    for (const d of [0, 18, -18, 36, -36, 54, -54, 75, -75, 100, -100]) if (ok(a + d)) return a + d; return a; },
  blick(q, a, r, h, z, fov) { a = NSZ.frei(q, a, r, h); if (GAME.setView3) GAME.setView3(false); const p = GBSZENEN.welt(q, Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r), gz = KERN.ground(q.x, q.y), Z = Math.max(KERN.ground(p[0], p[1]) + Math.min(h, 1.2), gz + h), d = Math.hypot(q.x - p[0], q.y - p[1]);
    window.FOVX = fov; GAME.view(p[0], p[1], Z, (Math.atan2(q.x - p[0], q.y - p[1]) * 180 / Math.PI + 360) % 360, -Math.atan2(Z - gz - z, d) * 180 / Math.PI, fov); DIRTY.shadow = true; DIRTY.frame = true; },
  // how much a picture shows: the spread of its brightness (0 … 255) – a black or plain one has none
  streu(c) { const k = document.createElement('canvas'); k.width = 96; k.height = 56; const g = k.getContext('2d'); g.drawImage(c, 0, 0, 96, 56); const d = g.getImageData(0, 0, 96, 56).data; let s = 0, q = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; s += v; q += v * v; n++; } return Math.sqrt(Math.max(0, q / n - (s / n) ** 2)); },
  foto(b, h, q) { GAME.shot(); const c = document.querySelector('#stage canvas'); if (!b) return JSON.stringify([c.toDataURL('image/jpeg', 0.88), NSZ.streu(c)]);
    const k = document.createElement('canvas'), W = c.width, H = Math.round((W * h) / b); k.width = b; k.height = h; const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, (c.height - H) / 2, W, H, 0, 0, b, h);
    let u; q = 0.86; do { u = k.toDataURL('image/jpeg', q); q -= 0.04; } while ((u.length - 23) * 0.75 > 36000 && q > 0.45); return JSON.stringify([u, NSZ.streu(k)]); },
  uhr(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); },
  zahl() { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) { const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, r = I[scene ? 'M' : 'S']; r[0]++; r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], programs: R.info.programs.length }; },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1200, 720, errs, tier='mittel'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')
    def ansicht(v, x=None, y=None):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true{'' if x is None else f', x: {x}, y: {y}'}, ganz: true }}); GAME.setView3 && GAME.setView3(false); 0"); steps(6)
    def warte(ids, sek=60):
        t = time.time()
        while time.time() - t < sek:
            steps(6)
            if E(f'NSZ.fertig({json.dumps(ids)})'): return True
            time.sleep(0.3)
        return False
    def ruhe():
        # the wild growth under what was just set goes a few moments later, near the eye first
        steps(16); time.sleep(0.5); steps(8)
    def leer():
        E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GPLAN.plannedClear && GPLAN.plannedClear(); GG.waehle(null); GG.arm(null); 0"); steps(4)
    EINFARBIG = []; GR = []
    def foto(datei, b=0, h=0):
        # (the map of where grass grows is worked out a few milliseconds a frame after every change: done before the picture, as it is on a real
        # computer after a second or two – else every card shows grass through its blanket)
        E("(() => { let n = 0; while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && BWKARTE.tick && n < 20000) { BWKARTE.tick(); n++; } return n; })()"); steps(2)
        # (drawn and read in one breath: between two calls the canvas is empty – that made 48 black cards on 23.12.2026)
        u, streu = json.loads(E(f'NSZ.foto({b}, {h})')); d = base64.b64decode(u.split(',')[1]); open(datei, 'wb').write(d); GR.append(len(d))
        if streu < 9: EINFARBIG.append([os.path.basename(datei), round(streu, 1), len(d)])
    def zeit(i, nacht):
        # the hour of the pictures; a corner for the cold is taken in December, with snow (gg_szenen.js anblick)
        w = i in WINTER
        if w: E("GGSZENEN.anblick('winter'); 0")
        E(f"NSZ.uhr({(16.45 if nacht else 13.0) if w else (21.95 if nacht else 15)}); 0"); steps(4); lib.settle_light(pg); return w
    def bild(name, q, a, r, h, z, fov):
        v = f"NSZ.blick({json.dumps({k: q[k] for k in ('x', 'y', 'az')})}, {a}, {r}, {h}, {z}, {fov}); 0"; E(v); steps(3); E(v); foto(os.path.join(OUT, name + '.jpg')); print('     ', name, round(time.time() - T0), 's', flush=True)
    E(HELP)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); NSZ.uhr(15); 0")
    steps(6); lib.settle_light(pg); lib.until(pg, 'GPLAN.ready || (GPLAN.loadData && (GPLAN.loadData(), false))', 60)
    print(J("({ tier: GAME.RENDER.tier, on: GG.on, az: GBLAGE.achse, n: GBAU.state.items.length, plan: GPLAN.ready, ecken: GBSZENEN.LISTE.length })"), round(time.time() - T0), 's', flush=True)
    ALLE = J('GBSZENEN.LISTE.map(z => z.id)'); WINTER = J('GBSZENEN.LISTE.filter(z => z.winter).map(z => z.id)')
    def teil(name, f):
        n0 = len(errs); print('---', name, flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))

    # ---------------- with the mouse: shelf, card, preview, click, one undo ----------------
    def maus():
        ansicht('vogel'); E("GG.bibliothek.zeige('ecken'); 0"); steps(4)
        # (the page draws its shelf on an animation frame; GitHub's browser gives one only when a picture is taken)
        lib.page_shot(pg, OUT, 'ui_regal')
        R = J("(() => { const L = GG.regale.find(r => r.id === 'ecken').eintraege(); return { n: L.length, gruppen: [...new Set(L.map(e => e.gruppe))], namen: L.map(e => e.name) }; })()")
        ck('the shelf holds every corner in its groups, and the larger layouts of before', R['n'] >= len(ALLE) + 6 and len(R['gruppen']) >= 6 and all(n in R['namen'] for n in J('GBSZENEN.LISTE.map(z => z.name)')), json.dumps(R['gruppen'], ensure_ascii=False))
        n = J("[...document.querySelectorAll('#ggbib .gg-card')].length"); print('      cards drawn', n, J('GG.bibliothek.regalId'), flush=True)
        ck('every corner has a sentence, a price and a picture or a drawing', E("GGSZENEN.karten().every(e => e.text.length > 30 && e.zeile.length > 10 && e.bild.length > 40)"))
        k0 = J('NSZ.zahl()')
        E("(() => { const c = [...document.querySelectorAll('#ggbib .gg-card')].find(c => c.textContent.includes('Kerzentisch')); c.scrollIntoView({ block: 'center' }); c.click(); })(); 0"); steps(4)
        ck('a click on a card arms it and opens its panel', E("GG.armiert && GG.armiert.art === 'szene' && !!document.querySelector('#ggbib .gg-sz-an') && /€/.test(document.querySelector('.gg-sz-zahl').textContent)"), E("document.querySelector('.gg-sz-kopf') && document.querySelector('.gg-sz-kopf').innerText"))
        o = J("GBSZENEN.plaetze('kerzentisch', GGSZENEN.umfeld(), 3)"); print('     ', json.dumps(o, ensure_ascii=False), 'ms', E('GGSZENEN.S.msOrt'), flush=True)
        ck('there is a best place for it on this plot', len(o) >= 1 and len(o[0]['text']) > 12, json.dumps(o[:1], ensure_ascii=False))
        x, y = o[0]['x'], o[0]['y']; E(f"GAME.orbit(200, 46, 17, [{x}, {y}, 0.4]); 0"); steps(4)
        def seite(X, Y): return J(f"(() => {{ GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3({X}, KERN.ground({X}, {Y}), {-Y}).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }})()")
        p = seite(x, y); pg.mouse.move(p[0] - 30, p[1] - 10); steps(4); pg.mouse.move(*p); steps(8)
        t = time.time()
        while time.time() - t < 45 and not E("!!GGSZENEN.geist && (() => { let n = 0; GGSZENEN.geist.traverse(o => o.isMesh && n++); return n > 40; })()"): steps(4); time.sleep(0.3)
        z = J("({ z: GGSZENEN.S.ziel, lv: GGSZENEN.S.erg && GGSZENEN.S.erg.lv, t: GGSZENEN.S.erg && GGSZENEN.S.erg.text, ms: GGSZENEN.S.ms, f: GGSZENEN.S.fehler, n: GBAU.state.items.length })")
        ck('the corner stands under the pointer, nothing is in the plan yet', z['z'] and math.hypot(z['z']['x'] - x, z['z']['y'] - y) < 0.6 and z['lv'] < 2 and z['n'] == 0 and not z['f'], json.dumps(z, ensure_ascii=False))
        g = J('NSZ.zahl()'); print('      preview', json.dumps([k0, g]), flush=True)
        ck('the preview brings no flood of programs', g['programs'] - k0['programs'] <= 8, json.dumps([k0['programs'], g['programs']]))
        lib.page_shot(pg, OUT, 'ui_vorschau')
        az = J('GGSZENEN.S.ziel.az'); pg.keyboard.press('r'); steps(4); ck('R turns it', abs(((J('GGSZENEN.S.ziel.az') - az + 540) % 360) - 180) > 8)
        E('GGSZENEN.S.dreh = null; 0'); pg.mouse.move(p[0] + 2, p[1] + 1); steps(4)
        h = J("(() => { const b = GPLAN.site().buildings.find(b => b.key === 'bungalow') || GPLAN.site().buildings[1]; return b.foot.reduce((s, p) => [s[0] + p[0] / b.foot.length, s[1] + p[1] / b.foot.length], [0, 0]); })()")
        E(f"GGSZENEN.lege({h[0]}, {h[1]}); 0"); v = J("({ lv: GGSZENEN.S.erg.lv, t: GGSZENEN.S.erg.text })"); ck('in a house it does not stand', v['lv'] == 2, json.dumps(v, ensure_ascii=False))
        pg.mouse.move(p[0], p[1]); steps(6); pg.mouse.down(); pg.mouse.up(); steps(8)
        r = J("({ n: GBAU.state.items.length, pfl: GPLAN.state.items.length, arm: !!GG.armiert, typ: GBAU.state.items.map(i => i.typ), w: GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.text) })")
        ck('one click sets the whole corner as single things', r['n'] >= 9 and r['pfl'] >= 1 and not r['arm'], json.dumps(r, ensure_ascii=False)); ck('the adviser has nothing against it', not r['w'], json.dumps(r['w'], ensure_ascii=False))
        ids = J('GGSZENEN.S.letzte && GGSZENEN.S.letzte.ids'); ck('all of it is there', bool(ids) and warte(ids))
        steps(4); c = J('NSZ.zahl()'); print('      set', json.dumps([k0, c]), flush=True)
        lib.page_shot(pg, OUT, 'ui_gesetzt')
        ck('its panel stays: another mixture, another size, the evening', E("['g', 'misch', 'abend', 'hin'].every(k => document.querySelector(`.gg-sz-an [data-sz=\"${k}\"]`))"))
        E("document.querySelector('.gg-sz-an [data-sz=\"misch\"]').click(); 0"); steps(6); r2 = J("({ n: GBAU.state.items.length, k: GGSZENEN.S.letzte.k })"); ck('another mixture takes its place', r2['k'] == 1 and r2['n'] >= 8, json.dumps(r2)); warte(J('GGSZENEN.S.letzte.ids'))
        E('GG.verlauf.zurueck(); 0'); steps(6); u = J("({ n: GBAU.state.items.length, pfl: GPLAN.state.items.length })"); ck('one „Rückgängig“ takes the whole corner back', u['n'] == 0 and u['pfl'] == 0, json.dumps(u))
        E('GG.verlauf.vor(); 0'); steps(6); u = J("({ n: GBAU.state.items.length, pfl: GPLAN.state.items.length })"); ck('… and „Wiederholen“ sets it again', u['n'] >= 8 and u['pfl'] >= 1, json.dumps(u))
        leer()

    def abend():
        q = J("NSZ.setz('kerzentisch', 1, 0)"); ck('set at its best place', q and q['n'] > 0, json.dumps(q, ensure_ascii=False)); warte(q['ids']); steps(10)
        E('GGSZENEN.abend(true); 0'); time.sleep(1); steps(12); lib.settle_light(pg); steps(20)
        L = J(f"{json.dumps(q['ids'])}.flatMap(id => GGNUTZEN.lampen(id).map(l => l.an))"); ck('in the evening every candle and lantern burns', len(L) >= 5 and all(L), json.dumps(L))
        bild('abend_kerzentisch', q, 32, q['r'] + 1.2, 1.5, 0.6, 52)
        E('GGSZENEN.abend(false); 0'); steps(8); ck('and the day comes back', E('!GGSZENEN.S.nacht && (CLOCK.t % 1440) / 60 < 17')); lib.settle_light(pg); leer()

    def winter():
        # a corner for the cold in June: the panel says so and shows December, with snow; and back again, to the hour
        E("GG.bibliothek.zeige('ecken'); GG.arm('szene', 'winter'); 0"); steps(4); k = J("GGSZENEN.kopf()"); t0 = J("[DN.e0, CLOCK.t, WETTER.S.preset]")
        ck('in June the panel says when the corner is at its best, with a look at December', 'Im Winter am schönsten' in k and 'Im Dezember ansehen' in k, k[:300])
        q = J("NSZ.setz('winter', 1, 0)"); warte(q['ids']); E("GGSZENEN.anblick('winter'); 0"); steps(8)
        z = J("({ m: new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCMonth() + 1, schnee: WETTER.S.snowC, kopf: GGSZENEN.kopf() })")
        ck('December: snow lies, the lights are on, the way back is in sight', z['m'] == 12 and z['schnee'] > 0.6 and 'Zurück zum Juni' in z['kopf'], json.dumps([z['m'], z['schnee']]))
        L = J(f"{json.dumps(q['ids'])}.flatMap(id => GGNUTZEN.lampen(id).map(l => l.an))"); ck('… every light of it burns', len(L) >= 3 and all(L), json.dumps(L))
        E("GGSZENEN.anblick(''); 0"); steps(8); ck('and June is back, day, hour and weather', J("[DN.e0, CLOCK.t, WETTER.S.preset]")[0] == t0[0] and abs(J('CLOCK.t') - t0[1]) < 30 and J('WETTER.S.preset') == t0[2], json.dumps([t0, J("[DN.e0, CLOCK.t, WETTER.S.preset]")]))
        leer()

    def wuchs():
        # what grew where the corner stands is gone in the very next picture, not some seconds later (natur-stauden: bewuchs/bw_frei.js; dingAt is there with it)
        q = J("NSZ.setz('grillabend', 1, 0)"); E('GAME.step(0.016)'); p = [J(f"(() => {{ const p = GBSZENEN.welt({json.dumps({k: q[k] for k in ('x', 'y', 'az')})}, {x}, {y}); return BWKARTE.codeAt(p[0], p[1]) & 31; }})()") for x, y in ((0, 0), (0.9, 0.3), (-1.2, -0.4), (1.6, 0.2))]
        if E('!!BWKARTE.dingAt'): ck('nothing grows on the gravel and in the table from the next picture on', not any(p), json.dumps(p))
        else: print('note bewuchs without its layer of things: the growth goes some frames later', p, flush=True)
        leer()

    def jede():
        # every corner in every size fits somewhere on this plot, without a word against it
        R = {}; schlecht = []
        for i in ALLE:
            for g in (0, 1, 2):
                q = J(f"NSZ.setz('{i}', {g}, {g})")
                if not q or not q['n']: schlecht.append([i, g, q]); continue
                steps(2); w = J("(GBAU.recheck(), GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.text))")
                R[i + str(g)] = [q['n'], q['pfl'], q['weg'], q['fall'], q['ort']]
                if w: schlecht.append([i, g, w])
                leer()
        for k, v in R.items(): print('     ', k, json.dumps(v, ensure_ascii=False), flush=True)
        ck('every corner finds its place on this plot, in three sizes, the adviser silent', not schlecht, json.dumps(schlecht, ensure_ascii=False)[:1500])
        # (Falko, 23.12.2026: the big pavilion is only an idea to add – the garden of today with its garage is where everything starts)
        U = J("(() => { const U = GGSZENEN.umfeld(); return { b: U.bauten.map(b => b.key), w: [...new Set(U.waende.map(w => w.bau.key))] }; })()")
        ck('today: the garage stands where the pavilion would, and no place is described by it', 'garage' in U['b'] and 'pavillon' not in U['b'] and not [k for k, v in R.items() if 'Pavillon' in v[4]], json.dumps(U))
        an = [v[4] for k, v in R.items() if k[:-1] in ('regenplatz', 'sueden', 'werkbank')]; ck('what wants a wall stands at one', all(a.startswith('an der Wand') for a in an), json.dumps(an, ensure_ascii=False))

    def bilder(L):
        # where one comes near (_tag, _abend), close to it (_nah, _nacht), from above (_oben); what the corner costs: the same picture with and without it
        E("GAME.setView3 && GAME.setView3(false); 0"); KOST = {}
        for nacht in (False, True):
            E(f"NSZ.uhr({21.95 if nacht else 15}); 0"); steps(4); lib.settle_light(pg)
            for i in L:
                kalt = i in WINTER and zeit(i, nacht); q = J(f"NSZ.setz('{i}', 1, 0)")
                if not q or not q['n']: ck(f'{i} is set', False, json.dumps(q, ensure_ascii=False)); continue
                ok = warte(q['ids']); steps(10); r = q['r']; m = min(r, 3.6)
                nah = 156 if i == 'kino' else -24 # (V64: from the seats – the other side is the back of the screen, a grey cloth and nothing else)
                E(f"NSZ.blick({json.dumps({k: q[k] for k in ('x', 'y', 'az')})}, 28, {m + 1.1}, 1.6, 0.6, 54); 0"); ruhe()
                if not ok: ck(f'{i}: all things there', False)
                if nacht:
                    bild(f'{i}_abend', q, 28, m + 1.1, 1.6, 0.6, 54); bild(f'{i}_nacht', q, nah, max(2.1, m * 0.62), 1.45, 0.62, 58)
                else:
                    print('     ', i, json.dumps({k: q[k] for k in ('lv', 'text', 'weg', 'fall', 'ort', 'r', 'n', 'pfl')}, ensure_ascii=False), flush=True)
                    bild(f'{i}_oben', q, 38, r * 1.5 + 2.2, r * 1.35 + 2.2, 0, 46); bild(f'{i}_nah', q, nah, max(2.1, m * 0.62), 1.5, 0.6, 58); bild(f'{i}_tag', q, 28, m + 1.1, 1.62, 0.55, 54)
                    KOST[i] = [J('NSZ.zahl()')]
                leer()
                if not nacht: steps(6); KOST[i].append(J('NSZ.zahl()')); a, c = KOST[i]; print('KOSTEN', i, {k: a[k] - c[k] for k in a}, 'von', c, flush=True)
                if kalt: E("GGSZENEN.anblick(''); 0"); steps(4); lib.settle_light(pg)
        ck('pictures of the corners, none of one plain colour', not EINFARBIG and len(GR) == 5 * len(L), json.dumps([len(L), len(GR), EINFARBIG]))

    def karten():
        E("GAME.setView3 && GAME.setView3(false); 0"); ziel = os.path.join(OUT, 'karten'); os.makedirs(ziel, exist_ok=True); L = [i for i in ALLE if not NUR or i in NUR]
        for nacht in (False, True):
            E(f"NSZ.uhr({21.8 if nacht else 15}); 0"); steps(4); lib.settle_light(pg)
            for i in L:
                if i.startswith('insel-'): E("GPLAN.setAge && GPLAN.setAge(5); 0")  # (v27-insel)
                kalt = i in WINTER and zeit(i, nacht); q = J(f"NSZ.setz('{i}', 1, 0)")
                if not q or not q['n']: ck(f'{i} is set', False, json.dumps(q, ensure_ascii=False)); continue
                warte(q['ids']); steps(20)
                # (a card is small: close to it where the heart of the corner is a table, a bench, a fire – NAH –, else as one comes near)
                m = min(q['r'], 3.6); b = SICHT.get(i) or ((-24, max(2.1, m * 0.62), 1.5, 0.6, 58) if i in NAH else (28, m + 1.1, 1.62, 0.55, 54))
                v = f"NSZ.blick({json.dumps({k: q[k] for k in ('x', 'y', 'az')})}, {b[0]}, {b[1]}, {b[2]}, {b[3]}, {b[4]}); 0"; E(v); ruhe(); E(v)
                if i == 'kino' and nacht:  # (in the evening the film runs: the fox at the pond)
                    E(f"(L => {{ const d = L.map(id => GBAU.state.items.find(t => t.id === id)).find(t => t && t.typ === 'freiluftkino'), X = d && window.GGSPASS && GGSPASS.ding(d.id); if (X) {{ X.z.stelle = 31; GGSPFILM.start(X); }} }})({json.dumps(q['ids'])}); 0"); steps(24); E(v)
                foto(os.path.join(ziel, f"{i}-{'abend' if nacht else 'tag'}.jpg"), 480, 288); print('card', i, nacht, GR[-1], round(time.time() - T0), 's', flush=True); leer()
                if kalt: E("GGSZENEN.anblick(''); 0"); steps(4); lib.settle_light(pg)
        ck('two pictures for every card, none of one plain colour, at most 38 kB', len(GR) == 2 * len(L) and max(GR) <= 38000 and not EINFARBIG, json.dumps([EINFARBIG, GR]))

    try:
        if WAS == 'bilder': teil('bilder', lambda: bilder([i for i in ALLE if not NUR or i in NUR]))
        elif WAS in ('1', '2'): teil('bilder', lambda: bilder(ALLE[int(WAS) - 1::2]))
        elif WAS == 'karten': teil('karten', karten)
        else: teil('maus', maus); teil('abend', abend); teil('winter', winter); teil('wuchs', wuchs); teil('jede', jede)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()
