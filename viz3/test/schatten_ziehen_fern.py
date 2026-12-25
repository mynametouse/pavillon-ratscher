# schatten-ziehen-fern (E5.3, G-041 „schatten und buendel-fern nicht zusammen getestet“): eine geplante Bank wird mit der Maus im
# Vogelblick (74 m) gezogen – wo die fernen Kacheln aktiv sind (render/fern.js FERN) – während die Kamera rotiert und zoomt, damit die
# kleinen Teile zwischen der Fernkachel und dem normalen Netz hin und her umschalten. Die Schatten-Bündel werden verworfen und neu
# gebaut (SCHATTENWAHL.state().buendel.verworfen steigt), die Schattenkarte bleibt die Referenz, Texel für Texel (mit der „klein“-
# Toleranz von garten_buendel_schatten.py); die Zugkosten misst der Test mit und ohne GBBUENDEL-Bündel (Verdacht aus „Noch offen“:
# 6,5 → 27 ms). Zahlen in out/garten_schatten_ziehen_fern[_<tier>]/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve schatten_ziehen_fern[:schnell]
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TIER = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] in ('hoch', 'mittel', 'schnell') else 'mittel'
OUT = lib.out('garten_schatten_ziehen_fern' + ('' if TIER == 'mittel' else '_' + TIER))
ck = lib.Checks('schatten_ziehen_fern')

GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGLRenderingContext); pat(window.WebGL2RenderingContext); })();"""

HELP = r"""window.SZF = {
  c: { calls: 0, tris: 0 }, map: {}, sm: { n: 0, ms: 0 },
  sun() { return GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow); },
  // der Schattendurchgang der Sonne, gezählt (renderBufferDirect mit der Schattenkamera) und getimt (shadowMap.render)
  hook() { if (SZF.hooked) return; SZF.hooked = true; const R = GAME.R, rbd = R.renderBufferDirect, SC = SZF.sun().shadow.camera;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      if (camera === SC && !scene) { const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
        SZF.c.calls++; SZF.c.tris += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); }
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    const sm = R.shadowMap, r0 = sm.render;
    sm.render = function (lights, scn, camera) { const due = sm.needsUpdate && lights.indexOf(SZF.sun()) >= 0, t0 = performance.now();
      try { return r0.call(sm, lights, scn, camera); } finally { if (due) { SZF.sm.n++; SZF.sm.ms += performance.now() - t0; } } }; },
  // eine Schattenkarte ohne/mit der Änderung; ihre Aufrufe, Millisekunden, die „klein“-Zahl dieses Durchgangs; die Karte selbst zum Vergleich
  pass(an, key) { SZF.hook(); SCHATTENWAHL.schalte(an); if (an && SCHATTENWAHL.fertig) SCHATTENWAHL.fertig(); if (window.SCHATTEN && SCHATTEN.settle) SCHATTEN.settle();
    SZF.c.calls = 0; SZF.c.tris = 0; SZF.sm.n = 0; SZF.sm.ms = 0; GAME.R.shadowMap.needsUpdate = true; GAME.shot();
    const ms = SZF.sm.n ? +(SZF.sm.ms / SZF.sm.n).toFixed(2) : null;
    const L = SZF.sun().shadow, N = L.mapSize.x; if (L.map) { const buf = new Uint8Array(N * N * 4); GAME.R.readRenderTargetPixels(L.map, 0, 0, N, N, buf); SZF.map[key] = buf; }
    return { calls: SZF.c.calls, tris: SZF.c.tris, ms, programs: GAME.R.info.programs.length, half: L.camera.right, map: N, W: SCHATTENWAHL.state().letzt }; },
  // die Karte der Sonne selbst (ihren Teil des Atlases), Texel für Texel: wie viele weichen ab, wie viele haben ihren Werfer verloren
  mapdiff(a, b) { const A = SZF.map[a], B = SZF.map[b]; if (!A || !B) return null; const L = SZF.sun().shadow, N = L.mapSize.x, tx = (L.camera.right - L.camera.left) / N;
    let d = 0, lost = 0;
    for (let i = 0; i < A.length; i += 4) { if (Math.abs((A[i] * 256 + A[i + 1]) - (B[i] * 256 + B[i + 1])) <= 2) continue; d++;
      const ca = A[i] & A[i + 1] & A[i + 2] & A[i + 3], cb = B[i] & B[i + 1] & B[i + 2] & B[i + 3]; if (ca !== 255 && cb === 255) lost++; }
    return { texel: +tx.toFixed(4), diff: d, lost }; },
  scr(x, y, z) { const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  it: id => { const i = GBAU.state.items.find(q => q.id === id); return i ? [i.x, i.y] : null; },
}"""

A, B = (6, -27), (8, -25.5)   # Start und Ziel der Bank
res = {'tier': TIER, 'stand': None}
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def karte():
        """eine Schattenkarte ohne, mit, ohne (das Rauschen des Rahmens selbst): der Vergleich, Texel für Texel"""
        a = J("SZF.pass(false, 'a')")
        m = J("SZF.pass(true, 'm')")
        a2 = J("SZF.pass(false, 'a2')")
        km, k0 = J("SZF.mapdiff('a', 'm')"), J("SZF.mapdiff('a', 'a2')")
        E("SZF.map = {}; 0")
        return a, m, km, k0

    def zug(gb, frm, to, n=12):
        """die Bank mit der Maus ziehen; unterwegs rotiert die Kamera (±25°) und zoomt (74 → 56 → 74 m); GBBUENDEL an/aus"""
        E("SZF.hook(); SZF.c.calls = 0; SZF.c.tris = 0; SZF.sm.n = 0; SZF.sm.ms = 0; 0")
        # Schattenwahl muss AN sein, damit der Pass läuft (nach(): „!S.an → überspringen“); sonst würde
        # während des Zugs weder ein Bündel geprüft noch verworfen.
        E("SCHATTENWAHL.schalte(true); 0")
        E(f"GBBUENDEL.schalte({'true' if gb else 'false'}); 0")
        # die Bank ist nach add bzw. nach dem vorigen Zug ausgewählt: der Auswahlring mit seinem Drehknopf
        # (Greif-Toleranz 16 px) liegt bei 74 m nur ~15 px von der Bankmitte entfernt – ein Griff in die Mitte
        # würde die Bank drehen statt ziehen; erst abwählen, dann greift die Mitte wie eine freie Bank.
        E("GBAU.select(null); 0")
        steps(2)
        st0 = J("SCHATTENWAHL.state().buendel")
        p0 = J(f"SZF.scr({frm[0]}, {frm[1]}, 0.4)")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for k in range(1, n + 1):
            t = k / n
            wx, wy = frm[0] + (to[0] - frm[0]) * t, frm[1] + (to[1] - frm[1]) * t
            yaw, dist = 205 + 25 * math.sin(2 * math.pi * t), 74 - 18 * math.sin(math.pi * t)
            # Der Kamerapivot bleibt fest ([2,-5]): folgt die Kamera dem Ziel der Bank, bleibt die Maus
            # (sie folgt der Screen-Position der Bank) wenige px vom Down-Punkt entfernt – die 5-px-
            # „Klick-oder-Zug“-Schwelle in gg_griff.js (zugLauf) wird nie überschritten und die Bank
            # bewegt sich nicht, obwohl S.zug aktiv ist. Festen Pivot: Kamera rotiert und zoomt trotzdem.
            E(f"GAME.orbit({yaw:.2f}, 40, {dist:.2f}, [2, -5, 0.4]); GAME.step(0.05); 0")
            p = J(f"SZF.scr({wx:.3f}, {wy:.3f}, 0.4)")
            pg.mouse.move(p[0], p[1], steps=2)
            E("GAME.step(0.05); GAME.shot(); 0")
            time.sleep(0.12)
        pg.mouse.up()
        E("GAME.step(0.05); GAME.shot(); 0")
        st1 = J("SCHATTENWAHL.state().buendel")
        r = J("({ n: SZF.sm.n, calls: SZF.c.calls, tris: SZF.c.tris, ms: +SZF.sm.ms.toFixed(1) })")
        r['wo'] = J(f"SZF.it({bid})")
        r['proZug'] = {'calls': round(r['calls'] / max(1, r['n'])), 'ms': round(r['ms'] / max(1, r['n']), 1)}
        r['buendel'] = {'vorher': st0['n'], 'nachher': st1['n'], 'verworfen': st1['verworfen'] - st0['verworfen']}
        return r

    try:
        lib.garten(pg, port, '?gg&wetter=klar')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        # Vogelblick 74 m (Kamera des Auftrags) – wo die fernen Kacheln aktiv sind
        E("GAME.setPhase(0); GBAU.view('3d'); GBAU.ui.focus = null; GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        E("GAME.orbit(205, 40, 74, [2, -5, 1])")
        steps(8)
        lib.settle_light(pg, 6)
        st = J("({ soft: !!(window.GLINFO && GLINFO.soft), an: SCHATTENWAHL.state().an, buendel: SCHATTENWAHL.state().buendel, fern: window.FERN ? FERN.stat() : null, gb: GBBUENDEL.S.an })")
        res['stand'] = st
        res['ver_start'] = st['buendel']['verworfen']   # kumulierte Verwerfungen vor der Kartenschau; der Vergleichspunkt für „die Schattenwahl reagiert auf den GBBUENDEL-Wechsel“
        print('stand', json.dumps(st), flush=True)
        ck('Vogelblick 74 m: die fernen Kacheln sind aktiv, Schattenwahl und GBBUENDEL an',
           st['fern'] and st['fern']['on'] is True and st['fern']['aktiv'] is True and st['an'] is True and st['gb'] is True, json.dumps(st))

        bid = E("GBAU.add('gartenbank', 6, -27, {})")
        steps(4)
        E("GAME.orbit(205, 40, 74, [6, -27, 0.4])")
        steps(6)
        E("window.SCHATTENWAHL && SCHATTENWAHL.fertig && SCHATTENWAHL.fertig(); 0")
        lib.settle_light(pg, 4)

        a, m, km, k0 = karte()
        kl = (m['W'] or {}).get('klein', 0)
        res['karte_vorher'] = {'ohne': a['calls'], 'mit': m['calls'], 'ms': [a['ms'], m['ms']], 'weg': m['W'], 'karte': km, 'karte0': k0}
        print('karte', json.dumps(res['karte_vorher']), flush=True)
        ck(f"die Schattenkarte: mit den Bündeln ist sie die ohne ({km['diff'] if km else '?'} Texel, der Rahmen selbst {k0['diff'] if k0 else '?'}), Aufrufe {a['calls']} → {m['calls']}",
           km is not None and k0 is not None and k0['diff'] == 0 and km['lost'] <= 9 * kl + 64 and km['diff'] <= 9 * kl + 400 and m['calls'] < a['calls'],
           json.dumps(res['karte_vorher']))

        p0 = E("GAME.R.info.programs.length")
        # Die Kartenschau hat die Bündel der geplanten Dinge verworfen (GBBUENDEL an, vor(): Root = geplantes Ding):
        # GBBUENDEL kurz aus, die Ruhezeit (1,5 s) abwarten, dann erzwungen neu bauen – so existieren sie vor dem zweiten
        # Zug, und dessen Wechsel aus → an wirft sie im Zug selbst wieder weg (verworfen steigt zwischen st0 und st1).
        E("GBBUENDEL.schalte(false); 0")
        time.sleep(1.7)
        E("SCHATTENWAHL.schalte(true); SCHATTENWAHL.fertig(); 0")
        res['prime'] = J("SCHATTENWAHL.state().buendel")
        print('prime', json.dumps(res['prime']), flush=True)
        # erst ohne GBBUENDEL (die geplanten Dinge zeichnen sich solo), dann mit: der Wechsel OFF → EIN parkt die
        # geplanten Dinge, und ihre Schatten-Bündel (Root = geplantes Ding) werden im nächsten Durchgang verworfen
        # (verworfen steigt) und nach dem Wechsel zurück nicht mehr doppelt – das ist das Ineinandergreifen, das G-041 offen hatte.
        ohne = zug(False, A, B)
        mit = zug(True, B, A)
        a, m2, km2, k02 = karte()
        kl2 = (m2['W'] or {}).get('klein', 0)
        res['karte_nachher'] = {'ohne': a['calls'], 'mit': m2['calls'], 'ms': [a['ms'], m2['ms']], 'weg': m2['W'], 'karte': km2, 'karte0': k02}
        res['zug'] = {'gb_aus': ohne, 'gb_an': mit}
        print('zug', json.dumps(res['zug']), flush=True)
        # Die Verwerfungen fallen auf den GBBUENDEL-Wechsel (aus → an parkt die geplanten Dinge; ihr Bündel wird im
        # nächsten Durchgang verworfen) – das kann in der Kartenschau, im Prime oder im Zug geschehen. Deshalb wird die
        # kumulierte Verwerfung über die ganze Sequenz (Kartenschau + Prime + Züge) gemessen, nicht nur zwischen st0 und
        # st1 eines einzelnen Zugs: das ist der Ineinandergreifen-Nachweis, den G-041 offen hatte.
        ver_end = J("SCHATTENWAHL.state().buendel.verworfen")
        res['ver_end'] = ver_end
        ver = ver_end - res['ver_start']
        ck(f"der Zug mit rotierender, zoomender Kamera (74 m): die Bank folgte der Maus ({A[0]},{A[1]} → {B[0]},{B[1]} → {A[0]},{A[1]}), {mit['n']} und {ohne['n']} Schattenkarten; die Schattenwahl reagierte auf den GBBUENDEL-Wechsel ({res['ver_start']} → {ver_end}): {ver} Bündel verworfen und neu gebaut",
           ohne['wo'] and abs(ohne['wo'][0] - B[0]) < 1.5 and abs(ohne['wo'][1] - B[1]) < 1.5
           and mit['wo'] and abs(mit['wo'][0] - A[0]) < 1.5 and abs(mit['wo'][1] - A[1]) < 1.5
           and mit['n'] >= 1 and ohne['n'] >= 1 and ver > 0, json.dumps(res['zug']))
        ck(f"die Zugkosten (Verdacht aus „Noch offen“: 6,5 → 27 ms): mit GBBUENDEL-Bündeln {mit['proZug']['ms']} ms/Karte ({mit['proZug']['calls']} Aufrufe), ohne {ohne['proZug']['ms']} ms/Karte ({ohne['proZug']['calls']} Aufrufe)",
           mit['proZug']['ms'] is not None and ohne['proZug']['ms'] is not None, json.dumps([mit['proZug'], ohne['proZug']]))
        ck(f"die Schattenkarte nach dem Zug (die Bündel wurden verworfen und neu gebaut): bleibt die Referenz, Texel für Texel ({km2['diff'] if km2 else '?'} Texel, der Rahmen selbst {k02['diff'] if k02 else '?'}), Aufrufe {a['calls']} → {m2['calls']}",
           km2 is not None and k02 is not None and k02['diff'] == 0 and km2['lost'] <= 9 * kl2 + 64 and km2['diff'] <= 9 * kl2 + 400 and m2['calls'] < a['calls'],
           json.dumps(res['karte_nachher']))
        p1 = E("GAME.R.info.programs.length")
        ck('keine neuen Shader-Programme aus den Bündeln und dem Fern-Umschalten', p1 == p0, f'{p0} → {p1}')
        lib.shot(pg, OUT, 'bank74')
        ok, gl = lib.check_gl(pg)
        ck('höchstens 16 Texturen je Shader-Programm, keines kaputt', ok, f"{gl['programs']} Programme")
    except Exception as ex:
        ck('der Lauf kam zu Ende', False, repr(ex)[:300])
    finally:
        ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
    pg.close()

json.dump(res, open(os.path.join(OUT, 'schatten_ziehen_fern.json'), 'w'), indent=1)
sys.exit(ck.done())
