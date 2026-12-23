# natur-ideen: the ready-made gardens to feel at home in (Falko, 23.12.2026: „noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht“), at the
# garden's real place (?gg&lage=echt&modus=garten): the cards on the shelf „Ideen“, a click with the real mouse, every garden by day and in the evening – the
# advisers content, the lamps on, the fire burning; the photos for the cards.
# Pictures: out/natur_gaerten/ (…/karten/<id>-tag.jpg, <id>-abend.jpg: copy them to viz3/extra/natur-ideen/dist/gaerten/ – they are the photos of the cards;
# `bild: true` in gbau/gb_ideen_gaerten.js says that a garden has its two)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9204 --serve natur_gaerten            all      natur_gaerten:abendgarten,duftgarten   these
import sys, os, json, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_gaerten')
KARTEN = os.path.join(OUT, 'karten'); os.makedirs(KARTEN, exist_ok=True)
ck = lib.Checks('natur_gaerten')
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost', 'ufer-frei', 'wagen-recht', 'baumhaus-fall'}  # (notes that come with a thing itself, as in gb_ideen.js ERLAUBT)
PFL_MIT = {'frost', 'boden', 'schutz'}
T0 = time.time()
HELP = r"""window.NG = {
  zaehle() { const R = GAME.R, I = [0, 0], rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
      if (scene) { I[0]++; I[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); }
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I[0], tris: I[1], programs: R.info.programs.length }; },
  uhr(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + Math.round(h * 60); DN.update(true); },
  sonne: () => DN.sky(DN.jdOf(CLOCK.t)).sunEl,
  mitte() { const I = GBAU.state.items, m = v => v.sort((a, b) => a - b)[v.length >> 1]; return [m(I.map(i => i.x)), m(I.map(i => i.y))]; },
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

    def bild(name, v, karte=None):
        E(v + '; 0'); steps(4); E(v + '; 0'); lib.shot(pg, OUT, name)
        print('shot', name, round(time.time() - T0), 's', flush=True)
        if karte:  # the photo of the card, made small by the browser itself
            d = E("""(() => { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas');
              k.width = 600; k.height = Math.round((600 * c.height) / c.width); const g = k.getContext('2d'); g.imageSmoothingQuality = 'high';
              g.fillRect(0, 0, k.width, k.height); g.drawImage(c, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', 0.82); })()""")
            open(os.path.join(KARTEN, karte + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))

    def berater():
        E('GBAU.recheck(); 0'); steps(4); time.sleep(0.3); raf(2)
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text),
              pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING]
        return bad + [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]

    # the plot as the browser reads it is the one the gardens were looked at on (fixtures/garten_site_echt.json, tools/garten/lage_echt.mjs)
    def lage():
        S, X = J('GGIDEEN.site0()'), json.load(open(os.path.join(lib.ROOT, 'viz3', 'test', 'unit', 'fixtures', 'garten_site_echt.json')))
        mitte = lambda b: [sum(p[i] for p in b['foot']) / len(b['foot']) for i in (0, 1)]
        weit = lambda a, c: ((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2) ** 0.5
        ab = {b['key'] + str(i): round(min([weit(mitte(b), mitte(c)) for c in S['buildings'] if c['key'] == b['key']] or [99]), 2) for i, b in enumerate(X['buildings'])}
        ab.update({'Tür ' + d['key']: round(min([weit([d['ax'], d['ay']], [c['ax'], c['ay']]) for c in S['doors'] if c['key'] == d['key']] or [99]), 2) for d in X['doors']})
        ab['Tor'] = round(weit(S['gate'], X['gate']), 2)
        ab['Grenze'] = round(max(min(weit(p, q) for q in S['boundary']) for p in X['boundary']), 2)
        ab['Bach'] = round(max([min(weit(p, q) for q in S['bach']['line']) for p in X['bach']['line']] or [0]), 2)
        ab['Bäume'] = [len(X['trees']), len(S['trees']), round(max(min(weit(p, q) for q in S['trees']) for p in X['trees']), 2)]
        ab['Dinge'] = [len(X['things']), len(S['things'])]
        ab['Nord'] = round(abs((S.get('nord') or 0) - X['nord']), 3)  # (the sun: tools and unit tests draw with the fixture's)
        # (a small thing more or less moves a shrub or a chair: said here, checked by what the card says – then tools/garten/lage_echt.mjs --aus)
        ab['Kleines anders'] = sorted({k['key'] for k in S['klein']} ^ {k['key'] for k in X['klein']})
        json.dump(S, open(os.path.join(OUT, 'lage_im_browser.json'), 'w'))
        ck('the plot of today is the one the gardens were chosen on', all(v < 0.6 for v in ab.values() if not isinstance(v, list)) and ab['Bäume'][2] < 0.6, json.dumps(ab, ensure_ascii=False))

    def zu_fuss(p):
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p['x']}, y: {p['y']}, yaw: {p['yaw']} }}); 0"); steps(30); raf(2); time.sleep(0.5); steps(10)  # (the lawn's blades leave the new places)
        return f"GAME.view({p['x']}, {p['y']}, KERN.ground({p['x']}, {p['y']}) + 1.62, {p['yaw']}, -7, 58)"

    try:
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); 0")
        E('GAME.setView3(false); 0')  # (through one's own eyes: no figure in the picture)
        E("GGSONNE.jahreszeit('sommer'); NG.uhr(17.6); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
        steps(8); lib.settle_light(pg)
        leer = J('NG.zaehle()')
        print('empty garden', json.dumps(leer), flush=True)
        E("GG.bibliothek.zeige('ideen')"); raf(3)
        warte('GPLAN.ready', 90); raf(3)
        lage()
        n = E('GGFERTIG.stand.n')
        K = E("document.querySelectorAll('#ggbib .gg-card[data-e]').length")
        ck('the shelf „Ideen“ begins with the ready-made gardens, by day or in the evening', n >= 8 and K >= n and E("document.querySelectorAll('#ggbib [data-fertig]').length") >= 2, f'{n} gardens, {K} cards, {J("GGFERTIG.stand")}')
        ck('nothing is drawn before one is chosen', not J('GGFERTIG.stand')['gezeigt'] and not J('GGFERTIG.stand')['laeuft'])
        lib.page_shot(pg, OUT, '0_regal')
        ids = J('GGFERTIG.liste.map(g => g.id)')
        # the first one with the real mouse
        erst = E("document.querySelector('#ggbib .gg-card[data-e] b').textContent")
        pg.click('#ggbib .gg-card[data-e]')
        dt = warte("GGFERTIG.stand.gezeigt && !GGFERTIG.stand.laeuft", 120); steps(10); raf(3)
        ck('a click on the first card draws it on the plot of today and lays it into a draft', J('GGFERTIG.stand')['gezeigt'] == ids[0] and E('GBAU.state.items.length') > 20, f'{erst} after {dt} s')
        lib.page_shot(pg, OUT, '0_regal_gezeigt')
        for gid in [i for i in ids if not NUR or i in NUR]:
            n0 = len(errs)
            E("GGFERTIG.abend(false); NG.uhr(17.6); 0"); steps(4)
            t0 = time.time(); r = json.loads(E(f"GGFERTIG.zeige('{gid}').then(r => JSON.stringify(r))")); dt = round(time.time() - t0, 1)
            steps(10); raf(3); time.sleep(0.8); steps(12)
            g = json.loads(E(f"GGFERTIG.idee('{gid}').then(i => JSON.stringify({{ n: i.items.length, p: i.pflanzen.length, l: GBIDBLICK.lichter(i), name: i.name, eur: i.kosten.alles, offen: i.wegOffen }}))"))
            hier, bad = E('GBAU.state.items.length'), berater()
            ck(f"{gid}: drawn and laid, all of it is there, every place has its path, the advisers content", bool(r and r.get('ok')) and hier == g['n'] and hier > 25 and not g['offen'] and not bad, json.dumps({'s': dt, 'im Entwurf': hier, 'Garten': g, 'Berater': bad[:4]}, ensure_ascii=False))
            e = J(f"GGFERTIG.liste.find(g => g.id === '{gid}').etwa")
            ck(f'{gid}: price and lights are what its card said before', abs(e[0] - g['eur']) <= 0.1 * g['eur'] and abs(e[1] - g['l']) <= 2, json.dumps({'Karte': e, 'Garten': [g['eur'], g['l']]}))
            m = J('NG.mitte()')
            E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6)
            bild(gid + '_1_vogel', f'GAME.orbit(203, 58, 56, [{m[0]}, {m[1]}, 0])')
            p = J('GGFERTIG.platz(0)')
            if p:
                bild(gid + '_2_tag', zu_fuss(p), gid + '-tag')
                c = J('NG.zaehle()')
                print('     cost by day', gid, json.dumps(c), 'more calls', c['calls'] - leer['calls'], 'more triangles', c['tris'] - leer['tris'], flush=True)
            E("GGFERTIG.abend(true); 0"); steps(10); raf(2); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); steps(20)
            a = J("({ an: window.GGABEND ? GGABEND.an : null, lampen: window.GGABEND ? GGABEND.S.lampen : -1, sonne: NG.sonne(), brennt: window.GGFEUER ? [...GGFEUER.Q.values()].filter(q => q.brennt).length : -1 })")
            ck(f"{gid}: in the evening the sun is down and the lamps are on", a['sonne'] < -1 and (a['an'] is None or (a['an'] and a['lampen'] >= min(5, g['l'] * 0.4))), json.dumps(a))
            p = J('GGFERTIG.platz(0)')
            if p:
                v = zu_fuss(p); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); steps(8)
                bild(gid + '_3_abend', v, gid + '-abend')
                c = J('NG.zaehle()')
                print('     cost in the evening', gid, json.dumps(c), 'more calls', c['calls'] - leer['calls'], flush=True)
            p = J('GGFERTIG.platz(1)')
            if p:
                v = zu_fuss(p); E('window.GGABEND && GGABEND.sofort(); 0'); steps(8)
                bild(gid + '_4_zweiter_platz', v)
            # sitting down (or lying) there: the button's own way, then the picture from the seat
            sz = J('GGFERTIG.sitz()')
            if sz:
                E("window.__ruhe = null; GGFERTIG.ruhe().then(r => { window.__ruhe = r; }); 0")
                warte('window.__ruhe !== null', 60); steps(20)
                ck(f"{gid}: „{sz['text']}“", E('window.__ruhe === true && !!PLAY.seat'), json.dumps(sz, ensure_ascii=False))
                lib.shot(pg, OUT, gid + '_6_ruhe'); print('shot', gid + '_6_ruhe', round(time.time() - T0), 's', flush=True)
                E('PLAY.seat && PLAY.stand(true); 0'); steps(10)
            else:
                ck(f'{gid}: a seat at its piece', False, 'none')
            E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); window.GGABEND && GGABEND.sofort(); 0"); steps(6)
            bild(gid + '_5_vogel_abend', f'GAME.orbit(185, 40, 40, [{m[0]}, {m[1]}, 0.5])')
            neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
            ck(f'{gid}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
        E('GGFERTIG.abend(false); 0'); steps(4)
        ck('back to the day', E('NG.sonne()') > 5, str(E('NG.sonne()')))
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors([e for e in errs if '404' not in e and 'marked for update' not in e])
    ck.done()
