# Zufallstest Gartenmodus (E1.2): bedient „Garten gestalten" wie ein ungeduldiger Mensch — viele zufällige,
# aber wiederholbare Schritte. Der Zufall kommt aus einem eigenen Generator mit Startzahl (Seed), nie aus
# Math.random oder der Uhr. Jeder Fehler meldet Startzahl und Schrittfolge plus die letzten 15 Schritte als
# JavaScript zum Nachstellen; danach geht es mit frischer Seite weiter, höchstens fünf verschiedene Fehler je Lauf.
#   python3 viz3/test/garten_zufall.py 8951 [seed=7,min=50]   (Default: seed=1, min=2)
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
SEED, MIN = 1, 2
for arg in sys.argv[2:]:
    for kv in arg.split(','):
        if '=' in kv:
            k, v = kv.split('=', 1)
            if k == 'seed':
                SEED = int(v)
            elif k == 'min':
                MIN = max(1, int(v))

# BEKANNT: Funde, deren auslösende Aktion hier ausbleibt, damit die CI grün bleibt (ein Satz Begründung je Fund).
# Jeder Fund steht mit seed und Schrittfolge in der Doku (docs/features/garten-zufall.md) und in offene_fragen;
# daraus werden Aufträge. Eintrag: {'art': Schritt, 'typ': Typ?, 'k': Option?, 'warum': Grund}
BEKANNT = []

ck = lib.Checks('garten_zufall')


class RNG:
    """mulberry32 — der Zufall kommt nur aus der Startzahl, wiederholbar auf jedem Rechner."""

    def __init__(self, seed):
        self.a = seed & 0xFFFFFFFF

    def f(self):
        a = (self.a + 0x6D2B79F5) & 0xFFFFFFFF
        self.a = a
        t = ((a ^ (a >> 15)) * (a | 1)) & 0xFFFFFFFF
        t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF))) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    def i(self, n): return int(self.f() * n) % n
    def choice(self, xs): return xs[self.i(len(xs))]
    def r(self, lo, hi): return lo + (hi - lo) * self.f()
    def randint(self, lo, hi): return lo + self.i(hi - lo + 1)


def in_poly(pt, poly):
    x, y = pt
    inside = False
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[(i + 1) % len(poly)]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
    return inside


r = RNG(SEED)

# gewichtete Schritte, wie die Vorgaben
ACTIONS = [
    ('add', 20), ('opt', 14), ('move', 10), ('remove', 10), ('undo', 10), ('redo', 8), ('select', 8),
    ('copy', 8), ('view', 8), ('pflanze', 8), ('pflanze_we', 6), ('gruppe', 6), ('entw', 6),
    ('entw_kopie', 4), ('entw_leeren', 3), ('jahr', 2), ('step', 4),
]

SETTLE = {'add': (4, .15), 'gruppe': (6, .2), 'view': (6, .25), 'copy': (3, .12),
          'entw': (3, .12), 'entw_kopie': (3, .12), 'pflanze': (3, .12)}


def bekannt(art, typ=None, k=None):
    for e in BEKANNT:
        if e['art'] != art:
            continue
        if e.get('typ') and e['typ'] != typ:
            continue
        if e.get('k') and e['k'] != k:
            continue
        return e['warum']
    return None


