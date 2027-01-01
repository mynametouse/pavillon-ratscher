# gardens for very small plots, laid out in the 3D garden (src/entwurf/entwurf_vorn.js): an invented front garden of 8 × 4 m, the house itself behind the border
#   vorgarten  the front door comes from the model of the house, the way from the gate ends before it; three themes are laid one after the other: no adviser warns, nothing stands before
#              the door, bins and a tree are there, and each is another plan
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_klein[:vorgarten]
import sys, os, json, subprocess
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import lib
from planer_bild import bild as foto
port = sys.argv[1]
ARG = lib.parts(['vorgarten'])
OUT = lib.out('planer_klein'); ck = lib.Checks('planer_klein'); errs = []
WARNT = "[...GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.k + ': ' + w.text), ...GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.key + ': ' + w.text)]"
def paket(ort):
    return subprocess.run(['node', '--no-warnings', 'extra/entwurf/ortpaket.mjs', ort], cwd=os.path.join(HIER, '..'), capture_output=True, text=True, check=True).stdout
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); E = pg.evaluate
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    def warte(js, s=150):
        try: pg.wait_for_function(js, timeout=s * 1000, polling=300); return True
        except Exception: return False
    if 'vorgarten' in ARG:
        P = paket('vorgarten-sued'); pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=P, content_type='application/json'))
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='load')
        pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ENTEIN", timeout=150000)
        ck('gardens are drawn for a front garden of 32 m²', warte('ENTEIN.stand.fertig && !ENTEIN.stand.laeuft && ENTEIN.stand.karten.length > 6'), json.dumps(E('ENTEIN.stand.karten')))
        # (the door as the model of the house has it: it stands behind the border and opens onto the plot)
        T = E("""(HAEUSER.mitTueren().umgebung.tueren || []).map(t => ({ x: t.x, y: t.y, ax: t.x + Math.sin(t.az * Math.PI / 180) * .9, ay: t.y + Math.cos(t.az * Math.PI / 180) * .9 }))
                 .filter(t => GBFORM.drin(GRUNDSTUECK.grenze, t.ax, t.ay))""")
        ck('the front door of the house behind is known', len(T) >= 1, json.dumps(T)); t = T[0]; G = {}
        for idee in ['landhaus', 'japanisch', 'hof']:
            r = E('async id => { const r = await ENTEIN.zeige(id); return !!(r && r.ok); }', idee)
            ok = r and warte("!GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt && GBAU.state.items.length > 5 && !(window.GB3D && GB3D.steigt())", 90); pg.wait_for_timeout(1500); w = E(WARNT)
            ck(f'{idee}: laid, and no adviser warns', ok and not w, ' | '.join(w)[:400]); G[idee] = E("JSON.stringify(GBAU.state.items.map(i => i.typ + ' ' + (i.name || '')).sort())")
            # (areas and ways are lines round their own middle, a loose thing says what it is in moebel)
            S = E("""([x, y]) => { const I = GBAU.state.items, was = i => i.typ === 'ding' ? i.o.moebel[0].d : i.typ,
                       welt = i => GBFORM.umriss(i.o.f, i.o).map(p => [i.x + p[0], i.y + p[1]]);
                       return { belag: I.filter(i => /^(platz|weg)-frei$/.test(i.typ) && GBFORM.drin(welt(i), x, y)).map(was),
                                davor: I.filter(i => !(i.o && i.o.f) && Math.hypot(i.x - x, i.y - y) < .5).map(was), alle: I.map(was) }; }""", [t['ax'], t['ay']])
            ck(f'{idee}: before that door lies paving, and nothing stands on it', S['belag'] and not S['davor'], json.dumps(S)); foto(pg, OUT, f'vorgarten-{idee}')
            ck(f'{idee}: a place for the bins, and one small tree', any('tonnen' in q for q in S['alle']) and E('GPLAN.state.items.length') >= 1, ' '.join(S['alle']))
        ck('three themes are three plans', len(set(G.values())) == 3)
    ck.errors(errs, ['404']); ctx.close()
ck.done()
