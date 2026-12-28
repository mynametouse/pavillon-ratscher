# V56 (Falko, 28.12.2026, 15:52: „Ich hätte gerne eine Vorlagenbibliothek … und es sollten keine doppelt erstellt werden“): one library of templates on the shelf „Gärten“, every theme once
# (src/entwurf/entwurf_vorlagen.js), at the garden's real place. The shelf without a click; then every template: a click of the real mouse draws and lays it – all of it is there, the advisers
# content, price and hours as its card said –, by day and in the evening from the place its own piece is seen from, the lamps on, a seat to rest on.
# Pictures: out/natur_vorlagen/ (…/karten/v-<id>-tag.jpg, v-<id>-abend.jpg: copy them to viz3/extra/natur-v56/dist/gaerten/, they are the photos of the cards; …/etwa.json: what gg/gg_ort.js ETWA says)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9361 --serve natur_vorlagen          the shelf and three templates      natur_vorlagen:alle      natur_vorlagen:rosengarten,modern
import sys, os, re, json, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_vorlagen'); KARTEN = os.path.join(OUT, 'karten'); os.makedirs(KARTEN, exist_ok=True)
ck = lib.Checks('natur_vorlagen')
MIT_DEM_DING = {'dachlawine', 'aussenbereich', 'ofen', 'feuer-regel', 'frost', 'ufer-frei', 'wagen-recht', 'baumhaus-fall', 'strauch-heute'}  # (notes that come with a thing itself, as in gb_ideen.js ERLAUBT)
PFL_MIT = {'frost', 'boden', 'schutz'}
T0 = time.time()
HELP = r"""window.NV = {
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
  karten: () => [...document.querySelectorAll('#ggbib .gg-card')].map(k => ({ name: (k.querySelector('b') || {}).textContent, id: (k.querySelector('[data-vorlage]') || { dataset: {} }).dataset.vorlage || '',
    t: k.innerText.replace(/\s+/g, ' ').trim(), bild: [...k.querySelectorAll('img')].map(i => i.naturalWidth) })),
  gruppen: () => [...document.querySelectorAll('#ggbib .gg-liste .gg-gruppe, #ggbib .gg-liste h4, #ggbib .gg-liste summary')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 768, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=6, dt=0.05): E(f'(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()')
    def raf(n=2):
        for _ in range(n): E('new Promise(r => requestAnimationFrame(() => r()))')
    def warte(js, s=150):
        t0 = time.time()
        while time.time() - t0 < s:
            if E(js): return round(time.time() - t0, 1)
            steps(2); raf(1); time.sleep(0.3)
        return None
    def bild(name, v, karte=None):
        E(v + '; 0'); steps(4); E(v + '; 0'); lib.shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', flush=True)
        if karte:  # the photo of the card, made small by the browser itself
            d = E("""(() => { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas');
              k.width = 600; k.height = Math.round((600 * c.height) / c.width); const g = k.getContext('2d'); g.imageSmoothingQuality = 'high';
              g.fillRect(0, 0, k.width, k.height); g.drawImage(c, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', 0.82); })()""")
            open(os.path.join(KARTEN, karte + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))
    def berater():
        E('GBAU.recheck(); 0'); steps(4); time.sleep(0.3); raf(2)
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text), pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        return ([w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING] + [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT])
    def zu_fuss(p):
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p['x']}, y: {p['y']}, yaw: {p['yaw']} }}); 0"); steps(30); raf(2); time.sleep(0.5); steps(10)  # (the lawn's blades leave the new places)
        return f"GAME.view({p['x']}, {p['y']}, KERN.ground({p['x']}, {p['y']}) + 1.62, {p['yaw']}, -7, 58)"
    try:
        E(HELP); E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); GAME.setView3(false); 0")  # (through one's own eyes: no figure in the picture)
        E("GGSONNE.jahreszeit('sommer'); NV.uhr(15.6); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0"); steps(8); lib.settle_light(pg)
        leer = J('NV.zaehle()'); print('empty garden', json.dumps(leer), flush=True)
        E("document.querySelector('#ggneu:not([hidden])') && GGNEU.zu(); GG.bibliothek.zeige('ideen')"); raf(3); warte('GPLAN.ready', 90); raf(3); time.sleep(2.5); steps(3)
        K, G, st = J('NV.karten()'), J('NV.gruppen()'), J('ENTEIN.stand'); V = [k for k in K if k['id']]; ids = [k['id'] for k in V]
        ck('one library: every template once, with its price and its hours', len(V) >= 14 and len(set(ids)) == len(V) and len({k['name'] for k in V}) == len(V) and all('€' in k['t'] and 'h Pflege' in k['t'] for k in V), ' | '.join(k['t'] for k in V)[:900])
        ck('no second and third collection beside it', len(K) - len(V) <= 1 and not any(w in ' '.join(G) for w in ('Stile', 'Wohlfühlen', 'Ausgesucht', 'Ideen')), json.dumps([len(K), G], ensure_ascii=False)[:400])
        ck('nothing is drawn before one is chosen', not st['karten'] and not st['laeuft'] and st['fertig'], json.dumps(st)[:300]); lib.page_shot(pg, OUT, '0_regal')
        ck('its picture is there', all(k['bild'] and min(k['bild']) > 0 for k in V), json.dumps([k['bild'] for k in V]))
        welche = ids if 'alle' in NUR else [i for i in ids if i in NUR] if NUR and NUR != ['regal'] else [] if NUR else [i for i in ids if i in ('waldgarten', 'abendgarten', 'selbstversorger')]
        zahl = lambda t, wort: float(re.search(r'([\d.,]+)\s*' + wort, t).group(1).replace('.', '').replace(',', '.'))
        ETWA, SAGT = {}, {k['id']: [zahl(k['t'], '€'), zahl(k['t'], 'h Pflege')] for k in V}
        for n, vid in enumerate(welche):
            n0 = len(errs); E("GGFERTIG.abend(false); NV.uhr(15.6); 0"); steps(4); E("GG.bibliothek.zeige('ideen')"); raf(3)
            t0 = time.time(); karte = pg.locator(f'#ggbib .gg-card:has([data-vorlage="{vid}"])'); karte.scroll_into_view_if_needed(timeout=120000); karte.click(timeout=120000)
            warte(f"ENTEIN.stand.gezeigt === '{vid}' && !ENTEIN.stand.wird && !GGIDEEN.laeuft && !GB3D.steigt()", 240); dt = round(time.time() - t0, 1); steps(10); raf(3); time.sleep(0.8); steps(12)
            g = J("({ n: GBAU.state.items.length, p: GPLAN.state.items.length, name: GGIDEEN.regal.gezeigt, wird: ENTEIN.stand })"); q = SAGT[vid]; bad = berater()
            eur = J("GBAU.state.items.reduce((s, it) => s + GBLISTE.summe(GBAU.built(it)).alles, 0)"); std = J(f"ENTEIN.karte('{vid}').stunden"); ETWA[vid] = [round(eur / 100) * 100, std]
            # (no warning, and at most one small hint: the young apple tree of today will shade a bed one day)
            ck(f'{vid}: a click draws and lays it, the advisers content', J('ENTEIN.stand.gezeigt') == vid and g['n'] > 20 and len(bad) <= 1 and not any(w.startswith('warn') for w in bad), json.dumps({'s': dt, 'Dinge': g['n'], 'Pflanzen': g['p'], 'Berater': bad[:6]}, ensure_ascii=False)[:900])
            ck(f'{vid}: price and hours are what its card said before', abs(q[0] - eur) <= 0.12 * eur and abs(q[1] - std) <= 0.5, json.dumps({'Karte': q, 'Garten': [round(eur), std]}))
            m = J('NV.mitte()'); E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6); lib.settle_light(pg); bild(vid + '_1_vogel', f'GAME.orbit(203, 58, 56, [{m[0]}, {m[1]}, 0])')
            p = J('GGFERTIG.platz(0)'); ck(f'{vid}: there is a place to look at it from', bool(p), json.dumps(p))
            if p:
                bild(vid + '_2_tag', zu_fuss(p), 'v-' + vid + '-tag'); c = J('NV.zaehle()')
                print('     cost by day', vid, json.dumps(c), 'more calls', c['calls'] - leer['calls'], 'more triangles', c['tris'] - leer['tris'], flush=True)
            E("GGFERTIG.abend(true); 0"); steps(10); raf(2); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); steps(20)
            a = J("({ an: window.GGABEND ? GGABEND.an : null, lampen: window.GGABEND ? GGABEND.S.lampen : -1, sonne: NV.sonne(), brennt: window.GGFEUER ? [...GGFEUER.Q.values()].filter(q => q.brennt).length : -1 })")
            ck(f'{vid}: in the evening the sun is down and the lamps are on', a['sonne'] < -1 and (a['an'] is None or (a['an'] and a['lampen'] >= 4)), json.dumps(a))
            # (the photos are taken a little earlier, the sun just gone and the lamps lit: there is still colour in everything)
            E('NV.uhr(21.75); 0'); steps(6)
            if p:
                v = zu_fuss(p); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); steps(8); bild(vid + '_3_abend', v, 'v-' + vid + '-abend'); c = J('NV.zaehle()')
                print('     cost in the evening', vid, json.dumps(c), 'more calls', c['calls'] - leer['calls'], flush=True)
            p2 = J('GGFERTIG.platz(1)')
            if p2 and p2 != p: v = zu_fuss(p2); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); steps(8); bild(vid + '_4_zweiter_platz', v, 'v-' + vid + '-abend2')
            sz = J('GGFERTIG.sitz()')
            if sz:
                E("window.__ruhe = null; GGFERTIG.ruhe().then(r => { window.__ruhe = r; }); 0"); warte('window.__ruhe !== null', 60); steps(20)
                ck(f"{vid}: „{sz['text']}“", E('window.__ruhe === true && !!PLAY.seat'), json.dumps(sz, ensure_ascii=False)); E('PLAY.seat && PLAY.stand(true); 0'); steps(10)
            else: print('     no seat at its piece', vid, flush=True)
            E("GGFERTIG.abend(false); NV.uhr(15.6); GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6)
            if not n: lib.page_shot(pg, OUT, '0_regal_gezeigt')
            neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]; ck(f'{vid}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
        json.dump(ETWA, open(os.path.join(OUT, 'etwa.json'), 'w')); print('ETWA', json.dumps(ETWA), flush=True)
    except Exception as e:
        import traceback; traceback.print_exc(); ck('the test ran through', False, str(e)[:300])
    ck.errors([e for e in errs if '404' not in e and 'marked for update' not in e])
ck.done()