log = []
errors = {}
stop = False

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')

    def E(js):
        return pg.evaluate(js)

    def J(js):
        return json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def settle(n=3, s=0.12):
        for _ in range(n):
            E('GAME.step(0.05)')
        time.sleep(s)

    def ready():
        pg.wait_for_function('!!(window.GPLAN && GPLAN.ready)', timeout=600000, polling=2000)

    def fresh(clear=False):
        # dieselbe Seite, derselbe Kontext — ein echtes Neuladen. b.new_page() wäre ein NEUER Kontext mit leerem
        # localStorage und würde den gespeicherten Plan verlieren (kein „Seite neu laden", sondern ein neues Fenster).
        if clear:
            try:
                pg.evaluate("for (const k of ['pav-gbau-v1', 'pav-gplan-v1']) try { localStorage.removeItem(k); } catch (e) {}")
            except Exception:
                pass
        lib.garten(pg, port, '?modus=garten&gg=1')
        ready()
        settle(6, 0.2)

    lib.garten(pg, port, '?modus=garten&gg=1')
    ready()
    settle(6, 0.2)

    TYPEN = dict(J("GBKAT.TYPEN.map(T => [T.id, Object.keys(GBKAT.opts(T.id, {}))])"))
    VORLAGEN = J("GBKAT.VORLAGEN.map(V => V.id)")
    FARBEN = J("(GBKAT.FARBEN || []).map(F => F.id)")
    PF = J("GPLAN.data.db.list.map(p => p.id)")
    BOUND = J("GPLAN.site().boundary")
    ALLE = J("GBAU.ALLE")
    X0, X1 = min(p[0] for p in BOUND), max(p[0] for p in BOUND)
    Y0, Y1 = min(p[1] for p in BOUND), max(p[1] for p in BOUND)
    GBAU_ON = E('!!window.GBAU && GBAU.on')
    ck('Gartenmodus lädt mit Katalog, Vorlagen, Pflanzen und Grundriss',
       bool(GBAU_ON) and len(TYPEN) >= 19 and len(VORLAGEN) >= 6
       and len(PF) >= 100 and len(BOUND) >= 4 and len(ALLE) == 8,
       f'GBAU.on={GBAU_ON}, {len(TYPEN)} Typen, {len(VORLAGEN)} Vorlagen, {len(PF)} Pflanzen, {len(BOUND)} Eckpunkte')
    ck.errors(errs)

    def point():
        for _ in range(8):
            p = (round(r.r(X0 + 1, X1 - 1), 1), round(r.r(Y0 + 1, Y1 - 1), 1))
            if in_poly(p, BOUND):
                return p
        return (round(r.r(X0 + 1, X1 - 1), 1), round(r.r(Y0 + 1, Y1 - 1), 1))

    def state():
        return J("""({ i: GBAU.state.items.map(it => it.id), t: GBAU.state.items.map(it => it.typ),
          az: GBAU.state.items.map(it => it.az), xy: GBAU.state.items.map(it => [it.x, it.y]),
          c: GBAU.state.entw.cur, u: GBAU.ui.undo.length, d: GBAU.ui.redo.length,
          v: GBAU.ui.view, p: GPLAN.state.items.length })""")

    def wchoice():
        x = r.f() * sum(w for _, w in ACTIONS)
        for name, w in ACTIONS:
            x -= w
            if x < 0:
                return name
        return ACTIONS[-1][0]

    def choose(st):
        """gewichteter Schritt mit Parametern; bekannte Funde (BEKANNT) bleiben bewusst aus."""
        for _ in range(15):
            art = wchoice()
            if art in ('select', 'opt', 'move', 'copy', 'remove') and not st['i']:
                art = 'add'
            if art in ('pflanze_we', 'jahr') and st['p'] == 0:
                art = 'pflanze'
            if art == 'add':
                typ = r.choice(list(TYPEN))
                if bekannt(art, typ):
                    continue
                x, y = point()
                return art, {'typ': typ, 'x': x, 'y': y}
            if art == 'opt':
                id = r.i(len(st['i']))
                typ = st['t'][id]
                avail = ['az']
                if 'dach' in TYPEN[typ]:
                    avail.append('dach')
                if 'farbe' in TYPEN[typ]:
                    avail.append('farbe')
                if 'w' in TYPEN[typ]:
                    avail.append('w')
                k = r.choice(avail)
                if bekannt(art, typ, k):
                    continue
                p = {'id': st['i'][id], 'k': k}
                if k == 'az':
                    p['v'] = (st['az'][id] + r.choice([15, -15, 90, 180])) % 360
                elif k == 'dach':
                    p['v'] = r.choice(['satteldach', 'pult', 'flach'])
                elif k == 'farbe':
                    p['v'] = r.choice(FARBEN)
                else:
                    p['v'] = r.choice([1.8, 2.4, 3.0, 3.6, 4.2])
                return art, p
            if art == 'move':
                id = r.i(len(st['i']))
                if bekannt(art, st['t'][id]):
                    continue
                x, y = st['xy'][id]
                return art, {'id': st['i'][id], 'x': round(x + r.r(-4, 4), 1), 'y': round(y + r.r(-4, 4), 1)}
            if art in ('remove', 'copy', 'select'):
                id = r.i(len(st['i']))
                if bekannt(art, st['t'][id]):
                    continue
                return art, {'id': st['i'][id]}
            if art == 'gruppe':
                vid = r.choice(VORLAGEN)
                if bekannt(art, vid):
                    continue
                x, y = point()
                return art, {'vid': vid, 'x': x, 'y': y, 'az': r.choice([0, 90, 180, 270])}
            if art in ('entw', 'entw_kopie', 'entw_leeren'):
                k = r.choice([q for q in ALLE if q != st['c']])
                if bekannt(art, k):
                    continue
                return art, {'k': k}
            if art == 'undo':
                return art, {'n': r.randint(1, 5)}
            if art == 'redo':
                return art, {'n': r.randint(1, 3)}
            if art == 'view':
                v = r.choice([q for q in ['plan', '3d', 'walk'] if q != st['v']])
                if bekannt(art, v):
                    continue
                return art, {'v': v}
            if art == 'pflanze':
                pid = r.choice(PF)
                if bekannt(art, pid):
                    continue
                x, y = point()
                return art, {'pid': pid, 'x': x, 'y': y}
            if art in ('pflanze_we', 'jahr'):
                if bekannt(art):
                    continue
                p = {'i': r.i(st['p'])}
                if art == 'jahr':
                    p['d'] = r.choice([1, -1])
                return art, p
            return art, {}
        return 'step', {}

    def do(art, p, st):
        """führt den Schritt aus und liefert (ok, js, settle) — js wird ins Protokoll geschrieben."""
        if art == 'add':
            js = f"GBAU.add('{p['typ']}', {p['x']}, {p['y']}, {{}})"
            return E(js) not in (0, None), js, SETTLE[art]
        if art == 'opt':
            js = f"GBAU.setOpt({p['id']}, '{p['k']}', {json.dumps(p['v'])})"
            return bool(E(js)), js, SETTLE.get(art, (2, .12))
        if art == 'move':
            js = f"GBAU.setze({p['id']}, {{ x: {p['x']}, y: {p['y']} }})"
            return bool(E(js)), js, (2, .12)
        if art == 'copy':
            js = f"GBAU.duplicate({p['id']})"
            return E(js) not in (0, None), js, SETTLE[art]
        if art == 'remove':
            js = f"GBAU.remove({p['id']})"
            return bool(E(js)), js, (2, .12)
        if art == 'select':
            js = f"GBAU.select({p['id']})"
            E(js)
            return True, js, (1, .05)
        if art == 'gruppe':
            js = f"GBAU.addGroup('{p['vid']}', {p['x']}, {p['y']}, {p['az']})"
            return len(E(js) or []) > 0, js, SETTLE[art]
        if art in ('entw', 'entw_kopie', 'entw_leeren'):
            fn = {'entw': 'draft', 'entw_kopie': 'draftCopy', 'entw_leeren': 'draftClear'}[art]
            js = f"GBAU.{fn}('{p['k']}')"
            return bool(E(js)), js, SETTLE.get(art, (2, .12))
        if art in ('undo', 'redo'):
            ok, js = True, []
            for _ in range(min(p['n'], st['u' if art == 'undo' else 'd'])):
                s = f'GBAU.{art}()'
                ok = ok and bool(E(s))
                js.append(s)
            return ok, js, (2, .12)
        if art == 'view':
            js = f"GBAU.view('{p['v']}')"
            E(js)
            return True, js, SETTLE[art]
        if art == 'pflanze':
            js = f"GPLAN.add('{p['pid']}', {p['x']}, {p['y']})"
            v = E(js)
            return v is not None and v >= 0, js, SETTLE[art]
        if art == 'pflanze_we':
            n0 = J('GPLAN.state.items.length')
            js = f"GPLAN.remove({p['i']})"
            E(js)
            return J('GPLAN.state.items.length') == n0 - 1, js, (2, .12)
        if art == 'jahr':
            js = f"GPLAN.setYear({p['i']}, {p['d']})"
            return bool(E(js)), js, (2, .12)
        js = 'for (let i = 0; i < 6; i++) GAME.step(0.05)'
        E(js)
        return True, js, (6, .12)

    def check10():
        """alle 10 Schritte: Orte, Maße, Summen endlich; keine NaN/undefined in Listen und Texten;
        k× Rückgängig und k× Wiederholen ergeben denselben Plan."""
        time.sleep(0.25)  # der Berater prüft mit 120 ms Verzögerung
        bad = J("""(() => {
          const bad = [], fin = v => Number.isFinite(v);
          for (const it of GBAU.state.items) {
            if (![it.x, it.y, it.az].every(fin)) bad.push('ort ' + it.id);
            const B = GBAU.built(it);
            if (![B.o.w, B.o.d].every(fin)) bad.push('maass ' + it.id);
          }
          for (const it of GPLAN.state.items) if (![it.x, it.y].every(fin)) bad.push('pfl ' + it.id);
          for (const k of [GBAU.state.entw.cur].concat(Object.keys(GBAU.state.entw.rest || {}))) {
            const s = GBAU.draftSum(k);
            for (const q of ['n', 'm3', 'alles', 'eigen', 'warn', 'hint']) if (!fin(s[q])) bad.push('summe ' + k + '.' + q);
          }
          const text = [GBAU.listText(), GBAU.massplan(), GPLAN.listText(),
            GBAU.warnings.map(w => (w.text || '') + ' ' + (w.grund || '')).join(' '),
            GPLAN.warnings.map(w => w.text || '').join(' ')].join('\\n');
          if (/(NaN|undefined|Infinity)/.test(text)) bad.push('text');
          return bad;
        })()""")
        if bad:
            return False, ' | '.join(str(x) for x in bad[:6])
        k = r.randint(1, 3)
        rr = E('''(m => {
          const n = Math.min(m, GBAU.ui.undo.length);
          if (!n) return 'ok';
          const snap = () => JSON.stringify([GBAU.state.items, GBAU.state.entw.cur, GPLAN.plannedGet()]);
          const s0 = snap();
          for (let i = 0; i < n; i++) if (!GBAU.undo()) return 'undo-' + i;
          for (let i = 0; i < 3; i++) GAME.step(0.05);
          for (let i = 0; i < n; i++) if (!GBAU.redo()) return 'redo-' + i;
          return snap() === s0 ? 'ok' : 'plan';
        })(''' + str(k) + ''')''')
        if rr != 'ok':
            return False, 'Undo/Redo-Rundgang: ' + str(rr)
        return True, ''

    def reload_check():
        s0 = J("[GBAU.state.items, GBAU.state.entw.cur, Object.keys(GBAU.state.entw.rest).sort(), GPLAN.plannedGet(), GBAU.state.nid]")
        fresh(clear=False)
        s1 = J("[GBAU.state.items, GBAU.state.entw.cur, Object.keys(GBAU.state.entw.rest).sort(), GPLAN.plannedGet(), GBAU.state.nid]")
        return (s0 == s1), '' if s0 == s1 else 'Plan nach Neuladen nicht identisch'

    def fail(step, kind, detail):
        global stop
        print(f'FAIL seed={SEED} step={step} {kind} – {detail}', flush=True)
        print(f'letzte {min(15, len(log))} Schritte (Replay von einer frischen Seite):', flush=True)
        for n, l in enumerate(log[-15:], 1):
            print(f'  {n}. {l}', flush=True)
        ck(f'Schritt {step}: {kind}', False, f'seed={SEED} – {detail}')
        if kind not in errors:
            errors[kind] = (step, detail)
            if len(errors) >= 5:
                stop = True

    t_end = time.time() + MIN * 60
    step = 0
    while time.time() < t_end and not stop:
        st = state()
        art, p = choose(st)
        step += 1
        kind = art
        try:
            ok, js, ns = do(art, p, st)
        except Exception as ex:
            ok, js, ns, detail = False, '', (0, 0), 'JS-Ausnahme: ' + repr(ex)[:200]
        if js:
            log.extend(js) if isinstance(js, list) else log.append(js)
        settle(*ns)
        if ok and step % 10 == 0:
            ok, detail = check10()
            kind = 'pruefung'
        if ok and step % 60 == 0:
            ok, detail = reload_check()
            kind = 'reload'
        if not ok:
            fail(step, kind, detail)
            fresh(clear=True)
            continue
        if step % 20 == 0:
            print(f'Fortschritt: Schritt {step}, {len(st["i"])} Dinge, {st["p"]} Pflanzen, {len(errors)} Funde', flush=True)

    # Ende: alles löschen — es bleibt nichts Geplantes in der Szene
    E("""(() => {
      for (const k of GBAU.ALLE) { if (GBAU.state.entw.cur !== k) GBAU.draft(k); GBAU.clear(); }
      GPLAN.plannedClear();
    })()""")
    settle(8, 0.3)
    fin = J("({ i: GBAU.state.items.length, rest: Object.values(GBAU.state.entw.rest || {}).filter(d => d && d.items && d.items.length).length, p: GPLAN.plannedGet().length, live: GB3D.S.n })")
    ck('Am Ende ist alles gelöscht, nichts Geplantes bleibt in der Szene',
       fin['i'] == 0 and fin['rest'] == 0 and fin['p'] == 0 and fin['live'] == 0, json.dumps(fin))
    for kind, (st, d) in sorted(errors.items(), key=lambda kv: kv[1][0]):
        print(f'Fund {kind}: seed={SEED}, Schritt {st} – {d}', flush=True)
    print(f'{len(errors)} Funde in {step} Schritten (seed={SEED}).'
          + (' Funde kommen mit seed und Schrittfolge in offene_fragen und werden zu Aufträgen.' if errors else ' Kein Fehler.'), flush=True)
    ck.errors(errs)
    ck.done()
