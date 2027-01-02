# How finely a phone draws the garden, standing and moving, and that it never gives up points for nothing (render/render.js, render/feinheit_rein.js, render/standbild.js; 2.1.2027: on an iPhone 12 mini the
# garden moved in squares of 7 × 7 points)
#   handy   an iPhone 12 mini whose card draws nothing here (tools/planer/tempo_zaehler.js) but says it is one: the sizes, upright and across; a browser that calls thirty times a second; a processor
#           that is slow; a card that is slow; turned six times; the two lines of the report
#   gleich  a shader is told only what it does not know yet, what wears the same one is drawn together (render/werte.js): the same picture as without
#   bild    drawn for once (?fein=1): the buffers with one depth between them give the same picture again and again, the average of eight is that picture, only calmer
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_scharf
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_seite_hilfe import UA
port = sys.argv[1]; OUT = lib.out('planer_scharf'); ck = lib.Checks('planer_scharf'); errs = []; TEILE = lib.parts(['handy', 'bild', 'gleich'])
ZAEHLER = open(os.path.join(lib.ROOT, 'tools', 'planer', 'tempo_zaehler.js'), encoding='utf8').read()
# the browser calls at most every so many ms (alle); while it moves every picture costs the processor so many ms (ms), … and the card so many for each point drawn per point of the page (je)
BREMSE = """(() => { const raf = window.requestAnimationFrame.bind(window); let vor = -1e9; window.BREMSE = { alle: 0, ms: 0, je: 0 };
  window.requestAnimationFrame = f => { const g = t => {
    if (BREMSE.alle && t !== vor && t - vor < BREMSE.alle - 5) return raf(g);
    if (t !== vor) { vor = t; const ms = window.__an ? BREMSE.ms + (BREMSE.je && BREMSE.je * MOTION.comp._pixelRatio ** 2) : 0, a = performance.now(); while (performance.now() - a < ms); }
    f(t); }; return raf(g); }; })();"""
DREH = """(() => { window.__an = true; const a = GAME.P.az, t0 = performance.now(), f = () => { if (!window.__an) return; GAME.P.az = a + 0.03 * (performance.now() - t0); GAME.render(); requestAnimationFrame(f); }; requestAnimationFrame(f); })()"""


