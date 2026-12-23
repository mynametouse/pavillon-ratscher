# natur-ideen: the ready-made gardens to feel at home in (Falko, 23.12.2026: „noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht“), at the
# garden's real place (?gg&lage=echt&modus=garten): the cards on the shelf „Ideen“, a click with the real mouse, every garden by day and in the evening – the
# advisers content, the lamps on, the fire burning; the photos for the cards.
# Pictures: out/natur_gaerten/ (…/karten/<id>-tag.jpg, <id>-abend.jpg: copy them to viz3/extra/natur-ideen/dist/gaerten/ and run tools/garten/fertige.mjs again)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9204 --serve natur_gaerten            all      natur_gaerten:abendgarten,duftgarten   these
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_gaerten')
KARTEN = os.path.join(OUT, 'karten'); os.makedirs(KARTEN, exist_ok=True)
ck = lib.Checks('natur_gaerten')
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost'}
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
        if karte:
            try:
                from PIL import Image
                im = Image.open(os.path.join(OUT, name + '.png')).convert('RGB')
                w, h = im.size
                im.resize((600, round(600 * h / w)), Image.LANCZOS).save(os.path.join(KARTEN, karte + '.jpg'), quality=80, progressive=True)
            except Exception as ex:
                print('karte', karte, repr(ex)[:200], flush=True)

    def berater():
        E('GBAU.recheck(); 0'); steps(4); time.sleep(0.3); raf(2)
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text),
              pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING]
        return bad + [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]

    def zu_fuss(p):
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p['x']}, y: {p['y']}, yaw: {p['yaw']} }}); 0"); steps(4)
        return f"GAME.view({p['x']}, {p['y']}, KERN.ground({p['x']}, {p['y']}) + 1.62, {p['yaw']}, -7, 58)"

    try:
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); 0")
        E("GGSONNE.jahreszeit('sommer'); NG.uhr(17.6); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
        steps(8); lib.settle_light(pg)
        leer = J('NG.zaehle()')
        print('empty garden', json.dumps(leer), flush=True)
        E("GG.bibliothek.zeige('ideen')"); raf(3)
        warte('GGFERTIG.stand.n >= 0', 60); warte('GPLAN.ready', 90); raf(3)
        n = E('GGFERTIG.stand.n')
        K = E("document.querySelectorAll('#ggbib .gg-card[data-e]').length")
        ck('the shelf „Ideen“ begins with the ready-made gardens, by day or in the evening', n >= 8 and K >= n and E("document.querySelectorAll('#ggbib [data-fertig]').length") >= 2, f'{n} gardens, {K} cards, {J("GGFERTIG.stand")}')
        lib.page_shot(pg, OUT, '0_regal')
        ids = J('GGFERTIG.liste.map(g => g.id)')
        # the first one with the real mouse
        erst = E("document.querySelector('#ggbib .gg-card[data-e] b').textContent")
        pg.click('#ggbib .gg-card[data-e]'); steps(10); raf(3); time.sleep(0.5); steps(6)
        ck('a click on the first card lays it into a draft', J('GGFERTIG.stand')['gezeigt'] == ids[0] and E('GBAU.state.items.length') > 20, erst)
        lib.page_shot(pg, OUT, '0_regal_gezeigt')
        for gid in [i for i in ids if not NUR or i in NUR]:
            n0 = len(errs)
            E("GGFERTIG.abend(false); NG.uhr(17.6); 0"); steps(4)
            r = J(f"GGFERTIG.zeige('{gid}')"); steps(10); raf(3); time.sleep(0.8); steps(12)
            g = J(f"(() => {{ const g = GGFERTIG.liste.find(q => q.id === '{gid}'); return {{ n: g.items.length, l: g.lichter, name: g.name, da: GGFERTIG.idee('{gid}').items.length }}; }})()")
            hier, bad = E('GBAU.state.items.length'), berater()
            ck(f"{gid}: laid, everything the library knows is there, the advisers content", bool(r and r.get('ok')) and hier == g['da'] and hier >= g['n'] * 0.9 and not bad, json.dumps({'im Entwurf': hier, 'Garten': g, 'Berater': bad[:4]}, ensure_ascii=False))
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
