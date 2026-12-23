# v27-insel (Falko, 23.12.2026: „aus Waldgartenperspektive … ein Ökosystem bilden können … als essbar häufig nutzbar“): the finished garden „Waldgarten“ and the eight plant
# islands at the garden's real place. The garden from above, from where one stands to look, along the way, in the evening; the same place in June in its first, fifth and tenth
# year and in October; every island by itself. The checks: laid, the advisers content, no page error, nothing more drawn in the garden of today; what it costs the graphics
# card beside another finished garden. Pictures: out/v27_insel/…, for the card out/v27_insel/karten/waldgarten-tag.jpg, -abend.jpg
#   v27_insel:garten      v27_insel:inseln       v27_insel:inseln,insel-apfel,insel-nuss        v27_insel    both
import sys, os, json, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('v27_insel'); KARTEN = os.path.join(OUT, 'karten'); os.makedirs(KARTEN, exist_ok=True)
ck = lib.Checks('v27_insel'); T0 = time.time()
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost', 'ufer-frei', 'wagen-recht', 'baumhaus-fall'}  # (notes that come with a thing itself, as in gb_ideen.js ERLAUBT)
PFL_MIT = {'frost', 'boden', 'schutz'}
HELP = r"""window.VI = {
  uhr(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + Math.round(h * 60); DN.update(true); },
  // the main path of the draft: a place on it, s of its length from the gate, and where it leads
  auf(s) { const W = GBAU.state.items.filter(it => it.typ === 'weg-frei' && it.o.f).map(it => ({ b: it.o.f.b, L: GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.5)) }))
      .filter(w => GBFORM.laenge(w.L) > 34).sort((a, b) => b.b - a.b)[0];
    if (!W) return null; const G = GBFORM.laenge(W.L), a = GBNATUR.bei(W.L, G * s).p, b = GBNATUR.bei(W.L, Math.min(G, G * s + 6)).p;
    return { x: a[0], y: a[1], yaw: (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI }; },
  // where an island of the garden lies: the middle of what belongs to it, seen from the side its bench looks to
  insel(I, st) { const B = I.items.filter(t => t.st === st && t.typ === 'beet-frei'); if (!B.length) return null;
    const m = B.reduce((s, t) => [s[0] + t.x / B.length, s[1] + t.y / B.length], [0, 0]), sitz = I.items.find(t => t.st === st && t.typ === 'ding' && /bank/.test(t.o.moebel[0].d)), a = sitz ? sitz.az - 90 : 180;
    // (from ahead, or from the next side where no crown hangs before the eye)
    const T = (GGSZENEN.umfeld().baeume || []).map(t => [t.x, t.y, t.R]).concat(I.pflanzen.map(q => { const P = GPLAN.data.db.byId.get(q.id), w = P ? GPLAN.M.sizeAt(P, 10, 1) : { w: 1, h: 1 }, z = LAGE.nach(q.x, q.y); return [z[0], z[1], w.h > 1.4 ? w.w / 2 : 0]; }));
    let best = null;
    for (const d of [0, 30, -30, 60, -60, 95, -95, 130, -130, 180]) { const w = ((a + d) * Math.PI) / 180, [x, y] = LAGE.nach(m[0] + Math.sin(w) * 6.8, m[1] + Math.cos(w) * 6.8), k = Math.min(...T.map(t => Math.hypot(t[0] - x, t[1] - y) - t[2]));
      if (!best || (best.k < 0.7 && k > best.k)) best = { x, y, yaw: LAGE.az((a + d + 180) % 360), k }; }
    return best; },
  // (a picture is drawn in several passes: all of them counted, one with the shadows drawn anew)
  zahl() { const I = GAME.R.info, ein = () => { I.reset(); GAME.shot(); return { calls: I.render.calls, tris: I.render.triangles }; }; I.autoReset = false; ein(); const a = ein(); DIRTY.shadow = true; const b = ein(); I.autoReset = true; return { ...a, mitSchatten: b, programme: I.programs.length }; },
  setz(id, g = 1, k = 0) { const U = GGSZENEN.umfeld(), L = GBSZENEN.baue(id, { g, k }), O = GBSZENEN.plaetze(id, U, 3, L), q = O[0]; if (!q) return null;
    GG.arm('szene', id); Object.assign(GGSZENEN.S, { id, g, k, dreh: null }); GGSZENEN.lege(q.x, q.y); const E = GGSZENEN.S.erg, n = GGSZENEN.setze(), Z = GGSZENEN.S.letzte;
    return n ? { x: Z.x, y: Z.y, az: Z.az, ids: Z.ids, pfl: Z.pfl, r: L.r, ort: q.text || '', lv: E.lv, text: E.text, weg: E.weg } : null; },
  fertig: ids => ids.every(id => { const L = GB3D.LIVE.get(id); if (!L) return false; if (L.it.typ !== 'ding') return true; const I = GGINNEN.info(id); return !!I && I.wait === 0; }),
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 768, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f'GAME.step({dt})')

    def raf(n=2):
        for _ in range(n):
            E('new Promise(r => requestAnimationFrame(() => r()))')

    def warte(js, s=150):
        t0 = time.time()
        while time.time() - t0 < s:
            if E(js):
                return round(time.time() - t0, 1)
            steps(2); raf(1); time.sleep(0.3)
        return None

    def bild(name, v=None, karte=None):
        if v:
            E(v + '; 0'); steps(4); E(v + '; 0')
        lib.shot(pg, OUT, name); print('    ', round(time.time() - T0), 's', flush=True)
        if karte:  # the photo of the card, made small by the browser itself (as v25_stimmig.py does)
            d = E("""(() => { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas');
              k.width = 600; k.height = Math.round((600 * c.height) / c.width); const g = k.getContext('2d'); g.imageSmoothingQuality = 'high';
              g.fillRect(0, 0, k.width, k.height); g.drawImage(c, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', 0.82); })()""")
            open(os.path.join(KARTEN, karte + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))

    def berater(auch=()):  # auch: notes a place brings with it (the brook's „loose things … put away before a flood“ at the island for its bank)
        E('GBAU.recheck(); 0'); steps(4); time.sleep(0.3); raf(2)
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text),
              pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING | set(auch)]
        return bad + [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]

    def zu_fuss(p, neig=-7, fov=58, hoch=1.62):
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p['x']}, y: {p['y']}, yaw: {p['yaw']} }}); 0"); steps(24); raf(2); time.sleep(0.4); steps(8)
        return f"GAME.view({p['x']}, {p['y']}, KERN.ground({p['x']}, {p['y']}) + {hoch}, {p['yaw']}, {neig}, {fov})"

    def garten():
        gid = 'waldgarten'
        E("GG.bibliothek.zeige('ideen')"); raf(3); warte('GPLAN.ready', 90); raf(3)
        r = json.loads(E("GGFERTIG.zeige('rosenbogen').then(r => JSON.stringify(r))")) or {}
        steps(12); raf(3); time.sleep(0.8); steps(12)
        p = J('GGFERTIG.platz(0)'); v = zu_fuss(p); E(v + '; 0'); steps(4); print('LAST rosenbogen', json.dumps(J('VI.zahl()')), flush=True)
        t0 = time.time(); r = json.loads(E(f"GGFERTIG.zeige('{gid}').then(r => JSON.stringify(r))")) or {}
        steps(12); raf(3); time.sleep(0.8); steps(12)
        bad = berater()
        ck('Waldgarten: laid, the advisers content', bool(r.get('ok')) and E('GBAU.state.items.length') > 40 and not bad, json.dumps({'s': round(time.time() - t0, 1), 'Teile': E('GBAU.state.items.length'), 'Pflanzen': J('GPLAN.entries().length'), 'Berater': bad[:4]}, ensure_ascii=False))
        seed = J(f"GBIDEEN.D.GAERTEN.find(g => g.id === '{gid}').beste[0]")
        E(f"window.VII = GBIDEEN.erzeuge({{ site: GGIDEEN.site0(), db: GPLAN.data.db, gestalt: '{gid}', seed: {seed} }}); 0")
        m = J('LAGE.nach(-1.5, -8)')
        alter = J('GPLAN.state && GPLAN.state.age'); print('age shown', alter)
        E("GPLAN.setAge(5); 0"); steps(8)
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6)
        bild('1_oben', f'GAME.orbit(203, 60, 60, [{m[0]}, {m[1]}, 0])')
        p, q = J('GGFERTIG.platz(0)'), J('GGFERTIG.platz(1)')
        for jahr in (0, 5, 10):  # (the planner's steps; what lies between shows „Jahre“, natur_jahre.py)
            E(f'GPLAN.setAge({jahr}); 0'); steps(8); raf(2)
            bild(f'2_lichtung_jahr{jahr:02d}', zu_fuss(p), 'waldgarten-tag' if jahr == 5 else None)
            a = J("VI.insel(VII, 'insel-apfel')")
            if a: bild(f'3_apfel_jahr{jahr:02d}', zu_fuss(a, -6))
        E('GPLAN.setAge(5); 0'); steps(8)
        v = zu_fuss(p); E(v + '; 0'); steps(4); print('LAST waldgarten', json.dumps(J('VI.zahl()')), flush=True)
        for s, n in ((0.22, 'a'), (0.45, 'b'), (0.66, 'c')):
            a = J(f'VI.auf({s})')
            if a: bild(f'4_weg_{n}', zu_fuss(a, -8, 62))
        if q: bild('5_tisch', zu_fuss(q))
        for st in ('insel-sonne', 'insel-beeren', 'insel-nuss', 'insel-schatten', 'insel-hummel'):
            a = J(f"VI.insel(VII, '{st}')")
            if a: bild('6_' + st[6:], zu_fuss(a, -7))
        E("GGSONNE.jahreszeit('herbst'); VI.uhr(15.5); 0"); steps(10); lib.settle_light(pg)
        bild('7_oktober_lichtung', zu_fuss(p)); a = J('VI.auf(0.45)'); bild('7_oktober_weg', zu_fuss(a, -8, 62))
        E("GGSONNE.jahreszeit('fruehling'); VI.uhr(15.5); 0"); steps(10); lib.settle_light(pg)
        a = J("VI.insel(VII, 'insel-schatten')")
        if a: bild('8_april_waldboden', zu_fuss(a, -9))
        E("GGSONNE.jahreszeit('sommer'); GGFERTIG.abend(true); 0"); steps(10); raf(2); E('window.GGABEND && GGABEND.sofort(); 0'); steps(16)
        v = zu_fuss(p); E('window.GGABEND && GGABEND.sofort(); 0'); steps(8); bild('9_abend', v, 'waldgarten-abend')
        if q:
            v = zu_fuss(q); E('window.GGABEND && GGABEND.sofort(); 0'); steps(8); bild('9_abend_tisch', v)
        E("GGFERTIG.abend(false); 0"); steps(6)

    def inseln():
        E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GPLAN.plannedClear && GPLAN.plannedClear(); GG.waehle(null); GG.arm(null); 0"); steps(4)
        E("GG.bibliothek.zeige('ecken')"); raf(3); warte('GPLAN.ready || (GPLAN.loadData && (GPLAN.loadData(), false))', 90)
        E("GGSONNE.jahreszeit('sommer'); VI.uhr(15); GPLAN.setAge(5); 0"); steps(6); lib.settle_light(pg)
        lib.page_shot(pg, OUT, 'regal_ecken'); ALLE = J("GBSZENEN.LISTE.filter(z => z.gruppe === 'insel').map(z => z.id)")
        ck('eight islands on the shelf, no guild card beside them', len(ALLE) == 8 and not J("!!(window.GG && GG.bibliothek.alle && GG.bibliothek.alle().some(e => e.art === 'gilde'))"), json.dumps(ALLE))
        L = [i for i in ALLE if i in NUR] or ALLE
        for i in L:
            n0 = len(errs); q = J(f"VI.setz('{i}')")
            if not q: ck(f'{i} finds a place', False); continue
            warte(f"VI.fertig({json.dumps(q['ids'])})", 60); steps(20); time.sleep(0.4); steps(8)
            for w, (a, r, h, z, fov) in {'nah': (200, 6.8, 3.7, 0.1, 60) if i == 'insel-bach' else (24, 7.6, 2.3, 0.5, 58), 'oben': (30, 11, 8.5, 0, 52)}.items():
                pz = J(f"GBSZENEN.welt({json.dumps({k: q[k] for k in ('x', 'y', 'az')})}, Math.sin({a} * Math.PI / 180) * {r}, Math.cos({a} * Math.PI / 180) * {r})")
                E(f"GAME.setView3(false); GGANSICHT.geh('fuss', {{ sofort: true, x: {pz[0]}, y: {pz[1]}, yaw: 0 }}); 0"); steps(10)
                v = f"(() => {{ const p = [{pz[0]}, {pz[1]}], g = KERN.ground({q['x']}, {q['y']}), Z = Math.max(KERN.ground(p[0], p[1]) + 1.2, g + {h}), d = Math.hypot({q['x']} - p[0], {q['y']} - p[1]); GAME.view(p[0], p[1], Z, (Math.atan2({q['x']} - p[0], {q['y']} - p[1]) * 180 / Math.PI + 360) % 360, -Math.atan2(Z - g - {z}, d) * 180 / Math.PI, {fov}); DIRTY.shadow = true; DIRTY.frame = true; }})()"
                bild(f'{i}_{w}', v)
            bad = berater({'bach'} if i == 'insel-bach' else ()); neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
            ck(f"{i}: {q['ort']}", q['lv'] < 2 and not bad and not neu, json.dumps({'Text': q['text'], 'fällt weg': q['weg'], 'Berater': bad[:3], 'Fehler': [e[:200] for e in neu[:3]]}, ensure_ascii=False))
            E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GPLAN.plannedClear && GPLAN.plannedClear(); GG.waehle(null); GG.arm(null); 0"); steps(4)

    try:
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); GAME.setView3(false); 0")
        E("GGSONNE.jahreszeit('sommer'); VI.uhr(17.6); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
        steps(8); lib.settle_light(pg); print('LAST heute', json.dumps(J('VI.zahl()')), flush=True)
        teile = [t for t in ('garten', 'inseln') if t in NUR] or ['garten', 'inseln']
        for t in teile:
            n0 = len(errs); {'garten': garten, 'inseln': inseln}[t]()
            neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
            ck(f'{t}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors([e for e in errs if '404' not in e and 'marked for update' not in e])
    ck.done()
