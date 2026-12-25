# The pictures of the introduction film (gg/gg_einf_film.js plays it; docs/features/natur-einfuehrung.md). No test: it draws the film, picture by
# picture, in the planner itself – tools/film/schnitt.py makes the film of them. Falko, 25.12.2026, 21:47: „eine richtig schöne Intro und Einführung“.
#   film_intro:teil3/16            the third of sixteen shares (one machine each on GitHub: branch feat/natur-film)
#   film_intro:planer/745-777      these pictures of a scene
#   film_intro:tor@25,feuer@12     these scenes, every 25th and every twelfth picture (to look at a camera path)
# Pictures: out/film_intro/<scene>/<number>.jpg, 25 a second. The numbers are those of the film's own clock (SZENEN: from, to), with RAND more on both
# sides for the dissolves. Every scene builds its garden itself, so any machine can draw any of them.
import base64, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
WAS = sys.argv[2] if len(sys.argv) > 2 else 'tor@60'
OUT = lib.out('film_intro')
RAND = 8
T0 = time.time()
# name: (first picture, last picture + 1, what one picture costs beside the others, what setting up costs)
SZENEN = {
    'tor': (0, 231, 1.0, 10), 'oben': (231, 345, 1.0, 10), 'haus': (345, 459, 1.0, 14), 'wandel': (459, 687, 1.1, 25), 'wandelalt': (459, 630, 1.0, 10),
    'planer': (687, 915, 1.3, 20), 'rosen': (915, 972, 1.0, 25), 'bach': (972, 1029, 1.0, 25), 'familie': (1029, 1086, 1.0, 25),
    'fruehling': (1086, 1143, 1.0, 25), 'herbst': (1143, 1200, 1.0, 25), 'winter': (1200, 1257, 1.6, 25),
    'bau': (1257, 1428, 1.8, 60), 'brett': (1428, 1542, 1.3, 50), 'feuer': (1542, 1770, 1.9, 30), 'nacht': (1770, 2010, 1.8, 30),
}


def anteile(n):
    """The film shared out over n machines: whole stretches of a scene, about the same work for each."""
    # (the first and the last picture of the film have no neighbour; the margins are drawn as well)
    L = [(s, a - (RAND if a else 0), b + RAND) for s, (a, b, *_ ) in SZENEN.items()]
    ganz = sum((b - a) * SZENEN[s][2] for s, a, b in L)
    soll, M, akt, voll = ganz / n, [], [], 0
    for s, a, b in L:
        w = SZENEN[s][2]
        while a < b:
            k = min(b - a, max(1, round((soll - voll) / w)))
            if b - a - k < 14: k = b - a  # (no crumbs)
            akt.append((s, a, a + k)); voll += k * w; a += k
            if voll >= soll * 0.93 and len(M) < n - 1: M.append(akt); akt, voll = [], 0
    if akt: M.append(akt)
    return M


if WAS.startswith('teil'):
    i, n = [int(v) for v in WAS[4:].split('/')]
    M = anteile(n)
    ARBEIT = [(s, range(a, b)) for s, a, b in (M[i - 1] if i <= len(M) else [])]
elif '/' in WAS:
    ARBEIT = [(s, range(int(r.split('-')[0]), int(r.split('-')[1]) + 1)) for s, _, r in (q.partition('/') for q in WAS.split(','))]
else:
    ARBEIT = [(s, range(SZENEN[s][0], SZENEN[s][1], int(je or 25))) for s, _, je in (q.partition('@') for q in WAS.split(','))]
print('Arbeit', [(s, r.start, r.stop, r.step) for s, r in ARBEIT], flush=True)

