# natur-ideen (Falko, 22.12.2026: „… alles ist sehr gerade, eckig, kantig, rechtwinklig … oder sich eben so auch in den Vorschlägen ansonsten
# organisch vorbereitet sein“), at the garden's real place (?gg&lage=echt&modus=garten):
#   stile   the cards of the swinging style gardens: a click lays one into a draft – free forms, one net from the gate, the advisers content;
#           pictures from above, from near and on foot along the main path
#   knopf   an old draft of straight pieces, „Natürlicher machen“ on the shelf with the real mouse: nothing straight left, what stands is where it
#           was, one step of „Rückgängig“ brings everything back; the slider makes the same step again; one path alone from its properties
# Pictures: out/natur_ideen/.   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9204 --serve natur_ideen     (:stile, :knopf one section)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_ideen')
ck = lib.Checks('natur_ideen')
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost', 'dachlawine', 'strauch-heute'}
PFL_MIT = {'frost', 'boden', 'schutz'}
T0 = time.time()
HELP = r"""window.NI = {
  zaehle() { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, r = I[scene ? 'M' : 'S'];
      r[0]++; r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], programs: R.info.programs.length }; },
  sorten: () => GBAU.state.items.reduce((a, it) => (a[it.typ] = (a[it.typ] || 0) + 1, a), {}),
  // the ways of the draft as lines on the site, the widest and longest first
  wege: () => GBAU.state.items.filter(it => it.typ === 'weg-frei' && it.o.f).map(it => ({ id: it.id, b: it.o.f.b, belag: it.o.belag, L: GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.5)) }))
    .sort((a, b) => b.b * GBFORM.laenge(b.L) - a.b * GBFORM.laenge(a.L)),
  // a place on the main path, s of its length from the gate, and where it leads
  auf(s) { const W = NI.wege()[0]; if (!W) return null; const G = GBFORM.laenge(W.L), a = GBNATUR.bei(W.L, G * s).p, b = GBNATUR.bei(W.L, Math.min(G, G * s + 5)).p;
    return { x: a[0], y: a[1], yaw: (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI }; },
  mitte() { const I = GBAU.state.items, m = v => v.sort((a, b) => a - b)[v.length >> 1]; return [m(I.map(i => i.x)), m(I.map(i => i.y))]; },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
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

    def bild(name, v):
        E(v + '; 0'); steps(3); E(v + '; 0'); lib.shot(pg, OUT, name)
        print('shot', name, round(time.time() - T0), 's', flush=True)

    def berater():
        E('GBAU.recheck(); 0'); steps(4); time.sleep(0.3); raf(2)
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text),
              pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING]
        return bad + [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]

    def teil(name, f):
        if NUR and name not in NUR:
            return
        n0 = len(errs)
        print('---', name, flush=True)
        try:
            f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))

    def bilder(name):
        # from above: the whole, then the middle from nearer; on foot: three places on the main path, looking along it
        m = J('NI.mitte()')
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(8)
        bild(name + '_1_ganz', f'GAME.orbit(203, 62, 62, [{m[0]}, {m[1]}, 0])')
        bild(name + '_2_schraeg', f'GAME.orbit(160, 34, 30, [{m[0]}, {m[1]}, 0.5])')
        for i, s in enumerate((0.3, 0.52, 0.74)):
            a = J(f'NI.auf({s})')
            if not a:
                continue
            E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a['x']}, y: {a['y']} }}); 0"); steps(4)
            bild(f'{name}_{3 + i}_zu_fuss', f"GAME.view({a['x']}, {a['y']}, KERN.ground({a['x']}, {a['y']}) + 1.6, {a['yaw']}, -9, 62)")

    try:
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); 0")
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 16 * 60 + 30; DN.update(true); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
        steps(8); lib.settle_light(pg)
        leer = J('NI.zaehle()')
        print('empty garden', json.dumps(leer), flush=True)

        def stile():
            # (V56: the templates of the one library; the generator of the styles draws them where a building may give way)
            E("GG.bibliothek.zeige('ideen')"); raf(3); E("document.querySelector('[data-ideen-bestand=\"1\"]').click(); 0"); raf(3)
            # (as many as have their place there: the four of V57 have no garden in that generator)
            n = E("document.querySelectorAll('#ggbib .gg-card svg.gg-ideen-skizze').length")
            dt = warte(f'GGIDEEN.regal.stile >= {n} && GGIDEEN.regal.stileFertig', 900)
            raf(2)
            ck('a card for every template, its sketch drawn', dt is not None and n >= 15 and E("document.querySelectorAll('#ggbib .gg-card svg.gg-ideen-skizze').length") >= n, f'{n} templates after {dt} s')
            lib.page_shot(pg, OUT, '0_regal')
            for i, g in enumerate(J("GGIDEEN.regal.stilNamen.map(id => ({ id, organ: !!(GBIDEEN.D.GESTALT.find(g => g.id === id) || {}).organ }))")):
                if not g['organ']:
                    continue
                E(f'GGIDEEN.stilKarte({i})'); steps(10); raf(3); time.sleep(0.6); steps(10)
                S, W, bad = J('NI.sorten()'), J("NI.wege().map(w => ({ b: w.b, l: Math.round(GBFORM.laenge(w.L)), belag: w.belag }))"), berater()
                frei = sum(v for k, v in S.items() if k.endswith('-frei'))
                gerade = {k: v for k, v in S.items() if k in ('mulchweg', 'wiese', 'stauden')}
                # (V23a: „mediterran“ has a main path of 1,0 m; wide enough for two everywhere with the generator of V23b)
                ck(f"{g['id']}: free forms, a main path and side paths, nothing straight that could be free, the advisers content",
                   frei >= 12 and len(W) >= 5 and W[0]['l'] > 45 and W[0]['b'] >= 1.0 and not gerade and not bad, json.dumps({'S': S, 'W': W[:6], 'bad': bad[:4]}, ensure_ascii=False))
                bilder(g['id'])
                E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6)
                c = J('NI.zaehle()')
                print('     cost', g['id'], json.dumps(c), 'more calls', c['calls'] - leer['calls'], 'more triangles', c['tris'] - leer['tris'], flush=True)

        def knopf():
            # a draft as Falko has six of them: the style garden of 20.12. in straight pieces
            E("GPLAN.loadData && GPLAN.loadData(); 0"); warte('GPLAN.ready', 60)
            E("window.NIalt = GBIDEEN.erzeuge({ gestalt: 'bauerngarten', seed: 2, organ: false, zeit: 60000 }); GGIDEEN.zeige(NIalt, { still: true, bleib: true }); 0")
            steps(10); raf(3)
            E("GG.bibliothek.zeige('ideen'); GG.neu(); 0"); raf(3)
            vor, S0 = J('GBAU.state.items'), J('NI.sorten()')
            E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(8)
            m = J('NI.mitte()')
            bild('knopf_1_vorher', f'GAME.orbit(203, 62, 62, [{m[0]}, {m[1]}, 0])')
            da = E("!!document.querySelector('#ggbib [data-natur=\"alles\"]')")
            ck('an old draft: the shelf offers „Natürlicher machen“ with a slider', da and S0.get('mulchweg', 0) > 10 and E("!!document.querySelector('#ggbib .gg-natur-spiel input')"), json.dumps(S0))
            lib.page_shot(pg, OUT, 'knopf_2_regal')
            h0 = E('GBAU.ui.undo.length')
            pg.click('#ggbib [data-natur="alles"]'); steps(8); raf(3); time.sleep(0.5); steps(8)
            S1, nach, st = J('NI.sorten()'), J('GBAU.state.items'), J('GGNATUR.stand')
            steht = lambda L: sorted([i['typ'], round(i['x'], 2), round(i['y'], 2)] for i in L if i['typ'] in ('sitzplatz', 'gartenbank', 'kompost', 'insektenhotel', 'pergola'))
            ck('one click: the ways are free forms, no piece of mulch path is left, what stands is where it was', S1.get('weg-frei', 0) >= 6 and not S1.get('mulchweg') and steht(vor) == steht(nach), json.dumps({'nach': S1, 'stand': st}))
            ck('… in one step of „Rückgängig“', E('GBAU.ui.undo.length') == h0 + 1, '')
            bild('knopf_3_nachher', f'GAME.orbit(203, 62, 62, [{m[0]}, {m[1]}, 0])')
            bild('knopf_4_schraeg', f'GAME.orbit(160, 34, 30, [{m[0]}, {m[1]}, 0.5])')
            a = J('NI.auf(0.45)')
            E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a['x']}, y: {a['y']} }}); 0"); steps(4)
            bild('knopf_5_zu_fuss', f"GAME.view({a['x']}, {a['y']}, KERN.ground({a['x']}, {a['y']}) + 1.6, {a['yaw']}, -9, 62)")
            E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6)
            # the slider, moved right after: the same step again
            alt = J("NI.wege().map(w => w.L.length)")
            E("(() => { const i = document.querySelector('#ggbib .gg-natur-spiel input'); i.value = 100; i.dispatchEvent(new Event('change', { bubbles: true })); i.click(); })()"); steps(8); raf(3)
            ck('the slider at „verspielt“: other ways, still one step', J('GGNATUR.stand')['spiel'] == 100 and J("NI.wege().map(w => w.L.length)") != alt and E('GBAU.ui.undo.length') == h0 + 1, json.dumps(J('GGNATUR.stand')))
            bild('knopf_6_verspielt', f'GAME.orbit(203, 62, 62, [{m[0]}, {m[1]}, 0])')
            pg.keyboard.press('Control+z'); steps(8); raf(3)
            ck('Strg+Z: the draft is exactly what it was', J('GBAU.state.items') == vor, f"{E('GBAU.state.items.length')} of {len(vor)}")
            # one path alone, from its properties
            pid = E("(GBAU.state.items.find(it => it.typ === 'mulchweg' && (it.o.w || 6) > 6) || {}).id")
            E(f"GG.waehle('bau', {pid}); 0"); steps(4); raf(3)
            n0 = J('NI.sorten()')
            ck('a chosen path has the button in its properties', E("!!document.querySelector('[data-natur=\"eins\"]')"), str(pid))
            pg.click('[data-natur="eins"]'); steps(8); raf(3)
            n1 = J('NI.sorten()')
            ck('… and only its net of paths turns', n1.get('weg-frei', 0) >= 1 and n1.get('wiese') == n0.get('wiese') and n1.get('hecke') == n0.get('hecke'), json.dumps([n0, n1]))

        teil('stile', stile)
        teil('knopf', knopf)
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors([e for e in errs if '404' not in e and 'marked for update' not in e])
    ck.done()