def seite(b, frage='', leer=True):
    c = b.new_context(viewport={'width': 375, 'height': 629}, is_mobile=True, has_touch=True, device_scale_factor=3, user_agent=UA, bypass_csp=True, locale='de-DE'); pg = c.new_page(); pg.set_default_timeout(240000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    if leer: pg.add_init_script("window.TEMPO_OPT = { leer: true, karte: 'Apple GPU', programmMs: 0 };"); pg.add_init_script(ZAEHLER); pg.add_init_script(BREMSE)
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel{frage}', wait_until='commit'); pg.wait_for_function('window.PAV_LOADED && window.GG && GG.on && window.BILDSTAND', polling=60); pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelector('#gpankunft [data-an=selbst]')?.click(); GG.ansicht('vogel', { ganz: true })"); pg.wait_for_timeout(2500); return c, pg


with lib.browser() as b:
    if 'handy' in TEILE:
        c, pg = seite(b); E = pg.evaluate; J = lambda s: json.loads(E(f'JSON.stringify({s})')); S = lambda: J('BILDSTAND.stand()')
        LEINWAND = "[GAME.R.domElement.width, GAME.R.domElement.height]"

        def bewege(sek, **bremse):
            """moves for so long and says which steps it went through"""
            E(f"Object.assign(BREMSE, {json.dumps({'alle': 0, 'ms': 0, 'je': 0, **bremse})})"); pg.wait_for_timeout(1500); E('window.__an = false'); E(DREH); L = [S()['stufe']]
            for _ in range(int(sek * 10)):
                pg.wait_for_timeout(100); n = S()['stufe']
                if n != L[-1]: L.append(n)
            s = S(); E('window.__an = false; Object.assign(BREMSE, { alle: 0, ms: 0, je: 0 }); 0'); pg.wait_for_timeout(700); return L, s
        s = S(); ck('standing: two points drawn for one of the page', J(LEINWAND) == [750, 1258] and s['still'] == [750, 1258, 2], str([J(LEINWAND), s]))
        E('TEMPO.ziele()'); L, s = bewege(2.5); Z = J('TEMPO.ziele()')
        ck('moving: one and a half, the scene is drawn into just that', s['bewegt'] == [562, 943, 1.5] and L == [1] and sum(v[0] for k, v in Z.items() if k.startswith('562')) > 1000, str([L, s, {k: v[0] for k, v in Z.items()}]))
        # turned: nothing of the other way round stays on the card
        E("window.__an = false; STANDBILD.S.an = true; 0"); pg.wait_for_timeout(1500); karte = lambda: J('TEMPO.speicher()'); G = lambda: {z[0] for z in karte()['groessteZiele']}; vor = karte()
        pg.set_viewport_size({'width': 812, 'height': 265}); pg.wait_for_timeout(2500); E(DREH); pg.wait_for_timeout(1200); E('window.__an = false; 0'); pg.wait_for_timeout(1500); quer = G()
        ck('across: as fine as upright, and nothing upright left on the card', J(LEINWAND) == [1624, 530] and '1624×530' in quer and not any(z.endswith('×1258') or z.startswith('750×') for z in quer), str([J(LEINWAND), sorted(quer)]))
        for i in range(6): pg.set_viewport_size([{'width': 375, 'height': 629}, {'width': 812, 'height': 265}][i % 2]); pg.wait_for_timeout(700)
        pg.set_viewport_size({'width': 375, 'height': 629}); pg.wait_for_timeout(1500); E(DREH); pg.wait_for_timeout(1200); E('window.__an = false; 0'); pg.wait_for_timeout(2000); nach = karte()
        ck('turned seven times: the buffers take what they took before', abs(nach['ziele'] - vor['ziele']) < 0.03 * vor['ziele'] + 1, str([vor['ziele'], nach['ziele'], nach['groessteZiele']]))
        print('    buffers on the card:', vor['ziele'], 'MB', vor['groessteZiele'][:9], flush=True)
        L, s = bewege(5, alle=33.3); ck('a browser that calls thirty times a second: nothing is tried, and it is said', L == [1] and s['warum'] == 'takt' and 30 <= s['med'] <= 37 and s['zurueck'] == 0, str([L, s]))
        print('   ', E('BILDSTAND.zeilen().join(" | ")'), flush=True)
        L, s = bewege(9, ms=36); ck('a processor that takes 36 ms: two steps are tried, both taken back', L[:4] == [1, 2, 3, 1] and len(L) == 4 and s['warum'] == 'umsonst' and s['zurueck'] == 1, str([L, s]))
        t = E('REPORT.text()'); z = E('BILDSTAND.zeilen()'); ck('the report says it in two lines', all(q in t for q in z) and 'halfen nicht' in z[1] and '(1,5)' in z[0], ' | '.join(z)); print('   ', ' | '.join(z), flush=True)
        # (another visit: what was learnt above waits half a minute)
        c.close(); c, pg = seite(b); E = pg.evaluate; L, s = bewege(11, je=15)
        ck('a card that takes longer the more points it draws: a coarser step is tried, checked against the sharper one, and then it goes on; never under 0.8', L[:5] in ([1, 2, 1, 2, 3], [1, 2, 3, 1, 3]) and s['bewegt'][2] >= 0.8 and s['warum'] in ('geholfen', 'unten', 'probe') and s['zurueck'] == 0, str([L, s]))
        c.close()
    if 'bild' in TEILE:
        c, pg = seite(b, '&fein=1&standbild=an', leer=False); E = pg.evaluate; E('window.FREEZE = true'); pg.wait_for_timeout(600)
        r = E("""async () => { const c = GAME.R.domElement, px = () => { const k = document.createElement('canvas'); k.width = 375; k.height = 629; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, 375, 629); return g.getImageData(0, 0, 375, 629).data; },
            voll = () => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; },
            weg = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (a.length * 0.75); },
            rauh = d => { const w = c.width; let s = 0, n = 0; for (let i = w * 4 * 40; i < d.length - w * 4 * 40; i += 52) { s += Math.abs(4 * d[i + 1] - d[i - 3] - d[i + 5] - d[i + 1 - w * 4] - d[i + 1 + w * 4]); n++; } return s / n / 4; };
          GAME.shot(); const a = voll(); GAME.shot(); const b = voll(); let m = 0, mi = 255, ma = 0; for (let i = 0; i < a.length; i += 404) { m += a[i + 1]; mi = Math.min(mi, a[i + 1]); ma = Math.max(ma, a[i + 1]); }
          const C = GAME.RENDER.composer, t = C.renderTarget1; const einer = [t.depthBuffer, C.renderTarget2.depthBuffer]; t.depthBuffer = true; t.dispose(); GAME.shot(); const beide = voll(); t.depthBuffer = false; t.dispose();
          const S = STANDBILD.S; Object.assign(S, { an: true, warten: 0, limit: 1e9 }); STANDBILD.still(performance.now(), false); const eins = voll(); let mittel = null;
          for (let i = 0; i < 4000 && !mittel; i++) { S.n = 8; STANDBILD.schau(); if (STANDBILD.weiter(performance.now() + 1000) && S.k >= 8) mittel = voll(); await new Promise(f => setTimeout(f, 30)); }
          GAME.shot(); MOTION.comp.render(); const bewegt = px(); GAME.shot(); const still = px();
          return { einer, mitte: m / (a.length / 404), von: [mi, ma], zweimal: weg(a, b), beide: weg(a, beide), eins: weg(a, eins), mittel: mittel && weg(a, mittel), rauh: [rauh(a), mittel && rauh(mittel)], bewegt: weg(still, bewegt), gl: GAME.R.getContext().getError(), stand: STANDBILD.state(), karte: S.karte }; }""")
        ck('one buffer has a depth, the other none', r['einer'] == [False, True], str(r['einer'])); ck('a picture is there', r['von'][1] - r['von'][0] > 100 and 30 < r['mitte'] < 220 and r['gl'] == 0, str([r['von'], r['mitte'], r['gl']]))
        ck('drawn twice it is the same, with two depths as well', r['zweimal'] < 0.6 and r['beide'] < 0.6, str([r['zweimal'], r['beide']]))
        ck('the average begins with that picture, and eight of them are the same, only calmer', r['eins'] < 0.6 and r['mittel'] and r['mittel'] < 6 and r['rauh'][1] < r['rauh'][0] * 0.95 and not r['stand']['fehler'], str([r['eins'], r['mittel'], r['rauh'], r['stand']]))
        ck('the moving picture shows the same garden', r['bewegt'] < 8, str(r['bewegt'])); c.close()
    if 'gleich' in TEILE:
        # a shader is told only what it does not know yet, and what wears the same shader is drawn together (render/werte.js): the same picture as without, after pictures in motion, by day, with lamps, and by day again
        c, pg = seite(b, leer=False); E = pg.evaluate; J = lambda s: json.loads(E(f'JSON.stringify({s})')); E("ENTEIN.vor(), 0"); pg.wait_for_function('ENTEIN.stand.plaetze.length', polling=300)
        E("ENTEIN.zeige(ENTEIN.stand.plaetze.includes('kiesgarten') ? 'kiesgarten' : ENTEIN.stand.plaetze[0]), 0"); pg.wait_for_function('ENTEIN.stand.gezeigt && !ENTEIN.stand.wird && !GGIDEEN.laeuft && !GB3D.steigt()', polling=300)
        pg.wait_for_function('!(window.BILDER && BILDER.offen()) && !(window.HOCH && HOCH.S.wartet > 0) && !PROGRAMME.S.offen', polling=300); pg.wait_for_timeout(4000)
        for ort in ('vogel', 'fuss'):
            E("GG.ansicht('vogel', { ganz: true })" if ort == 'vogel' else "(() => { const I = GBAU.state.items, m = v => v.sort((a, b) => a - b)[v.length >> 1]; GG.ansicht('fuss', { x: m(I.map(i => i.x)) + 2, y: m(I.map(i => i.y)) + 2, yaw: 220 }); })()"); pg.wait_for_timeout(5000)
            for stunde in (840, 1300, 840) if ort == 'fuss' else (840,):
                E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {stunde}; DN.update(true); 0"); pg.wait_for_timeout(6000); E('window.FREEZE = true'); pg.wait_for_timeout(500)
                r = E("""() => { const c = GAME.R.domElement, px = () => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; },
                    weg = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); s += d; if (d > 12) n++; } return [+(s / (a.length / 4)).toFixed(3), +((n / (a.length / 4)) * 100).toFixed(3)]; },
                    rund = () => { const P = GAME.P, az = P.az, yaw = P.yaw; for (let i = 1; i <= 6; i++) { P.az = az + 9 * i; P.yaw = yaw + 9 * i; GAME.applyCam ? GAME.applyCam() : 0; GAME.shot(); } P.az = az; P.yaw = yaw; GAME.shot(); };
                  const r0 = WERTE.S.ruht; rund(); const ruht = WERTE.S.ruht - r0, a = px(); rund(); const b = px(); WERTE.ordne(false); rund(); const ohne = px(); WERTE.schalte(false); rund(); const alles = px(); WERTE.schalte(true); WERTE.ordne(true); rund(); const d = px();
                  return { zweimal: weg(a, b), ohneReihe: weg(a, ohne), ohneWerte: weg(ohne, alles), beides: weg(a, alles), wieder: weg(a, d), ruht, lampen: GAME.scene && (() => { let n = 0; GAME.scene.traverseVisible(o => { if (o.isPointLight && o.intensity > 0) n++; }); return n; })(), gl: GAME.R.getContext().getError(), falsch: WERTE.pruefe().falsch.length }; }""")
                lib.shot(pg, OUT, f'gleich_{ort}_{stunde}'); E('window.FREEZE = false'); grund = r['zweimal'][1] + 0.05
                ck(f'{ort}, {stunde // 60} o’clock ({r["lampen"]} lamps lit): the same picture with and without', r['ruht'] > 500 and r['beides'][1] <= grund and r['ohneReihe'][1] <= grund and r['wieder'][1] <= grund and r['gl'] == 0 and r['falsch'] == 0, json.dumps(r))
        c.close()
ck.errors(errs, ['404']); ck.done()