HILFE = r"""window.FILM = { k: 0, q: null,
  // a point of the garden drawing [x to the right, y up, height over the ground there] → the world
  W: a => { const [X, Y] = LAGE.nach(a[0], a[1]); return [X, Y, (KERN.ground(X, Y) || 0) + a[2]]; },
  sanft: k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); },
  // begins and ends softly, an even pace between
  ruhig: k => { k = Math.max(0, Math.min(1, k)); const r = 0.18, v = 1 / (1 - r); return k < r ? v * k * k / (2 * r) : k > 1 - r ? 1 - v * (1 - k) * (1 - k) / (2 * r) : v * (k - r / 2); },
  bahn(P, k) { const n = P.length - 1, f = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(f), t = f - i, g = j => P[Math.max(0, Math.min(n, j))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return b.map((v, q) => 0.5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t * t * t)); },
  // four places of the ground, five metres to each side of the fire circle, in the picture (1280 × 720)
  boden() { const m = this.W([-6.5, -5.5, 0]), c = GAME.cam; c.updateMatrixWorld(); return [[-5, -5], [5, -5], [5, 5], [-5, 5]].map(([x, y]) => { const v = new THREE.Vector3(m[0] + x, m[2], -m[1] - y).project(c); return [(v.x + 1) * 640, (1 - v.y) * 360]; }); },
  // the tour's own camera (gg/gg_rundgang.js) flies ours: { p, b: points of the way and what is looked at, fov: [from, to], min: minute of the day, tag, wetter, gang }
  stelle(q) { const F = this; if (!GGRUNDGANG.an) GGRUNDGANG.start(); const S = GGRUNDGANG.S, P = q.welt ? q.p : q.p.map(F.W), B = q.welt ? q.b : q.b.map(F.W), fv = q.fov || [50, 50];
    F.q = Object.assign({ art: 'oben', name: '', t: 1e6, min: 900, kam: () => { const k = q.gang === 'gleich' ? F.k : F[q.gang || 'ruhig'](F.k); return { p: F.bahn(P, k), b: F.bahn(B, k), fov: fv[0] + (fv[1] - fv[0]) * k }; } }, q);
    S.schluss = S.pause = false; S.film = [F.q]; S.i = -1; GGRUNDGANG.weiter(1); S.halt = false; return S.i; },
}; 0"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 720, errs, tier=os.environ.get('TIER', 'hoch'))
    # (the same animals, flames and clouds on every machine)
    pg.add_init_script("(() => { let a = 20261225; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()")
    pg.add_init_script("try { sessionStorage.setItem('pav-soft', '1'); } catch (e) {}")  # (no word about the missing graphics card)
    lib.garten(pg, port, '?gg&lage=echt&modus=garten')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')

    def step(n=1, dt=0.04):
        E(f'(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()')

    def raf(n=1):
        for _ in range(n): E('new Promise(r => requestAnimationFrame(() => r()))')

    def warte(js, s=240):
        t0 = time.time()
        while time.time() - t0 < s:
            if E('!!(' + js + ')'): return True
            step(3, 0.05); raf(); time.sleep(0.1)
        print('note', js[:80], 'not in', s, 's', flush=True)
        return False

    def bild(szene, nr, seite=False):
        d = os.path.join(OUT, szene); os.makedirs(d, exist_ok=True); f = os.path.join(d, f'{nr:05d}.jpg')
        if seite:
            E('GAME.shot(); 0'); pg.screenshot(path=f, type='jpeg', quality=93, timeout=180000)
        else:
            data = E("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.93); })()")
            open(f, 'wb').write(base64.b64decode(data.split(',')[1]))

    E(HILFE)
    E('window.__t0 = { e0: DN.e0, t: CLOCK.t }; 0')
    E('GAME.setView3(false); 0')  # (no figure of one's own in the picture)
    stand = {'garten': None}

    def sommer():
        # (the weather of the season before stays otherwise: snow on a summer's evening)
        E("GGSONNE.jahreszeit('sommer'); WETTER.preset('sonnig'); WETTER.snap(); 0"); step(4, 0.05)

    def heute():
        """The planner as one opens it: the first of June, ten past four."""
        if J('GGRUNDGANG.an'): E('GGRUNDGANG.ende(false); 0'); step(4, 0.05)
        # (a season chosen while the tour's own day was on had been taken for today's)
        E("GGSONNE.heute(); Object.assign(DN, { e0: __t0.e0 }); CLOCK.t = __t0.t; CLOCK.ui(); DN.update(true); WETTER.preset('sonnig'); WETTER.snap(); GAME.setView3(false); 0"); step(6, 0.05)

    def garten(id):
        """Today's garden (None) or one of the finished ones."""
        if J('!!(window.GGWB && GGWB.S.an)'):  # (the hall is only lent: it goes with its window)
            E('GGWB.zu(); 0'); step(30, 0.05); raf(3); step(20, 0.05); lib.settle_light(pg)
        if stand['garten'] == id: return
        if J('GGRUNDGANG.an'): E('GGRUNDGANG.ende(false); 0'); step(4, 0.05)
        if id is None:
            E("GBAU.draft && GBAU.state.entw.cur !== 'A' && GBAU.draft('A'); 0"); step(6, 0.05)
        else:
            E("GG.bibliothek.zeige('ideen'); 0"); warte('GPLAN.ready', 90)
            E(f"window.__f = null; GGFERTIG.zeige('{id}').then(r => (window.__f = r || {{}}), e => (window.__f = {{ err: String(e) }})); 0")
            warte('window.__f && !GGFERTIG.stand.laeuft', 240); step(16, 0.05); raf(3); step(10, 0.05)
            print('Garten', id, J('window.__f && { ok: window.__f.ok, err: window.__f.err }'), round(time.time() - T0), 's', flush=True)
        stand['garten'] = id

    def dreh(szene, nummern, q, davor=30, dt=0.04, je=None):
        """One scene: the camera of q flown through the pictures asked for; davor: steps until light, blades and leaves have settled."""
        a, e = SZENEN[szene][:2]; a -= RAND if a else 0; e += RAND
        E('FILM.stelle(' + json.dumps(q) + '); 0'); L = list(nummern)
        E(f'FILM.k = {(L[0] - a) / max(1, e - 1 - a)}; 0'); step(davor, 0.05); lib.settle_light(pg); raf(2); step(6, 0.05)
        if je: je(L[0], True)
        t0 = time.time()
        for z, n in enumerate(L):
            E(f'FILM.k = {(n - a) / max(1, e - 1 - a)}; 0')
            if je: je(n, False)
            step(1, dt); bild(szene, n)
            if szene == 'wandel': PUNKTE[n] = J('FILM.boden()')
            if z in (0, 4, 20) or z % 60 == 59: print(szene, n, round((time.time() - t0) / (z + 1), 1), 's/Bild', round(time.time() - T0), 's', flush=True)

    PUNKTE = {}  # where four places round the fire circle lie in the picture: over them the cut lets the new garden spread (tools/film/schnitt.py)
    AN = [[-24.6, -18.6, 16.2], [-17.6, -13.0, 11.2]]  # the way over the lawn: „oben“ comes before it on the same line
    HAEUSER = [  # the four houses of today, each as long as its name takes to say
        dict(p=[[1.9, -1.5, 1.65], [2.3, -1.7, 1.65]], b=[[8.2, -4.5, 1.5], [8.2, -4.5, 1.5]], fov=[58, 58]),
        dict(p=[[-1.3, 6.5, 1.7], [-0.9, 6.8, 1.7]], b=[[5.4, 12.4, 1.65], [5.4, 12.4, 1.65]], fov=[48, 48]),
        dict(p=[[4.6, -18.4, 1.7], [4.1, -18.8, 1.7]], b=[[-0.8, -26.9, 1.35], [-0.8, -26.9, 1.35]], fov=[50, 50]),
        dict(p=[[-4.6, 8.3, 1.6], [-4.2, 7.9, 1.6]], b=[[1.8, 2.0, 1.45], [1.8, 2.0, 1.45]], fov=[45, 45]),
    ]
    HAUSZEIT = [345, 374, 402, 430, 459]

    def platz(id, szene, nummern):
        garten(id); sommer()
        p = J("(() => { const p = GGFERTIG.platz(0), a = (p.yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), g = (x, y) => KERN.ground(x, y) || 0, z = d => [p.x + s * d, p.y + c * d]; const A = z(-0.7), B = z(0.75), Z = z(9); return { p: [[...A, g(...A) + 1.62], [...B, g(...B) + 1.6]], b: [[...Z, g(...A) + 0.75], [...Z, g(...A) + 0.75]] }; })()")
        E("GAME.setView3(false); 0")
        dreh(szene, nummern, dict(p, welt=True, fov=[58, 57], min=1056, gang='gleich'), 40)

    JAHR = {'fruehling': ([4, 29], 990, 'sonnig'), 'herbst': ([10, 18], 960, 'herbst'), 'winter': ([1, 18], 1008, 'verschneit')}

    def jahr(szene, nummern):
        garten('abendgarten'); tag, m, w = JAHR[szene]
        i = list(JAHR).index(szene); P = [[-7.9, -10.2, 1.78], [-6.7, -10.0, 1.68]]; B = [[-4.2, -5.6, 0.92], [-4.0, -5.4, 0.92]]
        mix = lambda A, k: [A[0][j] + (A[1][j] - A[0][j]) * k for j in range(3)]
        q = dict(p=[mix(P, i / 3), mix(P, (i + 1) / 3)], b=[mix(B, i / 3), mix(B, (i + 1) / 3)], fov=[56, 56], min=m, tag=tag, wetter=w, gang='gleich')
        # (in the snow the lamps are on and the fire has been burning for a while)
        E("GGFERTIG.abend(%s); GGABEND.sofort(); %s 0" % (('true', 'GGFERTIG.feuerAn();') if szene == 'winter' else ('false', '')))
        dreh(szene, nummern, q, 90 if szene == 'winter' else 60)

    def abends():
        garten('abendgarten'); sommer()
        E("GGFERTIG.abend(true); GGABEND.sofort(); GGFERTIG.feuerAn(); 0"); step(20, 0.05)

    def zeitlauf(szene, nummern, ab, je, seite=False):
        """A stretch that runs by itself (the planner's pointer): stepped from its beginning, the pictures asked for are drawn."""
        da = set(nummern); t0 = time.time(); z = 0
        for n in range(ab, max(nummern) + 1):
            if je: je(n)
            step(1); raf()
            if n in da:
                bild(szene, n, seite); z += 1
                if z in (1, 5) or z % 60 == 0: print(szene, n, round((time.time() - t0) / z, 1), 's/Bild', round(time.time() - T0), 's', flush=True)

    def planer(nummern):
        """The planner itself, with the introduction's own pointer (gg/gg_einf.js): a bench out of the library, then a path drawn with the mouse."""
        garten(None); heute()
        E("GG.zuFenster(); GG.ansicht('vogel', { ganz: true }); 0"); warte("GG.ansichtNow() === 'vogel' && !document.body.dataset.ggFlug", 30); step(10)
        L = 'GGEINLEKTION'
        def fach(f, g, k, name):
            # (the way to a card is the lesson's own: gg/gg_einf_lektion.js regal)
            for _ in range(5):
                da = J(f"(() => {{ const r = {L}.regal('{f}', '{g}', '{k}', '{name}'); if (!r) return 1; if (r.ziel.dataset.fam) return 1; r.ziel.click(); return 0; }})()"); step(3); raf(2)
                if da: break
            time.sleep(1.5); raf(2)
        blick = lambda: E(f"(() => {{ const q = LAGE.nach({L}.BANK[0] + 1.6, {L}.BANK[1] + 2.6); Object.assign(GAME.P, {{ tgt: [q[0], q[1], 0.6], r: 28, el: 44 }}); return 0; }})()")
        schnitt = 801
        E("GBAU.draftClear(GBAU.state.entw.cur); GG.neu(); 0"); step(4)
        teil1 = [n for n in nummern if n < schnitt]; teil2 = [n for n in nummern if n >= schnitt]
        if teil1:
            fach('dinge', 'Sitzen und Tische', 'bank', 'Bank'); blick(); step(20); lib.settle_light(pg); raf(3)
            E("GGEIN.nur(true); GGEIN.S.maus = { x: 742, y: 452 }; 0")
            def je(n):
                if n == 690: E(f"(async () => {{ const H = GGEIN.H; await H.klick(() => document.querySelector('#ggbib .gg-card[data-fam=bank]')); await H.warte(0.12); await H.klick({{ w: {L}.ort(...{L}.BANK), r: 30 }}); await H.warte(0.4); GG.arm(null); await H.warte(0.2); await H.zu({{ w: {L}.ort({L}.BANK[0] + 1.6, {L}.BANK[1] - 3.2), r: 30 }}); }})(); 0")
            zeitlauf('planer', teil1, SZENEN['planer'][0] - RAND, je, True)
            E("GGEIN.nur(false); GG.arm(null); 0")
        if teil2:
            E(f"(() => {{ if (!GBAU.state.items.length) {{ const [x, y] = LAGE.nach(...{L}.BANK2); GBAU.add ? GBAU.add('gartenbank', x, y) : 0; }} return 0; }})()"); step(6)
            E("GG.arm(null); GG.waehle(null); 0"); fach('wege', 'Wege und Plätze', 'weg', 'Weg'); blick(); step(20); lib.settle_light(pg); raf(3)
            E("GGEIN.nur(true); GGEIN.S.maus = { x: 214, y: 372 }; 0")
            def je(n):
                if n == schnitt + 1: E(f"(async () => {{ const H = GGEIN.H; await H.klick(() => document.querySelector('#ggbib .gg-card[data-fam=weg]')); await H.zieh({L}.WEG.map(p => ({{ w: {L}.ort(...p) }})), 2.3); await H.warte(0.3); await H.zu({{ w: {L}.ort(-8.4, -12.5), r: 30 }}); }})(); 0")
            zeitlauf('planer', teil2, schnitt, je, True)
            E("GGEIN.nur(false); GG.arm(null); 0")
        E("GG.waehle(null); GBAU.draftClear(GBAU.state.entw.cur); GG.neu(); 0"); step(6)

    def halle():
        """The gable hall at the southern edge, as today's machines stand in it; nothing of it is kept."""
        if J("GGWB.S.an && GGWB.S.id === 'giebel' && !!GGWB.S.E"): return
        garten(None); heute()
        E("window.__ok = null; GGWB.oeffne(); 0"); step(4)
        E("GGWB.zeige('giebel', 'heute').then(r => (window.__ok = 1), e => (window.__ok = String(e))); 0"); warte("window.__ok && GGWB.S.E && !GGWB.S.baut", 240)
        print('Halle', J('window.__ok'), round(time.time() - T0), 's', flush=True); step(10); raf(3)

    # the hall grows in six moments, half a bar each; the camera goes round it as if there were no cuts: (step of the film „Halle“, from, to: shares of the step)
    ETAPPEN = [(6, 0.10, 0.92), (7, 0.15, 0.95), (14, 0.10, 0.92), (16, 0.12, 0.95), (18, 0.12, 0.92), (22, 0.10, 0.95)]

    def bau(nummern):
        halle()
        E("window.__f = null; GGWB.schritt('bauen'); GGWB.bauFilm(4, true).then(r => (window.__f = [r]), e => (window.__f = [String(e)])); 0"); warte("window.__f && GGWBAU.an && GGSCHAU.B", 240)
        print('Film', J("[window.__f, GGWBAU.S.filme[GGWBAU.S.k].id]"), round(time.time() - T0), 's', flush=True)
        E("GGSCHAU.B.folge(false); 0"); step(30, 0.05); a, e = SZENEN['bau'][:2]; je = (e - a) / len(ETAPPEN); war = None; t0 = time.time()
        for z, n in enumerate(nummern):
            j = max(0, min(len(ETAPPEN) - 1, int((n - a) / je))); i, von, bis = ETAPPEN[j]; u = (n - a - j * je) / je; k = (n - a) / (e - a)
            if j != war: E(f"GGSCHAU.B.zu({i}); GGSCHAU.B.springe(); GGSCHAU.B.spiel(true); 0"); step(4); war = j
            E(f"(() => {{ const B = GGSCHAU.B, q = LAGE.nach(-5.6, -34.2); B.tf = B.D.dauer * Math.max(0.01, Math.min(0.985, {von + (bis - von) * u:.5f})); B.springe(); Object.assign(GAME.P, {{ mode: 'orbit', tgt: [q[0], q[1], {1.5 + 0.35 * k:.4f}], az: LAGE.az({BAUAZ[0] + (BAUAZ[1] - BAUAZ[0]) * k:.4f}), el: {BAUEL}, r: {BAUR[0] + (BAUR[1] - BAUR[0]) * k:.4f} }}); return 0; }})()")
            step(1); bild('bau', n)
            if z in (0, 4) or z % 40 == 39: print('bau', n, round((time.time() - t0) / (z + 1), 1), 's/Bild', round(time.time() - T0), 's', flush=True)
        E("GGWBAU.ende(); 0"); warte("GGWB.S.E && !GGWB.S.baut", 120); step(10)

    # the band goes through the block, then the oil: (from picture, second of the film „Vom Block zum Brett“, its pace)
    BRETT = [(1428, 145.3, 1.9), (1485, 306.6, 1.7)]

    def brett(nummern):
        halle()
        E("GGWB.schritt('arbeiten'); 0"); step(6); E("document.querySelector('#ggwb [data-wba=film]').click(); 0"); warte("window.GGFBLOCK && GGFBLOCK.S.an && !GGFBLOCK.S.bau", 240)
        t0 = time.time(); z = 0
        for i, (ab, sek, tempo) in enumerate(BRETT):
            L = [n for n in nummern if (n < BRETT[1][0]) == (i == 0)]
            if not L: continue
            E(f"GGFBLOCK.tempo({tempo}); GGFBLOCK.springe({sek + (L[0] - ab) * 0.04 * tempo - 0.8 * tempo:.3f}); GGFBLOCK.lauf(true); 0"); step(20); lib.settle_light(pg); raf(2)
            for n in range(L[0], L[-1] + 1):
                E(f"GGFBLOCK.S.t = {sek + (n - ab) * 0.04 * tempo:.4f}; 0"); step(1)
                if n in L:
                    bild('brett', n); z += 1
                    if z in (1, 5) or z % 40 == 0: print('brett', n, round((time.time() - t0) / z, 1), 's/Bild', round(time.time() - T0), 's', flush=True)
        E("GGFBLOCK.zu(); 0"); step(10)

    BAUAZ, BAUEL, BAUR = (37, 11), 13, (16.5, 13.4)

    for szene, nummern in ARBEIT:
        nummern = [n for n in nummern if n >= 0]
        if not nummern: continue
        print('==', szene, nummern[0], nummern[-1], round(time.time() - T0), 's', flush=True)
        if szene == 'tor':
            garten(None); sommer()
            dreh(szene, nummern, dict(p=[[6.3, 37.2, 5.3], [5.5, 31.4, 3.6], [4.3, 26.6, 2.2], [2.9, 22.6, 1.7]], b=[[1.7, 12, 1.3], [1.4, 10, 1.4], [1.0, 7, 1.5], [0.8, 3, 1.5]], fov=[48, 56], min=374, wetter='sonnig'))
        elif szene == 'oben':
            garten(None); sommer()
            dreh(szene, nummern, dict(p=[[-28.6, -21.8, 19], AN[0]], b=[[0, -7, 0], [0, -7, 0]], fov=[50, 50], min=1165, gang='gleich'))
        elif szene in ('wandel', 'wandelalt'):
            garten('abendgarten' if szene == 'wandel' else None); sommer()
            # (both ways are the same picture for picture: the length of the longer one counts)
            SZENEN['wandelalt'] = (459, 687, 1, 1)
            dreh(szene, nummern, dict(p=AN, b=[[0, -7, 0], [-1.6, -6.4, 0]], fov=[50, 50], min=1165))
        elif szene == 'haus':
            garten(None); sommer()
            for i, q in enumerate(HAEUSER):
                L = [n for n in nummern if HAUSZEIT[i] <= n < HAUSZEIT[i + 1] or (i == 0 and n < HAUSZEIT[0]) or (i == 3 and n >= HAUSZEIT[4])]
                if not L: continue
                alt = SZENEN['haus']; SZENEN['haus'] = (HAUSZEIT[i], HAUSZEIT[i + 1], 1, 1)
                dreh('haus', L, dict(q, min=1060, gang='gleich')); SZENEN['haus'] = alt
        elif szene == 'planer':
            planer(nummern)
        elif szene == 'bau':
            bau(nummern)
        elif szene == 'brett':
            brett(nummern)
        elif szene in ('rosen', 'bach', 'familie'):
            platz({'rosen': 'rosenbogen', 'bach': 'bachgarten', 'familie': 'familiengarten'}[szene], szene, nummern)
        elif szene in JAHR:
            jahr(szene, nummern)
        elif szene == 'feuer':
            abends()
            dreh(szene, nummern, dict(p=[[-2.4, 5.9, 1.62], [-1.5, 1.7, 1.62], [-3.1, -1.6, 1.6], [-5.2, -3.3, 1.22]], b=[[-3.4, -1.5, 1.2], [-5.2, -4.4, 1.0], [-6.8, -6.0, 0.9], [-7.2, -6.8, 1.0]], fov=[60, 56], min=1318, art='licht'), 24)
        elif szene == 'nacht':
            abends()
            dreh(szene, nummern, dict(p=[[-3, -18, 5.5], [0.2, -20.6, 7.6], [3.4, -23.2, 9.8]], b=[[-4, -3, 1.5], [-3.4, -1.4, 2.3], [-3, 0, 3.1]], fov=[56, 58], min=1374, art='gold', gang='gleich'), 30)
        else:
            print('note', szene, 'is not written yet', flush=True)
    if PUNKTE: json.dump({'boden': [[-5, -5], [5, -5], [5, 5], [-5, 5]], 'bilder': PUNKTE}, open(os.path.join(OUT, 'wandel', f'punkte_{min(PUNKTE):05d}.json'), 'w'))
    bad = [e for e in errs if e.startswith('PAGEERR')]
    print('Fehler', bad[:3])
    print(f'RESULT film_intro: {sum(len(r) for _, r in ARBEIT)} Bilder in {round(time.time() - T0)} s', flush=True)
    sys.exit(0)
