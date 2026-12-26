# The pictures of the three longer films – planning the garden, the workshop, enjoying it (docs/features/natur-filme.md). No test: it draws them in the planner
# itself; the scenes are tools/film/szenen/*.js, tools/film/filme.py makes the films. Falko, 26.12.2026, 3:39: „Ein ausführlicher Intro Film je Bereich …“
#   film_lang:g_duft              a whole scene            film_lang:g_duft/0-60        these pictures of it (25 a second, only every second or third is drawn)
#   film_lang:g_duft@30           every 30th, to look at   film_lang:ui_plan            the planner's own page, a picture for each click (film_lang_seiten.py)
# → out/film_lang/<scene>/<number>.jpg; the pictures between two drawn ones are worked out from their movement (tools/film/zwischen.py).
import base64, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

SZENEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools', 'film', 'szenen')
ZUFALL = "(() => { let a = 20261226; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()"


def lade(pg):
    for f in ('kern.js', 'garten.js', 'geniessen.js', 'werkstatt.js'):
        if os.path.exists(os.path.join(SZENEN, f)): pg.evaluate(open(os.path.join(SZENEN, f), encoding='utf-8').read() + '\n;0')


def nummern(pg, name, rest):
    N, takt = pg.evaluate(f"[FILM.n25('{name}'), FILM.S['{name}'].takt]"); L = list(range(0, N, takt))
    if L[-1] != N - 1: L.append(N - 1)
    if rest.startswith('/'): a, b = [int(v) for v in rest[1:].split('-')]; L = [n for n in L if a <= n <= b]
    if rest.startswith('@'): L = L[::max(1, int(rest[1:]) // takt)]
    return L


def main():
    port, was = sys.argv[1], sys.argv[2]; T0 = time.time(); z = 0; ui = was.startswith('ui_')
    with lib.browser() as b:
        errs = []; pg = lib.page(b, 1280, 720, errs, tier=os.environ.get('TIER', 'hoch'), **({'device_scale_factor': 1.5} if ui and '1x' not in was else {}))
        pg.on('console', lambda m: print(m.text, flush=True) if m.text.startswith('FILM') else None)
        pg.add_init_script(ZUFALL)  # (the same animals, flames and clouds on every machine)
        pg.add_init_script("try { sessionStorage.setItem('pav-soft', '1'); } catch (e) {}")  # (no word about the missing graphics card)
        lib.garten(pg, port, '?gg&lage=echt&modus=garten'); lade(pg); out = lib.out('film_lang')
        if ui:
            import film_lang_seiten
            z = film_lang_seiten.zeichne(pg, out, was)
        else:
            for q in was.split(','):
                name = q.split('/')[0].split('@')[0]; L = nummern(pg, name, q[len(name):]); d = os.path.join(out, name); os.makedirs(d, exist_ok=True)
                pg.evaluate(f"FILM.oeffne('{name}', {L[0]})"); t0 = time.time(); print('==', name, L[0], L[-1], len(L), 'Bilder, bereit nach', round(t0 - T0), 's', flush=True)
                for i, n in enumerate(L):
                    data = pg.evaluate(f'FILM.bild({n})'); open(os.path.join(d, f'{n:05d}.jpg'), 'wb').write(base64.b64decode(data.split(',')[1])); z += 1
                    if i in (0, 3) or i % 40 == 39: print(name, n, round((time.time() - t0) / (i + 1), 1), 's/Bild', flush=True)
        print('Fehler', [e for e in errs if e.startswith('PAGEERR')][:3])
        print(f'RESULT film_lang: {z} Bilder in {round(time.time() - T0)} s', flush=True)


if __name__ == '__main__': main()
