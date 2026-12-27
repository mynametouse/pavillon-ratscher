# Endurance (Falko, 25.12.2026, 2:09: „… hängt sich das Spiel bei mir auf“): the same things done over and over – does anything pile up (geometries, textures, objects, memory, page elements),
# and does any single step of the game take so long that the page stands still?
#   python3 viz3/test/natur_ausdauer.py <port>      TEILE=genuss,film,ansicht,ruhe,setzen (all without it)      RUNDEN=4
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
NUR = [t for t in (sys.argv[2] if len(sys.argv) > 2 else os.environ.get('TEILE', '')).split(',') if t]
RUNDEN = int(os.environ.get('RUNDEN', '4'))
ok = []


def ck(n, c, extra=''):
    ok.append((n, bool(c)))
    print(('OK   ' if c else 'FAIL ') + n, extra if not c else '', flush=True)


MESS = """(() => { if (window.gc) gc(); const I = GAME.R.info; let o = 0, m = 0; GAME.scene.traverse(x => { o++; if (x.isMesh) m++; });
  return { geo: I.memory.geometries, tex: I.memory.textures, prog: I.programs.length, obj: o, netze: m, dom: document.getElementsByTagName('*').length,
    mb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0 }; })()"""

LAUF = """window.LAUF = { max: 0, wo: '', lang: [], jetzt: '',
  schritte(n, dt) { for (let i = 0; i < n; i++) { const t = performance.now(); GAME.step(dt); const d = performance.now() - t;
    if (d > LAUF.max) { LAUF.max = d; LAUF.wo = LAUF.jetzt; } if (d > 400) LAUF.lang.push([LAUF.jetzt, Math.round(d)]); } } }; 0"""

lib.ARGS.append('--js-flags=--expose-gc')
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1100, 600, errs, tier=os.environ.get('TIER', 'schnell'))
    T0 = time.time()
    lib.garten(pg, port, '?gg&lage=echt&nogeo=1')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    E(LAUF)
    steps = lambda n=4, dt=0.05: E(f'LAUF.schritte({n}, {dt})')
    bild = lambda: E('GAME.shot(); 0')

    def wo(t):
        E(f'LAUF.jetzt = {json.dumps(t)}; 0')

    def warte(cond, s=60):
        t = time.time()
        while time.time() - t < s:
            steps(2)
            if E(f'!!({cond})'):
                return True
            time.sleep(0.1)
        return False

    if not E('!!(window.GG && GG.on)'):
        E("KERN.scenario('gartenbau').run()")
    # (the pictures that may wait are sent to the graphics card one by one after the start: until the last of them the number grows)
    E("(async () => { for (let i = 0; i < 1500 && LADEBILDER.S.nach > 0; i++) await new Promise(r => setTimeout(r, 200)); })()")
    steps(10)
    bild()
    print('ready', round(time.time() - T0), 's', json.dumps(J(MESS)), flush=True)

    def runden(name, tu):
        """RUNDEN times the same, measured after each; from the second round on nothing may grow any more"""
        if NUR and name not in NUR:
            return
        L = []
        n0 = len(errs)
        for r in range(RUNDEN):
            wo(f'{name} {r + 1}')
            t = time.time()
            tu(r)
            steps(4)
            bild()
            L.append(J(MESS))
            print('    ', name, r + 1, f'{time.time() - t:.0f} s', json.dumps(L[-1]), flush=True)
        n = RUNDEN - 2
        je = {k: round((L[-1][k] - L[1][k]) / max(1, n), 1) for k in L[0]}
        ck(
            f'{name}: nothing piles up from round to round',
            je['geo'] <= 6 and je['tex'] <= 2 and je['obj'] <= 25 and je['dom'] <= 20 and je['mb'] <= 6 and je['prog'] <= 2,
            json.dumps(je),
        )
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))

    def genuss(r):
        E('GGGENUSS.start(); 0')
        warte('GGGENUSS.an && !GGANSICHT.fliegt', 60)
        for k in range(6):
            E(f"GAME.P.yaw += 60; GAME.P.pitch = {-10 if k % 2 else -40}; 0")
            steps(30)
            bild()
        E('GGGENUSS.ende(); 0')
        warte('!GGGENUSS.an && !GGANSICHT.fliegt', 60)

    def film(r):
        if not J('GGFERTIGUNG.zustand().an'):
            E('GGFERTIGUNG.zeige(true); 0')  # (V52: the sheet „Alle Zahlen“ of the area „Werkstatt“)
            steps(4)
        E("document.querySelector('#ggfertigung [data-akt=\"block\"]').click(); 0")
        warte('GGFBLOCK.S.an', 90)
        E('window.GGFBLOCK && GGFBLOCK.fertig && GGFBLOCK.fertig(); 0')
        n = E('GGFBLOCK.S.A.schritte.length')
        for i in range(0, n, max(1, n // 14)):
            E(f"(() => {{ const s = GGFBLOCK.S.A.schritte[{i}]; LAUF.jetzt = 'film ' + s.id; GGFBLOCK.springe(s.t0 + 0.5 * s.d); GGFBLOCK.lauf(true); }})(); 0")
            steps(6)
            bild()
        wo(f'film {r + 1} zu')
        E('GGFBLOCK.zu(); 0')
        steps(10)

    def ansicht(r):
        for a in ('fuss', 'plan', 'vogel'):
            E(f"GGANSICHT.geh('{a}'); 0")
            warte('!GGANSICHT.fliegt', 40)
            steps(20)
            bild()

    def ruhe(r):
        # two minutes of the garden's life with nobody doing anything
        for _ in range(8):
            steps(300)
            bild()

    def setzen(r):
        E("""(() => { const B = GPLAN.site().boundary, x = B.reduce((s, p) => s + p[0], 0) / B.length, y = B.reduce((s, p) => s + p[1], 0) / B.length;
          for (let i = 0; i < 12; i++) GBAU.add(['gartenbank', 'hochbeet', 'teich-rund', 'laube'][i % 4], x + (i % 4) * 3 - 4.5, y + Math.floor(i / 4) * 3 - 3, { az: i * 30 }); })(); 0""")
        steps(20)
        bild()
        for _ in range(12):
            E('GG.verlauf.zurueck(); 0')
        steps(20)

    runden('ruhe', ruhe)
    runden('ansicht', ansicht)
    runden('setzen', setzen)
    runden('genuss', genuss)
    runden('film', film)
    z = J('LAUF')
    print('longest single steps:', json.dumps(z['lang'][:40]), flush=True)
    ck('no step of the game stands still for long (2.5 s here, about 0.5 s on a laptop)', z['max'] < 2500, json.dumps([z['wo'], round(z['max'])]))
bad = [n for n, c in ok if not c]
print(f"RESULT natur_ausdauer: {len(ok) - len(bad)}/{len(ok)} ok in {time.time() - T0:.0f} s" + (' – FAIL: ' + '; '.join(bad) if bad else ''))
sys.exit(1 if bad else 0)
