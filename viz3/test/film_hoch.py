# The pictures of the upright film of the loading screen (docs/planer/tempo.md, „Der hochkante Film“; tools/film/szenen/hoch.js), drawn by the planner itself in its own invented garden. No test.
#   python3 viz3/test/film_hoch.py <port> <scene>[/from-to[-step]] …      w  a garden comes onto the empty lawn      h  a garden house is put together      j  ten years (one picture a year)
#   SEK=170   so many seconds after the garden stands there it stops and leaves the rest for the next time (what is drawn is kept): on a machine with one browser for everybody
#   AUS=<folder> where to, BREIT=900 how wide, PROBEN=2 pictures laid over each other, DIST=<folder> another copy of the built site, PROBE=file.js something else to try, its answer is printed
import base64, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
GARTEN = {'w': 'rosengarten', 'h': 'landhaus', 'j': 'rosengarten'}  # (the template each scene stands in; laid once it is kept beside the pictures, and the next time the page opens with it)
SZENEN = os.path.join(lib.ROOT, 'tools', 'film', 'szenen'); AUS = os.environ.get('AUS', '/home/claude/work/produktfilm/hoch'); B = int(os.environ.get('BREIT', 900)); SEK = float(os.environ.get('SEK', 170)); T0 = time.time()
lies = lambda n: open(os.path.join(SZENEN, n), encoding='utf-8').read()
def sag(*a): print(f'[{time.time() - T0:4.0f} s]', *a, flush=True)
def leg(d, f): os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(base64.b64decode(d.split(',')[1]))

def main():
    port, L = sys.argv[1], sys.argv[2:]
    srv = subprocess.Popen([sys.executable, os.path.join(lib.ROOT, 'tools/csp/cspserve.py'), port, os.environ.get('DIST') or os.path.join(lib.ROOT, 'viz3/dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        with lib.browser() as b:
            c = b.new_context(viewport={'width': B, 'height': B * 4 // 3}, locale='de-DE', timezone_id='Europe/Berlin', bypass_csp=True)
            c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { sessionStorage.setItem('pav-soft', '1'); localStorage.setItem('gp-beispiel-eben-tier', 'hoch'); localStorage.setItem('gp-beispiel-eben-ankunft-v1', '1'); } catch (e) {}\n(() => { let a = 20270102; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()")
            g = GARTEN.get((L or [os.environ.get('SZENE', '')])[0].split('/')[0], ''); kiste = f'{AUS}/garten_{g}.json'
            if g and os.path.exists(kiste): c.add_init_script('try { if (!localStorage.getItem("da")) { const S = %s; for (const k in S) localStorage.setItem(k, S[k]); localStorage.setItem("da", "1"); } } catch (e) {}' % open(kiste, encoding='utf-8').read())
            c.add_init_script(lies('hoch_wuchs.js')); pg = c.new_page(); pg.set_default_timeout(150000)
            pg.on('pageerror', lambda e: sag('PAGEERR', str(e)[:300])); pg.on('console', lambda m: print(m.text[:400], flush=True) if m.text.startswith('FILM') or m.type == 'error' else None)
            pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='commit'); pg.wait_for_function('window.PAV_LOADED && window.GG && GG.on', polling=200); pg.wait_for_timeout(800)
            for f in ('produkt.js', 'hoch.js'): pg.evaluate(lies(f) + '\n;0')
            pg.evaluate("window.FREEZE = true"); pg.evaluate(f"HOCHFILM.proben = {int(os.environ.get('PROBEN', 2))}"); sag('garden open', pg.evaluate("JSON.stringify([PF.leinwand().width, PF.leinwand().height, GAME.RENDER.tier, HW.programme])")); t1 = time.time()
            if g:
                if os.path.exists(kiste) and pg.evaluate('GBAU.state.items.length') > 20: pg.evaluate(f"PF.liegt = '{g}'"); sag(g, 'lies there already')
                else: pg.evaluate(f"PF.garten('{g}')"); pg.wait_for_timeout(1500); S = pg.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k => /^gp-beispiel-eben-(gplan|gbau|riss|modus|entwurf|tiere)/.test(k)).map(k => [k, localStorage.getItem(k)]))"); os.makedirs(AUS, exist_ok=True); json.dump(S, open(kiste, 'w', encoding='utf-8'), ensure_ascii=False); sag(g, 'laid and kept:', len(json.dumps(S)) // 1000, 'kB')
            if os.environ.get('PROBE'):
                r = pg.evaluate(open(os.environ['PROBE'], encoding='utf-8').read())
                for k, v in (r.items() if isinstance(r, dict) else [('antwort', r)]):
                    if isinstance(v, str) and v.startswith('data:image'): leg(v, f'{AUS}/probe/{k}.' + ('png' if 'png' in v[:20] else 'jpg')); sag('picture', k)
                    else: sag(k, json.dumps(v, ensure_ascii=False)[:3000])
            for q in L:
                name, _, teil = q.partition('/'); N = pg.evaluate(f"HOCHFILM.zahl('{name}')"); von, bis, je = [int(v) for v in (teil.split('-') + ['1'])[:3]] if teil else (0, N - 1, 1); ort = f'{AUS}/{name}'; A = range(von, min(bis, N - 1) + 1, je)
                fehlt = [n for n in A if not os.path.exists(f'{ort}/{n:04d}.jpg')]; still = [w for w in (('vorher', 'fertig') if name == 'w' else ()) if not os.path.exists(f'{ort}_{w}.jpg')]
                if not fehlt and not still: sag(name, 'is there'); continue
                pg.evaluate(f"HOCHFILM.oeffne('{name}')"); sag(name, 'open,', len(fehlt), 'to draw')
                for w in still: leg(pg.evaluate(f'HOCHFILM.{w}()'), f'{ort}_{w}.jpg'); sag(name, w)
                for n in fehlt:
                    if time.time() - t1 > SEK: sag(name, 'stops before', n); break
                    r = pg.evaluate(f'HOCHFILM.bild({n})')
                    if r['fern']: leg(r['fern'], f'{ort}_m/{n:04d}.png')
                    leg(r['bild'], f'{ort}/{n:04d}.jpg')
                offen = [n for n in A if not os.path.exists(f'{ort}/{n:04d}.jpg')]; sag(name, len(offen), 'left')
            c.close()
    finally: srv.terminate()
    sag('end')

if __name__ == '__main__': main()
